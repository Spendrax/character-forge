// Shadowdark: the character list and sheet (its tabs, play, the GM's view).
// Part of sd.js: it runs inside SDUI; K holds the names the files share.
(function (root) {
  'use strict';
  (root.SDUIParts = root.SDUIParts || {}).sheet = function (K) {
    var AB = K.AB,
      AB_NAME = K.AB_NAME,
      ALIGN = K.ALIGN,
      CONDS = K.CONDS,
      S = K.S,
      TABS = K.TABS,
      U = K.U,
      api = K.api,
      area = K.area,
      btn = K.btn,
      cur = K.cur,
      derive = K.derive,
      esc = K.esc,
      field = K.field,
      fmt = K.fmt,
      str = K.str,
      uid = K.uid;

    function top(c) {
      var s = S();
      return (
        '<div class="toolbar mm-top"><select data-sdchar="1" aria-label="Character">' +
        s.chars
          .map(function (x) {
            return (
              '<option value="' +
              x.id +
              '"' +
              (x.id === c.id ? ' selected' : '') +
              '>' +
              esc(x.name || 'Unnamed character') +
              (x.fromTable ? ' 📱' : '') +
              '</option>'
            );
          })
          .join('') +
        '</select>' +
        btn('sdNew', '+ New', {}, 'btn small') +
        btn('sdImport', '⇩ Import from Shadowdarklings', {}, 'btn small') +
        btn('sdDup', 'Duplicate', {}, 'btn small') +
        (U.confirmDel
          ? btn('sdDel', 'Delete ' + esc(c.name || 'this character') + '?', {}, 'btn small danger') +
            btn('sdDelNo', 'Keep', {}, 'btn small')
          : btn('sdDelAsk', 'Delete', {}, 'btn small')) +
        '<input type="file" id="sdImportFile" accept=".json,application/json" hidden></div>' +
        (U.msg ? '<p class="panel small rest-msg">' + esc(U.msg) + '</p>' : '') +
        (U.reimport
          ? '<div class="panel bk-confirm"><p><b>' +
            esc(c.name) +
            '</b> is already here. Update it from Shadowdarklings (level, stats, talents, spells, gear), keeping your hit points, luck, notes and the damage you typed? Or add it as a new character?</p><div class="toolbar">' +
            btn('sdReUpdate', 'Update ' + esc(c.name), {}, 'btn primary') +
            btn('sdReNew', 'Add as new', {}, 'btn') +
            btn('sdReNo', 'Cancel', {}, 'btn') +
            '</div></div>'
          : '') +
        (c.fromTable
          ? '<p class="panel small rest-msg">📱 ' +
            esc((c.fromTable.player || 'A player') + '’s sheet, sent from their phone') +
            '. It is replaced each time they connect to your table.</p>'
          : '')
      );
    }
    function chars() {
      var c = cur(),
        d = derive(c),
        body = { char: charTab, talents: talentsTab, gear: gearTab, notes: notesTab, play: playTab }[U.tab] || charTab;
      return (
        '<main class="mm-main sd-main">' +
        top(c) +
        '<div class="sd-bar"><b>' +
        esc(c.name || 'Unnamed') +
        '</b><span>' +
        esc([c.ancestry, c.cls, c.level ? 'level ' + c.level : ''].filter(Boolean).join(' · ')) +
        '</span><span>HP <b>' +
        d.hp +
        '</b>/' +
        (+c.hpMax || 0) +
        '</span><span>AC <b>' +
        (+c.ac || 0) +
        '</b></span><span>Luck <b>' +
        (+c.luck || 0) +
        '</b></span><span' +
        (d.over ? ' class="bad"' : '') +
        '>Slots <b>' +
        d.used +
        '</b>/' +
        d.slots +
        '</span></div>' +
        '<nav class="steps mm-tabs">' +
        TABS.map(function (t) {
          return btn('sdTab', t[1], { v: t[0] }, 'step' + (U.tab === t[0] ? ' on' : ''));
        }).join('') +
        '</nav><div class="mm-body">' +
        body(c, d) +
        '</div></main>'
      );
    }
    function charTab(c, d) {
      var h =
        '<div class="panel"><h3>Who</h3><div class="row">' +
        field('name', c.name, 'Name', 'Character name') +
        field('title', c.title, 'Title', 'From your class and level') +
        '</div><div class="row">' +
        field('ancestry', c.ancestry, 'Ancestry', 'Human, dwarf, elf…') +
        field('cls', c.cls, 'Class', 'Fighter, priest, thief, wizard…') +
        '</div><div class="row">' +
        field('level', c.level, 'Level', '', 'number') +
        field('xp', c.xp, 'XP (next level at ' + d.next + ')', '', 'number') +
        '</div><div class="row">' +
        field('background', c.background, 'Background', '') +
        field('deity', c.deity, 'Deity', '') +
        '</div>' +
        field('languages', c.languages, 'Languages', 'Common, …', null, true) +
        '<div class="field"><span>Alignment</span><div class="pills">' +
        ALIGN.map(function (a) {
          return btn('sdAlign', a, { v: a }, 'pill small' + (c.alignment === a ? ' on' : ''));
        }).join('') +
        '</div></div>' +
        (+c.xp >= d.next && c.level < 10
          ? '<p class="notice">Enough XP for the next level: see Session, Level up.</p>'
          : '') +
        '</div>';
      h +=
        '<div class="panel"><h3>Stats</h3><div class="sd-stats">' +
        AB.map(function (a) {
          return (
            '<label class="sd-stat"><span>' +
            a +
            '</span><input type="number" min="1" max="30" id="sd-st-' +
            a +
            '" data-sdn="stats.' +
            a +
            '" value="' +
            (+c.stats[a] || 0) +
            '"><b>' +
            fmt(d.mods[a]) +
            '</b></label>'
          );
        }).join('') +
        '</div><div class="toolbar">' +
        btn('sdRollStats', '🎲 Roll 3d6 for each, in order', {}, 'btn small') +
        (U.statsAsk
          ? btn('sdRollStats', 'Replace all six?', { v: 'yes' }, 'btn small danger') +
            btn('sdRollNo', 'Keep them', {}, 'btn small')
          : '') +
        '</div>' +
        (U.rolled ? '<p class="small rest-msg">' + esc(U.rolled) + '</p>' : '') +
        '</div>';
      h +=
        '<div class="panel"><h3>Defense</h3><div class="row">' +
        field('hpMax', c.hpMax, 'Hit points (maximum)', '', 'number') +
        field('ac', c.ac, 'Armor class', '', 'number') +
        '</div>' +
        field('acNote', c.acNote, 'Armor', 'What you wear, shield…', null, true) +
        '</div>';
      h +=
        '<div class="panel"><h3>Attacks</h3>' +
        (d.attacks.length
          ? d.attacks
              .map(function (x, i) {
                var a = x.a;
                return (
                  '<div class="sd-atk"><div class="row">' +
                  field('attacks.' + i + '.n', a.n, 'Weapon or attack', 'Longsword') +
                  field('attacks.' + i + '.dmg', a.dmg, 'Damage', '1d8') +
                  '</div><div class="toolbar"><span class="small">Uses</span>' +
                  ['STR', 'DEX', '']
                    .map(function (s) {
                      return btn(
                        'sdAtkStat',
                        s || 'none',
                        { v: i, s: s },
                        'pill small' + ((a.stat || '') === s ? ' on' : '')
                      );
                    })
                    .join('') +
                  '<label class="small">Extra <input type="number" id="sd-atk-x-' +
                  i +
                  '" data-sdn="attacks.' +
                  i +
                  '.extra" value="' +
                  (+a.extra || 0) +
                  '" style="width:4rem"></label><b>Attack ' +
                  fmt(x.bonus) +
                  '</b><span class="spacer"></span>' +
                  btn('sdRm', '✕', { v: 'attacks', i: i }, 'btn small') +
                  '</div></div>'
                );
              })
              .join('')
          : '<p class="small muted">No attacks yet.</p>') +
        btn('sdAdd', '+ Add an attack', { v: 'attacks' }, 'btn small') +
        '<p class="small muted">Attack = the stat’s modifier + extra (talents, magic weapons). Damage as in your book.</p></div>';
      return h;
    }
    function talentsTab(c, d) {
      var h =
        '<div class="panel"><h3>Talents and class features</h3>' +
        (c.talents.length
          ? c.talents
              .map(function (t, i) {
                return (
                  '<div class="sd-item"><div class="row">' +
                  field('talents.' + i + '.n', t.n, 'Name', '') +
                  field('talents.' + i + '.lvl', t.lvl, 'Gained at level', '', 'number') +
                  '</div>' +
                  area('talents.' + i + '.t', t.t, 'What it does', 'In your own words, or as your book says', 2) +
                  '<div class="toolbar">' +
                  (t.src ? '<span class="small muted">' + esc(t.src) + '</span>' : '') +
                  '<span class="spacer"></span>' +
                  btn('sdRm', 'Remove', { v: 'talents', i: i }, 'btn small') +
                  '</div></div>'
                );
              })
              .join('')
          : '<p class="small muted">Add your class features and the talents you rolled.</p>') +
        btn('sdAdd', '+ Add a talent', { v: 'talents' }, 'btn small') +
        '</div>';
      h +=
        '<div class="panel"><h3>Spells</h3><div class="toolbar"><span class="small">Spellcasting stat</span>' +
        ['INT', 'WIS', 'CHA', '']
          .map(function (s) {
            return btn('sdSpellStat', s || 'none', { v: s }, 'pill small' + ((c.spellStat || '') === s ? ' on' : ''));
          })
          .join('') +
        (c.spellStat
          ? '<label class="small">Extra <input type="number" id="sd-spb" data-sdn="spellBonus" value="' +
            (+c.spellBonus || 0) +
            '" style="width:4rem"></label><b>Spellcasting ' +
            fmt(d.spell) +
            '</b>'
          : '') +
        '</div>' +
        (c.spells.length
          ? c.spells
              .map(function (s, i) {
                return (
                  '<div class="sd-item"><div class="row">' +
                  field('spells.' + i + '.n', s.n, 'Spell', '') +
                  field('spells.' + i + '.tier', s.tier, 'Tier', '', 'number') +
                  '</div>' +
                  area('spells.' + i + '.note', s.note, 'Notes', 'Range, duration, what it does (from your book)', 2) +
                  '<div class="toolbar"><span class="spacer"></span>' +
                  btn('sdRm', 'Remove', { v: 'spells', i: i }, 'btn small') +
                  '</div></div>'
                );
              })
              .join('')
          : '<p class="small muted">No spells. Add the ones your character knows.</p>') +
        btn('sdAdd', '+ Add a spell', { v: 'spells' }, 'btn small') +
        '</div>';
      return h;
    }
    function gearTab(c, d) {
      return (
        '<div class="panel"><h3>Gear slots <span class="' +
        (d.over ? 'bad' : 'muted') +
        '">' +
        d.used +
        ' / ' +
        d.slots +
        '</span></h3>' +
        (d.over ? '<p class="notice">Over your gear slots: you are carrying too much.</p>' : '') +
        '<div class="sd-gear">' +
        c.gear
          .map(function (g, i) {
            return (
              '<div class="sd-grow"><input type="text" id="sd-g-n-' +
              i +
              '" data-sdf="gear.' +
              i +
              '.n" value="' +
              esc(g.n) +
              '" placeholder="Item" aria-label="Item"><input type="number" min="0" id="sd-g-q-' +
              i +
              '" data-sdn="gear.' +
              i +
              '.qty" value="' +
              (+g.qty || 0) +
              '" aria-label="How many" title="How many"><input type="number" min="0" step="0.5" id="sd-g-s-' +
              i +
              '" data-sdn="gear.' +
              i +
              '.slots" value="' +
              (+g.slots || 0) +
              '" aria-label="Slots" title="Slots it takes">' +
              btn('sdRm', '✕', { v: 'gear', i: i }, 'btn small') +
              '<input type="text" class="sd-gnote" id="sd-g-t-' +
              i +
              '" data-sdf="gear.' +
              i +
              '.note" value="' +
              esc(g.note || '') +
              '" placeholder="Note" aria-label="Note"></div>'
            );
          })
          .join('') +
        '</div><div class="small muted sd-ghead">Item · how many · slots it takes</div>' +
        btn('sdAdd', '+ Add an item', { v: 'gear' }, 'btn small') +
        '<div class="row" style="margin-top:.6rem">' +
        field('slotsMax', c.slotsMax || '', 'Total slots (empty: STR or 10, the higher)', String(d.slots), 'number') +
        '</div></div><div class="panel"><h3>Coins</h3><div class="row">' +
        field('coins.gp', c.coins.gp, 'Gold (gp)', '', 'number') +
        field('coins.sp', c.coins.sp, 'Silver (sp)', '', 'number') +
        field('coins.cp', c.coins.cp, 'Copper (cp)', '', 'number') +
        '</div></div>'
      );
    }
    function notesTab(c) {
      var css = root.NoteStyle ? root.NoteStyle.css(c.noteStyle) : '';
      return (
        '<div class="panel"><h3>Notes</h3><label class="field"><span>Your notes</span><textarea id="sd-notes" data-sdf="notes" rows="10" style="' +
        css +
        '">' +
        esc(c.notes || '') +
        '</textarea></label></div>' +
        (root.NoteStyle
          ? '<div class="panel"><h3>How your notes look</h3>' +
            root.NoteStyle.picker(c.noteStyle, 'sdNoteStyle') +
            '</div>'
          : '')
      );
    }
    // what the GM's table sees and does (js/table-ui.js)
    function who(c, d) {
      var T = c.track;
      return {
        key: c.id,
        gm: 'GM',
        name: c.name,
        init: d.mods.DEX,
        bonus: function (a) {
          return a.kind === 'check' || a.kind === 'save' ? d.mods[a.key] || 0 : 0;
        },
        status: function () {
          var bon = {};
          AB.forEach(function (a) {
            bon[a] = d.mods[a];
          });
          return {
            hp: d.hp,
            max: +c.hpMax || 0,
            ac: +c.ac || 0,
            conds: Object.keys(T.conds || {}),
            txt: 'Level ' + (c.level || 1) + ' · luck ' + (+c.luck || 0),
            bon: bon
          };
        },
        take: function (g) {
          ['gp', 'sp', 'cp'].forEach(function (k) {
            var v = Math.max(0, Math.min(1e7, Math.floor(+(g.coins || {})[k] || 0)));
            if (v) c.coins[k] = (+c.coins[k] || 0) + v;
          });
          (g.items || []).slice(0, 20).forEach(function (i) {
            if (i && i.n) c.gear.push({ id: uid(), n: str(i.n, 80), qty: 1, slots: 1, note: 'From the GM' });
          });
        },
        effect: function (f) {
          if (f.k === 'dmg' || f.k === 'heal') {
            var v = Math.abs(+f.n || 0);
            setHp(c, d.hp + (f.k === 'dmg' ? -v : v), f.k === 'dmg');
            return {
              msg:
                (f.k === 'dmg' ? 'You take ' + v + ' damage.' : 'You heal ' + v + ' hit points.') +
                (T.hp === 0 ? ' You are at 0 HP!' : '')
            };
          }
          if (f.k === 'cond') {
            T.conds = T.conds || {};
            if (f.on) T.conds[f.c] = 1;
            else delete T.conds[f.c];
            return { msg: (f.on ? 'You are now ' : 'No longer ') + String(f.c).toLowerCase() + '.' };
          }
          if (f.k === 'insp') {
            c.luck = (+c.luck || 0) + 1;
            return { msg: 'The GM gives you a luck token! 🍀' };
          }
          if (f.k === 'rest') {
            rest(c);
            return { msg: 'You rest: hit points back to full, and your lost spells come back.' };
          }
          if (f.k === 'xp') {
            c.xp = (+c.xp || 0) + (+f.n || 0);
            return { msg: 'You gain ' + f.n + ' XP (now ' + c.xp + ').', level: c.xp >= (+c.level || 1) * 10 };
          }
          if (f.k === 'level') return { msg: 'The GM says: level up!', level: true };
          return null;
        },
        levelUp: function () {
          U.tab = 'play';
          U.lvl = { hp: '', tn: '', tt: '' };
        },
        notes: function () {
          return c.notes ? [{ id: 'notes', title: (c.name || 'Character') + ' notes', text: c.notes }] : [];
        },
        addNote: function (title, text) {
          c.notes = (c.notes ? c.notes + '\n\n' : '') + String(title || 'From the table') + ':\n' + String(text || '');
        },
        rest: [['long', 'Rest']],
        style: c.noteStyle,
        sheet: function () {
          var x = JSON.parse(JSON.stringify(c));
          delete x.notes;
          return { game: 'sd', data: x };
        }
      };
    }
    // hit points change: at 0 the dying countdown starts, above 0 it ends; a hit while focusing asks for a check
    function setHp(c, hp, hurt) {
      var T = c.track,
        was = derive(c).hp;
      T.hp = Math.max(0, Math.min(+c.hpMax || 0, hp));
      T.conds = T.conds || {};
      if (T.hp === 0 && was > 0) {
        T.conds.Dying = 1;
        T.dying = { left: '', turns: 0 };
      } else if (T.hp > 0 && T.dying) {
        delete T.conds.Dying;
        T.dying = null;
      }
      if (hurt && T.focus && T.hp > 0) T.focusHit = true;
      if (T.hp === 0 && T.focus) T.focus = null;
    }
    // a torch in the gear: one fewer (its slots shrink with it)
    function useTorch(c) {
      var g = (c.gear || []).filter(function (x) {
        return /torch/i.test(x.n || '') && +x.qty > 0;
      })[0];
      if (!g) return 'No torch in your gear: lit anyway.';
      var q = +g.qty;
      if (+g.slots > 0) g.slots = Math.round(((+g.slots * (q - 1)) / q) * 2) / 2;
      g.qty = q - 1;
      return g.qty ? 'One torch used: ' + g.qty + ' left.' : 'That was your last torch!';
    }
    function rest(c) {
      c.track.hp = null;
      c.track.dying = null;
      if (c.track.conds) delete c.track.conds.Dying;
      (c.spells || []).forEach(function (s) {
        s.lost = false;
      });
    }
    function rollBtn(label, bonus, l) {
      return btn('sdRoll', esc(label) + ' ' + fmt(bonus), { v: bonus, l: l || label }, 'btn small');
    }
    function playTab(c, d) {
      var T = c.track,
        h = '<h2>Session</h2>' + (api.tp ? api.tp.html(who(c, d)) : '');
      if (U.lvl)
        h +=
          '<div class="panel levelup"><h3>⬆ Level ' +
          (+c.level || 1) +
          ' → ' +
          ((+c.level || 1) + 1) +
          '</h3><p class="small">Roll your class’s hit die and add your Constitution modifier (' +
          fmt(d.mods.CON) +
          '); you gain at least 1. Then roll on your class’s talent table if your book says so at this level.</p><div class="row">' +
          '<label class="field"><span>Hit points gained</span><input type="number" min="1" id="sd-lvl-hp" data-sdlvl="hp" value="' +
          esc(U.lvl.hp) +
          '"></label><label class="field"><span>New talent (optional)</span><input type="text" id="sd-lvl-tn" data-sdlvl="tn" value="' +
          esc(U.lvl.tn) +
          '" placeholder="Talent name"></label></div>' +
          '<label class="field"><span>What it does</span><input type="text" id="sd-lvl-tt" data-sdlvl="tt" value="' +
          esc(U.lvl.tt) +
          '"></label><div class="toolbar">' +
          btn('sdLvlOk', '✓ Level up', {}, 'btn primary') +
          btn('sdLvlNo', 'Cancel', {}, 'btn') +
          '</div></div>';
      h +=
        '<div class="panel"><h3>❤ Hit points</h3><div class="sd-hp"><b>' +
        d.hp +
        '</b> / ' +
        (+c.hpMax || 0) +
        '</div><div class="toolbar">' +
        ['-5', '-1', '+1', '+5']
          .map(function (v) {
            return btn('sdHp', v.replace('-', '−'), { v: v }, 'btn small');
          })
          .join('') +
        btn('sdRest', '☾ Rest', {}, 'btn small') +
        (U.lvl ? '' : btn('sdLvl', '⬆ Level up', {}, 'btn small primary')) +
        '</div>' +
        '</div>';
      if (T.dying) {
        var Dy = T.dying;
        h +=
          '<div class="panel sd-dying"><h3>💀 Dying</h3>' +
          (Dy.stable
            ? '<p>Stabilized: you stay at 0 HP but no longer count down.</p>'
            : '<p class="small">How many rounds you have is in your book (it uses your Constitution). Type it, then tap <b>Next turn</b> each time your turn comes.</p><div class="toolbar"><label class="small">Rounds left <input type="number" min="0" id="sd-die-left" data-sdn="track.dying.left" value="' +
              esc(Dy.left) +
              '" style="width:4.5rem"></label>' +
              btn('sdDieTurn', 'Next turn', {}, 'btn small primary') +
              btn('sdRoll', '🎲 d20', { v: 0, l: 'Dying roll' }, 'btn small') +
              '</div>' +
              (Dy.left !== '' && +Dy.left === 0
                ? '<p class="notice">No rounds left: see your book.</p>'
                : '<p class="small muted">Turns so far: ' + (+Dy.turns || 0) + '</p>')) +
          '<div class="toolbar">' +
          (Dy.stable ? '' : btn('sdDieStable', 'Stabilized', {}, 'btn small')) +
          btn('sdDieUp', 'Back up (1 HP)', {}, 'btn small') +
          '</div></div>';
      }
      if (T.focus) {
        var fdc = 10 + (+T.focus.tier || 1);
        h +=
          '<div class="panel sd-focus"><h3>🎯 Focusing on ' +
          esc(T.focus.n || 'a spell') +
          '</h3>' +
          (T.focusHit
            ? '<p class="notice">You were hurt while focusing: does your focus hold? Check your book.</p>'
            : '<p class="small">Each of your turns, roll to keep it going (DC ' + fdc + ').</p>') +
          '<div class="toolbar">' +
          (d.spell != null
            ? btn(
                'sdRoll',
                '🎲 Focus check ' + fmt(d.spell),
                { v: d.spell, l: 'Focus: ' + T.focus.n + ' (DC ' + fdc + ')' },
                'btn small primary'
              )
            : '') +
          (T.focusHit ? btn('sdFocusKeep', 'It holds', {}, 'btn small') : '') +
          btn('sdFocusDrop', 'Drop it', {}, 'btn small') +
          '</div></div>';
      }
      h +=
        '<div class="panel"><h3>🍀 Luck tokens</h3><div class="toolbar">' +
        btn('sdLuck', '−', { v: -1 }, 'btn') +
        '<b class="mm-hpts">' +
        (+c.luck || 0) +
        '</b>' +
        btn('sdLuck', '+', { v: 1 }, 'btn') +
        '</div></div>';
      h +=
        '<div class="panel"><h3>Your light</h3>' +
        (root.Torch ? root.Torch.html(T.torch, 'sdTorch', esc, btn, T.torch ? T.torch.n : 'Torch') : '') +
        (U.torchMsg ? '<p class="small rest-msg">' + esc(U.torchMsg) + '</p>' : '') +
        (function () {
          var t = (c.gear || []).reduce(function (n, g) {
            return /torch/i.test(g.n || '') ? n + (+g.qty || 0) : n;
          }, 0);
          return (
            '<p class="small">Torches in your gear: <b' +
            (t <= 1 ? ' class="bad"' : '') +
            '>' +
            t +
            '</b>' +
            (t === 1 ? ' (your last one!)' : '') +
            '</p>'
          );
        })() +
        (!T.torch || !root.Torch.left(T.torch)
          ? '<div class="toolbar"><input type="text" id="sd-light-n" data-sdui="lightName" value="' +
            esc(U.lightName || '') +
            '" placeholder="Lantern, light spell…" style="flex:1;min-width:9rem">' +
            btn('sdTorch', 'Light it (1 hour)', { v: 'other' }, 'btn small') +
            '</div>'
          : '') +
        '<p class="small muted">Lighting a torch takes one from your gear. A lantern or a spell doesn’t. When your GM runs the party’s light at the table, it shows in the table box above.</p></div>';
      h +=
        '<div class="panel"><h3>Checks</h3><div class="toolbar">' +
        AB.map(function (a) {
          return rollBtn(a, d.mods[a], AB_NAME[a] + ' check');
        }).join('') +
        '</div>' +
        (d.attacks.length
          ? '<h4>Attacks</h4><ul class="lines">' +
            d.attacks
              .map(function (x) {
                return (
                  '<li>' +
                  rollBtn(x.a.n || 'Attack', x.bonus, (x.a.n || 'Attack') + ' attack') +
                  (x.a.dmg ? ' <span class="small">damage <b>' + esc(x.a.dmg) + '</b></span>' : '') +
                  '</li>'
                );
              })
              .join('') +
            '</ul>'
          : '') +
        (U.roll ? '<p class="rest-msg">' + esc(U.roll) + '</p>' : '') +
        '</div>';
      if (c.spells.length)
        h +=
          '<div class="panel"><h3>Spells</h3><ul class="lines">' +
          c.spells
            .map(function (s, i) {
              var dc = 10 + (+s.tier || 1);
              return (
                '<li class="' +
                (s.lost ? 'sd-lost' : '') +
                '"><b>' +
                esc(s.n || 'Spell') +
                '</b> <span class="small muted">tier ' +
                (+s.tier || 1) +
                ', DC ' +
                dc +
                '</span> ' +
                (d.spell != null && !s.lost
                  ? btn('sdRoll', '🎲 Cast ' + fmt(d.spell), { v: d.spell, l: s.n + ' (DC ' + dc + ')' }, 'btn small')
                  : '') +
                (!s.lost
                  ? btn(
                      'sdFocus',
                      T.focus && T.focus.id === s.id ? '🎯 Focusing' : 'Focus',
                      { v: i },
                      'btn small' + (T.focus && T.focus.id === s.id ? ' primary' : '')
                    )
                  : '') +
                btn(
                  'sdLost',
                  s.lost ? 'Lost — get it back' : 'Lost it',
                  { v: i },
                  'btn small' + (s.lost ? ' danger' : '')
                ) +
                '</li>'
              );
            })
            .join('') +
          '</ul><p class="small muted">A spell you lose comes back when you rest.</p></div>';
      var on = T.conds || {};
      h +=
        '<div class="panel"><h3>Conditions</h3><div class="pills">' +
        CONDS.map(function (x) {
          return btn('sdCond', x, { v: x }, 'pill small' + (on[x] ? ' on' : ''));
        }).join('') +
        '</div></div>';
      return h;
    }
    K.chars = chars;
    K.rest = rest;
    K.setHp = setHp;
    K.useTorch = useTorch;
  };
})(typeof window !== 'undefined' ? window : globalThis);
