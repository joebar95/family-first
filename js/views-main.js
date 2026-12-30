/* FAMILY FIRST — Connexion, coquille de l'application, accueil, notifications. */
(function () {
  'use strict';
  var FF = window.FF, S = FF.state, esc = FF.esc, V = FF.views = FF.views || {}, H = FF.handlers;

  /* ================= CONNEXION ================= */
  var L = { step: 'profiles', profiles: null, selected: null, code: '', shared: false, typedName: '', loading: false, error: '' };
  V.login = function (root) {
    var sh = FF.$('#shell'); if (sh) sh.remove();
    if (!L.profiles && !L.loading) loadProfiles();
    root.innerHTML = '<main class="login" id="login">' +
      '<div class="login-hero"><img src="icons/icon-192.png" alt="Logo Family First"><h1>FAMILY FIRST</h1><p class="muted">Friends, Family &amp; Good Times</p></div>' +
      '<div id="login-body">' + loginBody() + '</div></main>';
  };
  function loadProfiles() {
    L.loading = true; L.error = '';
    FF.api('public.profiles').then(function (r) { L.profiles = r; L.loading = false; FF.render(); })
      .catch(function (e) { L.loading = false; L.error = e.message || 'Serveur injoignable'; FF.render(); });
  }
  function loginBody() {
    if (L.loading) return '<p class="center muted"><span class="loading"></span> Connexion au serveur…</p>';
    if (L.error) return '<div class="card center"><p>😕 ' + esc(L.error) + '</p><button type="button" class="btn primary" data-act="loginRetry">Réessayer</button></div>';
    if (!L.profiles) return '';
    if (L.step === 'code') return codeScreen();
    if (L.profiles.mode === 'typed') {
      return '<form class="card" id="typed-form" data-form><label class="field"><span>Ton pseudo</span><input type="text" id="typed-name" autocomplete="username" maxlength="24" required value="' + esc(L.typedName) + '"></label><button class="btn primary block">Continuer</button></form>';
    }
    return '<p class="center"><b>Qui es-tu ?</b></p>' + L.profiles.families.map(function (f) {
      var ps = L.profiles.profiles.filter(function (p) { return p.familyId === f.id; });
      return '<section class="fam-block"><h3>' + esc(f.emoji) + ' Famille ' + esc(f.name) + '</h3><div class="profile-grid">' + ps.map(function (p) {
        return '<button type="button" class="profile-btn" data-act="pickProfile" data-id="' + esc(p.id) + '">' + FF.avatar(p, 'lg') + esc(p.displayName) + '</button>';
      }).join('') + '</div></section>';
    }).join('');
  }
  function codeScreen() {
    var p = L.selected || { displayName: L.typedName, avatar: '🙂' };
    var dots = ''; for (var i = 0; i < 6; i++) dots += '<span class="' + (i < L.code.length ? 'on' : '') + '"></span>';
    var keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'back', '0', 'ok'].map(function (k) {
      if (k === 'back') return '<button type="button" data-act="pinKey" data-k="back" aria-label="Effacer">⌫</button>';
      if (k === 'ok') return '<button type="button" data-act="pinKey" data-k="ok" aria-label="Valider">✔️</button>';
      return '<button type="button" data-act="pinKey" data-k="' + k + '">' + k + '</button>';
    }).join('');
    return '<div class="card center"><div>' + FF.avatar(p, 'lg') + '</div><h2 style="margin-top:8px">Salut ' + esc(p.displayName) + ' !</h2><p class="muted">Entre ton code personnel à 6 chiffres</p>' +
      '<div class="pin" id="pin" aria-live="polite" aria-label="' + L.code.length + ' chiffres saisis sur 6">' + dots + '</div>' +
      '<input class="sr-only" id="pin-input" type="password" inputmode="numeric" autocomplete="current-password" maxlength="6" aria-label="Code à 6 chiffres">' +
      '<div class="keypad">' + keys + '</div>' +
      '<label class="check" style="justify-content:center;margin-top:12px"><input type="checkbox" id="shared-dev" ' + (L.shared ? 'checked' : '') + '> Appareil partagé (rien n\'est conservé)</label>' +
      '<button type="button" class="btn ghost" data-act="loginBack">← Changer de profil</button></div>';
  }
  H.loginRetry = function () { L.profiles = null; L.error = ''; FF.render(); };
  H.pickProfile = function (el) {
    L.selected = L.profiles.profiles.find(function (p) { return p.id === el.dataset.id; });
    L.step = 'code'; L.code = ''; FF.render();
    var pi = FF.$('#pin-input'); if (pi && matchMedia('(pointer:fine)').matches) pi.focus();
  };
  H.loginBack = function () { L.step = 'profiles'; L.code = ''; L.selected = null; FF.render(); };
  H.pinKey = function (el) {
    var k = el.dataset.k;
    if (k === 'back') L.code = L.code.slice(0, -1);
    else if (k === 'ok') return doLogin();
    else if (L.code.length < 6) L.code += k;
    updatePin();
    if (L.code.length === 6) doLogin();
  };
  function updatePin() {
    FF.$$('#pin span').forEach(function (s, i) { s.classList.toggle('on', i < L.code.length); });
    var pin = FF.$('#pin'); if (pin) pin.setAttribute('aria-label', L.code.length + ' chiffres saisis sur 6');
  }
  document.addEventListener('input', function (e) {
    if (e.target.id === 'pin-input') { L.code = e.target.value.replace(/\D/g, '').slice(0, 6); e.target.value = L.code; updatePin(); if (L.code.length === 6) doLogin(); }
  });
  document.addEventListener('change', function (e) { if (e.target.id === 'shared-dev') L.shared = e.target.checked; });
  document.addEventListener('submit', function (e) {
    if (e.target.id === 'typed-form') { e.preventDefault(); L.typedName = FF.$('#typed-name').value.trim(); if (L.typedName) { L.step = 'code'; L.code = ''; FF.render(); } }
  });
  var logging = false;
  function doLogin() {
    if (logging || L.code.length !== 6) return;
    logging = true;
    var payload = { code: L.code, sharedDevice: L.shared, device: deviceLabel() };
    if (L.selected) payload.memberId = L.selected.id; else payload.displayName = L.typedName;
    FF.api('auth.login', payload).then(function (r) {
      S.token = r.token; S.memberId = r.memberId; S.shared = L.shared;
      try { var c = JSON.parse(localStorage.getItem('ff.cache') || 'null'); if (c && c.memberId !== r.memberId) localStorage.removeItem('ff.cache'); } catch (e) { localStorage.removeItem('ff.cache'); }
      FF.saveSession();
      L.step = 'profiles'; L.code = ''; L.selected = null;
      if (r.mustChangeCode) { V.forceChangeCode(); return; }
      FF.render(); return FF.sync(true);
    }).catch(function (e) {
      L.code = ''; updatePin();
      var pin = FF.$('#pin'); if (pin) { pin.classList.remove('shake'); void pin.offsetWidth; pin.classList.add('shake'); }
      var msg = e.message || 'Erreur';
      if (e.code === 'AUTH' && e.details && e.details.remaining !== undefined) msg += ' — ' + e.details.remaining + ' essai(s) avant verrouillage';
      if (e.code === 'LOCKED' && e.details && e.details.until) msg += ' Réessaie après ' + FF.fmtDateTime(e.details.until).split(' à ')[1] + '.';
      FF.toast(msg, 'bad');
    }).finally(function () { logging = false; });
  }
  function deviceLabel() {
    var ua = navigator.userAgent;
    var os = /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Android/.test(ua) ? 'Android' : /Mac/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'Windows' : 'Appareil';
    var br = /Edg\//.test(ua) ? 'Edge' : /Firefox/.test(ua) ? 'Firefox' : /Chrome/.test(ua) ? 'Chrome' : /Safari/.test(ua) ? 'Safari' : 'Navigateur';
    return os + ' · ' + br + (matchMedia('(display-mode: standalone)').matches ? ' (app)' : '');
  }

  /* Écran obligatoire : choix du code personnel à la 1re connexion ou après réinitialisation */
  V.forceChangeCode = function () {
    var sh = FF.$('#shell'); if (sh) sh.remove();
    FF.$('#root').innerHTML = '<main class="login"><div class="login-hero"><img src="icons/icon-192.png" alt=""><h1>Bienvenue !</h1><p class="muted">Choisis ton code personnel à 6 chiffres. Il remplace le code provisoire.</p></div>' +
      '<form class="card" id="first-code"><label class="field"><span>Code provisoire reçu</span><input type="password" inputmode="numeric" maxlength="6" id="fc-old" autocomplete="current-password" required></label>' +
      '<label class="field"><span>Nouveau code (6 chiffres)</span><input type="password" inputmode="numeric" maxlength="6" id="fc-new" autocomplete="new-password" required></label>' +
      '<label class="field"><span>Confirme le nouveau code</span><input type="password" inputmode="numeric" maxlength="6" id="fc-new2" autocomplete="new-password" required></label>' +
      '<p class="small muted">Évite les codes évidents (123456, 000000, date de naissance…). Ne le partage avec personne.</p>' +
      '<button class="btn primary block" id="fc-btn">Valider mon code</button><button type="button" class="btn ghost block" data-act="logout">Annuler</button></form></main>';
    FF.$('#first-code').addEventListener('submit', function (e) {
      e.preventDefault();
      var o = FF.$('#fc-old').value, n = FF.$('#fc-new').value, n2 = FF.$('#fc-new2').value;
      if (!/^\d{6}$/.test(n)) return FF.toast('Le nouveau code doit contenir 6 chiffres', 'warn');
      if (n !== n2) return FF.toast('Les deux codes ne correspondent pas', 'warn');
      FF.api('auth.changeCode', { oldCode: o, newCode: n }).then(function () { FF.toast('Code enregistré. Bienvenue dans la tribu ! 🎉', 'ok'); FF.render(); })
        .catch(function (err) { FF.toast(err.message, 'bad'); });
    });
  };

  /* ================= COQUILLE ================= */
  V.shell = function (root) {
    root.innerHTML = '<div id="shell"><header class="topbar"><div class="brand"><img src="icons/icon-192.png" alt=""><div><b>FAMILY FIRST</b><small>Friends, Family &amp; Good Times</small></div></div>' +
      '<button type="button" class="icon-btn" data-act="openNotifs" aria-label="Notifications">🔔<span class="badge hidden" id="notif-badge">0</span></button>' +
      '<button type="button" class="icon-btn" data-act="go" data-route="settings" aria-label="Mon profil" id="me-btn"></button></header>' +
      '<div class="app"><div id="status" aria-live="polite"></div><main id="view"></main></div>' +
      '<nav class="bottom-nav" aria-label="Navigation principale">' +
      [['home', '🏠', 'Accueil'], ['events', '📅', 'Événements'], ['votes', '🗳️', 'Votes'], ['tribu', '👨‍👩‍👧‍👦', 'La Tribu'], ['settings', '⚙️', 'Paramètres']].map(function (n) {
        return '<a href="#/' + n[0] + '" data-route="' + n[0] + '"><span class="ico" aria-hidden="true">' + n[1] + '</span>' + n[2] + '</a>';
      }).join('') + '</nav></div>';
  };
  var baseRender = FF.render;
  FF.render = function () {
    baseRender();
    var mb = FF.$('#me-btn'), me = FF.me();
    if (mb && me) mb.innerHTML = FF.avatar(me, 'sm');
  };

  /* ================= ACCUEIL ================= */
  FF.upcoming = function () {
    var today = FF.today();
    return S.snap.events.filter(function (e) { return ['PROPOSE', 'EN_VOTE', 'EN_PREPARATION', 'CONFIRME'].indexOf(e.status) >= 0 && e.date && e.date >= today; })
      .sort(function (a, b) { return (a.date + (a.startTime || '')).localeCompare(b.date + (b.startTime || '')); });
  };
  FF.pendingAnswers = function () {
    var ids = FF.canActFor(), evs = S.snap.events.filter(function (e) {
      return ['PROPOSE', 'EN_VOTE', 'EN_PREPARATION', 'CONFIRME'].indexOf(e.status) >= 0 && (!e.date || e.date >= FF.today()) &&
        e.participants.some(function (p) { return ids.indexOf(p.memberId) >= 0 && p.status === 'NONE'; });
    });
    var polls = S.snap.polls.filter(function (p) { return p.status === 'OPEN' && p.invited && !p.myVotes.length && new Date(p.closesAt) > new Date(); });
    return { events: evs, polls: polls, total: evs.length + polls.length };
  };
  V.home = function () {
    var me = FF.me(), up = FF.upcoming(), next = up[0];
    if (!S.greeting) S.greeting = FF.data.greetings[FF.rand(FF.data.greetings.length)];
    var g = esc(S.greeting).replace('{n}', '<span>' + esc(me.displayName) + '</span>');
    var ev = S.snap.events, today = FF.today(), pend = FF.pendingAnswers();
    var count = function (st) { return ev.filter(function (e) { return e.status === st && (st === 'TERMINE' || !e.date || e.date >= today || st === 'EN_VOTE'); }).length; };
    var hero;
    if (next) {
      var cat = FF.catOf(next), present = next.participants.filter(function (p) { return p.status === 'PRESENT'; }).length, start = FF.eventStart(next);
      hero = '<article class="hero" data-act="openEvent" data-id="' + esc(next.id) + '" tabindex="0" role="button" aria-label="Ouvrir le prochain événement">' +
        '<span class="emoji-bg" aria-hidden="true">' + cat.emoji + '</span><div class="kicker">Prochaine connerie</div><h2>' + esc(next.title) + '</h2>' +
        '<div class="meta"><span>📅 ' + esc(FF.fmtDate(next.date, true)) + '</span>' + (next.startTime ? '<span>🕒 ' + esc(next.startTime) + (next.endTime ? ' – ' + esc(next.endTime) : '') + '</span>' : '') +
        (next.address ? '<span>📍 ' + esc(next.address) + '</span>' : '') + '</div>' +
        '<div class="countdown" data-countdown="' + start.toISOString() + '" aria-label="Compte à rebours">' + FF.countdownHTML(start) + '</div>' +
        '<div class="row"><span class="pill">👥 ' + present + ' présent' + (present > 1 ? 's' : '') + ' / ' + next.participants.length + '</span>' + FF.statusPill(next.status) + '</div></article>';
    } else {
      hero = '<article class="hero" data-act="newEvent"><span class="emoji-bg" aria-hidden="true">🎡</span><div class="kicker">Rien de prévu…</div><h2>Et si tu lançais la prochaine connerie ?</h2><p>Propose une sortie ou fais tourner la roue des activités.</p></article>';
    }
    var stats = [['EN_VOTE', '🗳️', 'En vote'], ['EN_PREPARATION', '🛠️', 'En préparation'], ['CONFIRME', '🎉', 'Confirmés'], ['TERMINE', '🏁', 'Terminés']].map(function (s) {
      return '<button type="button" class="stat" data-act="go" data-route="events" data-sub=\'{"filter":"' + s[0] + '","tab":"list"}\'><b>' + count(s[0]) + '</b><span>' + s[1] + ' ' + s[2] + '</span></button>';
    }).join('') + '<button type="button" class="stat ' + (pend.total ? 'hot' : '') + '" data-act="openPending"><b>' + pend.total + '</b><span>🙋 Réponses attendues</span></button>';
    var weekIdx = Math.floor((Date.now() / 86400000 + 3) / 7) % FF.data.quotes.length;
    var install = (!matchMedia('(display-mode: standalone)').matches && !navigator.standalone && !localStorage.getItem('ff.installHidden'))
      ? '<div class="banner">📲 Installe Family First sur ton écran d\'accueil. <button type="button" class="btn small primary" data-act="install">Installer</button><button type="button" class="btn small ghost" data-act="hideInstall">Plus tard</button></div>' : '';
    return '<section class="hello"><h1>' + g + '</h1></section>' + install + hero +
      '<section aria-label="Tableau de bord"><div class="grid stats">' + stats + '</div></section>' +
      '<section class="card"><h3>⚡ Actions rapides</h3><div class="quick">' +
      '<button type="button" class="btn primary" data-act="newEvent"><span class="ico">➕</span>Proposer une sortie</button>' +
      '<button type="button" class="btn" data-act="go" data-route="votes"><span class="ico">🗳️</span>Voter</button>' +
      '<button type="button" class="btn" data-act="openAvailability"><span class="ico">📆</span>Mes disponibilités</button>' +
      '<button type="button" class="btn wa" data-act="openGroup"><span class="ico">💬</span>Ouvrir ' + esc(FF.groupName()) + '</button></div></section>' +
      (next ? '<section class="card"><div class="row between"><h3 style="margin:0">📣 Annoncer la prochaine connerie</h3><button type="button" class="btn small wa" data-act="announce" data-id="' + esc(next.id) + '">Partager dans ' + esc(FF.groupName()) + '</button></div></section>' : '') +
      '<section class="card"><h3>💬 La citation de la semaine</h3><blockquote class="quote" style="margin:0">« ' + esc(FF.data.quotes[weekIdx]) + ' »<footer>Family First</footer></blockquote></section>' +
      '<p class="center small muted">Synchronisé ' + (S.lastSync ? esc(FF.ago(new Date(S.lastSync).toISOString())) : '—') + ' · v' + esc(window.FF_CONFIG.APP_VERSION) + '</p>';
  };
  H.hideInstall = function () { localStorage.setItem('ff.installHidden', '1'); FF.render(); };
  H.install = function () {
    if (FF.installPrompt) { FF.installPrompt.prompt(); FF.installPrompt.userChoice.finally(function () { FF.installPrompt = null; }); return; }
    FF.modal('Installer Family First', '<div class="stack"><p><b>iPhone / iPad (Safari)</b> : bouton Partager <span aria-hidden="true">⬆️</span> › « Sur l\'écran d\'accueil ».</p>' +
      '<p><b>Android (Chrome)</b> : menu ⋮ › « Installer l\'application » ou « Ajouter à l\'écran d\'accueil ».</p>' +
      '<p><b>Windows / Mac (Chrome ou Edge)</b> : icône d\'installation dans la barre d\'adresse, ou menu › « Installer Family First ».</p>' +
      '<p><b>Mac (Safari 17+)</b> : menu Fichier › « Ajouter au Dock ».</p><p class="small muted">Firefox ordinateur ne permet pas l\'installation : l\'application reste utilisable dans un onglet.</p></div>');
  };
  H.openPending = function () {
    var p = FF.pendingAnswers();
    FF.modal('Réponses attendues', function () {
      if (!p.total) return '<div class="empty"><span class="big">🙌</span>Tout est à jour, bravo !</div>';
      return p.events.map(function (e) { return evCardHTML(e); }).join('') + p.polls.map(function (pl) {
        return '<button type="button" class="ev-card" data-act="go" data-route="votes"><span class="ev-ico">🗳️</span><span class="ev-main"><b>' + esc(pl.question) + '</b><span class="ev-sub">Clôture ' + esc(FF.fmtDateTime(pl.closesAt)) + '</span></span></button>';
      }).join('');
    });
  };
  H.announce = function (el) {
    var e = FF.event(el.dataset.id); if (!e) return;
    FF.share('Annoncer dans ' + FF.groupName(), FF.announceText(e));
  };
  FF.announceText = function (e) {
    var cat = FF.catOf(e), present = e.participants.filter(function (p) { return p.status === 'PRESENT'; }).map(function (p) { return FF.member(p.memberId).displayName; });
    return cat.emoji + ' PROCHAINE CONNERIE : ' + e.title + '\n📅 ' + FF.fmtDate(e.date, true) + (e.startTime ? ' à ' + e.startTime : '') +
      (e.address ? '\n📍 ' + e.address : '') + (e.budgetPerPerson ? '\n💶 ~' + e.budgetPerPerson + ' € / pers.' : '') +
      (present.length ? '\n✅ Déjà partants : ' + present.join(', ') : '') + '\n👉 Réponds dans Family First : ' + FF.appUrl();
  };

  /* Carte événement réutilisable */
  var evCardHTML = FF.evCardHTML = function (e) {
    var cat = FF.catOf(e), pres = e.participants.filter(function (p) { return p.status === 'PRESENT'; }).length;
    var mine = e.participants.find(function (p) { return p.memberId === S.memberId; });
    return '<button type="button" class="ev-card" data-act="openEvent" data-id="' + esc(e.id) + '"><span class="ev-ico" aria-hidden="true">' + cat.emoji + '</span><span class="ev-main"><b>' + esc(e.title) + '</b>' +
      '<span class="ev-sub">' + esc(e.date ? FF.fmtDate(e.date) + (e.startTime ? ' · ' + e.startTime : '') : (e.dateMode === 'MULTI' ? 'Date en vote' : 'Date à définir')) + ' · 👥 ' + pres + '/' + e.participants.length +
      (mine ? ' · ' + FF.data.participation[mine.status].emoji : '') + '</span></span>' + FF.statusPill(e.status) + '</button>';
  };

  /* ================= NOTIFICATIONS ================= */
  H.openNotifs = function () {
    FF.modal('Notifications', function () {
      var list = S.snap.notifications;
      var head = '<div class="row between"><span class="muted small">' + list.filter(function (n) { return !n.readAt; }).length + ' non lue(s)</span><button type="button" class="btn small" data-act="readAll">Tout marquer lu</button></div>';
      if (!list.length) return head + '<div class="empty"><span class="big">🔕</span>Aucune notification</div>';
      return head + list.map(function (n) {
        var t = FF.data.notifTypes[n.type] || { emoji: '🔔' };
        return '<button type="button" class="notif ' + (n.readAt ? '' : 'unread') + '" data-act="openNotif" data-id="' + esc(n.id) + '"><span class="ico" aria-hidden="true">' + t.emoji + '</span><span><b>' + esc(n.title) + '</b><br><span class="small">' + esc(n.body) + '</span><br><span class="small muted">' + esc(FF.ago(n.createdAt)) + '</span></span></button>';
      }).join('');
    }, { live: true });
  };
  H.readAll = function (el) { FF.act('notif.read', { all: true }, { btn: el, ok: 'Tout est lu ✔️' }).catch(function () { }); };
  H.openNotif = function (el) {
    var n = S.snap.notifications.find(function (x) { return x.id === el.dataset.id; }); if (!n) return;
    if (!n.readAt && navigator.onLine) FF.api('notif.read', { ids: [n.id] }).then(function () { FF.render(); }).catch(function () { });
    FF.closeTopModal();
    if (n.refType === 'Event' && FF.event(n.refId)) H.openEvent({ dataset: { id: n.refId } });
    else if (n.refType === 'Poll') FF.go('votes', { focus: n.refId });
  };
})();
