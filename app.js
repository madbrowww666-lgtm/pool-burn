/* POOL BURN UI — thin shell over engine.js. All decisions computed by the engine. */
(function () {
  'use strict';
  var E = window.PoolBurn;
  var state = E.newSeries();
  var undoStack = [];
  var roleFilter = 'ALL';
  var $ = function (id) { return document.getElementById(id); };

  try {
    var saved = localStorage.getItem('poolburn-teams');
    if (saved) state = E.newSeries(JSON.parse(saved));
  } catch (e) { /* private mode: sample data it is */ }

  function dots(n) { return '●'.repeat(n) + '○'.repeat(Math.max(0, 5 - n)); }
  function comfort(teamId, name) {
    var team = state.teams.filter(function (t) { return t.id === teamId; })[0];
    var best = 0;
    team.players.forEach(function (p) { best = Math.max(best, p.comfort[name] || 0); });
    return best;
  }
  function msg(t) { $('msg').textContent = t || ''; }

  function render() {
    var t = E.turn(state);
    var rec = E.recommend(state, 5);
    var clocks = E.allClocks(state);
    var dying = clocks.filter(function (c) { return c.deathGame; });

    // Hero verdict: the single 7-second call.
    if (rec.items.length) {
      var top = rec.items[0];
      $('verdict').innerHTML =
        '<div class="v-kicker">⏱ THE 7-SECOND CALL · GAME ' + state.game + ' · ' +
        rec.turn.side + ' ' + rec.turn.kind + '</div>' +
        '<div class="v-main">' + rec.turn.kind + ' <b>' + top.champion + '</b></div>' +
        '<strong>' + top.verdict + '</strong> · score ' + top.score +
        '<ul>' + top.evidence.map(function (e) { return '<li>' + e + '</li>'; }).join('') + '</ul>';
    } else {
      $('verdict').innerHTML = '<div class="v-kicker">DRAFT COMPLETE</div>' +
        '<div class="v-main">Lock Game ' + state.game + ' — <b>burn the picks.</b></div>' +
        '<p>Bans walk free into Game ' + (state.game + 1) + '. Picks never return.</p>';
    }
    $('heroStats').innerHTML =
      '<div class="stat hot"><b>' + state.burned.length + '</b><span>champions burned forever</span></div>' +
      '<div class="stat cool"><b>' + E.gamesLeft(state) + '</b><span>games left in series</span></div>' +
      '<div class="stat hot"><b>' + dying.length + '</b><span>pools with a death game</span></div>' +
      '<div class="stat"><b>' + (dying.length ? 'G' + Math.min.apply(null, dying.map(function (c) { return c.deathGame; })) : '—') +
      '</b><span>first pool death</span></div>';

    // Board
    $('gameBadge').textContent = 'GAME ' + state.game + ' / 5';
    $('tagYou').textContent = state.teams[0].tag;
    $('tagOpp').textContent = state.teams[1].tag;
    var pill = $('turnPill');
    if (t) {
      pill.textContent = (t.side === 'BLUE' ? '🔵 YOUR ' : '🔴 OPPONENT ') + t.kind +
        ' · action ' + (t.index + 1) + '/20';
      pill.className = 'turn-pill' + (t.side === 'RED' ? ' red' : '');
    } else { pill.textContent = '✓ DRAFT COMPLETE — LOCK THE GAME'; pill.className = 'turn-pill'; }
    $('btnNext').disabled = !!t || state.game >= 5;

    function slots(el, names, total, cls) {
      var html = names.map(function (n) {
        return '<div class="slot filled ' + cls + '">' + n + '</div>';
      }).join('');
      for (var i = names.length; i < total; i++) html += '<div class="slot">—</div>';
      $(el).innerHTML = html;
    }
    slots('bluePicks', state.bluePicks, 5, '');
    slots('redPicks', state.redPicks, 5, '');
    slots('blueBans', state.blueBans, 5, 'ban-filled');
    slots('redBans', state.redBans, 5, 'ban-filled');

    // Timeline
    var tl = '';
    for (var g = 1; g <= 5; g++) {
      var hist = state.history.filter(function (h) { return h.game === g; })[0];
      var label, body;
      if (hist) { label = '🔥 BURNED'; body = hist.bluePicks.concat(hist.redPicks).join(', '); }
      else if (g === state.game) { label = '▶ DRAFTING'; body = state.burned.length + ' burned so far · bans return'; }
      else { label = '· UPCOMING'; body = 'pool keeps shrinking'; }
      tl += '<div class="tl' + (g === state.game ? ' now' : '') + '"><b>GAME ' + g + ' ' + label +
        '</b><div class="burned-list">' + body + '</div></div>';
    }
    $('timeline').innerHTML = tl;

    // Filters + champion grid
    var roles = ['ALL'].concat(E.ROLES);
    $('filters').innerHTML = roles.map(function (r) {
      return '<button class="chip' + (roleFilter === r ? ' on' : '') + '" data-role="' + r + '">' + r + '</button>';
    }).join('');
    Array.prototype.forEach.call($('filters').children, function (b) {
      b.onclick = function () { roleFilter = b.dataset.role; render(); };
    });
    var bannedNow = state.blueBans.concat(state.redBans);
    var pickedNow = state.bluePicks.concat(state.redPicks);
    $('grid').innerHTML = E.CHAMPIONS
      .filter(function (c) { return roleFilter === 'ALL' || c.role === roleFilter; })
      .map(function (c) {
        var burned = state.burned.indexOf(c.name) >= 0;
        var banned = bannedNow.indexOf(c.name) >= 0;
        var picked = pickedNow.indexOf(c.name) >= 0;
        var cls = burned ? 'burned' : banned ? 'banned' : '';
        var badge = burned ? ' 🔥' : banned ? ' 🛡' : picked ? ' ✓' : '';
        return '<button class="card ' + cls + '" data-champ="' + c.name + '"' +
          ((burned || banned || picked || !t) ? ' disabled' : '') + '>' +
          '<div class="rl">' + c.role + ' · ' + c.damage + '</div>' +
          '<div class="nm">' + c.name + badge + '</div>' +
          '<div class="dots"><span class="you">' + dots(comfort('YOU', c.name)) + '</span> ' +
          '<span class="opp">' + dots(comfort('OPP', c.name)) + '</span></div></button>';
      }).join('');
    Array.prototype.forEach.call($('grid').children, function (b) {
      b.onclick = function () { act(b.dataset.champ); };
    });

    // Calls
    $('callsGrid').innerHTML = rec.items.length ? rec.items.map(function (it, i) {
      return '<div class="call" data-champ="' + it.champion + '" title="Click to play this call">' +
        '<span class="score">' + it.score + '</span>' +
        '<div class="rank">CALL #' + (i + 1) + ' · ' + rec.turn.kind + '</div>' +
        '<div class="champ">' + it.champion + '</div>' +
        '<div class="verd">' + it.verdict + '</div>' +
        '<ul>' + it.evidence.map(function (e) { return '<li>' + e + '</li>'; }).join('') + '</ul></div>';
    }).join('') : '<p class="muted">Draft complete. Lock the game to burn the picks.</p>';
    Array.prototype.forEach.call($('callsGrid').children, function (el) {
      if (!el.dataset || !el.dataset.champ) return;
      el.onclick = function () { act(el.dataset.champ); };
      el.onmouseenter = function () { preview(el.dataset.champ, true); };
      el.onmouseleave = function () { preview(el.dataset.champ, false); };
    });

    // Clocks
    function clockCol(teamId, title) {
      var html = '<div><h3>' + title + '</h3>';
      clocks.filter(function (c) { return c.teamId === teamId; }).forEach(function (c) {
        var pct = Math.min(100, c.comfortLeft / Math.max(1, c.gamesLeft) * 100);
        var cls = c.status === 'DEAD' ? 'dead' : c.deathGame ? 'dying' : '';
        var death = c.status === 'DEAD' ? '<span class="death crit">POOL DEAD</span>'
          : c.deathGame ? '<span class="death ' + (c.status === 'CRITICAL' ? 'crit' : 'warn') +
            '">dies Game ' + c.deathGame + '</span>'
          : '<span class="death safe">survives series</span>';
        html += '<div class="clock"><div class="row"><span><b>' + c.role + '</b> ' + c.player +
          ' · ' + c.comfortLeft + ' comfort options / ' + c.gamesLeft + ' games</span>' + death +
          '</div><div class="bar"><i class="' + cls + '" style="width:' + pct + '%"></i></div>' +
          '<div class="muted" style="font-size:12.5px">' +
          (c.options.map(function (o) { return o.name + ' ' + o.comfort; }).join(' · ') || 'no comfort left') +
          '</div></div>';
      });
      return html + '</div>';
    }
    $('clocksGrid').innerHTML = clockCol('YOU', '🔵 Your clocks') + clockCol('OPP', '🔴 Opponent clocks');

    renderTendencies();
  }

  function preview(name, on) {
    Array.prototype.forEach.call($('grid').children, function (b) {
      if (b.dataset.champ === name) b.classList.toggle('preview', on);
    });
  }

  function act(name) {
    var r = E.applyAction(state, name);
    if (!r.ok) { msg(r.error); return; }
    undoStack.push(state); state = r.state; msg('');
    render();
  }
  function autoDraft() {
    var guard = 0;
    while (E.turn(state) && guard++ < 25) {
      var rec = E.recommend(state, 1);
      var champ = rec.items.length ? rec.items[0].champion : null;
      if (!champ) break;
      var r = E.applyAction(state, champ);
      if (!r.ok) break;
      undoStack.push(state); state = r.state;
    }
    msg('Auto-drafted. Lock the game to burn the picks.');
    render();
  }
  function solve() {
    $('solverOut').innerHTML = '<p class="muted">Solving…</p>';
    setTimeout(function () {
      var sol = E.solveSeries(state, { beamWidth: 16, branch: 3 });
      var byGame = {};
      sol.line.forEach(function (l) { (byGame[l.game] = byGame[l.game] || []).push(l); });
      var html = '<p><strong>Best line found:</strong> drafted-comfort differential <strong>' +
        (sol.draftedDifferential >= 0 ? '+' : '') + sol.draftedDifferential + '</strong> for your team · ' +
        sol.evaluated + ' decisions evaluated · ' + sol.ms + ' ms · beam ' + sol.beamWidth +
        ' × branch ' + sol.branch + ' · opponent played greedily.</p>';
      Object.keys(byGame).forEach(function (g) {
        html += '<h3>Game ' + g + ' — your calls</h3><div class="line">' +
          byGame[g].map(function (l) {
            return '<span class="step ' + (l.kind === 'PICK' ? 'pick' : '') + '"><b>' + l.kind +
              '</b> ' + l.champion + '</span>';
          }).join('') + '</div>';
      });
      html += '<p class="muted">Read it as a plan, not a script: re-solve after every real opponent action.</p>';
      $('solverOut').innerHTML = html;
    }, 30);
  }

  function renderTendencies() {
    // SAMPLE tendencies derived from the sample pools themselves (labelled).
    var rows = E.ROLES.map(function (role) {
      var opp = state.teams[1].players.filter(function (p) { return p.role === role; })[0];
      var top = Object.keys(opp.comfort).sort(function (a, b) { return opp.comfort[b] - opp.comfort[a]; })[0];
      var depth = E.remainingComfort(state, 'OPP', role, 3).length;
      var pct = Math.min(100, depth / 6 * 100);
      return '<div class="tend"><div class="row"><span>OPP ' + role + ' signature: <b>' + (top || '—') +
        '</b></span><span>' + depth + ' comfort left</span></div>' +
        '<div class="bar"><i class="' + (depth <= E.gamesLeft(state) ? 'dying' : '') +
        '" style="width:' + pct + '%"></i></div></div>';
    }).join('');
    $('tendencies').innerHTML = rows;
  }

  $('btnAuto').onclick = autoDraft;
  $('btnAuto2').onclick = autoDraft;
  $('btnSolve').onclick = solve;
  $('btnSolveHero').onclick = function () {
    document.getElementById('solver').scrollIntoView({ behavior: 'smooth' }); solve();
  };
  $('btnUndo').onclick = function () {
    if (undoStack.length) { state = undoStack.pop(); msg('Undone.'); render(); }
  };
  $('btnNext').onclick = function () {
    var r = E.nextGame(state);
    if (!r.ok) { msg(r.error); return; }
    undoStack.push(state); state = r.state;
    msg('🔥 Burned: ' + r.burnedNow.join(', ') + '. Bans are free again.');
    render();
  };
  $('btnReset').onclick = function () {
    state = E.newSeries(state.teams); undoStack = []; msg('Series reset.'); render();
  };
  $('btnBrief').onclick = function () { $('brief').value = E.coachBrief(state); };
  $('btnCopy').onclick = function () {
    if (!$('brief').value) $('brief').value = E.coachBrief(state);
    $('brief').select();
    if (navigator.clipboard) navigator.clipboard.writeText($('brief').value);
    msg('Brief copied.');
  };
  $('btnImport').onclick = function () {
    var r = E.importCSV($('csv').value);
    if (r.applied > 0) {
      state = E.newSeries(r.teams); undoStack = [];
      try { localStorage.setItem('poolburn-teams', JSON.stringify(r.teams)); } catch (e) {}
    }
    $('importMsg').textContent = r.applied + ' pool lines applied' +
      (r.errors.length ? ' · ' + r.errors.join('; ') : ' · series reset with your pools');
    render();
  };

  // Ember particles (pure decoration, respects reduced motion).
  var canvas = $('embers'), ctx = canvas.getContext('2d'), parts = [];
  function resize() { canvas.width = innerWidth; canvas.height = innerHeight; }
  resize(); addEventListener('resize', resize);
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    for (var i = 0; i < 70; i++) parts.push({
      x: Math.random() * innerWidth, y: Math.random() * innerHeight,
      r: Math.random() * 2.2 + .4, s: Math.random() * .7 + .25, drift: Math.random() * .6 - .3
    });
    (function tick() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      parts.forEach(function (p) {
        p.y -= p.s; p.x += p.drift;
        if (p.y < -4) { p.y = canvas.height + 4; p.x = Math.random() * canvas.width; }
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7);
        ctx.fillStyle = 'rgba(255,120,40,.75)'; ctx.fill();
      });
      requestAnimationFrame(tick);
    })();
  }

  render();
  // Demo mode for video/GIF capture and DOM harness checks: ?autodraft=1&solve=1
  var q = new URLSearchParams(location.search);
  if (q.get('autodraft')) { autoDraft(); $('btnNext').click(); autoDraft(); }
  if (q.get('solve')) solve();
  if (q.get('brief')) $('brief').value = E.coachBrief(state);
})();
