/* Salvamento: localStorage, exportar/importar, resetar e ganho offline */
window.G = window.G || {};

G.Save = {
  KEY: 'rolagemAnimeDefesa_save_v3', // versão 3: jogo novo com ilhas, todos começam do zero
  OFFLINE_CAP: 10 * 3600,     // limite de 10 horas (fixo)
  OFFLINE_RATE: 0.25,         // 25% do ouro/segundo recente

  merge(def, saved) {
    if (saved == null || typeof saved !== 'object' || Array.isArray(def) !== Array.isArray(saved)) return def;
    if (Array.isArray(def)) {
      // mantém o tamanho mínimo do padrão (ex.: listas por zona)
      const out = saved.slice();
      for (let i = out.length; i < def.length; i++) out.push(def[i]);
      return out;
    }
    const out = {};
    for (const k in def) {
      if (!(k in saved)) { out[k] = def[k]; continue; }
      const dv = def[k], sv = saved[k];
      if (dv && typeof dv === 'object' && !Array.isArray(dv) && Object.keys(dv).length) out[k] = this.merge(dv, sv);
      else if (Array.isArray(dv)) out[k] = Array.isArray(sv) ? this.merge(dv, sv) : dv;
      else out[k] = sv;
    }
    // mantém chaves extras de objetos livres (ex.: discovered)
    for (const k in saved) if (!(k in out)) out[k] = saved[k];
    return out;
  },

  sanitize(s) {
    s.units = (Array.isArray(s.units) ? s.units : []).filter(u => u && G.UNITS[u.defId] && typeof u.uid === 'number');
    s.units.forEach(u => { u.lvl = Math.max(1, u.lvl | 0 || 1); u.xp = +u.xp || 0; u.evo = Math.max(0, Math.min(2, u.evo | 0)); if (u.trait && !G.TRAIT_BY_ID[u.trait]) u.trait = null; u.locked = !!u.locked; });
    const uids = new Set(s.units.map(u => u.uid));
    // equipe: 6 vagas, sem repetidos e só com personagens que existem
    const tm = (Array.isArray(s.team) ? s.team : []).map(x => uids.has(x) ? x : null).filter((x, i, a) => x == null || a.indexOf(x) === i);
    s.team = tm.slice(0, G.TEAM_SIZE);   // o tamanho real (espaços liberados) é ajustado em G.Game.syncTeam
    s.units.forEach(u => { if (u.variant && !G.VARIANTS[u.variant]) u.variant = null; });
    s.nextUid = Math.max(s.nextUid | 0, ...s.units.map(u => u.uid + 1), 1);
    s.placed = (s.placed || []).slice(0, 10);
    while (s.placed.length < 10) s.placed.push(null);
    const seen = new Set();
    s.placed = s.placed.map(uid => (uid != null && uids.has(uid) && !seen.has(uid) && seen.add(uid)) ? uid : null);
    s.slotLvl = (s.slotLvl || []).slice(0, 10).map(v => Math.max(0, Math.min(G.MAX_SLOT_LVL || 5, v | 0))); while (s.slotLvl.length < 10) s.slotLvl.push(0);
    s.slotTarget = (s.slotTarget || []).slice(0, 10); while (s.slotTarget.length < 10) s.slotTarget.push('first');
    const fit = (a, d) => { a = Array.isArray(a) ? a.slice(0, G.ZONES.length) : []; while (a.length < G.ZONES.length) a.push(d); return a; };
    s.zoneWave = fit(s.zoneWave, 1); s.zoneBest = fit(s.zoneBest, 0); s.zoneCleared = fit(s.zoneCleared, false); s.runBest = fit(s.runBest, 0);
    s.pityI = fit(s.pityI, 0); s.pityLI = fit(s.pityLI, 0);
    s.acc.lvl = Math.min(G.ACC.maxLvl, Math.max(1, s.acc.lvl | 0));
    s.rollIsland = Math.max(0, Math.min(s.maxZone | 0, s.rollIsland | 0));
    s.zone = Math.max(0, Math.min(G.ZONES.length - 1, s.zone | 0));
    s.maxZone = Math.max(s.zone, Math.min(G.ZONES.length - 1, s.maxZone | 0));
    s.zoneWave = s.zoneWave.map(w => Math.max(1, w | 0));
    if (!isFinite(s.gold) || s.gold < 0) s.gold = 0;
    return s;
  },

  load() {
    this.clearOld();
    let saved = null;
    try { const raw = localStorage.getItem(this.KEY); if (raw) saved = JSON.parse(raw); } catch (e) { console.warn('Save inválido, tentando o backup', e); }
    // 7.7 backup: se o principal estiver corrompido, usa o anterior
    if (!saved || typeof saved !== 'object') {
      try { const bak = localStorage.getItem(this.KEY + '_bak'); if (bak) { saved = JSON.parse(bak); this.restoredBackup = true; } } catch (e) { }
    }
    G.state = this.sanitize(this.migrate(this.merge(G.defaultState(), saved || {}), saved));
    return !!saved;
  },

  /* 3.7 Compatibilidade com saves antigos */
  migrate(s, raw) {
    if (!raw) return s;
    if ((raw.v || 1) < 2) {
      s.stars = (s.stars || 0) + (raw.prestige || 0) * 6;          // prestígio antigo vira estrelas
      s.runBest = (raw.zoneBest || []).slice();
      while (s.runBest.length < G.ZONES.length) s.runBest.push(0);
      s.acc = { lvl: Math.min(30, 1 + Math.floor(((raw.stats && raw.stats.kills) || 0) / 500)), xp: 0 };
      s.v = 2;
    }
    return s;
  },

  save() {
    if (G.noSave || !G.state) return;
    G.state.lastSave = Date.now();
    try {
      const prev = localStorage.getItem(this.KEY);
      if (prev) localStorage.setItem(this.KEY + '_bak', prev);
      localStorage.setItem(this.KEY, JSON.stringify(G.state));
    } catch (e) { console.warn('Falha ao salvar', e); }
  },

  exportStr() {
    this.save();
    return btoa(unescape(encodeURIComponent(JSON.stringify(G.state))));
  },

  importStr(str) {
    try {
      const json = decodeURIComponent(escape(atob(String(str).trim())));
      const data = JSON.parse(json);
      if (!data || typeof data !== 'object' || !Array.isArray(data.units)) throw new Error('formato');
      const st = this.sanitize(this.migrate(this.merge(G.defaultState(), data), data));
      st.lastSave = Date.now();
      localStorage.setItem(this.KEY, JSON.stringify(st));
      G.noSave = true;
      location.reload();
      return true;
    } catch (e) {
      return false;
    }
  },

  /* Resetar: apaga TUDO (save, backup, saves antigos, configurações, cache offline) e recomeça do zero */
  async reset() {
    G.noSave = true;
    try { Object.keys(localStorage).filter(k => k.indexOf('rolagemAnimeDefesa') === 0).forEach(k => localStorage.removeItem(k)); } catch (e) { }
    try { sessionStorage.clear(); } catch (e) { }
    try { if (window.caches) { const ks = await caches.keys(); await Promise.all(ks.map(k => caches.delete(k))); } } catch (e) { }
    try { if (navigator.serviceWorker) { const regs = await navigator.serviceWorker.getRegistrations(); await Promise.all(regs.map(r => r.unregister())); } } catch (e) { }
    location.replace(location.pathname);
  },
  /* saves de versões antigas não valem mais: o jogo novo começa do zero */
  clearOld() {
    try { Object.keys(localStorage).filter(k => k.indexOf('rolagemAnimeDefesa') === 0 && k.indexOf(this.KEY) !== 0).forEach(k => localStorage.removeItem(k)); } catch (e) { }
  },

  /* Calcula e entrega o ouro ganho enquanto o jogador esteve fora */
  offlineGain(seconds) {
    const s = G.state;
    const vig = G.Progress.star('offline');
    const cap = this.OFFLINE_CAP, rate = this.OFFLINE_RATE + vig * 0.05 + G.UPG_EFF.afk * (s.upg.afk || 0);
    const secs = Math.min(cap, Math.max(0, seconds));
    if (secs < 60) return 0;
    const gold = Math.floor((s.gps || 0) * secs * rate);
    if (gold <= 0) return 0;
    G.Game.addGold(gold, true);
    const kills = Math.floor((s.kps || 0) * secs * rate);
    const xp = Math.floor(kills * G.ACC.xp.kill * (s.zone + 1));
    if (xp > 0) G.Progress.addXp(xp);
    G.UI.modal({
      title: '🌙 Bem-vindo de volta!',
      html: '<p>Você ficou fora por <b>' + G.fmtTime(secs) + '</b>' + (seconds > cap ? ' (limite de ' + Math.round(cap / 3600) + 'h)' : '') + '.</p>' +
        '<p>Suas unidades continuaram defendendo e renderam:</p><p class="big-gold">💰 ' + G.fmt(gold) + '</p>' +
        '<p>👹 ' + G.fmt(kills) + ' inimigos derrotados · ⭐ ' + G.fmt(xp) + ' XP</p>',
      buttons: [{ text: 'Coletar!', cls: 'big' }]
    });
    G.Sfx.win();
    return gold;
  },

  startAuto() {
    setInterval(() => this.save(), 10000);
    window.addEventListener('beforeunload', () => this.save());
    window.addEventListener('pagehide', () => this.save());
  }
};
