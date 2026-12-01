// Shadowdark RPG: a character sheet you fill in from your own book (or bring from Shadowdarklings.net), and
// everything for the table: hit points, luck tokens, the light timer, spells lost and regained, checks and attacks,
// gear slots, and the GM's table. No rules text is included: the Shadowdark RPG Third-Party License doesn't allow
// apps to reprint classes, tables or the like, so the player's book (or Shadowdarklings) supplies them.
// Character Forge is an independent product published under the Shadowdark RPG Third-Party License and is not
// affiliated with The Arcane Library, LLC. Shadowdark RPG © 2023 The Arcane Library, LLC.
(function (root) {
  'use strict';
  var AB = ['STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA'],
    AB_NAME = {
      STR: 'Strength',
      DEX: 'Dexterity',
      CON: 'Constitution',
      INT: 'Intelligence',
      WIS: 'Wisdom',
      CHA: 'Charisma'
    },
    ALIGN = ['Lawful', 'Neutral', 'Chaotic'],
    CONDS = [
      'Blinded',
      'Charmed',
      'Deafened',
      'Frightened',
      'Grabbed',
      'Invisible',
      'Paralyzed',
      'Poisoned',
      'Prone',
      'Asleep',
      'Stunned',
      'Unconscious',
      'Dying'
    ],
    NOTICE =
      'Character Forge is an independent product published under the Shadowdark RPG Third-Party License and is not affiliated with The Arcane Library, LLC. Shadowdark RPG © 2023 The Arcane Library, LLC.';
  // other Shadowdark tools, opened in a new tab (links only: nothing is copied from them)
  var LINKS = [
    ['https://shadowdarklings.net', 'Shadowdarklings', 'make characters, then import them here', 'both'],
    [
      'https://www.thearcanelibrary.com/products/shadowdark-rpg-quickstart-set-pdf',
      'Shadowdark Quickstart (free)',
      'the core rules, from The Arcane Library: add the PDF in Books',
      'both'
    ],
    [
      'https://www.thearcanelibrary.com/collections/shadowdark-rpg/products/solodark-solo-rules-for-shadowdark-rpg-pdf',
      'SoloDark (free)',
      'rules for playing alone, without a GM: add the PDF in Books',
      'both'
    ],
    [
      'https://www.shadowdarktools.com/reference/monster',
      'Shadowdark Tools: monsters',
      'look up a monster’s stats',
      'gm'
    ],
    [
      'https://www.shadowdarktools.com/',
      'Shadowdark Tools: generators',
      'NPCs and names, rival crawlers, known spells, shops, taverns, magic items',
      'both'
    ]
  ];
  function linksHtml(who) {
    return (
      '<ul class="sd-links">' +
      LINKS.reduce(function (a, l) {
        if (l[3] === 'both' || l[3] === who)
          a.push(
            '<li><a href="' +
              l[0] +
              '" target="_blank" rel="noopener">' +
              l[1] +
              ' ↗</a> <span class="small muted">' +
              l[2] +
              '</span></li>'
          );
        return a;
      }, []).join('') +
      '</ul>'
    );
  }
  function uid() {
    return 'sd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }
  function newChar() {
    return {
      id: uid(),
      name: '',
      ancestry: '',
      cls: '',
      title: '',
      level: 1,
      xp: 0,
      alignment: '',
      background: '',
      deity: '',
      languages: '',
      stats: { STR: 10, DEX: 10, CON: 10, INT: 10, WIS: 10, CHA: 10 },
      hpMax: 1,
      ac: 10,
      acNote: '',
      luck: 0,
      talents: [],
      spellStat: '',
      spellBonus: 0,
      spells: [],
      attacks: [],
      gear: [],
      slotsMax: 0,
      coins: { gp: 0, sp: 0, cp: 0 },
      notes: '',
      noteStyle: {},
      track: { hp: null, conds: {}, torch: null }
    };
  }
  function n(v, lo, hi) {
    return Math.max(lo, Math.min(hi, Math.round(+v) || 0));
  }
  // the numbers the sheet works out: modifiers, gear slots, attack and spell bonuses, the next level
  function derive(c) {
    var mods = {};
    AB.forEach(function (a) {
      var s = n((c.stats || {})[a], 1, 30);
      mods[a] = Math.floor((s - 10) / 2);
    });
    var slots = +c.slotsMax > 0 ? +c.slotsMax : Math.max(10, n((c.stats || {}).STR, 1, 30)),
      used = (c.gear || []).reduce(function (t, g) {
        return t + Math.max(0, +g.slots || 0);
      }, 0),
      T = c.track || {},
      hp = T.hp == null ? +c.hpMax || 0 : +T.hp;
    return {
      mods: mods,
      slots: slots,
      used: used,
      over: used > slots,
      hp: hp,
      next: (+c.level || 1) * 10,
      attacks: (c.attacks || []).map(function (a) {
        return {
          a: a,
          bonus: (a.stat ? mods[a.stat] : 0) + (+a.extra || 0)
        };
      }),
      spell: c.spellStat ? mods[c.spellStat] + (+c.spellBonus || 0) : null
    };
  }
  function fmt(v) {
    return (v >= 0 ? '+' : '−') + Math.abs(v);
  }

  // ---------- Shadowdarklings.net: a character exported as JSON ----------
  function isShadowdarklings(o) {
    return !!(o && typeof o === 'object' && o.rolledStats && o.stats && 'gearSlotsTotal' in o);
  }
  // "Plus1ToCastingSpells" → "Plus 1 to casting spells"
  function words(s) {
    var w = String(s || '')
      .replace(/_/g, ' ')
      .replace(/([a-z])([A-Z0-9])/g, '$1 $2')
      .replace(/([0-9])([A-Za-z])/g, '$1 $2')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();
    return w.charAt(0).toUpperCase() + w.slice(1);
  }
  function str(v, max) {
    return String(v == null ? '' : v).slice(0, max || 200);
  }
  function fromShadowdarklings(j) {
    var c = newChar(),
      levels = Array.isArray(j.levels) ? j.levels : [],
      bonuses = Array.isArray(j.bonuses) ? j.bonuses : [];
    c.name = str(j.name, 80);
    c.ancestry = str(j.ancestry, 60);
    c.cls = str(j['class'], 60);
    c.title = str(j.title, 60);
    c.level = n(j.level, 0, 20) || 1;
    c.xp = n(j.XP, 0, 9999);
    c.alignment = str(j.alignment, 20);
    c.background = str(j.background, 80);
    c.deity = str(j.deity, 80);
    c.languages = str(j.languages, 300);
    AB.forEach(function (a) {
      c.stats[a] = n((j.stats || {})[a] != null ? j.stats[a] : (j.rolledStats || {})[a], 1, 30);
    });
    c.hpMax = n(j.maxHitPoints, 1, 999);
    c.ac = n(j.armorClass, 0, 40) || 10;
    c.slotsMax = n(j.gearSlotsTotal, 0, 99);
    c.coins = { gp: n(j.gold, 0, 1e7), sp: n(j.silver, 0, 1e7), cp: n(j.copper, 0, 1e7) };
    // what each rolled talent says, from the levels the character went through
    var said = {};
    levels.forEach(function (l) {
      if (l && l.talentRolledName) said[l.talentRolledName] = str(l.talentRolledDesc, 500);
      if (l && l.Rolled12ChosenTalentName) said[l.Rolled12ChosenTalentName] = str(l.Rolled12ChosenTalentDesc, 500);
    });
    var seen = {};
    bonuses.forEach(function (b) {
      if (!b || !b.name) return;
      var name = String(b.name);
      if (/^Spell:/.test(name)) {
        var tier = /Tier:\s*(\d)/.exec(b.bonusTo || '') || /Tier\s*(\d)/.exec(name);
        c.spells.push({ id: uid(), n: str(b.bonusName, 80), tier: tier ? +tier[1] : 1, lost: false, note: '' });
        return;
      }
      if (/^(ExtraLanguage|ExtraLanguageManual|GrantSpecialTalent):/.test(name)) return;
      if (name === 'Plus1ToCastingSpells' || b.bonusName === 'Plus1ToCastingSpells')
        c.spellBonus = (+c.spellBonus || 0) + 1;
      var desc = said[name] || said[b.bonusName] || '',
        label = desc
          ? words(b.bonusName || name)
          : words(b.bonusName || name) +
            (b.bonusTo && b.bonusTo !== b.bonusName ? ' (' + str(b.bonusTo, 60) + ')' : ''),
        key = label + '|' + desc;
      if (seen[key]) return;
      seen[key] = 1;
      c.talents.push({
        id: uid(),
        n: label,
        t: desc,
        lvl: n(b.gainedAtLevel, 0, 20),
        src: str([b.sourceType, b.sourceName].filter(Boolean).join(' · '), 60)
      });
    });
    // spells listed only by name
    String(j.spellsKnown || '')
      .split(/\s*,\s*/)
      .forEach(function (s) {
        if (
          s &&
          !c.spells.some(function (x) {
            return x.n.toLowerCase() === s.toLowerCase();
          })
        )
          c.spells.push({ id: uid(), n: str(s, 80), tier: 1, lost: false, note: '' });
      });
    if (/wizard/i.test(c.cls)) c.spellStat = 'INT';
    else if (/priest/i.test(c.cls)) c.spellStat = 'WIS';
    (Array.isArray(j.gear) ? j.gear : []).forEach(function (g) {
      if (!g || !g.name || g.name === 'Coins') return;
      c.gear.push({ id: uid(), n: str(g.name, 80), qty: n(g.quantity, 0, 999) || 1, slots: +g.slots || 0, note: '' });
      if (g.type === 'weapon')
        c.attacks.push({
          id: uid(),
          n: str(g.name, 80),
          stat: /bow|sling|crossbow|dart/i.test(g.name) ? 'DEX' : 'STR',
          extra: 0,
          dmg: '',
          note: ''
        });
    });
    (Array.isArray(j.treasures) ? j.treasures : []).forEach(function (t) {
      if (t && t.name)
        c.gear.push({ id: uid(), n: str(t.name, 80), qty: 1, slots: +t.slots || 0, note: str(t.desc, 300) });
    });
    (Array.isArray(j.magicItems) ? j.magicItems : []).forEach(function (m) {
      if (m && m.name)
        c.gear.push({
          id: uid(),
          n: str(m.name, 80),
          qty: 1,
          slots: +m.slots || 1,
          note: str(m.spellDesc || m.desc, 300)
        });
    });
    c.notes = 'Imported from Shadowdarklings.net on ' + new Date().toLocaleDateString() + '.';
    return c;
  }

  // ---------- the screens ----------
  root.SDUI = function (api) {
    var esc = api.esc,
      btn = api.btn,
      ui = api.ui,
      store = api.store;
    function S() {
      return (store.sd = store.sd || { chars: [], cur: '' });
    }
    var U = (ui.sd = ui.sd || { tab: 'char', roll: '', msg: '' });
    function cur() {
      var s = S();
      if (!s.chars.length) {
        var c = newChar();
        s.chars.push(c);
        s.cur = c.id;
      }
      var x = s.chars.filter(function (c) {
        return c.id === s.cur;
      })[0];
      if (!x) {
        x = s.chars[0];
        s.cur = x.id;
      }
      x.track = x.track || { hp: null, conds: {}, torch: null };
      return x;
    }
    function field(path, v, label, ph, type, wide) {
      var id = 'sd-' + path.replace(/\W/g, '-');
      return (
        '<label class="field' +
        (wide ? ' wide' : '') +
        '"><span>' +
        esc(label) +
        '</span><input id="' +
        id +
        '" ' +
        (type === 'number' ? 'type="number" data-sdn="' : 'type="text" data-sdf="') +
        path +
        '" value="' +
        esc(v == null ? '' : v) +
        '" placeholder="' +
        esc(ph || '') +
        '"></label>'
      );
    }
    function area(path, v, label, ph, rows) {
      return (
        '<label class="field"><span>' +
        esc(label) +
        '</span><textarea id="sd-' +
        path.replace(/\W/g, '-') +
        '" data-sdf="' +
        path +
        '" rows="' +
        (rows || 3) +
        '" placeholder="' +
        esc(ph || '') +
        '">' +
        esc(v || '') +
        '</textarea></label>'
      );
    }
    var TABS = [
      ['char', 'Character'],
      ['talents', 'Talents & spells'],
      ['gear', 'Gear'],
      ['notes', 'Notes'],
      ['play', 'Session']
    ];
    var LINKS_P =
      '<p class="small">Make characters on <a href="https://shadowdarklings.net" target="_blank" rel="noopener">Shadowdarklings.net</a> (free account), export them as JSON and import them here. The free <a href="https://www.thearcanelibrary.com/products/shadowdark-rpg-quickstart-set-pdf" target="_blank" rel="noopener">Shadowdark Quickstart</a> has the rules; add it, or your own rulebook PDF, in <b>Books</b> to look things up during play (it stays on this device).</p>';
    function home() {
      return (
        '<main class="home"><h1>Shadowdark</h1><p class="muted">Your table companion: the sheet, the light, luck and the GM’s table. Tap the d20 to roll.</p>' +
        root.homeHub([
          ['sd-chars', 'sword', 'Characters'],
          ['dm', 'eye', 'GM'],
          ['sd-spells', 'wand', 'Spells'],
          ['books', 'book', 'Books'],
          ['audio', 'lute', 'Audio'],
          ['rules', 'scroll', 'House rules']
        ]) +
        (root.BKP ? root.BKP.homeLine() : '') +
        '<div class="panel sd-about"><h3>Useful tools</h3>' +
        linksHtml('player') +
        LINKS_P +
        '<p class="small muted">' +
        esc(NOTICE) +
        '</p></div></main>'
      );
    }
    function html(section) {
      return section === 'sd-home' ? home() : section === 'sd-spells' ? K.spellsPage() : K.chars();
    }
    function title(section) {
      return section === 'sd-home'
        ? 'Shadowdark'
        : section === 'sd-spells'
          ? 'Shadowdark spells'
          : (cur().name || 'Characters') + ' — Shadowdark';
    }
    // open a character (a player's sheet from the table)
    function open(id) {
      S().cur = id;
      U.tab = 'char';
    }
    // the parts (sd-spells.js, sd-sheet.js, sd-actions.js) share these names through K
    var K = {
      AB: AB,
      AB_NAME: AB_NAME,
      ALIGN: ALIGN,
      CONDS: CONDS,
      S: S,
      TABS: TABS,
      U: U,
      api: api,
      area: area,
      btn: btn,
      cur: cur,
      derive: derive,
      esc: esc,
      field: field,
      fmt: fmt,
      fromShadowdarklings: fromShadowdarklings,
      isShadowdarklings: isShadowdarklings,
      newChar: newChar,
      str: str,
      ui: ui,
      uid: uid
    };
    ['spells', 'sheet', 'actions'].forEach(function (p) {
      root.SDUIParts[p](K);
    });
    return {
      html: html,
      actions: K.actions,
      onInput: K.onInput,
      onChange: K.onChange,
      title: title,
      open: open,
      addImported: K.addImported
    };
  };
  root.SDRules = {
    newChar: newChar,
    derive: derive,
    isShadowdarklings: isShadowdarklings,
    fromShadowdarklings: fromShadowdarklings,
    NOTICE: NOTICE,
    links: linksHtml
  };
  if (typeof module !== 'undefined') module.exports = root.SDRules;
})(typeof window !== 'undefined' ? window : globalThis);
