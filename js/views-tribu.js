/* FAMILY FIRST — La Tribu : annuaire, roue des activités, anniversaires, souvenirs. */
(function () {
  'use strict';
  var FF = window.FF, S = FF.state, esc = FF.esc, V = FF.views, H = FF.handlers, D = FF.data;
  function sub() { return S.sub.tribu = S.sub.tribu || { tab: 'dir', wf: { budget: 0, place: 'ALL', people: 0, duration: 'ALL' }, angle: 0, result: null }; }

  V.tribu = function () {
    var s = sub();
    var tabs = [['dir', 'Annuaire'], ['wheel', 'La roue'], ['bday', 'Anniv\''], ['mem', 'Souvenirs']].map(function (t) {
      return '<button type="button" role="tab" aria-selected="' + (s.tab === t[0]) + '" data-act="tribuTab" data-t="' + t[0] + '">' + t[1] + '</button>';
    }).join('');
    var body = s.tab === 'wheel' ? wheelView(s) : s.tab === 'bday' ? bdayView() : s.tab === 'mem' ? memView() : dirView();
    return '<h1 style="margin-top:16px">👨‍👩‍👧‍👦 La Tribu</h1><div class="tabs" role="tablist">' + tabs + '</div>' + body;
  };
  V.tribuAfter = function () { if (sub().tab === 'wheel') drawWheel(); };
  H.tribuTab = function (el) { sub().tab = el.dataset.t; FF.render(); };

  function dirView() {
    return '<div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(260px,1fr))">' + S.snap.families.map(function (f) {
      var ms = S.snap.members.filter(function (m) { return m.familyId === f.id; });
      return '<section class="card"><h2><span aria-hidden="true">' + esc(f.emoji) + '</span> Famille ' + esc(f.name) + '</h2>' + ms.map(function (m) {
        var th = D.themes.find(function (t) { return t.id === m.theme; });
        return '<div class="list-line">' + FF.avatar(m) + '<span class="grow"><b>' + esc(m.displayName) + '</b>' + (m.role === 'SUPER_ADMIN' ? ' 👑' : m.role === 'ADMIN' ? ' 🛡️' : '') +
          (th ? '<br><span class="small muted">Thème : ' + esc(th.name) + '</span>' : '') + '</span>' + (m.birthday ? '<span class="small muted">🎂 ' + esc(fmtBday(m.birthday)) + '</span>' : '') + '</div>';
      }).join('') + '</section>';
    }).join('') + '</div><p class="small muted center">👑 super admin · 🛡️ admin</p>';
  }
  function fmtBday(b) { var p = b.split('-'); return +p[1] + ' ' + ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'][+p[0] - 1]; }

  /* ---------- Roue ---------- */
  function compatible(wf) {
    return D.wheel.filter(function (a) {
      if (wf.budget && a.budget > wf.budget) return false;
      if (wf.place !== 'ALL' && a.place !== 'BOTH' && a.place !== wf.place) return false;
      if (wf.people && (wf.people < a.min || wf.people > a.max)) return false;
      if (wf.duration !== 'ALL' && a.duration !== wf.duration) return false;
      return true;
    });
  }
  function wheelView(s) {
    var wf = s.wf, list = compatible(wf);
    var sel = function (k, opts) { return '<select data-wf="' + k + '">' + opts.map(function (o) { return '<option value="' + o[0] + '" ' + (String(wf[k]) === String(o[0]) ? 'selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>'; };
    return '<div class="card" data-form><h3>🎡 La roue des activités</h3><div class="grid two">' +
      '<label class="field"><span>Budget max</span>' + sel('budget', [[0, 'Peu importe'], [1, '€'], [2, '€€'], [3, '€€€']]) + '</label>' +
      '<label class="field"><span>Lieu</span>' + sel('place', [['ALL', 'Peu importe'], ['IN', 'Intérieur'], ['OUT', 'Extérieur']]) + '</label>' +
      '<label class="field"><span>Participants</span><input type="number" min="0" max="60" data-wf="people" value="' + (wf.people || '') + '" placeholder="Peu importe" inputmode="numeric"></label>' +
      '<label class="field"><span>Durée</span>' + sel('duration', [['ALL', 'Peu importe'], ['SHORT', 'Courte (2-3 h)'], ['HALF', 'Demi-journée'], ['DAY', 'Journée'], ['WEEKEND', 'Week-end']]) + '</label></div>' +
      '<p class="small muted">' + list.length + ' activité(s) compatible(s)</p></div>' +
      (list.length ? '<div class="wheel-wrap"><span class="wheel-pointer" aria-hidden="true">🔻</span><canvas id="wheel" width="640" height="640" role="img" aria-label="Roue des activités"></canvas></div>' +
        '<button type="button" class="btn primary block" data-act="spin" id="spin-btn">🎰 Faire tourner la roue</button>' : '<div class="empty"><span class="big">🤷</span>Aucune activité ne correspond : assouplis les filtres.</div>') +
      '<div id="wheel-result" aria-live="polite">' + (s.result ? resultHTML(s.result) : '') + '</div>';
  }
  function resultHTML(a) {
    return '<div class="card center pop"><div style="font-size:3rem" aria-hidden="true">' + a.emoji + '</div><h2>' + esc(a.label) + ' !</h2><p class="muted">La roue a parlé. On y va ?</p>' +
      '<div class="grid two"><button type="button" class="btn primary" data-act="wheelToEvent">➕ Créer l\'événement</button><button type="button" class="btn" data-act="wheelToPoll">🗳️ Soumettre au vote</button></div></div>';
  }
  document.addEventListener('change', function (e) {
    var k = e.target.dataset && e.target.dataset.wf; if (!k) return;
    var wf = sub().wf; wf[k] = k === 'budget' || k === 'people' ? (parseInt(e.target.value, 10) || 0) : e.target.value;
    sub().result = null; sub().angle = 0; S.dirty = false; FF.render();
  });
  function drawWheel() {
    var c = FF.$('#wheel'); if (!c) return;
    var list = compatible(sub().wf), ctx = c.getContext('2d'), n = list.length, r = 320, cs = getComputedStyle(document.documentElement);
    var cols = [cs.getPropertyValue('--primary'), cs.getPropertyValue('--accent'), cs.getPropertyValue('--surface-2'), cs.getPropertyValue('--info')].map(function (x) { return x.trim() || '#888'; });
    ctx.clearRect(0, 0, 640, 640);
    for (var i = 0; i < n; i++) {
      var a0 = -Math.PI / 2 + i * 2 * Math.PI / n, a1 = a0 + 2 * Math.PI / n;
      ctx.beginPath(); ctx.moveTo(r, r); ctx.arc(r, r, r - 4, a0, a1); ctx.closePath();
      ctx.fillStyle = (n % 2 === 1 && i === n - 1 && n > 1) ? cols[3] : cols[i % 2];
      ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 3; ctx.stroke();
      ctx.save(); ctx.translate(r, r); ctx.rotate((a0 + a1) / 2); ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      ctx.font = 'bold 44px system-ui, sans-serif'; ctx.fillText(list[i].emoji, r - 26, 0);
      ctx.font = 'bold 22px system-ui, sans-serif'; ctx.fillStyle = '#ffffff'; ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = 4;
      ctx.fillText(list[i].label.length > 14 ? list[i].label.slice(0, 13) + '…' : list[i].label, r - 86, 0); ctx.restore();
    }
    ctx.beginPath(); ctx.arc(r, r, 46, 0, 2 * Math.PI); ctx.fillStyle = cs.getPropertyValue('--surface').trim() || '#fff'; ctx.fill();
    ctx.font = '44px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('🎲', r, r + 2);
    c.style.transition = 'none'; c.style.transform = 'rotate(' + (sub().angle % 360) + 'deg)';
  }
  H.spin = function (btn) {
    var s = sub(), list = compatible(s.wf), c = FF.$('#wheel'); if (!c || !list.length) return;
    var idx = FF.rand(list.length), seg = 360 / list.length;
    var target = 360 - (idx * seg + seg / 2);                        // segment idx sous le pointeur (en haut)
    var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    var start = s.angle % 360;
    s.angle = start + (reduce ? 0 : 360 * 5) + ((target - start) % 360 + 360) % 360;
    btn.classList.add('busy');
    c.style.transform = 'rotate(' + start + 'deg)'; void c.offsetWidth;
    c.style.transition = reduce ? 'none' : ''; c.style.transform = 'rotate(' + s.angle + 'deg)';
    setTimeout(function () { s.result = list[idx]; btn.classList.remove('busy'); var r = FF.$('#wheel-result'); if (r) r.innerHTML = resultHTML(list[idx]); }, reduce ? 50 : 4300);
  };
  H.wheelToEvent = function () { var a = sub().result; if (a) FF.newEventFrom({ title: a.label, category: a.id === 'AUTRE' ? 'AUTRE' : a.id }); };
  H.wheelToPoll = function () {
    var a = sub().result, others = compatible(sub().wf).filter(function (x) { return x.id !== a.id; }).slice(0, 2);
    H.newPoll(null, null, { type: 'ACTIVITY', question: 'La roue propose ' + a.label + '. On vote ?', options: [a.label].concat(others.map(function (o) { return o.label; })) });
  };

  /* ---------- Anniversaires ---------- */
  function bdayView() {
    var today = new Date(); today.setHours(0, 0, 0, 0);
    var list = S.snap.members.filter(function (m) { return m.birthday; }).map(function (m) {
      var p = m.birthday.split('-'), d = new Date(today.getFullYear(), +p[0] - 1, +p[1]);
      if (d < today) d = new Date(today.getFullYear() + 1, +p[0] - 1, +p[1]);
      return { m: m, d: d, days: Math.round((d - today) / 86400000) };
    }).sort(function (a, b) { return a.days - b.days; });
    var missing = S.snap.members.length - list.length;
    return '<div class="card"><h3>🎂 Prochains anniversaires</h3>' + (list.length ? list.map(function (x) {
      return '<div class="list-line">' + FF.avatar(x.m) + '<span class="grow"><b>' + esc(x.m.displayName) + '</b><br><span class="small muted">' + esc(FF.fmtDate(FF.ymd(x.d), true)) + ' · ' + (x.days === 0 ? 'aujourd\'hui ! 🥳' : 'dans ' + x.days + ' jour' + (x.days > 1 ? 's' : '')) + '</span></span>' +
        '<button type="button" class="btn small" data-act="bdayEvent" data-id="' + esc(x.m.id) + '" data-d="' + FF.ymd(x.d) + '">🎉 Fêter</button></div>';
    }).join('') : '<p class="muted">Aucun anniversaire renseigné.</p>') + (missing ? '<p class="small muted">' + missing + ' membre(s) n\'ont pas renseigné leur date (Paramètres › Mon profil).</p>' : '') + '</div>';
  }
  H.bdayEvent = function (el) { var m = FF.member(el.dataset.id); FF.newEventFrom({ title: 'Anniversaire de ' + m.displayName + ' 🎂', category: 'REPAS_MAISON', date: el.dataset.d }); };

  /* ---------- Souvenirs (texte uniquement, aucune photo stockée) ---------- */
  function memView() {
    var list = S.snap.events.filter(function (e) { return e.status === 'TERMINE'; }).sort(function (a, b) { return (b.date || '').localeCompare(a.date || ''); });
    if (!list.length) return '<div class="empty"><span class="big">📜</span>Les souvenirs apparaîtront ici après vos premières sorties.</div>';
    return list.map(function (e) {
      var pres = e.participants.filter(function (p) { return p.status === 'PRESENT'; });
      return '<article class="card"><div class="row between"><h3 style="margin:0">' + FF.catOf(e).emoji + ' ' + esc(e.title) + '</h3><span class="small muted">' + esc(FF.fmtDate(e.date, true)) + '</span></div>' +
        (e.address ? '<p class="small">📍 ' + esc(e.address) + '</p>' : '') + '<div class="avatars" style="margin:8px 0">' + pres.map(function (p) { return FF.who(p.memberId); }).join('') + '</div>' +
        (e.memory ? '<blockquote class="quote" style="margin:8px 0">« ' + esc(e.memory) + ' »</blockquote>' : '') +
        '<button type="button" class="btn small" data-act="openEvent" data-id="' + esc(e.id) + '">Voir</button></article>';
    }).join('') + '<p class="small muted center">📸 Les photos se partagent directement dans ' + esc(FF.groupName()) + '.</p>';
  }
})();
