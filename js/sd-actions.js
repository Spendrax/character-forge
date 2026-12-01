// Shadowdark: what taps and typing change (actions, inputs, updating from an import).
// Part of sd.js: it runs inside SDUI; K holds the names the files share.
(function (root) {
  'use strict';
  (root.SDUIParts = root.SDUIParts || {}).actions = function (K) {
    var AB = K.AB,
      S = K.S,
      U = K.U,
      api = K.api,
      cur = K.cur,
      derive = K.derive,
      fmt = K.fmt,
      fromShadowdarklings = K.fromShadowdarklings,
      isShadowdarklings = K.isShadowdarklings,
      newChar = K.newChar,
      str = K.str,
      ui = K.ui,
      uid = K.uid;

    // ---------- changes ----------
    function walk(obj, path) {
      var k = String(path).split('.'),
        o = obj;
      for (var i = 0; i < k.length - 1; i++) {
        if (o[k[i]] == null) o[k[i]] = /^\d+$/.test(k[i + 1]) ? [] : {};
        o = o[k[i]];
      }
      return [o, k[k.length - 1]];
    }
    function list(c, k) {
      return k === 'attacks' || k === 'talents' || k === 'spells' || k === 'gear' ? c[k] : null;
    }
    function importFile(input) {
      var f = input.files && input.files[0];
      if (!f) return;
      var r = new FileReader();
      r.onload = function () {
        input.value = '';
        var o = null;
        try {
          o = JSON.parse(r.result);
        } catch (e) {
          o = null;
        }
        if (!isShadowdarklings(o)) U.msg = 'That file isn’t a Shadowdarklings character (export it as JSON there).';
        else addImported(o);
        api.render();
      };
      r.readAsText(f);
    }
    // the same character again (by name): update it, keeping what happens in play
    var KEEP = ['id', 'track', 'luck', 'notes', 'noteStyle', 'fromTable'];
    function updateFrom(old, c) {
      KEEP.forEach(function (k) {
        if (old[k] !== undefined) c[k] = old[k];
      });
      // spells keep being lost or not, attacks keep the damage you typed
      c.spells.forEach(function (s) {
        var o = (old.spells || []).filter(function (x) {
          return (x.n || '').toLowerCase() === (s.n || '').toLowerCase();
        })[0];
        if (o) {
          s.lost = o.lost;
          s.note = o.note || s.note;
          s.tier = o.tier || s.tier;
        }
      });
      c.attacks.forEach(function (a) {
        var o = (old.attacks || []).filter(function (x) {
          return (x.n || '').toLowerCase() === (a.n || '').toLowerCase();
        })[0];
        if (o) {
          a.dmg = o.dmg;
          a.extra = o.extra;
          a.stat = o.stat;
          a.note = o.note;
        }
      });
      // attacks and talents typed by hand stay
      (old.attacks || []).forEach(function (a) {
        if (
          !c.attacks.some(function (x) {
            return (x.n || '').toLowerCase() === (a.n || '').toLowerCase();
          })
        )
          c.attacks.push(a);
      });
      if (old.spellStat) c.spellStat = old.spellStat;
      if (+old.spellBonus > +c.spellBonus) c.spellBonus = old.spellBonus;
      if (c.track && c.track.hp != null && c.track.hp > c.hpMax) c.track.hp = c.hpMax;
      return c;
    }
    function addImported(o) {
      var c = fromShadowdarklings(o),
        s = S(),
        same = s.chars.filter(function (x) {
          return !x.fromTable && x.name && c.name && x.name.toLowerCase() === c.name.toLowerCase();
        })[0];
      if (same) {
        U.reimport = { o: o, id: same.id };
        s.cur = same.id;
        U.msg = '';
        ui.section = 'sd-chars';
        return;
      }
      addNew(c);
    }
    function addNew(c) {
      var s = S(),
        blank = s.chars.length === 1 && !s.chars[0].name && !s.chars[0].cls;
      if (blank) s.chars = [];
      s.chars.push(c);
      s.cur = c.id;
      U.tab = 'char';
      U.msg =
        (c.name || 'The character') +
        ' is here: ' +
        c.talents.length +
        ' talents, ' +
        c.spells.length +
        ' spells, ' +
        c.gear.length +
        ' items. Check the attacks’ damage and the talents’ text against your book.';
      ui.section = 'sd-chars';
      api.save();
    }
    function dice(sides) {
      var a = new Uint32Array(1);
      crypto.getRandomValues(a);
      return 1 + (a[0] % sides);
    }
    var actions = {
      sdTab: function (v) {
        U.tab = v;
        U.msg = '';
      },
      sdNew: function () {
        var c = newChar();
        S().chars.push(c);
        S().cur = c.id;
        U.tab = 'char';
        U.msg = '';
      },
      sdDup: function () {
        var c = JSON.parse(JSON.stringify(cur()));
        c.id = uid();
        c.name = (c.name || 'Character') + ' (copy)';
        delete c.fromTable;
        S().chars.push(c);
        S().cur = c.id;
      },
      sdReUpdate: function () {
        var R = U.reimport,
          s = S();
        U.reimport = null;
        if (!R) return;
        var i = s.chars
          .map(function (x) {
            return x.id;
          })
          .indexOf(R.id);
        if (i < 0) return;
        var c = updateFrom(s.chars[i], fromShadowdarklings(R.o));
        s.chars[i] = c;
        s.cur = c.id;
        U.msg = (c.name || 'The character') + ' is updated (level ' + c.level + ').';
      },
      sdReNew: function () {
        var R = U.reimport;
        U.reimport = null;
        if (R) addNew(fromShadowdarklings(R.o));
      },
      sdReNo: function () {
        U.reimport = null;
      },
      sdDelAsk: function () {
        U.confirmDel = true;
      },
      sdDelNo: function () {
        U.confirmDel = false;
      },
      sdDel: function () {
        var s = S(),
          id = cur().id;
        s.chars = s.chars.filter(function (c) {
          return c.id !== id;
        });
        s.cur = s.chars[0] ? s.chars[0].id : '';
        U.confirmDel = false;
      },
      sdImport: function () {
        document.getElementById('sdImportFile').click();
        return false;
      },
      sdAlign: function (v) {
        var c = cur();
        c.alignment = c.alignment === v ? '' : v;
      },
      sdRollStats: function (v) {
        var c = cur(),
          set = AB.some(function (a) {
            return +c.stats[a] !== 10;
          });
        if (set && v !== 'yes') {
          U.statsAsk = true;
          return;
        }
        U.statsAsk = false;
        var got = AB.map(function (a) {
          var r = [dice(6), dice(6), dice(6)];
          c.stats[a] = r[0] + r[1] + r[2];
          return a + ' ' + c.stats[a] + ' (' + r.join('+') + ')';
        });
        U.rolled = 'Rolled: ' + got.join(', ') + '.';
      },
      sdRollNo: function () {
        U.statsAsk = false;
      },
      sdAdd: function (v) {
        var c = cur(),
          L = list(c, v);
        if (!L) return;
        L.push(
          v === 'attacks'
            ? { id: uid(), n: '', stat: 'STR', extra: 0, dmg: '', note: '' }
            : v === 'talents'
              ? { id: uid(), n: '', t: '', lvl: +c.level || 1 }
              : v === 'spells'
                ? { id: uid(), n: '', tier: 1, lost: false, note: '' }
                : { id: uid(), n: '', qty: 1, slots: 1, note: '' }
        );
      },
      sdRm: function (v, el) {
        var L = list(cur(), v);
        if (L) L.splice(+el.getAttribute('data-i'), 1);
      },
      sdAtkStat: function (v, el) {
        var a = cur().attacks[+v];
        if (a) a.stat = el.getAttribute('data-s');
      },
      sdSpellStat: function (v) {
        cur().spellStat = v;
      },
      sdNoteStyle: function (v, el) {
        var c = cur();
        c.noteStyle = c.noteStyle || {};
        c.noteStyle[el.getAttribute('data-k')] = v;
      },
      sdHp: function (v) {
        var c = cur();
        K.setHp(c, derive(c).hp + +v, +v < 0);
      },
      // dying: the rounds left (from the player's book), one less each turn
      sdDieTurn: function () {
        var D = cur().track.dying;
        if (!D) return;
        D.turns = (+D.turns || 0) + 1;
        if (+D.left > 0) D.left = +D.left - 1;
      },
      sdDieUp: function () {
        var c = cur();
        K.setHp(c, 1);
        U.roll = 'Back on your feet with 1 hit point.';
      },
      sdDieStable: function () {
        var T = cur().track;
        if (T.dying) T.dying.stable = true;
      },
      // a focus spell: one at a time
      sdFocus: function (v) {
        var T = cur().track,
          s = cur().spells[+v];
        T.focus = s && (!T.focus || T.focus.id !== s.id) ? { id: s.id, n: s.n, tier: +s.tier || 1 } : null;
        T.focusHit = false;
      },
      sdFocusDrop: function () {
        var T = cur().track;
        T.focus = null;
        T.focusHit = false;
      },
      sdFocusKeep: function () {
        cur().track.focusHit = false;
      },
      sdRest: function () {
        K.rest(cur());
        U.roll = 'Rested: hit points back to full, lost spells back.';
      },
      sdLuck: function (v) {
        var c = cur();
        c.luck = Math.max(0, (+c.luck || 0) + +v);
      },
      // the Spells page: any character, not only the open one
      sdSpLost: function (v, el) {
        var c = byIdSd(v),
          s = c && c.spells[+el.getAttribute('data-i')];
        if (s) s.lost = !s.lost;
        U.spMsg = '';
      },
      sdSpRest: function (v) {
        var c = byIdSd(v);
        if (!c) return;
        (c.spells || []).forEach(function (s) {
          s.lost = false;
        });
        U.spMsg = (c.name || 'Your character') + ' has all spells back.';
      },
      sdSpEdit: function (v) {
        S().cur = v;
        U.tab = 'talents';
        ui.section = 'sd-chars';
        root.scrollTo(0, 0);
      },
      sdSpFind: function (v) {
        ui.books = ui.books || { open: 'rules', part: null, q: '', toc: true };
        ui.books.q = v;
        ui.section = 'books';
        root.scrollTo(0, 0);
      },
      sdLost: function (v) {
        var s = cur().spells[+v];
        if (s) s.lost = !s.lost;
      },
      sdCond: function (v) {
        var T = cur().track;
        T.conds = T.conds || {};
        if (T.conds[v]) delete T.conds[v];
        else T.conds[v] = 1;
      },
      sdTorch: function (v) {
        var c = cur(),
          T = c.track;
        if (v === 'start') U.torchMsg = K.useTorch(c);
        else if (v !== 'plus' && v !== 'minus') U.torchMsg = '';
        if (v === 'other') {
          T.torch = root.Torch.change(null, 'start', String(U.lightName || '').trim() || 'Lantern');
          return;
        }
        T.torch = root.Torch.change(T.torch, v, 'Torch');
      },
      sdRoll: function (v, el) {
        var b = +v || 0,
          l = el.getAttribute('data-l') || 'Roll';
        if (root.Dice3D) {
          root.Dice3D.roll({ d20: 1 }, b, l);
          return false;
        }
        var r = dice(20);
        U.roll =
          l + ': ' + r + ' ' + fmt(b) + ' = ' + (r + b) + (r === 20 ? ' (natural 20!)' : r === 1 ? ' (natural 1)' : '');
        root.dispatchEvent(new CustomEvent('cf-roll', { detail: { label: l, total: r + b, detail: 'd20 ' + r } }));
      },
      sdLvl: function () {
        U.lvl = { hp: '', tn: '', tt: '' };
      },
      sdLvlNo: function () {
        U.lvl = null;
      },
      sdLvlOk: function () {
        var c = cur(),
          d = derive(c),
          L = U.lvl || {},
          gain = Math.max(1, Math.round(+L.hp) || 0);
        if (!L.hp) {
          U.msg = 'Type the hit points you rolled first.';
          return;
        }
        c.level = (+c.level || 1) + 1;
        c.hpMax = (+c.hpMax || 0) + gain;
        if (c.track.hp != null) c.track.hp = d.hp + gain;
        if (String(L.tn || '').trim()) c.talents.push({ id: uid(), n: str(L.tn, 80), t: str(L.tt, 500), lvl: c.level });
        U.lvl = null;
        U.msg = 'Level ' + c.level + '! +' + gain + ' hit points.';
      }
    };
    function onInput(t) {
      var su = t.getAttribute('data-sdui');
      if (su) {
        U[su] = t.value;
        return 'none';
      }
      var lv = t.getAttribute('data-sdlvl');
      if (lv != null) {
        U.lvl = U.lvl || {};
        U.lvl[lv] = t.value;
        return 'none';
      }
      var f = t.getAttribute('data-sdf'),
        nn = t.getAttribute('data-sdn');
      if (f == null && nn == null) return null;
      var w = walk(cur(), f != null ? f : nn);
      w[0][w[1]] = f != null ? t.value : t.value === '' ? 0 : +t.value;
      return 'save';
    }
    function onChange(t) {
      if (t.id === 'sdImportFile') {
        importFile(t);
        return 'none';
      }
      if (t.getAttribute('data-sdchar')) {
        S().cur = t.value;
        U.confirmDel = false;
        U.msg = '';
        return 'render';
      }
      if (t.getAttribute('data-sdn') != null || t.getAttribute('data-sdf') != null) return 'render';
      if (t.getAttribute('data-sdlvl') != null) return 'none';
      return null;
    }
    function byIdSd(id) {
      return S().chars.filter(function (c) {
        return c.id === id;
      })[0];
    }
    K.actions = actions;
    K.addImported = addImported;
    K.onChange = onChange;
    K.onInput = onInput;
  };
})(typeof window !== 'undefined' ? window : globalThis);
