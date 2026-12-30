/* FAMILY FIRST — Paramètres : profil, thème, notifications, famille, sécurité, Conneries, installation, administration. */
(function () {
  'use strict';
  var FF = window.FF, S = FF.state, esc = FF.esc, V = FF.views, H = FF.handlers, D = FF.data;
  function sub() { return S.sub.settings = S.sub.settings || { open: 'profile' }; }

  V.settings = function () {
    var me = FF.me(), p = S.snap.perms, s = sub();
    var sec = function (id, title, body) {
      return '<details class="card" ' + (s.open === id ? 'open' : '') + ' data-sec="' + id + '"><summary><h2 style="display:inline">' + title + '</h2></summary><div style="margin-top:10px">' + (s.open === id ? body() : '') + '</div></details>';
    };
    return '<h1 style="margin-top:16px">⚙️ Paramètres</h1>' +
      '<div class="card row">' + FF.avatar(me, 'lg') + '<div class="grow"><h2 style="margin:0">' + esc(me.displayName) + '</h2><span class="muted small">Famille ' + esc(FF.family(me.familyId).name) + ' · ' + ({ STANDARD: 'Membre', ADMIN: 'Admin 🛡️', SUPER_ADMIN: 'Super admin 👑' }[me.role]) + '</span></div></div>' +
      sec('profile', '🙂 Mon profil', profileSec) + sec('theme', '🎨 Thème', themeSec) + sec('notifs', '🔔 Notifications', notifSec) +
      sec('family', '👨‍👩‍👧‍👦 Ma famille', familySec) + sec('security', '🔐 Sécurité', securitySec) + sec('whatsapp', '💬 ' + esc(FF.groupName()), waSec) +
      sec('install', '📲 Installer l\'application', installSec) +
      (p.isAdmin ? sec('admin', '🛡️ Administration', adminSec) : '') + (p.isSuper ? sec('super', '👑 Super admin', superSec) : '') +
      '<p class="center small muted">Family First v' + esc(window.FF_CONFIG.APP_VERSION) + ' · 100 % gratuit, sans publicité · Données privées de la tribu</p>';
  };
  document.addEventListener('toggle', function (e) {
    var d = e.target; if (!d.dataset || !d.dataset.sec) return;
    var s = sub();
    if (d.open && s.open !== d.dataset.sec) { s.open = d.dataset.sec; S.dirty = false; FF.render(); var el = FF.$('[data-sec="' + s.open + '"]'); if (el) el.scrollIntoView({ block: 'start' }); }
    else if (!d.open && s.open === d.dataset.sec) { s.open = null; }
  }, true);
  V.settingsAfter = function (view) { if (sub().open === 'admin' || sub().open === 'super') loadAdmin(); };

  /* ---------- Profil ---------- */
  function profileSec() {
    var me = FF.me(), b = (me.birthday || '').split('-');
    var months = FF.MONL.map(function (m, i) { var v = FF.pad(i + 1); return '<option value="' + v + '" ' + (b[0] === v ? 'selected' : '') + '>' + m + '</option>'; }).join('');
    var days = ''; for (var i = 1; i <= 31; i++) days += '<option value="' + FF.pad(i) + '" ' + (b[1] === FF.pad(i) ? 'selected' : '') + '>' + i + '</option>';
    return '<form id="profile-form" data-form><label class="field"><span>Pseudo</span><input type="text" id="pf-name" maxlength="24" value="' + esc(me.displayName) + '" required></label>' +
      '<p class="small"><b>Avatar</b></p><div class="chips" id="pf-avatars">' + D.avatars.map(function (a) { return '<button type="button" class="chip" aria-pressed="' + (me.avatar === a && !me.photo) + '" data-av="' + esc(a) + '" aria-label="Avatar ' + esc(a) + '">' + a + '</button>'; }).join('') + '</div>' +
      '<label class="field"><span>Couleur</span><input type="color" id="pf-color" value="' + esc(me.color || '#5b3df5') + '" style="width:80px;height:46px;border:0;background:none"></label>' +
      '<p class="small"><b>Photo (facultative)</b> — réduite automatiquement à 160 px, ' + esc(S.snap.settings.photoMaxKB) + ' Ko max.</p><div class="row"><label class="btn small"><input type="file" accept="image/*" id="pf-photo" class="sr-only">📷 Choisir une photo</label>' + (me.photo ? '<button type="button" class="btn small ghost" id="pf-photo-rm">Retirer la photo</button>' : '') + '</div>' +
      '<p class="small" style="margin-top:12px"><b>Anniversaire</b> (jour et mois uniquement)</p><div class="grid two"><select id="pf-bd-d" aria-label="Jour"><option value="">Jour</option>' + days + '</select><select id="pf-bd-m" aria-label="Mois"><option value="">Mois</option>' + months + '</select></div>' +
      '<button class="btn primary block" style="margin-top:14px" id="pf-save">Enregistrer mon profil</button></form>';
  }
  var pendingAvatar = null, pendingPhoto;
  document.addEventListener('click', function (e) {
    var b = e.target.closest('#pf-avatars [data-av]'); if (!b) return;
    pendingAvatar = b.dataset.av; pendingPhoto = ''; S.dirty = true;
    FF.$$('#pf-avatars [data-av]').forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
  });
  document.addEventListener('click', function (e) { if (e.target.id === 'pf-photo-rm') { pendingPhoto = ''; S.dirty = true; FF.toast('La photo sera retirée à l\'enregistrement', 'ok'); } });
  document.addEventListener('change', function (e) {
    if (e.target.id !== 'pf-photo' || !e.target.files[0]) return;
    var file = e.target.files[0], img = new Image(), url = URL.createObjectURL(file);
    img.onload = function () {
      var c = document.createElement('canvas'), sz = 160, k = Math.min(img.width, img.height);
      c.width = sz; c.height = sz;
      c.getContext('2d').drawImage(img, (img.width - k) / 2, (img.height - k) / 2, k, k, 0, 0, sz, sz);
      URL.revokeObjectURL(url);
      var q = 0.8, data = c.toDataURL('image/jpeg', q), max = (+S.snap.settings.photoMaxKB || 30) * 1024 * 4 / 3;
      while (data.length > max && q > 0.3) { q -= 0.1; data = c.toDataURL('image/jpeg', q); }
      if (data.length > max) return FF.toast('Photo trop lourde, essaie une autre image', 'bad');
      pendingPhoto = data; S.dirty = true; FF.toast('Photo prête : enregistre ton profil', 'ok');
    };
    img.onerror = function () { FF.toast('Image illisible', 'bad'); };
    img.src = url;
  });
  document.addEventListener('submit', function (e) {
    if (e.target.id !== 'profile-form') return;
    e.preventDefault();
    var d = FF.$('#pf-bd-d').value, m = FF.$('#pf-bd-m').value;
    if ((d && !m) || (!d && m)) return FF.toast('Anniversaire : choisis le jour ET le mois', 'warn');
    var payload = { displayName: FF.$('#pf-name').value.trim(), color: FF.$('#pf-color').value, birthday: d && m ? m + '-' + d : '' };
    if (pendingAvatar) payload.avatar = pendingAvatar;
    if (pendingPhoto !== undefined) payload.photo = pendingPhoto;
    FF.act('profile.update', payload, { btn: FF.$('#pf-save'), ok: 'Profil enregistré ✔️' }).then(function () { pendingAvatar = null; pendingPhoto = undefined; }).catch(function () { });
  });

  /* ---------- Thème ---------- */
  function themeSec() {
    var me = FF.me(), col = S.snap.settings.collectiveTheme, colT = D.themes.find(function (t) { return t.id === col; }) || D.themes[0];
    return '<p class="small muted">Le thème ne change que l\'apparence : navigation, droits et données restent identiques.</p>' +
      '<button type="button" class="theme-swatch" style="width:100%;margin-bottom:10px" aria-pressed="' + (!me.theme) + '" data-act="setTheme" data-t=""><div class="sw" style="background:' + colT.sw + '"></div><b>Thème collectif de la tribu</b><br><span class="small muted">Actuellement : ' + esc(colT.name) + '</span></button>' +
      '<div class="grid auto">' + D.themes.map(function (t) {
        return '<button type="button" class="theme-swatch" aria-pressed="' + (me.theme === t.id) + '" data-act="setTheme" data-t="' + t.id + '"><div class="sw" style="background:' + t.sw + '"></div><b>' + esc(t.name) + '</b><br><span class="small muted">' + esc(t.insp) + '</span></button>';
      }).join('') + '</div>';
  }
  H.setTheme = function (el) { FF.act('profile.update', { theme: el.dataset.t }, { ok: 'Thème appliqué 🎨' }).catch(function () { }); };

  /* ---------- Notifications ---------- */
  function notifSec() {
    var prefs = FF.me().notifPrefs || {};
    return '<form id="notif-form" data-form><p class="small muted">Notifications internes à l\'application (badge 🔔). Aucune notification n\'est envoyée hors de l\'application.</p>' + Object.keys(D.notifTypes).map(function (k) {
      return '<label class="check"><input type="checkbox" data-np="' + k + '" ' + (prefs[k] === false ? '' : 'checked') + '> ' + D.notifTypes[k].emoji + ' ' + esc(D.notifTypes[k].label) + '</label>';
    }).join('') + '<button class="btn primary block" id="np-save">Enregistrer</button></form>';
  }
  document.addEventListener('submit', function (e) {
    if (e.target.id !== 'notif-form') return;
    e.preventDefault();
    var prefs = {}; FF.$$('[data-np]').forEach(function (c) { prefs[c.dataset.np] = c.checked; });
    FF.act('profile.update', { notifPrefs: prefs }, { btn: FF.$('#np-save'), ok: 'Préférences enregistrées' }).catch(function () { });
  });

  /* ---------- Famille & délégations ---------- */
  function familySec() {
    var me = FF.me(), fam = FF.family(me.familyId), ms = S.snap.members.filter(function (m) { return m.familyId === me.familyId; });
    var dels = S.snap.delegations.filter(function (d) { return d.familyId === me.familyId; });
    var canManage = S.snap.perms.isFamilyManager || S.snap.perms.isAdmin;
    var h = '<p><b>' + esc(fam.emoji + ' Famille ' + fam.name) + '</b></p><p class="small muted">Une délégation permet à un parent (ou responsable) de répondre et de saisir les disponibilités pour un autre membre de la même famille.</p>';
    h += ms.map(function (m) {
      var by = dels.filter(function (d) { return d.memberId === m.id; });
      return '<div class="list-line">' + FF.avatar(m, 'sm') + '<span class="grow"><b>' + esc(m.displayName) + '</b><br><span class="small muted">' + (by.length ? 'Géré par : ' + by.map(function (d) { return esc(FF.member(d.delegateId).displayName); }).join(', ') : 'Aucune délégation') + '</span></span>' +
        (canManage ? by.map(function (d) { return '<button type="button" class="btn small ghost" data-act="delRevoke" data-id="' + esc(d.id) + '" title="Retirer">✕ ' + esc(FF.member(d.delegateId).displayName) + '</button>'; }).join('') : '') + '</div>';
    }).join('');
    if (canManage) {
      var opts = ms.map(function (m) { return '<option value="' + esc(m.id) + '">' + esc(m.displayName) + '</option>'; }).join('');
      h += '<form id="del-form" class="card tight" data-form><b>Ajouter une délégation</b><div class="grid two"><label class="field"><span>Responsable</span><select id="del-who">' + opts + '</select></label><label class="field"><span>peut répondre pour</span><select id="del-for">' + opts + '</select></label></div><button class="btn primary block" id="del-save">Ajouter</button></form>';
    } else h += '<p class="small muted">Seuls les responsables de la famille (ou un admin) peuvent modifier les délégations.</p>';
    return h;
  }
  document.addEventListener('submit', function (e) {
    if (e.target.id !== 'del-form') return;
    e.preventDefault();
    var a = FF.$('#del-who').value, b = FF.$('#del-for').value;
    if (a === b) return FF.toast('Choisis deux personnes différentes', 'warn');
    FF.act('delegation.add', { delegateId: a, memberId: b }, { btn: FF.$('#del-save'), ok: 'Délégation ajoutée' }).catch(function () { });
  });
  H.delRevoke = function (el) { FF.confirm('Retirer cette délégation ?', 'Retirer', true).then(function (y) { if (y) FF.act('delegation.revoke', { id: el.dataset.id }, { ok: 'Délégation retirée' }).catch(function () { }); }); };

  /* ---------- Sécurité ---------- */
  function securitySec() {
    return '<form id="code-form" data-form><h3>Changer mon code</h3><label class="field"><span>Code actuel</span><input type="password" inputmode="numeric" maxlength="6" id="cc-old" autocomplete="current-password"></label>' +
      '<div class="grid two"><label class="field"><span>Nouveau code</span><input type="password" inputmode="numeric" maxlength="6" id="cc-new" autocomplete="new-password"></label><label class="field"><span>Confirmation</span><input type="password" inputmode="numeric" maxlength="6" id="cc-new2" autocomplete="new-password"></label></div>' +
      '<button class="btn primary block" id="cc-save">Changer mon code</button><p class="small muted">Tes autres appareils seront déconnectés.</p></form><hr class="sep">' +
      '<h3>Mes appareils connectés</h3><div id="sessions-box"><button type="button" class="btn small" data-act="loadSessions">Afficher</button></div><hr class="sep">' +
      '<div class="grid"><button type="button" class="btn" data-act="logout">🚪 Me déconnecter</button><button type="button" class="btn danger" data-act="logoutAll">Déconnecter tous mes appareils</button></div>' +
      '<p class="small muted">' + (S.shared ? '🔒 Appareil partagé : aucune donnée n\'est conservée après fermeture.' : 'Sur cet appareil, les dernières données sont conservées pour l\'affichage hors connexion ; elles sont effacées à la déconnexion.') + '</p>';
  }
  document.addEventListener('submit', function (e) {
    if (e.target.id !== 'code-form') return;
    e.preventDefault();
    var o = FF.$('#cc-old').value, n = FF.$('#cc-new').value, n2 = FF.$('#cc-new2').value;
    if (!/^\d{6}$/.test(o) || !/^\d{6}$/.test(n)) return FF.toast('Codes à 6 chiffres', 'warn');
    if (n !== n2) return FF.toast('Les deux nouveaux codes ne correspondent pas', 'warn');
    FF.act('auth.changeCode', { oldCode: o, newCode: n }, { btn: FF.$('#cc-save'), ok: 'Code modifié 🔐' }).catch(function () { });
  });
  H.loadSessions = function (el) {
    FF.api('auth.sessions').then(function (r) {
      var box = FF.$('#sessions-box'); if (!box) return;
      box.innerHTML = r.sessions.map(function (s) {
        return '<div class="list-line"><span class="grow"><b>' + esc(s.device || 'Appareil') + '</b>' + (s.current ? ' <span class="pill">cet appareil</span>' : '') + '<br><span class="small muted">Connecté ' + esc(FF.fmtDateTime(s.createdAt)) + ' · expire ' + esc(FF.fmtDateTime(s.expiresAt)) + '</span></span>' +
          (s.current ? '' : '<button type="button" class="btn small danger" data-act="revokeSession" data-id="' + esc(s.id) + '">Révoquer</button>') + '</div>';
      }).join('') || '<p class="muted">Aucune session.</p>';
    }).catch(function (e) { FF.toast(e.message, 'bad'); });
  };
  H.revokeSession = function (el) { FF.act('auth.revokeSession', { id: el.dataset.id }, { ok: 'Appareil déconnecté' }).then(function () { H.loadSessions(); }).catch(function () { }); };
  H.logout = function () {
    FF.confirm('Te déconnecter de Family First sur cet appareil ?', 'Me déconnecter').then(function (y) {
      if (!y) return;
      var done = function () { FF.logoutLocal(); FF.toast('À bientôt ! 👋', 'ok'); };
      if (navigator.onLine && S.token) FF.api('auth.logout').then(done, done); else done();
    });
  };
  H.logoutAll = function () {
    FF.confirm('Déconnecter TOUS tes appareils (y compris celui-ci) ?', 'Tout déconnecter', true).then(function (y) {
      if (y) FF.api('auth.logoutAll').then(function () { FF.logoutLocal(); FF.toast('Tous tes appareils sont déconnectés', 'ok'); }, function (e) { FF.toast(e.message, 'bad'); });
    });
  };

  /* ---------- WhatsApp ---------- */
  function waSec() {
    var link = S.snap.settings.whatsappGroupLink;
    return '<p>Groupe WhatsApp officiel : <b>' + esc(FF.groupName()) + '</b></p><p class="small muted">Family First prépare les messages ; l\'envoi se fait toujours toi-même dans WhatsApp (aucun envoi automatique). Les photos se partagent directement dans le groupe.</p>' +
      (link ? '<button type="button" class="btn wa block" data-act="openGroup">💬 Ouvrir ' + esc(FF.groupName()) + '</button>' : '<p class="banner warn">Lien du groupe non configuré' + (S.snap.perms.isAdmin ? ' : renseigne-le ci-dessous.' : ' : demande à un admin.') + '</p>') +
      (S.snap.perms.isAdmin ? '<form id="wa-form" class="card tight" data-form><label class="field"><span>Lien d\'invitation du groupe</span><input type="url" id="wa-link" value="' + esc(link) + '" placeholder="https://chat.whatsapp.com/…"></label><p class="small muted">WhatsApp › groupe › Inviter via un lien › Copier. Ce lien n\'est visible que par les membres connectés.</p><button class="btn primary block" id="wa-save">Enregistrer le lien</button></form>' : '');
  }
  document.addEventListener('submit', function (e) {
    if (e.target.id !== 'wa-form') return;
    e.preventDefault();
    FF.act('admin.settingsUpdate', { values: { whatsappGroupLink: FF.$('#wa-link').value.trim() } }, { btn: FF.$('#wa-save'), ok: 'Lien enregistré' }).catch(function () { });
  });

  function installSec() {
    var standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
    return (standalone ? '<p class="banner">✅ Family First est installée sur cet appareil.</p>' : '<button type="button" class="btn primary block" data-act="install">📲 Installer Family First</button>') +
      '<p class="small muted">Tu peux aussi l\'utiliser dans le navigateur. Sur iPhone/iPad, l\'installation se fait depuis Safari (Partager › Sur l\'écran d\'accueil).</p>';
  }

  /* ================= ADMINISTRATION ================= */
  var A = { data: null, log: null, settings: null, backups: null, loading: false };
  function loadAdmin(force) {
    if (A.loading || (A.data && !force)) return;
    A.loading = true;
    Promise.all([FF.api('admin.members'), FF.api('admin.settings')]).then(function (r) { A.data = r[0]; A.settings = r[1].settings; A.loading = false; refreshAdminBoxes(); })
      .catch(function (e) { A.loading = false; FF.toast(e.message, 'bad'); });
  }
  function refreshAdminBoxes() {
    var a = FF.$('#admin-box'); if (a) a.innerHTML = adminBody();
    var s = FF.$('#super-box'); if (s) s.innerHTML = superBody();
  }
  function adminSec() { return '<div id="admin-box">' + adminBody() + '</div>'; }
  function superSec() { return '<div id="super-box">' + superBody() + '</div>'; }
  function adminBody() {
    if (!A.data) return '<p class="muted"><span class="loading"></span> Chargement…</p>';
    var fams = A.data.families.filter(function (f) { return f.status === 'ACTIVE'; });
    var mem = fams.map(function (f) {
      var ms = A.data.members.filter(function (m) { return m.familyId === f.id && m.status === 'ACTIVE'; });
      return '<details class="box"><summary>' + esc(f.emoji + ' ' + f.name) + ' (' + ms.length + ')</summary>' + ms.map(function (m) {
        var locked = m.lockedUntil && new Date(m.lockedUntil) > new Date();
        return '<div class="list-line">' + FF.avatar(m, 'sm') + '<span class="grow"><b>' + esc(m.displayName) + '</b> <span class="small muted">' + esc(m.role) + '</span><br><span class="small muted">' +
          (m.mustChangeCode ? '🆕 code provisoire · ' : '') + (locked ? '🔒 verrouillé · ' : '') + m.activeSessions + ' session(s) · ' + (m.lastLoginAt ? 'vu ' + esc(FF.ago(m.lastLoginAt)) : 'jamais connecté') + '</span></span>' +
          '<button type="button" class="btn small" data-act="adminMember" data-id="' + esc(m.id) + '">Gérer</button></div>';
      }).join('') + '<button type="button" class="btn small" data-act="adminFamily" data-id="' + esc(f.id) + '">✏️ Modifier la famille</button></details>';
    }).join('');
    var archived = A.data.members.filter(function (m) { return m.status !== 'ACTIVE'; });
    return '<h3>Membres</h3>' + mem + (archived.length ? '<details class="box"><summary>🗄️ Archivés (' + archived.length + ')</summary>' + archived.map(function (m) { return '<div class="list-line"><span class="grow">' + esc(m.displayName) + '</span><button type="button" class="btn small" data-act="adminRestore" data-id="' + esc(m.id) + '">Réactiver</button></div>'; }).join('') + '</details>' : '') +
      '<div class="grid two"><button type="button" class="btn" data-act="adminAddMember">➕ Ajouter un membre</button><button type="button" class="btn" data-act="adminAddFamily">🏠 Ajouter une famille</button></div><hr class="sep">' +
      '<h3>Journal d\'administration</h3><button type="button" class="btn small" data-act="adminLog">📜 Consulter le journal</button><hr class="sep">' +
      '<button type="button" class="btn small ghost" data-act="adminReload">🔄 Actualiser</button>';
  }
  H.adminReload = function () { loadAdmin(true); };
  function member(id) { return A.data.members.find(function (m) { return m.id === id; }); }
  function showOneTimeCode(name, code) {
    FF.modal('Code provisoire', '<p>Code provisoire de <b>' + esc(name) + '</b> :</p><div class="code-big">' + esc(code) + '</div><p class="small">⚠️ Affiché <b>une seule fois</b>, il n\'est stocké nulle part en clair. Transmets-le en privé (pas dans ' + esc(FF.groupName()) + '). ' + esc(name) + ' devra choisir son propre code à la connexion.</p><button type="button" class="btn primary block" data-close>J\'ai transmis le code</button>');
  }
  H.adminMember = function (el) {
    var m = member(el.dataset.id), me = FF.me(), p = S.snap.perms;
    var protectedAcc = (m.role === 'SUPER_ADMIN' && !p.isSuper) || (m.role === 'ADMIN' && !p.isSuper && m.id !== me.id);
    var mm = FF.modal('Gérer ' + m.displayName, function () {
      if (protectedAcc) return '<p>Ce compte (' + esc(m.role) + ') ne peut être géré que par un super admin.</p>';
      var fams = A.data.families.filter(function (f) { return f.status === 'ACTIVE'; }).map(function (f) { return '<option value="' + esc(f.id) + '" ' + (f.id === m.familyId ? 'selected' : '') + '>' + esc(f.name) + '</option>'; }).join('');
      return '<form id="am-form"><label class="field"><span>Pseudo</span><input type="text" id="am-name" maxlength="24" value="' + esc(m.displayName) + '"></label><label class="field"><span>Famille</span><select id="am-fam">' + fams + '</select></label>' +
        '<p class="small muted">Changer de famille retire les délégations de ce membre.</p><button class="btn primary block">Enregistrer</button></form><hr class="sep"><div class="grid">' +
        '<button type="button" class="btn" data-x="reset">🔑 Réinitialiser l\'accès (nouveau code provisoire)</button>' +
        (m.lockedUntil && new Date(m.lockedUntil) > new Date() ? '<button type="button" class="btn" data-x="unlock">🔓 Déverrouiller</button>' : '') +
        '<button type="button" class="btn" data-x="sessions">📴 Déconnecter ses appareils (' + m.activeSessions + ')</button>' +
        (m.id !== me.id && m.role !== 'SUPER_ADMIN' ? '<button type="button" class="btn danger" data-x="archive">🗄️ Archiver ce membre</button>' : '') + '</div>';
    }, { after: function (x) {
      var f = x.el.querySelector('#am-form');
      if (f) f.addEventListener('submit', function (e) {
        e.preventDefault();
        FF.act('admin.memberUpdate', { id: m.id, displayName: x.el.querySelector('#am-name').value.trim(), familyId: x.el.querySelector('#am-fam').value }, { btn: f.querySelector('button'), ok: 'Membre mis à jour' }).then(function () { x.close(); loadAdmin(true); }).catch(function () { });
      });
      x.el.querySelectorAll('[data-x]').forEach(function (b) {
        b.addEventListener('click', function () {
          var k = b.dataset.x;
          if (k === 'reset') {
            var go = function (code) {
              FF.act('admin.resetCode', { id: m.id, confirmCode: code || undefined }, { btn: b }).then(function (r) { x.close(); showOneTimeCode(r.memberName, r.oneTimeCode); loadAdmin(true); }).catch(function () { });
            };
            FF.confirm('Réinitialiser l\'accès de ' + m.displayName + ' ? Ses appareils seront déconnectés.', 'Réinitialiser').then(function (y) {
              if (!y) return; if (m.role !== 'STANDARD') FF.askCode().then(function (c) { if (c) go(c); }); else go();
            });
          }
          if (k === 'unlock') FF.act('admin.unlock', { id: m.id }, { btn: b, ok: 'Compte déverrouillé' }).then(function () { x.close(); loadAdmin(true); }).catch(function () { });
          if (k === 'sessions') FF.act('admin.revokeSessions', { id: m.id }, { btn: b, ok: 'Appareils déconnectés' }).then(function () { x.close(); loadAdmin(true); }).catch(function () { });
          if (k === 'archive') FF.confirm('Archiver ' + m.displayName + ' ? Il/elle ne pourra plus se connecter (réactivation possible).', 'Archiver', true).then(function (y) {
            if (y) FF.act('admin.memberArchive', { id: m.id }, { ok: 'Membre archivé' }).then(function () { x.close(); loadAdmin(true); }).catch(function () { });
          });
        });
      });
    } });
  };
  H.adminRestore = function (el) { FF.act('admin.memberRestore', { id: el.dataset.id }, { btn: el, ok: 'Membre réactivé' }).then(function () { loadAdmin(true); }).catch(function () { }); };
  H.adminAddMember = function () {
    var fams = A.data.families.filter(function (f) { return f.status === 'ACTIVE'; });
    var m = FF.modal('Ajouter un membre', '<form id="add-m"><label class="field"><span>Pseudo</span><input type="text" id="nm-name" maxlength="24" required autofocus></label><label class="field"><span>Famille</span><select id="nm-fam">' + fams.map(function (f) { return '<option value="' + esc(f.id) + '">' + esc(f.name) + '</option>'; }).join('') + '</select></label><button class="btn primary block">Créer</button></form>');
    m.el.querySelector('#add-m').addEventListener('submit', function (e) {
      e.preventDefault();
      FF.act('admin.memberAdd', { displayName: m.el.querySelector('#nm-name').value.trim(), familyId: m.el.querySelector('#nm-fam').value }, { btn: m.el.querySelector('button.primary') }).then(function (r) {
        m.close(); showOneTimeCode(m.el.querySelector('#nm-name').value.trim(), r.oneTimeCode); loadAdmin(true);
      }).catch(function () { });
    });
  };
  function familyForm(f) {
    var m = FF.modal(f ? 'Modifier la famille' : 'Ajouter une famille', '<form id="fam-f"><label class="field"><span>Nom</span><input type="text" id="ff-name" maxlength="40" value="' + esc(f ? f.name : '') + '" required></label><div class="grid two"><label class="field"><span>Emoji</span><input type="text" id="ff-emoji" maxlength="8" value="' + esc(f ? f.emoji : '🏠') + '"></label><label class="field"><span>Couleur</span><input type="color" id="ff-color" value="' + esc(f ? f.color : '#ff6b35') + '" style="height:46px;width:80px;border:0;background:none"></label></div><button class="btn primary block">Enregistrer</button>' +
      (f ? '<button type="button" class="btn danger block" style="margin-top:8px" id="ff-arch">Archiver la famille (si vide)</button>' : '') + '</form>');
    m.el.querySelector('#fam-f').addEventListener('submit', function (e) {
      e.preventDefault();
      var p = { name: m.el.querySelector('#ff-name').value.trim(), emoji: m.el.querySelector('#ff-emoji').value.trim(), color: m.el.querySelector('#ff-color').value };
      if (f) p.id = f.id;
      FF.act(f ? 'admin.familyUpdate' : 'admin.familyAdd', p, { btn: m.el.querySelector('button.primary'), ok: 'Famille enregistrée' }).then(function () { m.close(); loadAdmin(true); }).catch(function () { });
    });
    var ar = m.el.querySelector('#ff-arch');
    if (ar) ar.addEventListener('click', function () { FF.act('admin.familyArchive', { id: f.id }, { btn: ar, ok: 'Famille archivée' }).then(function () { m.close(); loadAdmin(true); }).catch(function () { }); });
  }
  H.adminAddFamily = function () { familyForm(null); };
  H.adminFamily = function (el) { familyForm(A.data.families.find(function (f) { return f.id === el.dataset.id; })); };
  H.adminLog = function () {
    var filter = '';
    var m = FF.modal('Journal d\'administration', '<div class="chips" id="log-f">' + [['', 'Tout'], ['SECURITY', 'Sécurité'], ['LOGIN', 'Connexions'], ['EVENT', 'Événements'], ['POLL', 'Votes'], ['MEMBER', 'Membres'], ['ROLE', 'Rôles'], ['CODE', 'Codes'], ['MODERATION', 'Modération']].map(function (x) { return '<button type="button" class="chip" data-f="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div><div id="log-list"><p><span class="loading"></span></p></div>');
    function load() {
      FF.api('admin.log', { limit: 300, filter: filter }).then(function (r) {
        m.el.querySelector('#log-list').innerHTML = '<p class="small muted">Conservation : ' + r.retentionDays + ' jours</p>' + (r.entries.map(function (l) {
          return '<div class="list-line small"><span class="grow"><b>' + esc(l.action) + '</b> · ' + esc(l.summary) + '<br><span class="muted">' + esc(FF.member(l.memberId).displayName) + ' · ' + esc(FF.fmtDateTime(l.at)) + '</span></span></div>';
        }).join('') || '<p class="muted">Aucune entrée.</p>');
      }).catch(function (e) { FF.toast(e.message, 'bad'); });
    }
    m.el.querySelectorAll('#log-f [data-f]').forEach(function (b) { b.addEventListener('click', function () { filter = b.dataset.f; load(); }); });
    load();
  };

  /* ================= SUPER ADMIN ================= */
  var LABELS = { collectiveTheme: 'Thème collectif', whatsappGroupName: 'Nom du groupe WhatsApp', whatsappGroupLink: 'Lien du groupe WhatsApp', publicProfileList: 'Afficher la liste des profils à la connexion', photoMaxKB: 'Taille max. photo de profil (Ko)',
    sessionDays: 'Durée de session membre (jours)', adminSessionDays: 'Durée de session admin (jours)', maxFailedAttempts: 'Essais avant verrouillage (membre)', adminMaxFailedAttempts: 'Essais avant verrouillage (admin)',
    lockMinutes: 'Durée du verrouillage initial (min)', hashIterations: 'Itérations de hachage', logRetentionDays: 'Conservation du journal (jours)', notifRetentionDays: 'Conservation des notifications (jours)', backupKeep: 'Nombre de sauvegardes conservées' };
  function superBody() {
    if (!A.data || !A.settings) return '<p class="muted"><span class="loading"></span> Chargement…</p>';
    var roles = A.data.members.filter(function (m) { return m.status === 'ACTIVE'; }).map(function (m) {
      return '<div class="list-line">' + FF.avatar(m, 'sm') + '<span class="grow">' + esc(m.displayName) + '</span><select data-role="' + esc(m.id) + '" aria-label="Rôle de ' + esc(m.displayName) + '">' + ['STANDARD', 'ADMIN', 'SUPER_ADMIN'].map(function (r) { return '<option ' + (m.role === r ? 'selected' : '') + '>' + r + '</option>'; }).join('') + '</select></div>';
    }).join('');
    var sets = Object.keys(A.settings).map(function (k) {
      var s = A.settings[k], v = s.value, input;
      if (k === 'collectiveTheme') input = '<select data-set="' + k + '">' + D.themes.map(function (t) { return '<option value="' + t.id + '" ' + (v === t.id ? 'selected' : '') + '>' + esc(t.name) + '</option>'; }).join('') + '</select>';
      else if (s.type === 'bool') input = '<select data-set="' + k + '"><option value="true" ' + (v === 'true' ? 'selected' : '') + '>Oui</option><option value="false" ' + (v !== 'true' ? 'selected' : '') + '>Non</option></select>';
      else if (s.type === 'int') input = '<input type="number" data-set="' + k + '" value="' + esc(v) + '" min="' + s.min + '" max="' + s.max + '">';
      else input = '<input type="text" data-set="' + k + '" value="' + esc(v) + '">';
      return '<label class="field"><span>' + esc(LABELS[k] || k) + (s.stepUp ? ' 🔐' : '') + '</span>' + input + '</label>';
    }).join('');
    return '<h3>Rôles</h3><p class="small muted">Chaque changement de rôle est confirmé par ton code et déconnecte la personne concernée.</p>' + roles + '<hr class="sep">' +
      '<form id="set-form"><h3>Paramètres globaux</h3><p class="small muted">🔐 = confirmation par code requise.</p>' + sets + '<button class="btn primary block" id="set-save">Enregistrer les paramètres modifiés</button></form><hr class="sep">' +
      '<h3>Sauvegardes</h3><p class="small muted">Copies du Google Sheet dans un dossier privé de ton Google Drive. Sauvegarde automatique chaque nuit.</p><div class="grid two"><button type="button" class="btn" data-act="backupNow">💾 Sauvegarder maintenant</button><button type="button" class="btn" data-act="backupList">📂 Voir / restaurer</button></div><hr class="sep">' +
      '<h3>Journal</h3><button type="button" class="btn danger small" data-act="purgeLog">🧹 Purger le journal ancien</button>';
  }
  document.addEventListener('change', function (e) {
    var id = e.target.dataset && e.target.dataset.role; if (!id) return;
    var sel = e.target, m = member(id), role = sel.value;
    FF.askCode('Changer le rôle de ' + m.displayName + ' en ' + role + '.').then(function (code) {
      if (!code) { sel.value = m.role; return; }
      FF.act('super.setRole', { id: id, role: role, confirmCode: code }, { ok: 'Rôle mis à jour' }).then(function () { loadAdmin(true); }).catch(function () { sel.value = m.role; });
    });
  });
  document.addEventListener('submit', function (e) {
    if (e.target.id !== 'set-form') return;
    e.preventDefault();
    var values = {}, step = false;
    FF.$$('[data-set]').forEach(function (i) { var k = i.dataset.set; if (String(A.settings[k].value) !== String(i.value)) { values[k] = i.value; if (A.settings[k].stepUp) step = true; } });
    if (!Object.keys(values).length) return FF.toast('Aucun changement', 'warn');
    var go = function (code) { FF.act('admin.settingsUpdate', { values: values, confirmCode: code }, { btn: FF.$('#set-save'), ok: 'Paramètres enregistrés' }).then(function () { loadAdmin(true); }).catch(function () { }); };
    if (step) FF.askCode().then(function (c) { if (c) go(c); }); else go();
  });
  H.backupNow = function (el) {
    el.classList.add('busy');
    FF.api('super.backupCreate').then(function (r) { FF.toast('Sauvegarde créée : ' + r.backup.name, 'ok'); }, function (e) { FF.toast(e.message, 'bad'); }).finally(function () { el.classList.remove('busy'); });
  };
  H.backupList = function () {
    var m = FF.modal('Sauvegardes', '<div id="bk-list"><p><span class="loading"></span></p></div>');
    FF.api('super.backupList').then(function (r) {
      m.el.querySelector('#bk-list').innerHTML = '<p class="small muted">La restauration crée d\'abord une sauvegarde de sécurité, puis remplace toutes les données. Tous les membres devront se reconnecter.</p>' +
        (r.backups.map(function (b) { return '<div class="list-line"><span class="grow small"><b>' + esc(b.name) + '</b><br><span class="muted">' + esc(FF.fmtDateTime(b.createdAt)) + '</span></span><button type="button" class="btn small danger" data-bk="' + esc(b.id) + '">Restaurer</button></div>'; }).join('') || '<p class="muted">Aucune sauvegarde.</p>');
      m.el.querySelectorAll('[data-bk]').forEach(function (b) {
        b.addEventListener('click', function () {
          FF.confirm('Restaurer cette sauvegarde ? Les données actuelles seront remplacées (une sauvegarde de sécurité est créée avant).', 'Restaurer', true).then(function (y) {
            if (!y) return;
            FF.askCode('Restauration des données.').then(function (code) {
              if (!code) return;
              b.classList.add('busy');
              FF.api('super.backupRestore', { id: b.dataset.bk, confirmCode: code }).then(function (res) { FF.toast('Restauré : ' + res.restored + '. Reconnecte-toi.', 'ok'); FF.logoutLocal(); }, function (e) { FF.toast(e.message, 'bad'); b.classList.remove('busy'); });
            });
          });
        });
      });
    }).catch(function (e) { FF.toast(e.message, 'bad'); });
  };
  H.purgeLog = function () {
    FF.prompt('Purger le journal', 'Supprimer les entrées de plus de (jours)', { type: 'number', value: '180', required: true }).then(function (d) {
      if (!d) return;
      FF.askCode('Purge du journal.').then(function (code) { if (code) FF.act('super.purgeLog', { olderThanDays: +d, confirmCode: code }).then(function (r) { FF.toast(r.purged + ' entrée(s) supprimée(s)', 'ok'); }).catch(function () { }); });
    });
  };
})();
