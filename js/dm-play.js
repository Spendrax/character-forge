// DM page: the light, crawling rounds, acting on characters, rolls, notes and the story.
// Part of dm.js: it runs inside DMUI; K holds the names the files share.
(function (root) {
  'use strict';
  (root.DMUIParts = root.DMUIParts || {}).play = function (K) {
    var CONDS = K.CONDS,
      M = K.M,
      api = K.api,
      btn = K.btn,
      dm = K.dm,
      esc = K.esc,
      store = K.store,
      styleOf = K.styleOf,
      whoPills = K.whoPills;

    // ---------- the party's light (Shadowdark): one timer on every phone ----------
    function torchHtml(st) {
      if (api.game() !== 'sd' || !root.Torch) return '';
      return (
        '<div class="panel"><h3>The party’s light</h3>' +
        root.Torch.html(st.torch, 'dmTorch', esc, btn, st.torch ? st.torch.n : 'Torch') +
        '<p class="small muted">Real time: it burns while you play and shows on every player’s phone. Pause it for a break.</p></div>'
      );
    }
    // crawling rounds: a counter, with a reminder to check for a random encounter every few rounds (your choice)
    function crawl() {
      return (store.sdCrawl = store.sdCrawl || { n: 0, every: 3, die: 6, last: '' });
    }
    function crawlHtml() {
      var C = crawl(),
        due = C.n > 0 && C.every > 0 && C.n % C.every === 0;
      return (
        '<div class="panel sd-crawl"><h3>Crawling rounds</h3><div class="toolbar"><b class="mm-hpts">' +
        C.n +
        '</b>' +
        btn('dmCrawl', '+1 round', { v: 'next' }, 'btn primary') +
        btn('dmCrawl', '−1', { v: 'back' }, 'btn small') +
        btn('dmCrawl', 'Reset', { v: 'reset' }, 'btn small') +
        '</div>' +
        (due
          ? '<p class="notice">Round ' +
            C.n +
            ': time to check for a random encounter. ' +
            btn('dmCrawl', '🎲 d' + C.die, { v: 'roll' }, 'btn small primary') +
            '</p>'
          : '<p class="small muted">Next encounter check at round ' +
            (C.every > 0 ? (Math.floor(C.n / C.every) + 1) * C.every : '—') +
            '.</p>') +
        (C.last ? '<p class="small rest-msg">' + esc(C.last) + '</p>' : '') +
        '<div class="toolbar small"><label>Check every <input type="number" min="1" max="20" id="dm-crawl-every" data-dm="crawlEvery" value="' +
        C.every +
        '" style="width:4rem"> rounds</label><label>with a d<input type="number" min="2" max="100" id="dm-crawl-die" data-dm="crawlDie" value="' +
        C.die +
        '" style="width:4rem"></label></div><p class="small muted">How often and with which die: as your book or your table plays it.</p></div>'
      );
    }
    // ---------- acting on the players' characters: damage, healing, conditions, inspiration, rests, XP ----------
    function fxHtml(st) {
      var g = api.game(),
        conds = CONDS[g] || [],
        to = (M.fxTo = M.fxTo || {});
      return (
        '<div class="panel dm-fx"><h3>On their characters</h3><p class="small muted">Changes land on the players’ phones at once.</p>' +
        '<span class="small">Who:</span>' +
        whoPills(st, to, 'dmFxTo') +
        '<div class="toolbar"><input type="number" min="0" id="dm-amt" data-dm="amt" value="' +
        esc(M.amt || '') +
        '" placeholder="' +
        (g === 'mm' ? 'rank' : 'amount') +
        '" style="width:5.5rem">' +
        btn('dmFx', g === 'mm' ? '💥 Hit (damage rank)' : '💥 Damage', { v: 'dmg' }, 'btn small') +
        btn('dmFx', g === 'mm' ? '❤ Recover' : '❤ Heal', { v: 'heal' }, 'btn small') +
        '</div><div class="toolbar"><select data-dm="cond" aria-label="Condition">' +
        conds
          .map(function (c) {
            return '<option' + (M.cond === c ? ' selected' : '') + '>' + esc(c) + '</option>';
          })
          .join('') +
        '</select>' +
        btn('dmFx', 'Add', { v: 'condOn' }, 'btn small') +
        btn('dmFx', 'Remove', { v: 'condOff' }, 'btn small') +
        '</div><div class="toolbar">' +
        btn(
          'dmFx',
          g === 'dnd' ? '✨ Inspiration' : g === 'sd' ? '🍀 Luck token' : '✨ Hero point',
          { v: 'insp' },
          'btn small'
        ) +
        (g === 'dnd'
          ? btn('dmFx', '☾ Short rest', { v: 'rest:short' }, 'btn small') +
            btn('dmFx', '☀ Long rest', { v: 'rest:long' }, 'btn small')
          : g === 'pf2' || g === 'sf2' || g === 'sd'
            ? btn('dmFx', g === 'sd' ? '☾ Rest' : '☾ Rest for the night', { v: 'rest:long' }, 'btn small')
            : '') +
        '</div><div class="toolbar"><input type="number" min="0" id="dm-xp" data-dm="xp" value="' +
        esc(M.xp || '') +
        '" placeholder="' +
        (g === 'mm' ? 'points' : 'XP') +
        '" style="width:5.5rem">' +
        btn('dmFx', g === 'mm' ? 'Give power points' : 'Give XP', { v: 'xp' }, 'btn small') +
        (g === 'mm' ? '' : btn('dmFx', '🎉 Level up (milestone)', { v: 'level' }, 'btn small')) +
        (M.fxMsg ? '<span class="small rest-msg">' + esc(M.fxMsg) + '</span>' : '') +
        '</div></div>'
      );
    }
    // ---------- rolls: what the players roll in the app, and the DM's secret rolls for them ----------
    function rollsHtml(st) {
      var log = (st.log || []).slice(-25).reverse(),
        keys = {};
      st.players.forEach(function (p) {
        Object.keys((p.status && p.status.bon) || {}).forEach(function (k) {
          keys[k] = 1;
        });
      });
      var list = Object.keys(keys).sort(function (a, b) {
        return /^Passive|^Perception/.test(b) - /^Passive|^Perception/.test(a) || (a < b ? -1 : 1);
      });
      if (!M.sec || !keys[M.sec]) M.sec = list[0] || '';
      return (
        '<div class="panel"><h3>Secret roll</h3><p class="small muted">Roll for the players without them knowing: noticing a trap, seeing through a lie. Only you see the results.</p>' +
        (list.length
          ? '<div class="toolbar"><select data-dm="sec" aria-label="What to roll">' +
            list
              .map(function (k) {
                return '<option' + (M.sec === k ? ' selected' : '') + '>' + esc(k) + '</option>';
              })
              .join('') +
            '</select>' +
            btn('dmSecret', '🎲 Roll secretly', {}, 'btn small primary') +
            '</div><span class="small">For:</span>' +
            whoPills(st, (M.secTo = M.secTo || {}), 'dmSecTo') +
            (M.secRes
              ? '<ul class="dm-ans">' +
                M.secRes
                  .map(function (r) {
                    return (
                      '<li>' +
                      esc(r.n) +
                      ': <b>' +
                      r.total +
                      '</b> <span class="small muted">' +
                      (r.passive ? 'passive' : 'd20 ' + r.roll + ' ' + (r.b >= 0 ? '+' : '') + r.b) +
                      '</span></li>'
                    );
                  })
                  .join('') +
                '</ul><p class="small muted">' +
                esc(M.secLabel) +
                '</p>'
              : '')
          : '<p class="small muted">The players’ bonuses arrive once their phones have joined.</p>') +
        '</div><div class="panel"><div class="toolbar" style="margin:0"><h3 style="margin:0">Table rolls</h3><span class="spacer"></span>' +
        (log.length ? btn('dmLogClear', 'Clear', {}, 'btn tiny') : '') +
        '</div>' +
        (log.length
          ? '<ul class="tbl-log">' +
            log
              .map(function (r) {
                return (
                  '<li><span class="small muted">' +
                  clock(r.at) +
                  '</span> <b>' +
                  esc(r.name) +
                  '</b> ' +
                  esc(r.label) +
                  ': <b>' +
                  r.total +
                  '</b> <span class="small muted">' +
                  esc(r.detail) +
                  (r.dmOnly ? ' · only you' : '') +
                  '</span></li>'
                );
              })
              .join('') +
            '</ul>'
          : '<p class="small muted">Rolls the players make with the app’s dice show up here (each player chooses: everyone, only you, or not shared).</p>') +
        '</div>'
      );
    }
    function clock(t) {
      var d = new Date(t);
      return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2);
    }
    // ---------- notes shared with the DM, and the DM's notes to the players ----------
    function notesHtml(st) {
      var got = (st.notes || []).filter(function (n) {
          return n.from !== 'dm';
        }),
        sent = (st.notes || []).filter(function (n) {
          return n.from === 'dm';
        });
      return (
        '<div class="panel"><h3>Shared notes</h3>' +
        (got.length
          ? got
              .slice()
              .reverse()
              .map(function (n) {
                return (
                  '<div class="tbl-note"><b>' +
                  esc(n.title || 'A note') +
                  '</b> <span class="small muted">from ' +
                  esc(n.fromName) +
                  (n.to === 'all' ? ', to everyone' : '') +
                  '</span><div class="small" style="' +
                  styleOf(st, n.from) +
                  '">' +
                  esc(n.text).replace(/\n/g, '<br>') +
                  '</div></div>'
                );
              })
              .join('')
          : '<p class="small muted">Notes the players share with you (or with everyone) show up here.</p>') +
        '<div class="tbl-note-new"><b class="small">Share a note with the players</b><input type="text" id="dm-ntitle" data-dm="ntitle" value="' +
        esc(M.ntitle || '') +
        '" placeholder="Title"><textarea id="dm-ntext" data-dm="ntext" rows="3" placeholder="A clue, a map description, a letter they found… They can save it to their notes.">' +
        esc(M.ntext || '') +
        '</textarea><span class="small">For:</span>' +
        whoPills(st, (M.nTo = M.nTo || {}), 'dmNTo') +
        '<div class="toolbar">' +
        btn('dmNote', 'Share', {}, 'btn small primary') +
        '</div></div>' +
        (sent.length
          ? '<p class="small muted">You shared: ' +
            sent
              .map(function (n) {
                return esc(n.title || 'a note') + ' ' + btn('dmNoteDrop', '✕', { v: n.nid }, 'btn tiny');
              })
              .join(' · ') +
            '</p>'
          : '') +
        '</div>'
      );
    }
    // ---------- story: the people and quests the players know about, and the session log and recap ----------
    function lore() {
      var L = (store.dmLore = store.dmLore || {});
      return (L[api.game()] = L[api.game()] || []);
    }
    function revealed() {
      return lore().reduce(function (out, l) {
        if (l.shown) out.push({ lid: l.lid, kind: l.kind, name: l.name, text: l.text, done: l.done, pic: l.pic });
        return out;
      }, []);
    }
    function pushLore(st) {
      var want = JSON.stringify(revealed());
      if (st && JSON.stringify(st.lore || []) !== want && M.loreSent !== want) {
        M.loreSent = want;
        dm({ lore: JSON.parse(want) });
      }
    }
    function loreHtml() {
      var L = lore(),
        E = M.loreEdit,
        row = function (l) {
          if (E === l.lid)
            return (
              '<div class="dm-lore editing"><input type="text" id="dm-l-name" data-dml="name" value="' +
              esc(l.name) +
              '" placeholder="Name"><textarea id="dm-l-text" data-dml="text" rows="2" placeholder="What the players know (they see this)">' +
              esc(l.text || '') +
              '</textarea><textarea id="dm-l-secret" data-dml="secret" rows="2" placeholder="Your private notes (only you see these)">' +
              esc(l.secret || '') +
              '</textarea><div class="toolbar">' +
              (l.kind === 'npc'
                ? '<label class="btn small">🖼 ' +
                  (l.pic ? 'Change' : 'Add') +
                  ' a portrait<input type="file" id="dmLorePic" accept="image/*" hidden></label>'
                : '') +
              btn('dmLoreDone', 'Done', {}, 'btn small primary') +
              btn('dmLoreRm', 'Delete', { v: l.lid }, 'btn small danger') +
              '</div></div>'
            );
          return (
            '<div class="dm-lore' +
            (l.shown ? ' shown' : '') +
            '">' +
            (l.pic ? '<img src="' + l.pic + '" alt="">' : '') +
            '<div class="dm-lore-what"><b>' +
            esc(l.name || 'Unnamed') +
            '</b>' +
            (l.done ? ' <span class="small good">✓ done</span>' : '') +
            (l.text ? '<div class="small">' + esc(l.text) + '</div>' : '') +
            (l.secret ? '<div class="small muted">🔒 ' + esc(l.secret) + '</div>' : '') +
            '</div><div class="se-btns">' +
            btn('dmLoreShow', l.shown ? '👁 Shown' : 'Hidden', { v: l.lid }, 'btn small' + (l.shown ? ' primary' : '')) +
            (l.kind === 'quest' ? btn('dmLoreDoneQ', l.done ? 'Not done' : 'Done ✓', { v: l.lid }, 'btn small') : '') +
            btn('dmLoreEdit', 'Edit', { v: l.lid }, 'btn small') +
            '</div></div>'
          );
        };
      var npcs = L.filter(function (l) {
          return l.kind === 'npc';
        }),
        quests = L.filter(function (l) {
          return l.kind === 'quest';
        });
      return (
        '<div class="panel"><h3>People and quests</h3><p class="small muted">Keep your NPCs and quests here. Tap <b>Hidden</b> to show one to the players: they see the name, what they know and the portrait, never your private notes.</p>' +
        '<h4>Quests</h4>' +
        (quests.map(row).join('') || '<p class="small muted">None yet.</p>') +
        btn('dmLoreAdd', '+ Quest', { v: 'quest' }, 'btn small') +
        '<h4>People</h4>' +
        (npcs.map(row).join('') || '<p class="small muted">None yet.</p>') +
        btn('dmLoreAdd', '+ Person', { v: 'npc' }, 'btn small') +
        '</div>'
      );
    }
    function sessionHtml(st) {
      var ev = st.events || [];
      return (
        '<div class="panel"><h3>Session log</h3><p class="small muted">Kept as you play: who joined, fights, loot, roll-offs.</p>' +
        (ev.length
          ? '<ul class="dm-events">' +
            ev
              .slice(-40)
              .reverse()
              .map(function (e) {
                return '<li><span class="small muted">' + clock(e.at) + '</span> ' + esc(e.text) + '</li>';
              })
              .join('') +
            '</ul>'
          : '') +
        '<h4>Recap</h4><textarea id="dm-recap" data-dm="recap" rows="5" placeholder="What happened tonight. It goes into every player’s notes.">' +
        esc(M.recap || '') +
        '</textarea><div class="toolbar">' +
        btn('dmRecapFill', 'Start from the log', {}, 'btn small') +
        btn('dmRecap', 'Send to everyone’s notes', {}, 'btn small primary') +
        btn('dmNewSession', 'New session (clear the log)', {}, 'btn small') +
        '</div>' +
        (M.recapMsg ? '<p class="small rest-msg">' + esc(M.recapMsg) + '</p>' : '') +
        '</div>'
      );
    }
    var TABS = [
      ['table', 'Table'],
      ['talk', 'Messages and notes'],
      ['rolls', 'Rolls'],
      ['story', 'Story']
    ];
    K.TABS = TABS;
    K.clock = clock;
    K.crawl = crawl;
    K.crawlHtml = crawlHtml;
    K.fxHtml = fxHtml;
    K.lore = lore;
    K.loreHtml = loreHtml;
    K.notesHtml = notesHtml;
    K.pushLore = pushLore;
    K.rollsHtml = rollsHtml;
    K.sessionHtml = sessionHtml;
    K.torchHtml = torchHtml;
  };
})(typeof window !== 'undefined' ? window : globalThis);
