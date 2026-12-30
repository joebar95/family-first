/* FAMILY FIRST — Événements : liste, calendrier, disponibilités, meilleures dates, fiche, assistant de création. */
(function () {
  'use strict';
  var FF = window.FF, S = FF.state, esc = FF.esc, V = FF.views, H = FF.handlers, D = FF.data;
  var ACTIVE = ['PROPOSE', 'EN_VOTE', 'EN_PREPARATION', 'CONFIRME'];

  function sub() { return S.sub.events = S.sub.events || { tab: 'list', filter: 'UPCOMING', calMode: 'month', calScope: 'all', cursor: FF.today() }; }

  V.events = function () {
    var s = sub();
    var tabs = [['list', 'Liste'], ['cal', 'Calendrier'], ['avail', 'Dispos'], ['best', 'Meilleures dates']].map(function (t) {
      return '<button type="button" role="tab" aria-selected="' + (s.tab === t[0]) + '" data-act="evTab" data-tab="' + t[0] + '">' + t[1] + '</button>';
    }).join('');
    var body = s.tab === 'cal' ? calendarView(s) : s.tab === 'avail' ? availabilityView() : s.tab === 'best' ? bestView(s) : listView(s);
    return '<h1 style="margin-top:16px">📅 Événements</h1><div class="tabs" role="tablist">' + tabs + '</div>' + body +
      '<button type="button" class="fab" data-act="newEvent" aria-label="Proposer une sortie">＋</button>';
  };
  H.evTab = function (el) { sub().tab = el.dataset.tab; S.dirty = false; FF.render(); };

  /* ---------- Liste ---------- */
  function listView(s) {
    var today = FF.today(), evs = S.snap.events.slice();
    var filters = [['UPCOMING', 'À venir'], ['EN_VOTE', 'En vote'], ['EN_PREPARATION', 'Préparation'], ['CONFIRME', 'Confirmés'], ['TERMINE', 'Terminés'], ['ANNULE', 'Annulés']];
    var f = s.filter || 'UPCOMING';
    evs = evs.filter(function (e) {
      if (f === 'UPCOMING') return ACTIVE.indexOf(e.status) >= 0 && (!e.date || e.date >= today);
      return e.status === f;
    }).sort(function (a, b) {
      var ka = a.date || '9999', kb = b.date || '9999';
      return (f === 'TERMINE' || f === 'ANNULE') ? kb.localeCompare(ka) : ka.localeCompare(kb);
    });
    return '<div class="chips" role="group" aria-label="Filtrer">' + filters.map(function (x) {
      return '<button type="button" class="chip" aria-pressed="' + (f === x[0]) + '" data-act="evFilter" data-f="' + x[0] + '">' + x[1] + '</button>';
    }).join('') + '</div>' + (evs.length ? evs.map(FF.evCardHTML).join('') : '<div class="empty"><span class="big">🦗</span>Aucun événement ici.<br><button type="button" class="btn primary" style="margin-top:12px" data-act="newEvent">Proposer une sortie</button></div>');
  }
  H.evFilter = function (el) { sub().filter = el.dataset.f; FF.render(); };

  /* ---------- Calendrier ---------- */
  function availOn(date, slot, ids) {
    var r = { AVAILABLE: 0, MAYBE: 0, UNAVAILABLE: 0, NONE: 0 }, by = {};
    S.snap.availability.forEach(function (a) { if (a.date === date && a.slot === slot) by[a.memberId] = a.status; });
    ids.forEach(function (id) { r[by[id] || 'NONE']++; });
    r.by = by; return r;
  }
  function scopeIds(scope) {
    var me = FF.me();
    return S.snap.members.filter(function (m) { return scope === 'family' ? m.familyId === me.familyId : true; }).map(function (m) { return m.id; });
  }
  function eventsOn(date) {
    return S.snap.events.filter(function (e) { return e.date === date || (e.status === 'EN_VOTE' && (e.proposedDates || []).indexOf(date) >= 0); });
  }
  function calendarView(s) {
    var cur = FF.parseYmd(s.cursor), ids = scopeIds(s.calScope);
    var head = '<div class="card tight"><div class="cal-head"><button type="button" class="icon-btn" data-act="calNav" data-d="-1" aria-label="Précédent">‹</button><b id="cal-title">' +
      (s.calMode === 'month' ? FF.MONL[cur.getMonth()] + ' ' + cur.getFullYear() : 'Semaine du ' + FF.fmtDate(FF.ymd(weekStart(cur)))) +
      '</b><button type="button" class="icon-btn" data-act="calNav" data-d="1" aria-label="Suivant">›</button></div>' +
      '<div class="row" style="margin-top:8px"><div class="chips"><button type="button" class="chip" aria-pressed="' + (s.calMode === 'month') + '" data-act="calMode" data-m="month">Mois</button><button type="button" class="chip" aria-pressed="' + (s.calMode === 'week') + '" data-act="calMode" data-m="week">Semaine</button></div>' +
      '<div class="chips"><button type="button" class="chip" aria-pressed="' + (s.calScope === 'all') + '" data-act="calScope" data-s="all">Collectif</button><button type="button" class="chip" aria-pressed="' + (s.calScope === 'family') + '" data-act="calScope" data-s="family">Ma famille</button></div>' +
      '<button type="button" class="btn small ghost" data-act="calToday">Aujourd\'hui</button></div></div>';
    var body = s.calMode === 'month' ? monthGrid(cur, ids) : weekList(cur, ids, s.calScope);
    return head + body + '<div class="legend"><span>● événement</span><span>○ date proposée</span><span class="av">✓n = disponibles (journée)</span></div>';
  }
  function weekStart(d) { var x = new Date(d); var k = (x.getDay() + 6) % 7; return FF.addDays(x, -k); }
  function monthGrid(cur, ids) {
    var first = new Date(cur.getFullYear(), cur.getMonth(), 1), start = weekStart(first), today = FF.today(), html = '';
    ['L', 'M', 'M', 'J', 'V', 'S', 'D'].forEach(function (d) { html += '<div class="dow" aria-hidden="true">' + d + '</div>'; });
    for (var i = 0; i < 42; i++) {
      var d = FF.addDays(start, i), ymd = FF.ymd(d), evs = eventsOn(ymd), av = availOn(ymd, 'DAY', ids);
      html += '<button type="button" class="day ' + (d.getMonth() !== cur.getMonth() ? 'out ' : '') + (ymd === today ? 'today' : '') + '" data-act="calDay" data-d="' + ymd + '" aria-label="' + esc(FF.fmtDate(ymd, true)) + ', ' + evs.length + ' événement(s)">' +
        '<span class="n">' + d.getDate() + '</span><span class="dots">' + evs.slice(0, 4).map(function (e) { return '<i class="dot ' + (e.date === ymd ? e.status : 'prop') + '"></i>'; }).join('') + '</span>' +
        (av.AVAILABLE ? '<span class="av">✓' + av.AVAILABLE + '</span>' : '') + '</button>';
      if (i === 34 && FF.addDays(start, 35).getMonth() !== cur.getMonth()) break;
    }
    return '<div class="card tight"><div class="cal">' + html + '</div></div>';
  }
  function weekList(cur, ids, scope) {
    var start = weekStart(cur), today = FF.today(), html = '';
    for (var i = 0; i < 7; i++) {
      var ymd = FF.ymd(FF.addDays(start, i)), evs = eventsOn(ymd), day = availOn(ymd, 'DAY', ids), eve = availOn(ymd, 'EVENING', ids);
      html += '<div class="week-day card tight ' + (ymd === today ? 'today' : '') + '"><div class="row between"><b>' + esc(FF.fmtDate(ymd, true)) + '</b><button type="button" class="btn small ghost" data-act="calDay" data-d="' + ymd + '">Détail</button></div>' +
        (evs.length ? evs.map(FF.evCardHTML).join('') : '') +
        (scope === 'family' ? familyRow(ymd, ids) :
          '<div class="row small"><span>☀️ Journée :</span>' + availSummary(day) + '</div><div class="row small"><span>🌙 Soirée :</span>' + availSummary(eve) + '</div>') + '</div>';
    }
    return html;
  }
  function availSummary(a) {
    return '<span class="av-pill AVAILABLE">🟢 ' + a.AVAILABLE + '</span><span class="av-pill MAYBE">🟠 ' + a.MAYBE + '</span><span class="av-pill UNAVAILABLE">🔴 ' + a.UNAVAILABLE + '</span><span class="av-pill NONE">⚪ ' + a.NONE + '</span>';
  }
  function familyRow(ymd, ids) {
    var day = availOn(ymd, 'DAY', ids).by, eve = availOn(ymd, 'EVENING', ids).by;
    return ids.map(function (id) {
      var m = FF.member(id), d = day[id] || 'NONE', e = eve[id] || 'NONE';
      return '<div class="list-line">' + FF.avatar(m, 'sm') + '<span class="grow">' + esc(m.displayName) + '</span><span class="av-pill ' + d + '" title="Journée">☀️ ' + D.availability[d].emoji + '</span><span class="av-pill ' + e + '" title="Soirée">🌙 ' + D.availability[e].emoji + '</span></div>';
    }).join('');
  }
  H.calNav = function (el) {
    var s = sub(), d = FF.parseYmd(s.cursor), k = +el.dataset.d;
    if (s.calMode === 'month') d = new Date(d.getFullYear(), d.getMonth() + k, 1); else d = FF.addDays(d, 7 * k);
    s.cursor = FF.ymd(d); FF.render();
  };
  H.calMode = function (el) { sub().calMode = el.dataset.m; FF.render(); };
  H.calScope = function (el) { sub().calScope = el.dataset.s; FF.render(); };
  H.calToday = function () { sub().cursor = FF.today(); FF.render(); };
  H.calDay = function (el) {
    var ymd = el.dataset.d;
    FF.modal(FF.fmtDate(ymd, true), function () {
      var evs = eventsOn(ymd), ids = scopeIds('all');
      var fams = S.snap.families.map(function (f) {
        var mids = S.snap.members.filter(function (m) { return m.familyId === f.id; }).map(function (m) { return m.id; });
        return '<details class="box"><summary>' + esc(f.emoji + ' ' + f.name) + '</summary>' + familyRow(ymd, mids) + '</details>';
      }).join('');
      return (evs.length ? evs.map(FF.evCardHTML).join('') : '<p class="muted">Aucun événement ce jour-là.</p>') +
        '<h3>Disponibilités</h3><div class="row small">☀️ ' + availSummary(availOn(ymd, 'DAY', ids)) + '</div><div class="row small" style="margin-top:6px">🌙 ' + availSummary(availOn(ymd, 'EVENING', ids)) + '</div>' + fams +
        '<div class="grid two" style="margin-top:12px"><button type="button" class="btn" data-act="openAvailability" data-date="' + ymd + '">📆 Mes dispos</button><button type="button" class="btn primary" data-act="newEvent" data-date="' + ymd + '">➕ Proposer</button></div>';
    }, { live: true });
  };

  /* ---------- Disponibilités ---------- */
  function availabilityView() {
    var ids = FF.canActFor(), today = FF.today(), lim = FF.ymd(FF.addDays(new Date(), 60));
    var mine = S.snap.availability.filter(function (a) { return ids.indexOf(a.memberId) >= 0 && a.date >= today && a.date <= lim; })
      .sort(function (a, b) { return (a.date + a.slot).localeCompare(b.date + b.slot); });
    return '<div class="card"><h3>📆 Indiquer des disponibilités</h3><p class="small muted">Pour toi' + (ids.length > 1 ? ' ou les membres de ta famille dont tu as la délégation' : '') + '. Une date non renseignée n\'est jamais comptée comme disponible.</p>' +
      '<button type="button" class="btn primary block" data-act="openAvailability">Saisir mes disponibilités</button></div>' +
      '<div class="card"><h3>🗓️ Déjà renseigné (60 prochains jours)</h3>' + (mine.length ? mine.map(function (a) {
        var m = FF.member(a.memberId);
        return '<div class="list-line">' + FF.avatar(m, 'sm') + '<span class="grow"><b>' + esc(FF.fmtDate(a.date)) + '</b> · ' + (a.slot === 'DAY' ? '☀️ journée' : '🌙 soirée') + (ids.length > 1 ? ' · ' + esc(m.displayName) : '') + '</span><span class="av-pill ' + a.status + '">' + D.availability[a.status].emoji + ' ' + D.availability[a.status].label + '</span>' +
          '<button type="button" class="btn small ghost" data-act="availClear" data-m="' + esc(a.memberId) + '" data-d="' + a.date + '" data-s="' + a.slot + '" aria-label="Effacer">✕</button></div>';
      }).join('') : '<p class="muted">Rien pour l\'instant.</p>') + '</div>';
  }
  H.availClear = function (el) {
    FF.act('availability.set', { entries: [{ memberId: el.dataset.m, date: el.dataset.d, slot: el.dataset.s, status: 'NONE' }] }, { btn: el, ok: 'Effacé' });
  };
  H.openAvailability = function (el) {
    var ids = FF.canActFor(), date = (el && el.dataset && el.dataset.date) || FF.today();
    var m = FF.modal('Mes disponibilités', function () {
      return '<form id="av-form"><fieldset class="card tight" style="border:1px solid var(--border)"><legend class="small"><b>Pour qui ?</b></legend>' + ids.map(function (id) {
        var mm = FF.member(id);
        return '<label class="check"><input type="checkbox" name="who" value="' + esc(id) + '" ' + (id === S.memberId ? 'checked' : '') + '>' + FF.avatar(mm, 'sm') + esc(mm.displayName) + '</label>';
      }).join('') + '</fieldset>' +
        '<label class="field"><span>Type</span><select id="av-mode"><option value="DAY">Une journée</option><option value="EVENING">Une soirée</option><option value="WEEKEND">Un week-end (sam. + dim.)</option><option value="PERIOD">Une période (journées)</option></select></label>' +
        '<label class="field"><span id="av-date-lbl">Date</span><input type="date" id="av-date" value="' + date + '" min="' + FF.today() + '" required></label>' +
        '<label class="field hidden" id="av-end-wrap"><span>Jusqu\'au (inclus)</span><input type="date" id="av-end" value="' + date + '"></label>' +
        '<p class="small"><b>Statut</b></p><div class="grid two">' +
        '<button type="button" class="btn" data-av="AVAILABLE">🟢 Disponible</button><button type="button" class="btn" data-av="MAYBE">🟠 Peut-être</button>' +
        '<button type="button" class="btn" data-av="UNAVAILABLE">🔴 Indisponible</button><button type="button" class="btn ghost" data-av="NONE">⚪ Effacer</button></div></form>';
    }, { after: function (mm) {
      var mode = mm.el.querySelector('#av-mode');
      mode.addEventListener('change', function () { mm.el.querySelector('#av-end-wrap').classList.toggle('hidden', mode.value !== 'PERIOD'); mm.el.querySelector('#av-date-lbl').textContent = mode.value === 'WEEKEND' ? 'Un jour du week-end' : mode.value === 'PERIOD' ? 'Du' : 'Date'; });
      mm.el.querySelectorAll('[data-av]').forEach(function (b) {
        b.addEventListener('click', function () {
          var who = Array.prototype.map.call(mm.el.querySelectorAll('input[name=who]:checked'), function (x) { return x.value; });
          if (!who.length) return FF.toast('Choisis au moins une personne', 'warn');
          var d0 = mm.el.querySelector('#av-date').value, d1 = mm.el.querySelector('#av-end').value, mv = mode.value, dates = [], slot = mv === 'EVENING' ? 'EVENING' : 'DAY';
          if (!d0) return FF.toast('Choisis une date', 'warn');
          if (mv === 'WEEKEND') { var d = FF.parseYmd(d0), k = d.getDay(), sat = FF.addDays(d, k === 0 ? -1 : 6 - k); dates = [FF.ymd(sat), FF.ymd(FF.addDays(sat, 1))]; }
          else if (mv === 'PERIOD') {
            if (!d1 || d1 < d0) return FF.toast('Date de fin invalide', 'warn');
            for (var x = FF.parseYmd(d0); FF.ymd(x) <= d1; x = FF.addDays(x, 1)) { dates.push(FF.ymd(x)); if (dates.length > 92) return FF.toast('Période limitée à 3 mois', 'warn'); }
          } else dates = [d0];
          var entries = [];
          who.forEach(function (id) { dates.forEach(function (dd) { entries.push({ memberId: id, date: dd, slot: slot, status: b.dataset.av }); }); });
          FF.act('availability.set', { entries: entries }, { btn: b, ok: entries.length + ' disponibilité(s) enregistrée(s) ✔️' }).then(function () { mm.close(); }).catch(function () { });
        });
      });
    } });
  };

  /* ---------- Meilleures dates ---------- */
  function bestView(s) {
    var b = s.best || (s.best = { days: 30, slot: 'DAY', scope: 'all', weekends: false });
    var scopes = '<option value="all">Toute la tribu</option>' + S.snap.families.map(function (f) { return '<option value="' + esc(f.id) + '" ' + (b.scope === f.id ? 'selected' : '') + '>Famille ' + esc(f.name) + '</option>'; }).join('');
    var ids = b.scope === 'all' ? scopeIds('all') : S.snap.members.filter(function (m) { return m.familyId === b.scope; }).map(function (m) { return m.id; });
    var res = [];
    for (var i = 1; i <= b.days; i++) {
      var d = FF.addDays(new Date(), i), k = d.getDay();
      if (b.weekends && k !== 0 && k !== 6) continue;
      var ymd = FF.ymd(d), a = availOn(ymd, b.slot, ids);
      res.push({ d: ymd, a: a });
    }
    res = res.filter(function (r) { return r.a.AVAILABLE + r.a.MAYBE > 0; }).sort(function (x, y) {
      return (y.a.AVAILABLE - x.a.AVAILABLE) || (y.a.MAYBE - x.a.MAYBE) || (x.a.UNAVAILABLE - y.a.UNAVAILABLE) || x.d.localeCompare(y.d);
    }).slice(0, 10);
    return '<div class="card" data-form><h3>🔎 Trouver la meilleure date</h3><div class="grid two">' +
      '<label class="field"><span>Période</span><select data-best="days"><option value="30">30 jours</option><option value="60" ' + (b.days === 60 ? 'selected' : '') + '>60 jours</option><option value="90" ' + (b.days === 90 ? 'selected' : '') + '>90 jours</option></select></label>' +
      '<label class="field"><span>Créneau</span><select data-best="slot"><option value="DAY">☀️ Journée</option><option value="EVENING" ' + (b.slot === 'EVENING' ? 'selected' : '') + '>🌙 Soirée</option></select></label></div>' +
      '<label class="field"><span>Qui ?</span><select data-best="scope">' + scopes + '</select></label>' +
      '<label class="check"><input type="checkbox" data-best="weekends" ' + (b.weekends ? 'checked' : '') + '> Week-ends uniquement</label></div>' +
      '<div class="card"><h3>🏆 Top des dates (' + ids.length + ' personnes)</h3>' + (res.length ? res.map(function (r, i) {
        return '<div class="list-line"><b>' + (i + 1) + '.</b><span class="grow"><b>' + esc(FF.fmtDate(r.d, true)) + '</b> : ' + r.a.AVAILABLE + ' disponible' + (r.a.AVAILABLE > 1 ? 's' : '') + ', ' + r.a.MAYBE + ' peut-être, ' + r.a.UNAVAILABLE + ' indisponible' + (r.a.UNAVAILABLE > 1 ? 's' : '') +
          '<br><span class="small muted">' + r.a.NONE + ' sans réponse</span></span><button type="button" class="btn small primary" data-act="newEvent" data-date="' + r.d + '">Proposer</button></div>';
      }).join('') : '<p class="muted">Pas encore assez de disponibilités renseignées sur cette période. Invite la tribu à remplir ses dispos ! 😉</p>') + '</div>';
  }
  document.addEventListener('change', function (e) {
    var k = e.target.dataset && e.target.dataset.best; if (!k) return;
    var b = sub().best; b[k] = k === 'weekends' ? e.target.checked : k === 'days' ? +e.target.value : e.target.value;
    S.dirty = false; FF.render();
  });

  /* ---------- Fiche événement ---------- */
  H.openEvent = function (el) {
    var id = el.dataset.id;
    FF.modal('Événement', function () { return eventDetail(FF.event(id)); }, { live: true });
  };
  function canManage(e) { return e.organizerId === S.memberId || S.snap.perms.isAdmin; }
  function eventDetail(e) {
    if (!e) return '<p>Cet événement n\'existe plus.</p>';
    var cat = FF.catOf(e), open = ACTIVE.indexOf(e.status) >= 0, mine = e.participants.find(function (p) { return p.memberId === S.memberId; });
    var groups = { PRESENT: [], MAYBE: [], ABSENT: [], NONE: [] };
    e.participants.forEach(function (p) { groups[p.status].push(p.memberId); });
    var maps = e.mapsUrl || (e.address ? 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(e.address) : '');
    var myFamily = FF.canActFor().filter(function (id) { return e.participants.some(function (p) { return p.memberId === id; }); });
    var h = '<div class="hero" style="cursor:default"><span class="emoji-bg" aria-hidden="true">' + cat.emoji + '</span><div class="kicker">' + esc(cat.label) + '</div><h2>' + esc(e.title) + '</h2>' +
      '<div class="meta"><span>📅 ' + esc(e.date ? FF.fmtDate(e.date, true) : (e.dateMode === 'MULTI' ? 'Date en cours de vote' : 'Date à définir')) + '</span>' +
      (e.startTime ? '<span>🕒 ' + esc(e.startTime) + (e.endTime ? ' – ' + esc(e.endTime) : '') + '</span>' : '') + '</div>' +
      (open && e.date ? '<div class="countdown" data-countdown="' + FF.eventStart(e).toISOString() + '">' + FF.countdownHTML(FF.eventStart(e)) + '</div>' : '') +
      '<div class="row">' + FF.statusPill(e.status) + '<span class="pill">Organisé par ' + esc(FF.member(e.organizerId).displayName) + '</span></div></div>';
    if (e.status === 'ANNULE' && e.cancelReason) h += '<div class="banner bad">🚫 Annulé : ' + esc(e.cancelReason) + '</div>';
    if (e.description) h += '<div class="card tight"><p style="white-space:pre-wrap;margin:0">' + esc(e.description) + '</p></div>';
    h += '<div class="card tight stack">' +
      (e.address ? '<div>📍 ' + esc(e.address) + '</div>' : '') +
      (maps ? '<a class="btn small" href="' + esc(maps) + '" target="_blank" rel="noopener">🗺️ Ouvrir dans Google Maps</a>' : '') +
      ((e.budgetTotal || e.budgetPerPerson) ? '<div>💶 Budget : ' + (e.budgetTotal ? esc(e.budgetTotal) + ' € au total' : '') + (e.budgetTotal && e.budgetPerPerson ? ' · ' : '') + (e.budgetPerPerson ? '~' + esc(e.budgetPerPerson) + ' € / pers.' : '') + '</div>' : '') +
      (e.responseDeadline ? '<div>⏳ Réponse attendue avant le ' + esc(FF.fmtDate(e.responseDeadline, true)) + '</div>' : '') +
      (e.pollId ? '<button type="button" class="btn small accent" data-act="goPoll" data-id="' + esc(e.pollId) + '">🗳️ Voir le vote des dates</button>' : '') + '</div>';
    if (open && mine) {
      h += '<div class="card tight"><h3>Ma réponse</h3><div class="grid" style="grid-template-columns:repeat(3,1fr)">' + ['PRESENT', 'MAYBE', 'ABSENT'].map(function (st) {
        return '<button type="button" class="btn ' + (mine.status === st ? 'primary' : '') + '" aria-pressed="' + (mine.status === st) + '" data-act="respond" data-e="' + esc(e.id) + '" data-st="' + st + '" data-rev="' + mine.rev + '">' + D.participation[st].emoji + ' ' + D.participation[st].label + '</button>';
      }).join('') + '</div>' + (myFamily.length > 1 ? '<button type="button" class="btn block" style="margin-top:10px" data-act="familyRespond" data-e="' + esc(e.id) + '">👨‍👩‍👧‍👦 Répondre pour ma famille</button>' : '') + '</div>';
    } else if (open && myFamily.length) {
      h += '<button type="button" class="btn block" data-act="familyRespond" data-e="' + esc(e.id) + '">👨‍👩‍👧‍👦 Répondre pour ma famille</button>';
    }
    h += '<div class="card tight"><h3>👥 Participants (' + e.participants.length + ')</h3>' + ['PRESENT', 'MAYBE', 'ABSENT', 'NONE'].map(function (st) {
      if (!groups[st].length) return '';
      return '<p class="small"><b>' + D.participation[st].emoji + ' ' + (st === 'NONE' ? 'En attente' : D.participation[st].label + (st === 'MAYBE' ? '' : 's')) + ' (' + groups[st].length + ')</b></p><div class="avatars">' + groups[st].map(FF.who).join('') + '</div>';
    }).join('') + (open && groups.NONE.length ? '<button type="button" class="btn small wa" style="margin-top:10px" data-act="remind" data-e="' + esc(e.id) + '">⏰ Relancer les retardataires</button>' : '') + '</div>';
    /* Checklist */
    h += '<div class="card tight"><h3>✅ Checklist</h3>' + (e.tasks.length ? e.tasks.map(function (t) {
      return '<div class="list-line"><input type="checkbox" ' + (t.done ? 'checked' : '') + ' ' + (open ? '' : 'disabled') + ' data-act="taskToggle" data-id="' + esc(t.id) + '" aria-label="' + esc(t.label) + '"><span class="grow ' + (t.done ? 'done-text' : '') + '">' + esc(t.label) + (t.done && t.doneBy ? ' <span class="small muted">· ' + esc(FF.member(t.doneBy).displayName) + '</span>' : '') + '</span>' +
        (open && (t.createdBy === S.memberId || canManage(e)) ? '<button type="button" class="btn small ghost" data-act="taskDel" data-id="' + esc(t.id) + '" aria-label="Supprimer">🗑️</button>' : '') + '</div>';
    }).join('') : '<p class="muted small">Rien pour l\'instant.</p>') +
      (open ? '<form class="row" data-form="task" data-e="' + esc(e.id) + '"><input type="text" maxlength="120" placeholder="Ajouter une tâche…" aria-label="Nouvelle tâche" style="flex:1"><button class="btn small primary">Ajouter</button></form>' : '') + '</div>';
    /* Contributions */
    h += '<div class="card tight"><h3>🧺 Qui apporte quoi ?</h3>' + (e.contributions.length ? e.contributions.map(function (c) {
      return '<div class="list-line"><input type="checkbox" ' + (c.done ? 'checked' : '') + ' ' + (open ? '' : 'disabled') + ' data-act="contribToggle" data-id="' + esc(c.id) + '" aria-label="Fait"><span class="grow ' + (c.done ? 'done-text' : '') + '"><b>' + esc(FF.member(c.memberId).displayName) + '</b> : ' + esc(c.label) + '</span>' +
        (open && (c.createdBy === S.memberId || canManage(e)) ? '<button type="button" class="btn small ghost" data-act="contribDel" data-id="' + esc(c.id) + '" aria-label="Supprimer">🗑️</button>' : '') + '</div>';
    }).join('') : '<p class="muted small">Personne n\'a encore rien prévu.</p>') +
      (open ? '<form class="grid" data-form="contrib" data-e="' + esc(e.id) + '"><select aria-label="Qui">' + e.participants.map(function (p) { var m = FF.member(p.memberId); return '<option value="' + esc(m.id) + '" ' + (m.id === S.memberId ? 'selected' : '') + '>' + esc(m.displayName) + '</option>'; }).join('') +
        '</select><div class="row"><input type="text" maxlength="120" placeholder="ex : boissons, dessert…" aria-label="Contribution" style="flex:1"><button class="btn small primary">Ajouter</button></div></form>' : '') + '</div>';
    /* Souvenir */
    if (e.status === 'TERMINE') h += '<div class="card tight"><h3>💭 Souvenir</h3><p style="white-space:pre-wrap">' + (e.memory ? esc(e.memory) : '<span class="muted">Pas encore de souvenir écrit.</span>') + '</p>' + (canManage(e) ? '<button type="button" class="btn small" data-act="editMemory" data-e="' + esc(e.id) + '">✍️ Écrire le souvenir</button>' : '') + '</div>';
    /* Commentaires */
    h += '<div class="card tight"><h3>💬 Commentaires</h3>' + (e.comments.length ? e.comments.map(function (c) {
      return '<div class="list-line">' + FF.avatar(FF.member(c.memberId), 'sm') + '<span class="grow"><b>' + esc(FF.member(c.memberId).displayName) + '</b> <span class="small muted">' + esc(FF.ago(c.createdAt)) + '</span><br>' + esc(c.text) + '</span>' +
        ((c.memberId === S.memberId || S.snap.perms.isAdmin) ? '<button type="button" class="btn small ghost" data-act="commentDel" data-id="' + esc(c.id) + '" aria-label="Supprimer">🗑️</button>' : '') + '</div>';
    }).join('') : '<p class="muted small">Sois le premier à commenter !</p>') +
      '<form class="row" data-form="comment" data-e="' + esc(e.id) + '"><input type="text" maxlength="500" placeholder="Un commentaire…" aria-label="Commentaire" style="flex:1"><button class="btn small primary">Envoyer</button></form></div>';
    /* Historique */
    if (e.history.length) h += '<details class="box"><summary>🕓 Historique des modifications</summary>' + e.history.slice().reverse().map(function (x) {
      return '<div class="list-line small"><span class="grow"><b>' + esc(x.field) + '</b>' + (x.oldValue ? ' : ' + esc(x.oldValue) + ' → ' : ' : ') + esc(x.newValue) + '<br><span class="muted">' + esc(FF.member(x.by).displayName) + ' · ' + esc(FF.fmtDateTime(x.at)) + '</span></span></div>';
    }).join('') + '</details>';
    /* Actions */
    h += '<div class="grid" style="margin-top:12px"><button type="button" class="btn wa" data-act="announce" data-id="' + esc(e.id) + '">💬 Partager dans ' + esc(FF.groupName()) + '</button>';
    if (canManage(e) && open) {
      var next = { PROPOSE: ['EN_PREPARATION', 'CONFIRME'], EN_VOTE: ['EN_PREPARATION', 'CONFIRME'], EN_PREPARATION: ['CONFIRME'], CONFIRME: ['TERMINE'] }[e.status] || [];
      h += next.map(function (st) { return '<button type="button" class="btn ' + (st === 'CONFIRME' ? 'primary' : '') + '" data-act="setStatus" data-e="' + esc(e.id) + '" data-st="' + st + '">→ Passer en « ' + D.statuses[st] + ' »</button>'; }).join('') +
        '<button type="button" class="btn" data-act="editEvent" data-e="' + esc(e.id) + '">✏️ Modifier</button><button type="button" class="btn danger" data-act="cancelEvent" data-e="' + esc(e.id) + '">🚫 Annuler l\'événement</button>';
      if (e.organizerId !== S.memberId) h += '<p class="small muted center">Tu agis en tant qu\'administrateur (modération).</p>';
    }
    return h + '</div>';
  }
  H.goPoll = function (el) { FF.closeTopModal(); FF.go('votes', { focus: el.dataset.id }); };
  H.respond = function (el) {
    FF.act('event.respond', { eventId: el.dataset.e, responses: [{ memberId: S.memberId, status: el.dataset.st, rev: +el.dataset.rev }] }, { btn: el, ok: 'Réponse enregistrée ' + D.participation[el.dataset.st].emoji });
  };
  H.familyRespond = function (el) {
    var e = FF.event(el.dataset.e); if (!e) return;
    var ids = FF.canActFor().filter(function (id) { return e.participants.some(function (p) { return p.memberId === id; }); });
    var m = FF.modal('Répondre pour ma famille', function () {
      return '<p class="small muted">' + esc(e.title) + '</p>' + ids.map(function (id) {
        var p = e.participants.find(function (x) { return x.memberId === id; }), mm = FF.member(id);
        return '<div class="card tight"><div class="row">' + FF.avatar(mm) + '<b>' + esc(mm.displayName) + '</b></div><div class="chips" style="margin-top:8px" role="radiogroup">' + ['PRESENT', 'MAYBE', 'ABSENT', 'NONE'].map(function (st) {
          return '<label class="chip"><input type="radio" name="r_' + esc(id) + '" value="' + st + '" data-rev="' + p.rev + '" ' + (p.status === st ? 'checked' : '') + '> ' + D.participation[st].emoji + ' ' + D.participation[st].label + '</label>';
        }).join('') + '</div></div>';
      }).join('') + '<button type="button" class="btn primary block" id="fam-save">Enregistrer les ' + ids.length + ' réponses</button>';
    }, { after: function (mm) {
      mm.el.querySelector('#fam-save').addEventListener('click', function (ev) {
        var responses = ids.map(function (id) { var r = mm.el.querySelector('input[name="r_' + id + '"]:checked'); return { memberId: id, status: r.value, rev: +r.dataset.rev }; });
        FF.act('event.respond', { eventId: e.id, responses: responses }, { btn: ev.currentTarget, ok: 'Réponses de la famille enregistrées ✔️' }).then(function () { mm.close(); }).catch(function () { });
      });
    } });
  };
  H.remind = function (el) {
    var e = FF.event(el.dataset.e); if (!e) return;
    var names = e.participants.filter(function (p) { return p.status === 'NONE'; }).map(function (p) { return FF.member(p.memberId).displayName; });
    FF.share('Relancer les retardataires', '⏰ Petit rappel pour « ' + e.title + ' » ' + FF.catOf(e).emoji + '\n' + names.join(', ') + ' : on attend votre réponse !' +
      (e.date ? '\n📅 ' + FF.fmtDate(e.date, true) : '') + (e.responseDeadline ? '\n⏳ Avant le ' + FF.fmtDate(e.responseDeadline, true) : '') + '\n👉 ' + FF.appUrl());
  };
  H.taskToggle = function (el) { FF.act('task.toggle', { id: el.dataset.id, done: el.checked }).catch(function () { el.checked = !el.checked; }); };
  H.taskDel = function (el) { FF.act('task.delete', { id: el.dataset.id }, { btn: el }); };
  H.contribToggle = function (el) { FF.act('contrib.toggle', { id: el.dataset.id, done: el.checked }).catch(function () { el.checked = !el.checked; }); };
  H.contribDel = function (el) { FF.act('contrib.delete', { id: el.dataset.id }, { btn: el }); };
  H.commentDel = function (el) { FF.confirm('Supprimer ce commentaire ?', 'Supprimer', true).then(function (y) { if (y) FF.act('event.deleteComment', { id: el.dataset.id }); }); };
  /* Les cases à cocher doivent garder leur comportement natif : gestion via "change" */
  document.addEventListener('change', function (e) {
    var t = e.target; if (t.type === 'checkbox' && (t.dataset.act === 'taskToggle' || t.dataset.act === 'contribToggle')) H[t.dataset.act](t);
  });
  document.addEventListener('click', function (e) { var t = e.target; if (t.type === 'checkbox' && t.dataset.act) e.stopPropagation(); }, true);
  document.addEventListener('submit', function (e) {
    var f = e.target, kind = f.dataset && f.dataset.form; if (!kind || ['task', 'contrib', 'comment'].indexOf(kind) < 0) return;
    e.preventDefault();
    var input = f.querySelector('input[type=text]'), v = input.value.trim(), btn = f.querySelector('button');
    if (!v) return;
    var p = kind === 'task' ? ['task.add', { eventId: f.dataset.e, label: v }] : kind === 'contrib' ? ['contrib.add', { eventId: f.dataset.e, memberId: f.querySelector('select').value, label: v }] : ['event.comment', { eventId: f.dataset.e, text: v }];
    FF.act(p[0], p[1], { btn: btn }).then(function () { input.value = ''; }).catch(function () { });
  });
  H.editMemory = function (el) {
    var e = FF.event(el.dataset.e);
    FF.prompt('Souvenir', 'Ce qu\'on retiendra de « ' + e.title + ' »', { textarea: true, value: e.memory, max: 600 }).then(function (v) { if (v !== null) FF.act('event.memory', { id: e.id, memory: v }, { ok: 'Souvenir enregistré 💭' }); });
  };
  H.setStatus = function (el) {
    var e = FF.event(el.dataset.e), st = el.dataset.st;
    FF.confirm('Passer « ' + e.title + ' » en « ' + D.statuses[st] + ' » ?' + (st === 'CONFIRME' ? ' Les participants seront notifiés.' : ''), 'Oui').then(function (y) {
      if (y) FF.act('event.setStatus', { id: e.id, rev: e.rev, status: st }, { ok: st === 'CONFIRME' ? 'C\'est confirmé ! 🎉' : 'Statut mis à jour' }).catch(function () { });
    });
  };
  H.cancelEvent = function (el) {
    var e = FF.event(el.dataset.e);
    FF.prompt('Annuler l\'événement', 'Motif (facultatif, visible par les participants)', { max: 300 }).then(function (reason) {
      if (reason === null) return;
      FF.confirm('Confirmer l\'annulation de « ' + e.title + ' » ? Il restera consultable dans les archives.', 'Annuler l\'événement', true).then(function (y) {
        if (y) FF.act('event.cancel', { id: e.id, rev: e.rev, reason: reason }, { ok: 'Événement annulé' }).catch(function () { });
      });
    });
  };

  /* ---------- Assistant de création / modification (3 étapes) ---------- */
  H.newEvent = function (el, ev, prefill) {
    var d = el && el.dataset && el.dataset.date;
    openWizard(Object.assign({ title: '', category: 'RESTAURANT', description: '', budgetTotal: '', budgetPerPerson: '', dateMode: d ? 'SINGLE' : 'SINGLE', date: d || '', proposedDates: [], startTime: '', endTime: '', address: '', mapsUrl: '', invite: { type: 'ALL', ids: [] }, responseDeadline: '' }, prefill || {}), null);
  };
  FF.newEventFrom = function (prefill) { H.newEvent(null, null, prefill); };
  H.editEvent = function (el) {
    var e = FF.event(el.dataset.e); FF.closeTopModal();
    openWizard(JSON.parse(JSON.stringify({ title: e.title, category: e.category, description: e.description, budgetTotal: e.budgetTotal || '', budgetPerPerson: e.budgetPerPerson || '', dateMode: e.dateMode, date: e.date, proposedDates: e.proposedDates, startTime: e.startTime, endTime: e.endTime, address: e.address, mapsUrl: e.mapsUrl, invite: e.invite || { type: 'ALL', ids: [] }, responseDeadline: e.responseDeadline })), e);
  };
  function openWizard(w, existing) {
    var step = 1;
    var m = FF.modal(existing ? 'Modifier l\'événement' : 'Proposer une sortie', render, { after: function (x) { m = x; bind(); } });
    function render() {
      var steps = '<div class="steps" aria-label="Étape ' + step + ' sur 3"><i class="on"></i><i class="' + (step > 1 ? 'on' : '') + '"></i><i class="' + (step > 2 ? 'on' : '') + '"></i></div>';
      var body;
      if (step === 1) {
        body = '<h3>1. L\'activité</h3><label class="field"><span>Nom *</span><input type="text" id="w-title" maxlength="80" value="' + esc(w.title) + '" placeholder="ex : Karting du siècle" required></label>' +
          '<p class="small"><b>Catégorie</b></p><div class="chips">' + Object.keys(D.categories).map(function (k) { return '<button type="button" class="chip" aria-pressed="' + (w.category === k) + '" data-cat="' + k + '">' + D.categories[k].emoji + ' ' + esc(D.categories[k].label) + '</button>'; }).join('') + '</div>' +
          '<label class="field"><span>Description</span><textarea id="w-desc" maxlength="1500">' + esc(w.description) + '</textarea></label>' +
          '<div class="grid two"><label class="field"><span>Budget total (€)</span><input type="number" id="w-bt" min="0" step="1" inputmode="decimal" value="' + esc(w.budgetTotal) + '"></label><label class="field"><span>Budget / pers. (€)</span><input type="number" id="w-bp" min="0" step="1" inputmode="decimal" value="' + esc(w.budgetPerPerson) + '"></label></div>';
      } else if (step === 2) {
        var modes = existing && existing.dateMode === 'MULTI' ? [['MULTI', 'Dates en vote']] : [['SINGLE', 'Date fixée'], ['MULTI', 'Proposer plusieurs dates (vote)'], ['NONE', 'À définir']];
        if (existing && existing.dateMode !== 'MULTI') modes = [['SINGLE', 'Date fixée'], ['NONE', 'À définir']];
        body = '<h3>2. Date et lieu</h3><div class="chips">' + modes.map(function (x) { return '<button type="button" class="chip" aria-pressed="' + (w.dateMode === x[0]) + '" data-dm="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>' +
          (w.dateMode === 'SINGLE' ? '<label class="field"><span>Date *</span><input type="date" id="w-date" value="' + esc(w.date) + '"></label>' : '') +
          (w.dateMode === 'MULTI' ? '<div class="field"><span class="small"><b>Dates proposées (2 à 10)</b></span><div class="chips" style="margin:6px 0">' + w.proposedDates.map(function (d, i) { return '<span class="chip on">' + esc(FF.fmtDate(d)) + (existing ? '' : ' <button type="button" class="btn small ghost" data-rmdate="' + i + '" aria-label="Retirer">✕</button>') + '</span>'; }).join('') + '</div>' +
            (existing ? '<p class="small muted">Les dates du vote ne sont plus modifiables : crée un nouveau sondage si besoin.</p>' : '<div class="row"><input type="date" id="w-adddate" min="' + FF.today() + '" style="flex:1"><button type="button" class="btn small" id="w-adddate-btn">Ajouter</button></div><p class="small muted">Un vote de dates sera créé automatiquement pour les invités.</p>') + '</div>' : '') +
          '<div class="grid two"><label class="field"><span>Début</span><input type="time" id="w-start" value="' + esc(w.startTime) + '"></label><label class="field"><span>Fin</span><input type="time" id="w-end" value="' + esc(w.endTime) + '"></label></div>' +
          '<label class="field"><span>Adresse</span><input type="text" id="w-addr" maxlength="200" value="' + esc(w.address) + '" placeholder="ex : 12 rue des Lilas, Montmagny"></label>' +
          '<label class="field"><span>Lien Google Maps (facultatif)</span><input type="url" id="w-maps" maxlength="500" value="' + esc(w.mapsUrl) + '" placeholder="https://maps.app.goo.gl/…"></label><p class="small muted">Sans lien, un lien de recherche Google Maps est généré à partir de l\'adresse.</p>';
      } else {
        var t = w.invite.type;
        body = '<h3>3. Les participants</h3><div class="chips">' + [['ALL', 'Toute la tribu'], ['FAMILIES', 'Certaines familles'], ['MEMBERS', 'Certains membres']].map(function (x) { return '<button type="button" class="chip" aria-pressed="' + (t === x[0]) + '" data-it="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>' +
          (t === 'FAMILIES' ? '<div class="card tight">' + S.snap.families.map(function (f) { return '<label class="check"><input type="checkbox" data-inv="' + esc(f.id) + '" ' + (w.invite.ids.indexOf(f.id) >= 0 ? 'checked' : '') + '> ' + esc(f.emoji + ' Famille ' + f.name) + '</label>'; }).join('') + '</div>' : '') +
          (t === 'MEMBERS' ? S.snap.families.map(function (f) {
            return '<details class="box" open><summary>' + esc(f.emoji + ' ' + f.name) + '</summary>' + S.snap.members.filter(function (mm) { return mm.familyId === f.id; }).map(function (mm) {
              return '<label class="check"><input type="checkbox" data-inv="' + esc(mm.id) + '" ' + (w.invite.ids.indexOf(mm.id) >= 0 || mm.id === S.memberId ? 'checked' : '') + '> ' + FF.avatar(mm, 'sm') + esc(mm.displayName) + '</label>';
            }).join('') + '</details>';
          }).join('') : '') +
          '<label class="field"><span>Date limite de réponse</span><input type="date" id="w-deadline" value="' + esc(w.responseDeadline) + '" min="' + FF.today() + '"></label>' +
          (existing ? '<p class="small muted">Les participants seront notifiés des changements importants (date, heure, lieu, budget).</p>' : '<p class="small muted">Les invités recevront une notification dans l\'application. Pense ensuite à partager dans ' + esc(FF.groupName()) + ' !</p>');
      }
      return steps + '<form id="wiz" novalidate>' + body + '<div class="row between" style="margin-top:16px">' +
        (step > 1 ? '<button type="button" class="btn ghost" id="w-prev">← Précédent</button>' : '<span></span>') +
        (step < 3 ? '<button class="btn primary">Suivant →</button>' : '<button class="btn primary" id="w-submit">' + (existing ? 'Enregistrer' : '🚀 Créer') + '</button>') + '</div></form>';
    }
    function collect() {
      var g = function (id) { var x = m.el.querySelector('#' + id); return x ? x.value.trim() : null; };
      if (step === 1) { w.title = g('w-title'); w.description = g('w-desc'); w.budgetTotal = g('w-bt'); w.budgetPerPerson = g('w-bp'); }
      if (step === 2) { if (g('w-date') !== null) w.date = g('w-date'); w.startTime = g('w-start'); w.endTime = g('w-end'); w.address = g('w-addr'); w.mapsUrl = g('w-maps'); }
      if (step === 3) {
        w.responseDeadline = g('w-deadline');
        if (w.invite.type !== 'ALL') w.invite.ids = Array.prototype.map.call(m.el.querySelectorAll('[data-inv]:checked'), function (x) { return x.dataset.inv; });
      }
    }
    function validate() {
      if (step === 1 && !w.title) return 'Donne un nom à ta sortie';
      if (step === 2) {
        if (w.dateMode === 'SINGLE' && !w.date) return 'Choisis une date';
        if (w.dateMode === 'MULTI' && w.proposedDates.length < 2) return 'Propose au moins 2 dates';
        if (w.mapsUrl && !/^https:\/\//i.test(w.mapsUrl)) return 'Le lien Maps doit commencer par https://';
        if (w.startTime && w.endTime && w.endTime < w.startTime && w.dateMode !== 'NONE') { /* soirée finissant après minuit : accepté */ }
      }
      if (step === 3 && w.invite.type !== 'ALL' && !w.invite.ids.length) return 'Choisis au moins un invité';
      return '';
    }
    function bind() {
      var f = m.el.querySelector('#wiz');
      f.addEventListener('submit', function (e) {
        e.preventDefault(); collect(); var err = validate(); if (err) return FF.toast(err, 'warn');
        if (step < 3) { step++; m.refresh(); return; }
        var payload = Object.assign({}, w, { budgetTotal: w.budgetTotal || 0, budgetPerPerson: w.budgetPerPerson || 0 });
        if (existing) { payload.id = existing.id; payload.rev = existing.rev; }
        FF.act(existing ? 'event.update' : 'event.create', payload, { btn: m.el.querySelector('#w-submit'), ok: existing ? 'Modifications enregistrées ✔️' : 'Sortie proposée ! 🚀' }).then(function (r) {
          m.close(); var id = existing ? existing.id : r.id; if (id) H.openEvent({ dataset: { id: id } });
        }).catch(function () { });
      });
      var prev = m.el.querySelector('#w-prev'); if (prev) prev.addEventListener('click', function () { collect(); step--; m.refresh(); });
      m.el.querySelectorAll('[data-cat]').forEach(function (b) { b.addEventListener('click', function () { collect(); w.category = b.dataset.cat; m.refresh(); }); });
      m.el.querySelectorAll('[data-dm]').forEach(function (b) { b.addEventListener('click', function () { collect(); w.dateMode = b.dataset.dm; m.refresh(); }); });
      m.el.querySelectorAll('[data-it]').forEach(function (b) { b.addEventListener('click', function () { collect(); w.invite = { type: b.dataset.it, ids: b.dataset.it === 'MEMBERS' ? [S.memberId] : [] }; m.refresh(); }); });
      m.el.querySelectorAll('[data-rmdate]').forEach(function (b) { b.addEventListener('click', function () { collect(); w.proposedDates.splice(+b.dataset.rmdate, 1); m.refresh(); }); });
      var ad = m.el.querySelector('#w-adddate-btn');
      if (ad) ad.addEventListener('click', function () {
        var v = m.el.querySelector('#w-adddate').value; collect();
        if (!v) return FF.toast('Choisis une date', 'warn');
        if (w.proposedDates.indexOf(v) < 0 && w.proposedDates.length < 10) w.proposedDates.push(v);
        w.proposedDates.sort(); m.refresh();
      });
    }
  }
})();
