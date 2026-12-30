/* FAMILY FIRST — Sondages et votes. La visibilité des résultats est appliquée par le serveur. */
(function () {
  'use strict';
  var FF = window.FF, S = FF.state, esc = FF.esc, V = FF.views, H = FF.handlers;
  var TYPES = { ACTIVITY: '🎯 Activité', DATE: '📅 Date', EXPRESS: '⚡ Express' };
  function sub() { return S.sub.votes = S.sub.votes || { tab: 'open' }; }
  function isOpen(p) { return p.status === 'OPEN' && new Date(p.closesAt) > new Date(); }

  V.votes = function () {
    var s = sub(), polls = S.snap.polls.slice();
    if (s.focus) { var f = FF.poll(s.focus); if (f) s.tab = isOpen(f) ? 'open' : 'closed'; }
    var list = polls.filter(function (p) { return s.tab === 'open' ? isOpen(p) : !isOpen(p); })
      .sort(function (a, b) { return s.tab === 'open' ? a.closesAt.localeCompare(b.closesAt) : (b.closedAt || b.closesAt).localeCompare(a.closedAt || a.closesAt); });
    var todo = polls.filter(function (p) { return isOpen(p) && p.invited && !p.myVotes.length; }).length;
    return '<h1 style="margin-top:16px">🗳️ Votes</h1>' + (todo ? '<div class="banner warn">🙋 ' + todo + ' vote(s) attendent ta réponse</div>' : '') +
      '<div class="tabs" role="tablist"><button type="button" role="tab" aria-selected="' + (s.tab === 'open') + '" data-act="voteTab" data-t="open">En cours</button><button type="button" role="tab" aria-selected="' + (s.tab === 'closed') + '" data-act="voteTab" data-t="closed">Terminés</button></div>' +
      (list.length ? list.map(pollCard).join('') : '<div class="empty"><span class="big">🗳️</span>Aucun vote ' + (s.tab === 'open' ? 'en cours' : 'terminé') + '.<br><button type="button" class="btn primary" style="margin-top:12px" data-act="newPoll">Créer un sondage</button></div>') +
      '<button type="button" class="fab" data-act="newPoll" aria-label="Créer un sondage">＋</button>';
  };
  V.votesAfter = function (view) {
    var s = sub();
    if (s.focus) { var el = view.querySelector('[data-poll="' + s.focus + '"]'); if (el) { el.scrollIntoView({ block: 'center' }); el.classList.add('pop'); } s.focus = null; }
  };
  H.voteTab = function (el) { sub().tab = el.dataset.t; FF.render(); };

  function pollCard(p) {
    var open = isOpen(p), mine = p.createdBy === S.memberId, canManage = mine || S.snap.perms.isAdmin;
    var total = 0; p.options.forEach(function (o) { total += o.count || 0; });
    var max = 0; p.options.forEach(function (o) { if ((o.count || 0) > max) max = o.count || 0; });
    var res = p.result, winners = res ? res.winners : [], decided = res && res.decidedOptionId;
    var canVote = open && p.invited && (p.allowChange || !p.myVotes.length);
    var h = '<article class="card" data-poll="' + esc(p.id) + '"><div class="row between"><span class="pill">' + TYPES[p.type] + '</span><span class="pill">' + (p.visibility === 'HIDDEN' ? '🙈 Résultats masqués' : '👀 Résultats publics') + '</span></div>' +
      '<h3 style="margin-top:10px">' + esc(p.question) + '</h3><p class="small muted">Par ' + esc(FF.member(p.createdBy).displayName) + ' · ' + (open ? 'clôture ' + esc(FF.fmtDateTime(p.closesAt)) : (p.status === 'CANCELLED' ? 'annulé' : 'clôturé ' + esc(FF.fmtDateTime(p.closedAt || p.closesAt)))) +
      ' · ' + p.votersCount + '/' + p.invitedCount + ' ont voté' + (p.multi ? ' · choix multiples' : '') + (!p.allowChange ? ' · vote définitif' : '') + '</p>';
    if (!p.resultsVisible && open) h += '<p class="small">🙈 Les résultats seront révélés à la clôture.</p>';
    h += '<form data-vote="' + esc(p.id) + '">' + p.options.map(function (o) {
      var pct = p.resultsVisible && max ? Math.round((o.count || 0) * 100 / Math.max(total, 1)) : 0;
      var isMine = p.myVotes.indexOf(o.id) >= 0, win = !open && (decided ? decided === o.id : winners.indexOf(o.id) >= 0);
      var label = p.type === 'DATE' && o.value ? FF.fmtDate(o.value, true) : o.label;
      return '<label class="opt ' + (isMine ? 'mine ' : '') + (win ? 'win' : '') + '">' + (p.resultsVisible ? '<span class="bar" style="width:' + pct + '%"></span>' : '') +
        (canVote ? '<input type="' + (p.multi ? 'checkbox' : 'radio') + '" name="o" value="' + esc(o.id) + '" ' + (isMine ? 'checked' : '') + '>' : (isMine ? '<span aria-label="Mon choix">⭐</span>' : '')) +
        '<span class="lbl">' + esc(label) + (win ? ' 🏆' : '') + '</span>' + (p.resultsVisible ? '<b>' + (o.count || 0) + '</b>' : '') + '</label>' +
        (p.resultsVisible && o.voters && o.voters.length ? '<div class="small muted" style="margin:-4px 0 6px 12px">' + o.voters.map(function (id) { return esc(FF.member(id).displayName); }).join(', ') + '</div>' : '');
    }).join('');
    if (canVote) h += '<button class="btn primary block">' + (p.myVotes.length ? 'Modifier mon vote' : 'Voter') + '</button>';
    else if (open && !p.invited) h += '<p class="small muted">Tu n\'es pas invité(e) à ce vote.</p>';
    else if (open && p.myVotes.length && !p.allowChange) h += '<p class="small muted">✔️ Vote enregistré (non modifiable).</p>';
    h += '</form>';
    if (!open && res) {
      h += '<div class="banner ' + (res.tie && !decided ? 'warn' : '') + '">' + (res.noVotes ? '🤷 Aucun vote : pas de résultat.' : res.tie && !decided ? '⚖️ Égalité entre ' + winners.length + ' options.' + (canManage ? ' Tranche ou prolonge le vote.' : ' Le créateur va trancher.') : '🏆 Résultat : ' + esc(optLabel(p, decided || winners[0]))) + '</div>';
      if (res.tie && !decided && canManage) h += '<div class="chips">' + winners.map(function (w) { return '<button type="button" class="chip" data-act="pollDecide" data-p="' + esc(p.id) + '" data-o="' + esc(w) + '">Choisir « ' + esc(optLabel(p, w)) + ' »</button>'; }).join('') + '</div>';
    }
    if (p.pending && p.pending.length && open) h += '<details class="box"><summary>⏳ Pas encore voté (' + p.pending.length + ')</summary><div class="avatars">' + p.pending.map(FF.who).join('') + '</div><button type="button" class="btn small wa" style="margin-top:8px" data-act="pollRemind" data-p="' + esc(p.id) + '">Relancer dans ' + esc(FF.groupName()) + '</button></details>';
    h += '<div class="row" style="margin-top:10px">' + (p.eventId && FF.event(p.eventId) ? '<button type="button" class="btn small" data-act="openEvent" data-id="' + esc(p.eventId) + '">📅 Voir l\'événement</button>' : '') +
      (open ? '<button type="button" class="btn small wa" data-act="pollShare" data-p="' + esc(p.id) + '">💬 Partager</button>' : '') +
      (canManage && open ? '<button type="button" class="btn small" data-act="pollClose" data-p="' + esc(p.id) + '">🏁 Clôturer</button>' : '') +
      (canManage && p.status !== 'CANCELLED' && (p.extendCount || 0) < 3 && !(p.eventId && decided && !open) ? '<button type="button" class="btn small" data-act="pollExtend" data-p="' + esc(p.id) + '">⏩ Prolonger</button>' : '') +
      (canManage && open ? '<button type="button" class="btn small danger" data-act="pollCancel" data-p="' + esc(p.id) + '">Annuler</button>' : '') +
      (!open && res && !res.noVotes && p.type === 'ACTIVITY' ? '<button type="button" class="btn small primary" data-act="pollToEvent" data-p="' + esc(p.id) + '">➕ Créer l\'événement</button>' : '') + '</div></article>';
    return h;
  }
  function optLabel(p, id) { var o = p.options.find(function (x) { return x.id === id; }); return o ? (p.type === 'DATE' && o.value ? FF.fmtDate(o.value, true) : o.label) : '?'; }

  document.addEventListener('submit', function (e) {
    var f = e.target; if (!f.dataset || !f.dataset.vote) return;
    e.preventDefault();
    var ids = Array.prototype.map.call(f.querySelectorAll('input[name=o]:checked'), function (x) { return x.value; });
    var p = FF.poll(f.dataset.vote);
    if (!ids.length && !p.myVotes.length) return FF.toast('Choisis une option', 'warn');
    FF.act('poll.vote', { pollId: f.dataset.vote, optionIds: ids }, { btn: f.querySelector('button'), ok: 'Vote enregistré ✔️' }).catch(function () { });
  });
  H.pollClose = function (el) { FF.confirm('Clôturer ce vote maintenant ?', 'Clôturer').then(function (y) { if (y) FF.act('poll.close', { id: el.dataset.p }, { btn: el, ok: 'Vote clôturé 🏁' }).catch(function () { }); }); };
  H.pollCancel = function (el) { FF.confirm('Annuler ce sondage ? Les votes ne seront pas pris en compte.', 'Annuler le sondage', true).then(function (y) { if (y) FF.act('poll.cancel', { id: el.dataset.p }, { ok: 'Sondage annulé' }).catch(function () { }); }); };
  H.pollDecide = function (el) { FF.act('poll.decide', { id: el.dataset.p, optionId: el.dataset.o }, { btn: el, ok: 'Égalité tranchée ⚖️' }).catch(function () { }); };
  H.pollExtend = function (el) {
    var p = FF.poll(el.dataset.p), base = Math.max(Date.now(), new Date(p.closesAt).getTime());
    var m = FF.modal('Prolonger le vote', '<p class="small muted">Prolongations restantes : ' + (3 - (p.extendCount || 0)) + '</p><div class="grid">' + [24, 48, 72, 168].map(function (h) {
      return '<button type="button" class="btn" data-h="' + h + '">+ ' + (h < 168 ? h + ' h' : '1 semaine') + '</button>';
    }).join('') + '</div>');
    m.el.querySelectorAll('[data-h]').forEach(function (b) {
      b.addEventListener('click', function () {
        FF.act('poll.extend', { id: p.id, closesAt: new Date(base + (+b.dataset.h) * 3600000).toISOString() }, { btn: b, ok: 'Vote prolongé ⏩' }).then(function () { m.close(); }).catch(function () { });
      });
    });
  };
  H.pollShare = function (el) {
    var p = FF.poll(el.dataset.p);
    FF.share('Partager le vote', '🗳️ VOTE : ' + p.question + '\n' + p.options.map(function (o) { return '• ' + (p.type === 'DATE' && o.value ? FF.fmtDate(o.value, true) : o.label); }).join('\n') + '\n⏳ Clôture ' + FF.fmtDateTime(p.closesAt) + '\n👉 Vote dans Family First : ' + FF.appUrl());
  };
  H.pollRemind = function (el) {
    var p = FF.poll(el.dataset.p);
    FF.share('Relancer les retardataires', '⏰ Il manque vos votes pour « ' + p.question + ' » !\n' + p.pending.map(function (id) { return FF.member(id).displayName; }).join(', ') + '\n⏳ Clôture ' + FF.fmtDateTime(p.closesAt) + '\n👉 ' + FF.appUrl());
  };
  H.pollToEvent = function (el) {
    var p = FF.poll(el.dataset.p), w = p.result.decidedOptionId || p.result.winners[0], o = p.options.find(function (x) { return x.id === w; });
    var cat = (FF.data.wheel.find(function (x) { return o && o.label.toLowerCase().indexOf(x.label.toLowerCase()) >= 0; }) || { id: 'AUTRE' }).id;
    FF.newEventFrom({ title: o ? o.label : p.question, category: cat });
  };

  /* ---------- Création de sondage ---------- */
  H.newPoll = function (el, ev, pre) {
    var w = Object.assign({ type: 'ACTIVITY', question: '', options: ['', ''], dates: [], multi: false, allowChange: true, visibility: 'PUBLIC', closes: defaultClose(), invite: { type: 'ALL', ids: [] } }, pre || {});
    var m = FF.modal('Nouveau sondage', render, { after: function (x) { m = x; bind(); } });
    function defaultClose() { var d = new Date(Date.now() + 48 * 3600000); d.setMinutes(0, 0, 0); return FF.ymd(d) + 'T' + FF.pad(d.getHours()) + ':00'; }
    function render() {
      var t = w.invite.type;
      return '<form id="poll-form" novalidate><div class="chips">' + Object.keys(TYPES).map(function (k) { return '<button type="button" class="chip" aria-pressed="' + (w.type === k) + '" data-pt="' + k + '">' + TYPES[k] + '</button>'; }).join('') + '</div>' +
        '<label class="field"><span>Question *</span><input type="text" id="p-q" maxlength="140" value="' + esc(w.question) + '" placeholder="' + (w.type === 'DATE' ? 'Quel jour pour le resto ?' : w.type === 'EXPRESS' ? 'Apéro vendredi soir ?' : 'On fait quoi samedi ?') + '"></label>' +
        (w.type === 'ACTIVITY' ? '<div class="field"><span class="small"><b>Options (2 à 12)</b></span>' + w.options.map(function (o, i) { return '<div class="row" style="margin:6px 0"><input type="text" maxlength="60" data-opt="' + i + '" value="' + esc(o) + '" placeholder="Option ' + (i + 1) + '" style="flex:1">' + (w.options.length > 2 ? '<button type="button" class="btn small ghost" data-rmopt="' + i + '" aria-label="Retirer">✕</button>' : '') + '</div>'; }).join('') +
          (w.options.length < 12 ? '<button type="button" class="btn small" id="p-addopt">+ Option</button>' : '') + '</div>' : '') +
        (w.type === 'DATE' ? '<div class="field"><span class="small"><b>Dates proposées</b></span><div class="chips" style="margin:6px 0">' + w.dates.map(function (d, i) { return '<span class="chip on">' + esc(FF.fmtDate(d)) + ' <button type="button" class="btn small ghost" data-rmd="' + i + '" aria-label="Retirer">✕</button></span>'; }).join('') + '</div><div class="row"><input type="date" id="p-adddate" min="' + FF.today() + '" style="flex:1"><button type="button" class="btn small" id="p-adddate-btn">Ajouter</button></div></div>' : '') +
        (w.type === 'EXPRESS' ? '<p class="small muted">Réponses : Partant 🔥 / Peut-être 🤔 / Pas dispo 😴</p>' : '') +
        '<label class="field"><span>Clôture</span><input type="datetime-local" id="p-close" value="' + esc(w.closes) + '"></label>' +
        (w.type !== 'EXPRESS' ? '<label class="check"><input type="checkbox" id="p-multi" ' + (w.multi ? 'checked' : '') + '> Plusieurs choix possibles</label>' : '') +
        '<label class="check"><input type="checkbox" id="p-change" ' + (w.allowChange ? 'checked' : '') + '> Vote modifiable avant la clôture</label>' +
        '<p class="small"><b>Visibilité des résultats</b></p><div class="chips"><button type="button" class="chip" aria-pressed="' + (w.visibility === 'PUBLIC') + '" data-vis="PUBLIC">👀 En temps réel</button><button type="button" class="chip" aria-pressed="' + (w.visibility === 'HIDDEN') + '" data-vis="HIDDEN">🙈 Après clôture</button></div>' +
        '<p class="small" style="margin-top:12px"><b>Invités</b></p><div class="chips">' + [['ALL', 'Toute la tribu'], ['FAMILIES', 'Familles'], ['MEMBERS', 'Membres']].map(function (x) { return '<button type="button" class="chip" aria-pressed="' + (t === x[0]) + '" data-pi="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>' +
        (t === 'FAMILIES' ? S.snap.families.map(function (f) { return '<label class="check"><input type="checkbox" data-inv="' + esc(f.id) + '" ' + (w.invite.ids.indexOf(f.id) >= 0 ? 'checked' : '') + '> ' + esc(f.emoji + ' ' + f.name) + '</label>'; }).join('') : '') +
        (t === 'MEMBERS' ? S.snap.members.map(function (mm) { return '<label class="check"><input type="checkbox" data-inv="' + esc(mm.id) + '" ' + (w.invite.ids.indexOf(mm.id) >= 0 ? 'checked' : '') + '> ' + FF.avatar(mm, 'sm') + esc(mm.displayName) + '</label>'; }).join('') : '') +
        '<button class="btn primary block" style="margin-top:14px" id="p-submit">🚀 Lancer le vote</button></form>';
    }
    function collect() {
      var q = m.el.querySelector('#p-q'); if (q) w.question = q.value.trim();
      m.el.querySelectorAll('[data-opt]').forEach(function (i) { w.options[+i.dataset.opt] = i.value.trim(); });
      var c = m.el.querySelector('#p-close'); if (c) w.closes = c.value;
      var mu = m.el.querySelector('#p-multi'); w.multi = !!(mu && mu.checked);
      w.allowChange = m.el.querySelector('#p-change').checked;
      if (w.invite.type !== 'ALL') w.invite.ids = Array.prototype.map.call(m.el.querySelectorAll('[data-inv]:checked'), function (x) { return x.dataset.inv; });
    }
    function bind() {
      var on = function (sel, fn) { m.el.querySelectorAll(sel).forEach(function (b) { b.addEventListener('click', function () { collect(); fn(b); m.refresh(); }); }); };
      on('[data-pt]', function (b) { w.type = b.dataset.pt; });
      on('[data-vis]', function (b) { w.visibility = b.dataset.vis; });
      on('[data-pi]', function (b) { w.invite = { type: b.dataset.pi, ids: [] }; });
      on('[data-rmopt]', function (b) { w.options.splice(+b.dataset.rmopt, 1); });
      on('#p-addopt', function () { w.options.push(''); });
      on('[data-rmd]', function (b) { w.dates.splice(+b.dataset.rmd, 1); });
      on('#p-adddate-btn', function () { var v = m.el.querySelector('#p-adddate').value; if (v && w.dates.indexOf(v) < 0 && w.dates.length < 12) { w.dates.push(v); w.dates.sort(); } });
      m.el.querySelector('#poll-form').addEventListener('submit', function (e) {
        e.preventDefault(); collect();
        if (!w.question) return FF.toast('Pose ta question', 'warn');
        var opts = w.type === 'ACTIVITY' ? w.options.filter(Boolean) : w.type === 'DATE' ? w.dates.map(function (d) { return { label: FF.fmtDate(d), value: d }; }) : [];
        if (w.type !== 'EXPRESS' && opts.length < 2) return FF.toast('Au moins 2 options', 'warn');
        var close = new Date(w.closes);
        if (isNaN(close.getTime()) || close.getTime() < Date.now() + 5 * 60000) return FF.toast('La clôture doit être dans au moins 5 minutes', 'warn');
        if (w.invite.type !== 'ALL' && !w.invite.ids.length) return FF.toast('Choisis des invités', 'warn');
        FF.act('poll.create', { type: w.type, question: w.question, options: opts, multi: w.multi, allowChange: w.allowChange, visibility: w.visibility, closesAt: close.toISOString(), invite: w.invite },
          { btn: m.el.querySelector('#p-submit'), ok: 'Vote lancé ! 🗳️' }).then(function (r) { m.close(); sub().tab = 'open'; FF.go('votes', { focus: r.id }); }).catch(function () { });
      });
    }
  };
})();
