/* POOL BURN engine — pure, deterministic, no DOM. Works in browser + Node (tests).
   Fearless Draft law implemented here:
   - A champion PICKED by either team is BURNED for the rest of the series.
   - A champion BANNED returns next game. A ban PROTECTS it from being burned.
   All sample data is labelled SAMPLE. No GRID data is used or claimed. */
(function (root) {
  'use strict';

  var ROLES = ['TOP', 'JUNGLE', 'MID', 'ADC', 'SUPPORT'];

  // Champion universe: name, primary role, damage (AD/AP), engage 0-2, flex roles.
  // Names are factual public champion names; no Riot art/assets are used.
  var CHAMPIONS = [
    // TOP
    ['Aatrox','TOP','AD',1],['Renekton','TOP','AD',1],['K\'Sante','TOP','AD',2],['Jax','TOP','AD',1],
    ['Camille','TOP','AD',1],['Rumble','TOP','AP',1],['Gnar','TOP','AD',2],['Jayce','TOP','AD',0],
    ['Ambessa','TOP','AD',2],['Ornn','TOP','AD',2],['Fiora','TOP','AD',0],['Aurora','TOP','AP',1],
    ['Gwen','TOP','AP',0],['Sion','TOP','AD',2],
    // JUNGLE
    ['Sejuani','JUNGLE','AP',2],['Vi','JUNGLE','AD',2],['Lee Sin','JUNGLE','AD',1],['Xin Zhao','JUNGLE','AD',2],
    ['Lillia','JUNGLE','AP',1],['Trundle','JUNGLE','AD',1],['Nocturne','JUNGLE','AD',2],['Wukong','JUNGLE','AD',2],
    ['Jarvan IV','JUNGLE','AD',2],['Skarner','JUNGLE','AD',2],['Kindred','JUNGLE','AD',0],['Maokai','JUNGLE','AP',2],
    ['Pantheon','JUNGLE','AD',2],['Zyra','JUNGLE','AP',1],
    // MID
    ['Ahri','MID','AP',1],['Azir','MID','AP',1],['Orianna','MID','AP',1],['Sylas','MID','AP',2],
    ['Yone','MID','AD',2],['Akali','MID','AP',0],['Taliyah','MID','AP',1],['Corki','MID','AD',0],
    ['Hwei','MID','AP',0],['Syndra','MID','AP',1],['Galio','MID','AP',2],['Tristana','MID','AD',0],
    ['Viktor','MID','AP',0],['Neeko','MID','AP',2],
    // ADC
    ['Kai\'Sa','ADC','AD',0],['Varus','ADC','AD',1],['Ashe','ADC','AD',2],['Caitlyn','ADC','AD',0],
    ['Ezreal','ADC','AD',0],['Lucian','ADC','AD',0],['Ziggs','ADC','AP',0],['Jinx','ADC','AD',0],
    ['Kalista','ADC','AD',1],['Miss Fortune','ADC','AD',1],['Xayah','ADC','AD',0],['Sivir','ADC','AD',1],
    ['Jhin','ADC','AD',1],['Aphelios','ADC','AD',0],
    // SUPPORT
    ['Rell','SUPPORT','AP',2],['Nautilus','SUPPORT','AP',2],['Rakan','SUPPORT','AP',2],['Leona','SUPPORT','AP',2],
    ['Lulu','SUPPORT','AP',0],['Karma','SUPPORT','AP',0],['Renata Glasc','SUPPORT','AP',1],['Braum','SUPPORT','AP',1],
    ['Alistar','SUPPORT','AP',2],['Neeko Sup','SUPPORT','AP',2],['Milio','SUPPORT','AP',0],['Poppy','SUPPORT','AD',1],
    ['Bard','SUPPORT','AP',1],['Senna','SUPPORT','AD',1]
  ].map(function (c) { return { name: c[0], role: c[1], damage: c[2], engage: c[3] }; });

  var BY_NAME = {};
  CHAMPIONS.forEach(function (c) { BY_NAME[c.name] = c; });

  // SAMPLE pools: comfort 5 = signature, 1 = emergency. Fictional players.
  // Shape is deliberately uneven: opponent MID/ADC are shallow (the choke),
  // your JUNGLE is shallow (your own clock) — a real series has two clocks.
  function pool(spec) { return spec; }
  var SAMPLE_TEAMS = [
    { id: 'YOU', label: 'YOUR TEAM', tag: 'SAMPLE', players: [
      { name: 'ASH', role: 'TOP', comfort: pool({'Aatrox':5,'Renekton':4,'K\'Sante':4,'Jax':3,'Gnar':3,'Ornn':3,'Camille':2,'Ambessa':2}) },
      { name: 'BOLT', role: 'JUNGLE', comfort: pool({'Vi':5,'Sejuani':4,'Xin Zhao':3,'Wukong':3,'Jarvan IV':2,'Nocturne':2}) },
      { name: 'CINDER', role: 'MID', comfort: pool({'Ahri':5,'Orianna':4,'Azir':4,'Taliyah':3,'Sylas':3,'Hwei':3,'Galio':2,'Viktor':2}) },
      { name: 'DART', role: 'ADC', comfort: pool({'Kai\'Sa':5,'Varus':4,'Ashe':4,'Ezreal':3,'Lucian':3,'Jinx':3,'Caitlyn':2,'Sivir':2}) },
      { name: 'EMBER', role: 'SUPPORT', comfort: pool({'Rakan':5,'Nautilus':4,'Rell':4,'Leona':3,'Karma':3,'Braum':3,'Alistar':2,'Poppy':2}) }
    ]},
    { id: 'OPP', label: 'OPPONENT', tag: 'SAMPLE', players: [
      { name: 'FLINT', role: 'TOP', comfort: pool({'Renekton':5,'Aatrox':4,'Ambessa':4,'K\'Sante':3,'Jax':3,'Rumble':3,'Jayce':2}) },
      { name: 'GALE', role: 'JUNGLE', comfort: pool({'Lee Sin':5,'Vi':4,'Sejuani':4,'Trundle':3,'Lillia':3,'Nocturne':3,'Skarner':2}) },
      { name: 'HAVOC', role: 'MID', comfort: pool({'Yone':5,'Ahri':5,'Sylas':4,'Akali':3,'Azir':2}) },
      { name: 'IRIS', role: 'ADC', comfort: pool({'Lucian':5,'Kai\'Sa':5,'Ezreal':4,'Caitlyn':3,'Varus':2}) },
      { name: 'JOLT', role: 'SUPPORT', comfort: pool({'Nautilus':5,'Rell':4,'Leona':4,'Rakan':3,'Renata Glasc':3,'Alistar':3,'Bard':2}) }
    ]}
  ];

  // Official-style 20-action draft order (Blue = YOU in odd games by default).
  var SEQUENCE = [
    ['BLUE','BAN'],['RED','BAN'],['BLUE','BAN'],['RED','BAN'],['BLUE','BAN'],['RED','BAN'],
    ['BLUE','PICK'],['RED','PICK'],['RED','PICK'],['BLUE','PICK'],['BLUE','PICK'],['RED','PICK'],
    ['RED','BAN'],['BLUE','BAN'],['RED','BAN'],['BLUE','BAN'],
    ['RED','PICK'],['BLUE','PICK'],['BLUE','PICK'],['RED','PICK']
  ];

  function clone(x) { return JSON.parse(JSON.stringify(x)); }

  function newSeries(teams) {
    return {
      teams: clone(teams || SAMPLE_TEAMS),
      game: 1, maxGames: 5,
      burned: [],            // champion names, series-wide, picks only
      history: [],           // finished games: {game, bluePicks, redPicks, blueBans, redBans}
      bluePicks: [], redPicks: [], blueBans: [], redBans: [],
      action: 0,             // index into SEQUENCE
      log: []
    };
  }

  function unavailable(s) {
    var set = {};
    s.burned.concat(s.bluePicks, s.redPicks, s.blueBans, s.redBans)
      .forEach(function (n) { set[n] = true; });
    return set;
  }
  function isAvailable(s, name) { return !!BY_NAME[name] && !unavailable(s)[name]; }
  function turn(s) {
    if (s.action >= SEQUENCE.length) return null;
    var t = SEQUENCE[s.action];
    return { side: t[0], kind: t[1], teamId: t[0] === 'BLUE' ? 'YOU' : 'OPP', index: s.action };
  }
  function gamesLeft(s) { return s.maxGames - s.game + 1; } // including current

  function applyAction(s, name) {
    var t = turn(s);
    if (!t) return { ok: false, error: 'Draft complete — start the next game.' };
    if (!BY_NAME[name]) return { ok: false, error: 'Unknown champion: ' + name };
    if (!isAvailable(s, name)) {
      var why = s.burned.indexOf(name) >= 0 ? 'BURNED earlier in this series'
        : 'already picked or banned this game';
      return { ok: false, error: name + ' is unavailable (' + why + ').' };
    }
    var next = clone(s);
    if (t.kind === 'BAN') (t.side === 'BLUE' ? next.blueBans : next.redBans).push(name);
    else (t.side === 'BLUE' ? next.bluePicks : next.redPicks).push(name);
    next.log.push({ game: next.game, side: t.side, kind: t.kind, champion: name });
    next.action += 1;
    return { ok: true, state: next, turn: t };
  }

  function nextGame(s) {
    if (s.action < SEQUENCE.length) return { ok: false, error: 'Finish this draft first (' + s.action + '/20 actions).' };
    if (s.game >= s.maxGames) return { ok: false, error: 'Series complete: 5 games drafted.' };
    var next = clone(s);
    var picked = next.bluePicks.concat(next.redPicks);
    next.history.push({ game: next.game, bluePicks: next.bluePicks, redPicks: next.redPicks,
      blueBans: next.blueBans, redBans: next.redBans });
    // THE LAW: picks burn forever; bans walk free into the next game.
    picked.forEach(function (n) { if (next.burned.indexOf(n) < 0) next.burned.push(n); });
    next.game += 1; next.action = 0;
    next.bluePicks = []; next.redPicks = []; next.blueBans = []; next.redBans = [];
    return { ok: true, state: next, burnedNow: picked };
  }

  function playerOf(s, teamId, role) {
    var team = s.teams.filter(function (t) { return t.id === teamId; })[0];
    return team.players.filter(function (p) { return p.role === role; })[0];
  }
  function comfortOf(player, name) { return player.comfort[name] || 0; }

  // Remaining comfort options (comfort>=min) not burned/picked/banned.
  function remainingComfort(s, teamId, role, min) {
    min = min == null ? 3 : min;
    var p = playerOf(s, teamId, role), un = unavailable(s), out = [];
    Object.keys(p.comfort).forEach(function (n) {
      if (p.comfort[n] >= min && !un[n]) out.push({ name: n, comfort: p.comfort[n] });
    });
    return out.sort(function (a, b) { return b.comfort - a.comfort; });
  }

  // Exhaustion Clock: in which game does this player run out of comfort>=3?
  // Each remaining game consumes at least one of their options (their own pick),
  // and shared champions can be burned by the other team first.
  function exhaustion(s, teamId, role) {
    var left = remainingComfort(s, teamId, role, 3);
    var strong = remainingComfort(s, teamId, role, 4);
    var gl = gamesLeft(s);
    // Games they can still cover from comfort>=3, starting this game.
    var covers = Math.min(left.length, gl);
    var deathGame = left.length >= gl ? null : s.game + left.length;
    return {
      teamId: teamId, role: role, player: playerOf(s, teamId, role).name,
      comfortLeft: left.length, strongLeft: strong.length, options: left,
      gamesLeft: gl, covers: covers, deathGame: deathGame,
      status: left.length === 0 ? 'DEAD' : deathGame ? (deathGame <= s.game + 1 ? 'CRITICAL' : 'DYING') : 'SAFE'
    };
  }
  function allClocks(s) {
    var out = [];
    ['YOU', 'OPP'].forEach(function (tid) {
      ROLES.forEach(function (r) { out.push(exhaustion(s, tid, r)); });
    });
    return out;
  }

  function teamComfortSum(s, teamId, name) {
    var team = s.teams.filter(function (t) { return t.id === teamId; })[0];
    return team.players.reduce(function (acc, p) { return acc + comfortOf(p, name); }, 0);
  }
  function ownerRole(s, teamId, name) {
    var team = s.teams.filter(function (t) { return t.id === teamId; })[0];
    var best = null;
    team.players.forEach(function (p) {
      var c = comfortOf(p, name);
      if (c > 0 && (!best || c > best.comfort)) best = { player: p.name, role: p.role, comfort: c };
    });
    return best;
  }

  // ---- Recommendation engine: every score ships its evidence. ----
  function recommend(s, limit) {
    var t = turn(s);
    if (!t) return { turn: null, items: [] };
    var me = t.teamId, opp = me === 'YOU' ? 'OPP' : 'YOU';
    var gl = gamesLeft(s), un = unavailable(s), items = [];
    CHAMPIONS.forEach(function (c) {
      if (un[c.name]) return;
      var myOwner = ownerRole(s, me, c.name), oppOwner = ownerRole(s, opp, c.name);
      var myComfort = myOwner ? myOwner.comfort : 0;
      var oppComfort = oppOwner ? oppOwner.comfort : 0;
      // zero-signal champions stay as filler so a legal call always exists
      var oppClock = oppOwner ? exhaustion(s, opp, oppOwner.role) : null;
      var myClock = myOwner ? exhaustion(s, me, myOwner.role) : null;
      var scarcity = gl > 1 ? (s.maxGames - gl + 1) / s.maxGames : 1; // later = scarcer
      var score, verdict, evidence = [];
      if (t.kind === 'BAN') {
        // Ban = protect. Value: shield YOUR future comfort from being burned by
        // an opponent pick, deny a counter this game. Cost: you SAVE opponent
        // comfort for a later, thinner game.
        var bannedByMeBefore = s.history.some(function(h){return (me==='YOU'?h.blueBans:h.redBans).indexOf(c.name)>=0;});
        var protectMine = myComfort >= 4 && gl > 1 ? myComfort * 1.6 * (bannedByMeBefore ? 0.35 : 1) : 0;
        var denyNow = oppComfort * 1.1;
        var saveCost = oppComfort >= 4 && gl > 1 ? oppComfort * (1.4 + scarcity) : 0;
        var chokeWaste = oppClock && oppClock.comfortLeft <= gl && oppComfort >= 4 && gl > 1 ? 6 : 0;
        score = protectMine + denyNow - saveCost - chokeWaste;
        verdict = (myComfort===0 && oppComfort===0) ? 'FILL BAN — NO POOL SIGNAL' : protectMine >= 6 ? 'PROTECT YOUR FUTURE'
          : chokeWaste > 0 ? '⚠ SAVES THEIR CHOKE PICK'
          : saveCost > denyNow ? 'PROTECTS THEM — THINK TWICE' : 'DENY THIS GAME';
        if (myOwner) evidence.push('your ' + myOwner.role + ' comfort ' + myComfort + '/5 — a ban keeps it unburned for G' + (s.game + 1) + '+');
        if (oppOwner) evidence.push('opp ' + oppOwner.role + ' comfort ' + oppComfort + '/5, ' + oppClock.comfortLeft + ' comfort options left for ' + gl + ' games');
        if (saveCost > 0) evidence.push('cost: this ban SAVES it for them (bans return next game)');
        if (chokeWaste > 0) evidence.push('their ' + oppOwner.role + ' pool dies in G' + oppClock.deathGame + ' — do not rescue it');
        if (myComfort===0 && oppComfort===0) evidence.push('no comfort signal in either pool — a free ban that protects nothing');
      } else {
        // Pick = burn. Value: your comfort now + opponent comfort deleted forever.
        var burnValue = oppComfort * (1.1 + scarcity);
        var trap = oppComfort >= 4 && myComfort >= 2 && myComfort <= 3 ? 3 : 0;
        var chokeKill = oppClock && oppClock.deathGame && oppComfort >= 4 ? 6 : 0;
        var compNeed = compBonus(s, t.side, c);
        var myPicksNow = t.side === 'BLUE' ? s.bluePicks : s.redPicks;
        var roleFilled = myPicksNow.some(function(n){ return BY_NAME[n].role === c.role; });
        var rolePenalty = roleFilled ? 60 : 0;
        score = myComfort * 2.7 + burnValue + trap + chokeKill + compNeed - rolePenalty + (roleFilled ? 0 : 1.5);
        verdict = (myComfort===0 && oppComfort===0) ? 'EMERGENCY FILL — POOL IS EMPTY' : trap > 0 ? 'TRAP PICK — BURN THEIR SIGNATURE'
          : chokeKill > 0 ? 'CHOKE KILL — POOL DIES FASTER'
          : myComfort >= 4 ? 'SIGNATURE + BURN' : 'POOL BURN';
        if (myOwner) evidence.push('your ' + myOwner.role + ' comfort ' + myComfort + '/5');
        if (oppOwner) evidence.push('burns opp ' + oppOwner.role + ' comfort ' + oppComfort + '/5 FOREVER (' + oppClock.comfortLeft + ' options left, ' + gl + ' games)');
        if (trap > 0) evidence.push('you play it at ' + myComfort + '/5 — cheap price to delete their ' + oppComfort + '/5');
        if (compNeed > 0) evidence.push('fills comp need (+' + compNeed.toFixed(1) + ' damage/engage balance)');
        if (myComfort===0 && oppComfort===0) evidence.push('no comfort signal in either pool — fills ' + c.role + ', burns nothing that matters');
      }
      items.push({ champion: c.name, role: c.role, score: Math.round(score * 10) / 10,
        verdict: verdict, evidence: evidence, myComfort: myComfort, oppComfort: oppComfort });
    });
    items.sort(function (a, b) { return b.score - a.score; });
    return { turn: t, items: items.slice(0, limit || 5), all: items };
  }

  function compBonus(s, side, champ) {
    var picks = side === 'BLUE' ? s.bluePicks : s.redPicks;
    if (!picks.length) return champ.engage * 0.5;
    var ad = 0, ap = 0, eng = 0;
    picks.forEach(function (n) { var c = BY_NAME[n]; if (c.damage === 'AD') ad++; else ap++; eng += c.engage; });
    var bonus = 0;
    if (champ.damage === 'AP' && ap === 0) bonus += 2;
    if (champ.damage === 'AD' && ad === 0) bonus += 2;
    if (eng < 2) bonus += champ.engage * 0.8;
    return bonus;
  }

  // ---- Series solver: beam search over YOUR decisions, greedy opponent. ----
  // Objective: opponent exhaustion minus yours at series end + comfort drafted.
  function poolDifferential(s) {
    var mine = 0, theirs = 0;
    ROLES.forEach(function (r) {
      mine += remainingComfort(s, 'YOU', r, 3).length;
      theirs += remainingComfort(s, 'OPP', r, 3).length;
    });
    return mine - theirs;
  }
  function greedyAction(s) {
    var rec = recommend(s, 1);
    if (rec.items.length) return rec.items[0].champion;
    var un = unavailable(s);
    var any = CHAMPIONS.filter(function (c) { return !un[c.name]; })[0];
    return any ? any.name : null;
  }
  function solveSeries(s0, opts) {
    opts = opts || {};
    var beamWidth = opts.beamWidth || 24, branch = opts.branch || 4;
    var t0 = Date.now(), evaluated = 0;
    var beam = [{ state: clone(s0), line: [], value: poolDifferential(s0) * 2, drafted: 0 }];
    var guard = 0;
    while (beam.length && guard++ < 140) {
      var sample = beam[0].state;
      if (sample.game >= sample.maxGames && sample.action >= SEQUENCE.length) break;
      var nextBeam = [];
      beam.forEach(function (node) {
        var st = node.state;
        if (st.action >= SEQUENCE.length) {
          if (st.game >= st.maxGames) { nextBeam.push(node); return; }
          var ng = nextGame(st);
          if (ng.ok) nextBeam.push({ state: ng.state, line: node.line, drafted: node.drafted, value: node.drafted + poolDifferential(ng.state) * 2 });
          return;
        }
        var t = turn(st);
        if (t.teamId === 'OPP') {
          var champ = greedyAction(st); evaluated++;
          var r = applyAction(st, champ);
          if (r.ok) { var od = t.kind === 'PICK' ? teamComfortSum(st, 'OPP', champ) : 0;
            nextBeam.push({ state: r.state, line: node.line, drafted: node.drafted - od, value: node.drafted - od + poolDifferential(r.state) * 2 }); }
        } else {
          var rec = recommend(st, branch);
          var cands = rec.items.length ? rec.items : [{ champion: greedyAction(st), verdict: 'FILL', score: 0 }];
          cands.forEach(function (cand) {
            evaluated++;
            var r2 = applyAction(st, cand.champion);
            if (r2.ok) { var md = t.kind === 'PICK' ? teamComfortSum(st, 'YOU', cand.champion) : 0;
              nextBeam.push({
              state: r2.state,
              line: node.line.concat([{ game: st.game, kind: t.kind, champion: cand.champion, verdict: cand.verdict }]),
              drafted: node.drafted + md,
              value: node.drafted + md + poolDifferential(r2.state) * 2 + cand.score * 0.03
            }); }
          });
        }
      });
      nextBeam.sort(function (a, b) { return b.value - a.value; });
      // De-duplicate identical burned sets to keep the beam diverse.
      var seen = {}, dedup = [];
      nextBeam.forEach(function (n) {
        var key = n.state.burned.slice().sort().join('|') + '#' + n.state.game + '#' + n.state.action;
        if (!seen[key]) { seen[key] = true; dedup.push(n); }
      });
      beam = dedup.slice(0, beamWidth);
      if (!beam.length) break;
    }
    var best = beam[0] || { state: s0, line: [], value: 0 };
    return {
      line: best.line, finalDifferential: poolDifferential(best.state),
      startDifferential: poolDifferential(s0), draftedDifferential: best.drafted || 0, evaluated: evaluated,
      ms: Date.now() - t0, beamWidth: beamWidth, branch: branch,
      endClocks: allClocks(best.state), burnedTotal: best.state.burned.length +
        best.state.bluePicks.length + best.state.redPicks.length
    };
  }

  // ---- Import coach pools: CSV lines  team,role,player,champion,comfort ----
  function importCSV(text) {
    var teams = clone(SAMPLE_TEAMS), errors = [], applied = 0;
    String(text || '').split(/\r?\n/).forEach(function (line, i) {
      line = line.trim();
      if (!line || line[0] === '#') return;
      var parts = line.split(',').map(function (x) { return x.trim(); });
      if (parts.length < 5) { errors.push('line ' + (i + 1) + ': need team,role,player,champion,comfort'); return; }
      var team = teams.filter(function (t) { return t.id === parts[0].toUpperCase(); })[0];
      if (!team) { errors.push('line ' + (i + 1) + ': team must be YOU or OPP'); return; }
      var role = parts[1].toUpperCase();
      var player = team.players.filter(function (p) { return p.role === role; })[0];
      if (!player) { errors.push('line ' + (i + 1) + ': unknown role ' + role); return; }
      if (!BY_NAME[parts[3]]) { errors.push('line ' + (i + 1) + ': unknown champion ' + parts[3]); return; }
      var comfort = Math.max(0, Math.min(5, parseInt(parts[4], 10) || 0));
      player.name = parts[2] || player.name;
      if (comfort === 0) delete player.comfort[parts[3]]; else player.comfort[parts[3]] = comfort;
      team.tag = 'COACH IMPORT';
      applied++;
    });
    return { teams: teams, applied: applied, errors: errors };
  }

  function coachBrief(s) {
    var clocks = allClocks(s), rec = recommend(s, 3), lines = [];
    lines.push('POOL BURN — COACH BRIEF (Game ' + s.game + ' of ' + s.maxGames + ')');
    lines.push('Burned forever (' + s.burned.length + '): ' + (s.burned.join(', ') || 'none yet'));
    lines.push('Bans return next game. Picks never return. Ban to protect, pick to burn.');
    lines.push('');
    lines.push('EXHAUSTION CLOCKS (comfort>=3 options / games left):');
    clocks.forEach(function (c) {
      lines.push('  ' + c.teamId + ' ' + c.role + ' ' + c.player + ': ' + c.comfortLeft + '/' + c.gamesLeft +
        (c.deathGame ? ' — pool dies Game ' + c.deathGame : ' — safe'));
    });
    if (rec.turn) {
      lines.push('');
      lines.push('NEXT ' + rec.turn.kind + ' (' + rec.turn.side + ') — top calls:');
      rec.items.forEach(function (it, i) {
        lines.push('  ' + (i + 1) + '. ' + it.champion + ' — ' + it.verdict + ' (score ' + it.score + ')');
        it.evidence.forEach(function (e) { lines.push('     · ' + e); });
      });
    }
    lines.push('');
    lines.push('Data: ' + s.teams.map(function (t) { return t.label + ' [' + t.tag + ']'; }).join(' vs ') +
      '. Deterministic engine; human coach decides.');
    return lines.join('\n');
  }

  var api = { ROLES: ROLES, CHAMPIONS: CHAMPIONS, BY_NAME: BY_NAME, SAMPLE_TEAMS: SAMPLE_TEAMS,
    SEQUENCE: SEQUENCE, newSeries: newSeries, turn: turn, applyAction: applyAction,
    nextGame: nextGame, isAvailable: isAvailable, unavailable: unavailable,
    remainingComfort: remainingComfort, exhaustion: exhaustion, allClocks: allClocks,
    recommend: recommend, solveSeries: solveSeries, poolDifferential: poolDifferential,
    importCSV: importCSV, coachBrief: coachBrief, gamesLeft: gamesLeft };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.PoolBurn = api;
})(typeof window !== 'undefined' ? window : globalThis);
