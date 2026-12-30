/* FAMILY FIRST — Noyau : API, stockage, synchronisation, utilitaires d'interface, routeur. */
(function () {
  'use strict';
  var FF = window.FF = window.FF || {};
  var C = window.FF_CONFIG;
  var S = FF.state = { token: null, memberId: null, shared: false, snap: null, version: 0, lastSync: null, online: navigator.onLine, route: 'home', sub: {}, dirty: false, greeting: null };

  /* ---------- Utilitaires ---------- */
  var esc = FF.esc = function (s) {
    return String(s === null || s === undefined ? '' : s).replace(/[&<>"'`]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;', '`': '&#96;' }[c]; });
  };
  FF.$ = function (sel, root) { return (root || document).querySelector(sel); };
  FF.$$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  FF.pad = function (n) { return (n < 10 ? '0' : '') + n; };
  FF.ymd = function (d) { return d.getFullYear() + '-' + FF.pad(d.getMonth() + 1) + '-' + FF.pad(d.getDate()); };
  FF.today = function () { return FF.ymd(new Date()); };
  FF.parseYmd = function (s) { var p = String(s).split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); };
  FF.addDays = function (d, n) { var x = new Date(d.getTime()); x.setDate(x.getDate() + n); return x; };
  var DOW = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'], DOWL = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
  var MON = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
  var MONL = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];
  FF.MONL = MONL;
  FF.fmtDate = function (ymd, long) {
    if (!ymd) return 'Date à définir';
    var d = FF.parseYmd(ymd);
    return long ? DOWL[d.getDay()] + ' ' + d.getDate() + ' ' + MON[d.getMonth()] + ' ' + d.getFullYear() : DOW[d.getDay()] + ' ' + d.getDate() + ' ' + MON[d.getMonth()];
  };
  FF.fmtDateTime = function (iso) {
    if (!iso) return '';
    var d = new Date(iso);
    return DOW[d.getDay()] + ' ' + d.getDate() + ' ' + MON[d.getMonth()] + ' à ' + FF.pad(d.getHours()) + 'h' + FF.pad(d.getMinutes());
  };
  FF.ago = function (iso) {
    var s = Math.round((Date.now() - new Date(iso).getTime()) / 1000);
    if (s < 60) return 'à l\'instant'; if (s < 3600) return 'il y a ' + Math.floor(s / 60) + ' min';
    if (s < 86400) return 'il y a ' + Math.floor(s / 3600) + ' h'; return FF.fmtDateTime(iso);
  };
  FF.rand = function (n) { var a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] % n; };

  /* ---------- Données du snapshot ---------- */
  FF.member = function (id) {
    var m = S.snap && S.snap.members.find(function (x) { return x.id === id; });
    if (m) return m;
    var name = S.snap && S.snap.archivedNames && S.snap.archivedNames[id];
    return { id: id, displayName: name || (id === 'system' ? 'Family First' : 'Ancien membre'), avatar: '👤', color: '#888888', familyId: '' };
  };
  FF.family = function (id) { return (S.snap && S.snap.families.find(function (f) { return f.id === id; })) || { id: id, name: '?', emoji: '🏠', color: '#888' }; };
  FF.me = function () { return S.snap ? S.snap.me : null; };
  FF.event = function (id) { return S.snap && S.snap.events.find(function (e) { return e.id === id; }); };
  FF.poll = function (id) { return S.snap && S.snap.polls.find(function (p) { return p.id === id; }); };
  FF.canActFor = function () { return S.snap ? S.snap.perms.canActFor : []; };
  FF.avatar = function (m, cls) {
    m = m || {};
    var inner = m.photo ? '<img alt="" src="' + esc(m.photo) + '">' : esc(m.avatar || '🙂');
    return '<span class="avatar ' + (cls || '') + '" style="background:' + esc(/^#[0-9a-fA-F]{6}$/.test(m.color || '') ? m.color + '33' : 'var(--surface-2)') + '" aria-hidden="true">' + inner + '</span>';
  };
  FF.who = function (id) { var m = FF.member(id); return '<span class="who">' + FF.avatar(m, 'sm') + esc(m.displayName) + '</span>'; };
  FF.eventStart = function (ev) {
    if (!ev.date) return null;
    var d = FF.parseYmd(ev.date);
    if (ev.startTime) { var t = ev.startTime.split(':'); d.setHours(+t[0], +t[1], 0, 0); }
    return d;
  };
  FF.catOf = function (ev) { return FF.data.categories[ev.category] || FF.data.categories.AUTRE; };
  FF.statusPill = function (st) { return '<span class="pill ' + esc(st) + '">' + esc(FF.data.statuses[st] || st) + '</span>'; };
  FF.appUrl = function () { return location.origin + location.pathname.replace(/index\.html$/, ''); };

  /* ---------- Stockage ---------- */
  function store() { return S.shared ? sessionStorage : localStorage; }
  FF.saveSession = function () {
    var data = JSON.stringify({ token: S.token, memberId: S.memberId, shared: S.shared });
    (S.shared ? sessionStorage : localStorage).setItem('ff.session', data);
  };
  FF.loadSession = function () {
    var raw = sessionStorage.getItem('ff.session') || localStorage.getItem('ff.session');
    if (!raw) return false;
    try { var o = JSON.parse(raw); S.token = o.token; S.memberId = o.memberId; S.shared = !!o.shared; return !!S.token; } catch (e) { return false; }
  };
  /* Le cache hors connexion n'existe que pour un appareil personnel, et uniquement pour le membre connecté. */
  FF.saveCache = function () {
    if (S.shared || !S.snap) return;
    try { localStorage.setItem('ff.cache', JSON.stringify({ memberId: S.memberId, savedAt: Date.now(), snap: S.snap })); } catch (e) { /* quota : ignoré */ }
  };
  FF.loadCache = function () {
    try {
      var o = JSON.parse(localStorage.getItem('ff.cache') || 'null');
      if (o && o.memberId === S.memberId && o.snap) { S.snap = o.snap; S.version = o.snap.version; S.lastSync = o.savedAt; return true; }
    } catch (e) { /* ignoré */ }
    return false;
  };
  FF.clearLocal = function () {
    ['ff.session', 'ff.cache'].forEach(function (k) { localStorage.removeItem(k); sessionStorage.removeItem(k); });
    S.token = null; S.memberId = null; S.snap = null; S.version = 0; S.greeting = null;
  };

  /* ---------- API ---------- */
  FF.api = function (action, payload) {
    if (!navigator.onLine) return Promise.reject({ code: 'OFFLINE', message: 'Pas de connexion : action impossible pour le moment.' });
    if (!C.API_URL || C.API_URL.indexOf('COLLER_ICI') === 0) return Promise.reject({ code: 'CONFIG', message: 'API non configurée (js/config.js).' });
    var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, C.REQUEST_TIMEOUT_MS) : null;
    return fetch(C.API_URL, {
      method: 'POST', redirect: 'follow', cache: 'no-store', credentials: 'omit',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: action, payload: payload || {}, token: S.token }),
      signal: ctrl ? ctrl.signal : undefined
    }).then(function (r) {
      if (!r.ok) throw { code: 'NETWORK', message: 'Le serveur ne répond pas correctement (' + r.status + ').' };
      return r.json();
    }, function (e) {
      throw { code: 'NETWORK', message: e && e.name === 'AbortError' ? 'Le serveur met trop de temps à répondre. Réessaie.' : 'Connexion au serveur impossible. Vérifie ta connexion.' };
    }).then(function (res) {
      if (timer) clearTimeout(timer);
      if (!res || res.ok !== true) {
        var err = (res && res.error) || { code: 'SERVER', message: 'Réponse inattendue du serveur' };
        if (err.code === 'AUTH_REQUIRED' && S.token) { FF.toast(err.message, 'warn'); FF.logoutLocal(); }
        throw err;
      }
      if (res.snapshot) FF.applySnapshot(res.snapshot);
      return res;
    }, function (e) { if (timer) clearTimeout(timer); throw e; });
  };

  /* Exécute une action d'écriture : bouton occupé, message clair, jamais de succès fictif. */
  FF.act = function (action, payload, opts) {
    opts = opts || {};
    var btn = opts.btn;
    if (btn) { btn.classList.add('busy'); btn.setAttribute('aria-busy', 'true'); }
    return FF.api(action, payload).then(function (res) {
      if (opts.ok) FF.toast(opts.ok, 'ok');
      S.dirty = false;
      FF.render();
      return res;
    }).catch(function (err) {
      FF.toast((err && err.message) || 'Erreur', err && err.code === 'CONFLICT' ? 'warn' : 'bad');
      if (err && err.code === 'CONFLICT') FF.sync(true);
      throw err;
    }).finally(function () { if (btn) { btn.classList.remove('busy'); btn.removeAttribute('aria-busy'); } });
  };

  FF.applySnapshot = function (snap) {
    S.snap = snap; S.version = snap.version; S.lastSync = Date.now();
    FF.saveCache();
    FF.applyTheme();
  };

  var syncing = false;
  FF.sync = function (force) {
    if (!S.token || syncing || !navigator.onLine) return Promise.resolve();
    syncing = true;
    return FF.api('sync', { since: force ? 0 : S.version, force: !!force }).then(function (res) {
      if (res.unchanged) { S.lastSync = Date.now(); FF.renderStatus(); return; }
      if (!S.dirty) FF.render(); else FF.renderStatus(true);
    }).catch(function (e) {
      if (e && e.code === 'MUST_CHANGE_CODE') { FF.views.forceChangeCode(); return; }
      if (e && e.code !== 'AUTH_REQUIRED') FF.renderStatus();
    }).finally(function () { syncing = false; });
  };

  /* ---------- Thème ---------- */
  FF.currentTheme = function () {
    var me = FF.me(), col = S.snap && S.snap.settings ? S.snap.settings.collectiveTheme : 'chill';
    return (S.previewTheme) || (me && me.theme) || col || 'chill';
  };
  FF.applyTheme = function () {
    var t = FF.currentTheme();
    document.documentElement.setAttribute('data-theme', t);
    try { localStorage.setItem('ff.theme', t); } catch (e) { /* ignoré */ }
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', getComputedStyle(document.documentElement).getPropertyValue('--meta').trim() || '#5b3df5');
  };

  /* ---------- Interface : toasts, modales, confirmations ---------- */
  FF.toast = function (msg, type) {
    var box = FF.$('#toasts'); if (!box) return;
    var t = document.createElement('div');
    t.className = 'toast ' + (type || ''); t.setAttribute('role', type === 'bad' ? 'alert' : 'status'); t.textContent = msg;
    box.appendChild(t);
    setTimeout(function () { t.remove(); }, type === 'bad' ? 6000 : 3500);
  };
  var modalStack = [];
  FF.modal = function (title, renderFn, opts) {
    opts = opts || {};
    var back = document.createElement('div');
    back.className = 'modal-back';
    back.innerHTML = '<div class="modal" role="dialog" aria-modal="true" aria-label="' + esc(title) + '"><div class="modal-head"><h2>' + esc(title) +
      '</h2><button type="button" class="icon-btn" data-close aria-label="Fermer">✕</button></div><div class="modal-body"></div></div>';
    var m = { el: back, body: back.querySelector('.modal-body'), render: renderFn, live: !!opts.live, onClose: opts.onClose,
      refresh: function () { if (typeof renderFn === 'function') { var y = back.querySelector('.modal').scrollTop; m.body.innerHTML = renderFn(m); back.querySelector('.modal').scrollTop = y; if (opts.after) opts.after(m); } },
      close: function () { back.remove(); modalStack = modalStack.filter(function (x) { return x !== m; }); if (m.onClose) m.onClose(); } };
    back.addEventListener('click', function (e) { if (e.target === back || e.target.closest('[data-close]')) m.close(); });
    document.body.appendChild(back);
    modalStack.push(m);
    if (typeof renderFn === 'function') m.body.innerHTML = renderFn(m); else m.body.innerHTML = renderFn;
    if (opts.after) opts.after(m);
    var f = back.querySelector('[autofocus]') || back.querySelector('[data-close]'); if (f) f.focus();
    return m;
  };
  FF.closeTopModal = function () { var m = modalStack[modalStack.length - 1]; if (m) m.close(); };
  FF.refreshModals = function () {
    modalStack.forEach(function (m) {
      if (!m.live) return;
      if (m.el.contains(document.activeElement) && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
      m.refresh();
    });
  };
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') FF.closeTopModal(); });

  FF.confirm = function (msg, okLabel, danger) {
    return new Promise(function (resolve) {
      var done = false;
      var m = FF.modal('Confirmation', '<p>' + esc(msg) + '</p><div class="row" style="justify-content:flex-end"><button type="button" class="btn ghost" data-close>Annuler</button><button type="button" class="btn ' + (danger ? 'danger' : 'primary') + '" data-yes autofocus>' + esc(okLabel || 'Confirmer') + '</button></div>',
        { onClose: function () { if (!done) resolve(false); } });
      m.el.querySelector('[data-yes]').addEventListener('click', function () { done = true; m.close(); resolve(true); });
    });
  };
  FF.prompt = function (title, label, opts) {
    opts = opts || {};
    return new Promise(function (resolve) {
      var done = false;
      var input = opts.textarea ? '<textarea id="ff-prompt" maxlength="' + (opts.max || 300) + '">' + esc(opts.value || '') + '</textarea>'
        : '<input id="ff-prompt" type="' + (opts.type || 'text') + '" ' + (opts.code ? 'inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]*"' : 'maxlength="' + (opts.max || 300) + '"') + ' value="' + esc(opts.value || '') + '" autofocus>';
      var m = FF.modal(title, '<form id="ff-prompt-form"><label class="field"><span>' + esc(label) + '</span>' + input + '</label>' + (opts.help ? '<p class="small muted">' + esc(opts.help) + '</p>' : '') +
        '<div class="row" style="justify-content:flex-end"><button type="button" class="btn ghost" data-close>Annuler</button><button class="btn primary">' + esc(opts.ok || 'Valider') + '</button></div></form>',
        { onClose: function () { if (!done) resolve(null); } });
      var f = m.el.querySelector('#ff-prompt'); f.focus();
      m.el.querySelector('form').addEventListener('submit', function (e) {
        e.preventDefault(); var v = f.value.trim();
        if (opts.code && !/^\d{6}$/.test(v)) { FF.toast('Code à 6 chiffres', 'warn'); return; }
        if (opts.required && !v) { FF.toast('Champ obligatoire', 'warn'); return; }
        done = true; m.close(); resolve(v);
      });
    });
  };
  FF.askCode = function (why) { return FF.prompt('Confirmation de sécurité', 'Ton code personnel (6 chiffres)', { type: 'password', code: true, help: why || 'Action sensible : ton code est revérifié par le serveur.', ok: 'Confirmer' }); };

  /* ---------- WhatsApp « Conneries » : envoi toujours manuel ---------- */
  FF.groupName = function () { return (S.snap && S.snap.settings.whatsappGroupName) || 'Conneries'; };
  FF.openGroup = function () {
    var link = S.snap && S.snap.settings.whatsappGroupLink;
    if (!link) { FF.toast('Lien du groupe ' + FF.groupName() + ' non configuré (Paramètres › Conneries).', 'warn'); return; }
    window.open(link, '_blank', 'noopener');
  };
  FF.share = function (title, text) {
    var canNative = !!navigator.share;
    var m = FF.modal(title, '<p class="small muted">Le message est préparé : choisis le groupe <b>' + esc(FF.groupName()) + '</b> dans WhatsApp puis envoie-le toi-même.</p>' +
      '<textarea id="ff-share-text" rows="7">' + esc(text) + '</textarea><div class="grid" style="margin-top:10px">' +
      (canNative ? '<button type="button" class="btn primary" data-s="native">📤 Partager…</button>' : '') +
      '<button type="button" class="btn wa" data-s="wa">💬 Ouvrir WhatsApp avec ce message</button>' +
      '<button type="button" class="btn" data-s="copy">📋 Copier le message</button>' +
      (S.snap && S.snap.settings.whatsappGroupLink ? '<button type="button" class="btn ghost" data-s="group">👥 Ouvrir le groupe ' + esc(FF.groupName()) + '</button>' : '') + '</div>');
    m.el.addEventListener('click', function (e) {
      var b = e.target.closest('[data-s]'); if (!b) return;
      var t = m.el.querySelector('#ff-share-text').value;
      if (b.dataset.s === 'native') navigator.share({ text: t }).catch(function () { /* annulé */ });
      if (b.dataset.s === 'wa') window.open('https://wa.me/?text=' + encodeURIComponent(t), '_blank', 'noopener');
      if (b.dataset.s === 'copy') FF.copy(t);
      if (b.dataset.s === 'group') { FF.copy(t); FF.openGroup(); }
    });
  };
  FF.copy = function (t) {
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { FF.toast('Message copié 📋', 'ok'); }, fallback);
    else fallback();
    function fallback() {
      var ta = document.createElement('textarea'); ta.value = t; document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); FF.toast('Message copié 📋', 'ok'); } catch (e) { FF.toast('Copie impossible : sélectionne le texte manuellement', 'warn'); }
      ta.remove();
    }
  };

  /* ---------- Routeur & rendu ---------- */
  FF.views = FF.views || {};
  FF.routes = ['home', 'events', 'votes', 'tribu', 'settings'];
  FF.go = function (route, sub) {
    if (sub) S.sub[route] = Object.assign(S.sub[route] || {}, sub);
    if (location.hash !== '#/' + route) location.hash = '#/' + route; else FF.render();
  };
  window.addEventListener('hashchange', function () { S.dirty = false; FF.render(); window.scrollTo(0, 0); });
  FF.currentRoute = function () {
    var r = (location.hash || '').replace(/^#\/?/, '').split('?')[0];
    return FF.routes.indexOf(r) >= 0 ? r : 'home';
  };
  FF.render = function () {
    var root = FF.$('#root');
    if (!S.token) { FF.views.login(root); return; }
    if (!S.snap) { root.innerHTML = '<div class="login"><div class="login-hero"><img src="icons/icon-192.png" alt=""><h1>FAMILY FIRST</h1><p class="muted"><span class="loading"></span> Chargement…</p></div></div>'; return; }
    if (S.snap.me.mustChangeCode) { FF.views.forceChangeCode(); return; }
    S.route = FF.currentRoute();
    if (!FF.$('#shell')) FF.views.shell(root);
    FF.$$('.bottom-nav a').forEach(function (a) { if (a.dataset.route === S.route) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    var view = FF.$('#view');
    view.innerHTML = FF.views[S.route]();
    if (FF.views[S.route + 'After']) FF.views[S.route + 'After'](view);
    FF.renderStatus();
    FF.refreshModals();
  };
  FF.renderStatus = function (pendingUpdate) {
    var el = FF.$('#status'); if (!el || !S.snap) return;
    var unread = S.snap.notifications.filter(function (n) { return !n.readAt; }).length;
    var b = FF.$('#notif-badge'); if (b) { b.textContent = unread > 9 ? '9+' : unread; b.classList.toggle('hidden', !unread); }
    var html = '';
    if (!navigator.onLine) html = '<div class="banner warn">📴 Hors connexion — affichage des données du ' + esc(FF.fmtDateTime(new Date(S.lastSync).toISOString())) + '. Les modifications sont désactivées.</div>';
    else if (pendingUpdate) html = '<div class="banner">🔄 Nouvelles données disponibles. <button type="button" class="btn small" data-act="applyPending">Actualiser</button></div>';
    if (FF.swWaiting) html += '<div class="banner">✨ Nouvelle version de Family First disponible. <button type="button" class="btn small primary" data-act="swUpdate">Mettre à jour</button></div>';
    el.innerHTML = html;
  };

  /* ---------- Délégation globale des clics : data-act="nom" ---------- */
  FF.handlers = FF.handlers || {};
  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-act]');
    if (!el) return;
    var h = FF.handlers[el.dataset.act];
    if (h) { e.preventDefault(); h(el, e); }
  });
  document.addEventListener('input', function (e) { if (e.target.closest('#view form, #view [data-form]')) S.dirty = true; });
  FF.handlers.applyPending = function () { S.dirty = false; FF.render(); };
  FF.handlers.swUpdate = function () { if (FF.swWaiting) { FF.swUpdateRequested = true; FF.swWaiting.postMessage('SKIP_WAITING'); } };
  FF.handlers.go = function (el) { FF.go(el.dataset.route, el.dataset.sub ? JSON.parse(el.dataset.sub) : null); };
  FF.handlers.openGroup = function () { FF.openGroup(); };

  FF.logoutLocal = function () { FF.clearLocal(); S.previewTheme = null; var sh = FF.$('#shell'); if (sh) sh.remove(); FF.$$('.modal-back').forEach(function (m) { m.remove(); }); FF.render(); };

  /* ---------- Démarrage ---------- */
  FF.start = function () {
    try { var t = localStorage.getItem('ff.theme'); if (t) document.documentElement.setAttribute('data-theme', t); } catch (e) { /* ignoré */ }
    if (FF.loadSession()) { FF.loadCache(); FF.applyTheme(); }
    FF.render();
    if (S.token) FF.sync(true);
    setInterval(function () { if (document.visibilityState === 'visible') FF.sync(false); }, C.SYNC_INTERVAL_MS);
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') FF.sync(false); });
    window.addEventListener('online', function () { FF.toast('Connexion rétablie', 'ok'); FF.sync(true); FF.renderStatus(); });
    window.addEventListener('offline', function () { FF.toast('Connexion perdue : lecture seule', 'warn'); FF.renderStatus(); });
    setInterval(FF.tick, 15000);
    if (location.protocol === 'https:' || location.hostname === 'localhost') FF.registerSW();
  };
  FF.tick = function () {
    FF.$$('[data-countdown]').forEach(function (el) { el.innerHTML = FF.countdownHTML(new Date(el.dataset.countdown)); });
  };
  FF.countdownHTML = function (target) {
    var ms = Math.max(0, target.getTime() - Date.now()), m = Math.floor(ms / 60000);
    var d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60), mi = m % 60;
    return '<div><b>' + d + '</b><small>jour' + (d > 1 ? 's' : '') + '</small></div><div><b>' + h + '</b><small>heure' + (h > 1 ? 's' : '') + '</small></div><div><b>' + mi + '</b><small>min</small></div>';
  };
  FF.registerSW = function () {
    if (!('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register('sw.js').then(function (reg) {
      function watch(w) { if (!w) return; w.addEventListener('statechange', function () { if (w.state === 'installed' && navigator.serviceWorker.controller) { FF.swWaiting = w; FF.renderStatus(); } }); }
      if (reg.waiting && navigator.serviceWorker.controller) { FF.swWaiting = reg.waiting; FF.renderStatus(); }
      reg.addEventListener('updatefound', function () { watch(reg.installing); });
      setInterval(function () { reg.update().catch(function () { }); }, 3600000);
    }).catch(function () { /* SW non disponible : l'application fonctionne quand même */ });
    var reloaded = false;
    /* Recharge uniquement si l'utilisateur a demandé la mise à jour (pas lors de la 1re installation du SW) */
    navigator.serviceWorker.addEventListener('controllerchange', function () { if (FF.swUpdateRequested && !reloaded) { reloaded = true; location.reload(); } });
  };
  /* Les erreurs d'API sont déjà affichées à l'utilisateur (toast) : on évite les rejets non gérés en console. */
  window.addEventListener('unhandledrejection', function (e) { if (e.reason && e.reason.code && e.reason.message) e.preventDefault(); });
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); FF.installPrompt = e; });
})();
