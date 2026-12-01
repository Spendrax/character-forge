// Rules engine: turns a saved character (a plain object of picks) into a fully derived sheet.
// No DOM access here, so it also runs under Node for testing.
(function (root) {
  'use strict';
  var D = root.DND;
  var AB = ['STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA'];
  var R = {};

  R.mod = function (score) {
    return Math.floor((score - 10) / 2);
  };
  R.fmt = function (n) {
    return (n >= 0 ? '+' : '') + n;
  };
  R.pb = function (level) {
    return 2 + Math.floor((level - 1) / 4);
  };
  R.uid = function () {
    return 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  };

  R.newChar = function () {
    return {
      id: R.uid(),
      name: '',
      player: '',
      alignment: '',
      lineage: '',
      version: 0,
      sub: 0,
      flexMode: '21',
      classes: [],
      method: 'array',
      base: { STR: 15, DEX: 14, CON: 13, INT: 12, WIS: 10, CHA: 8 },
      asi: {},
      background: '',
      picks: {},
      spells: {},
      armor: '',
      shield: false,
      weapons: [],
      eq: {},
      gear: '',
      items: [],
      money: { pp: 0, gp: 0, ep: 0, sp: 0, cp: 0 },
      hpMode: 'avg',
      hpManual: 0,
      notes: {
        traits: '',
        ideals: '',
        bonds: '',
        flaws: '',
        appearance: '',
        backstory: '',
        other: '',
        session: '',
        draftTitle: '',
        draftCat: ''
      }
    };
  };

  // Bring a character saved by an older version (one class, flat fields) up to the current shape.
  R.upgrade = function (c) {
    if (!Array.isArray(c.classes)) {
      var id = c.cls || '';
      c.classes = id ? [{ cls: id, level: c.level | 0 || 1, subclass: c.subclass || '' }] : [];
      var picks = c.picks || {},
        np = {},
        asi = {};
      Object.keys(picks).forEach(function (k) {
        var m;
        if (id && (m = /^(cls|sc)\.(.+)$/.exec(k))) np[m[1] + '.' + id + '.' + m[2]] = picks[k];
        else if (id && (m = /^asi(\d+)\.(.+)$/.exec(k))) np['asi.' + id + '.' + m[1] + '.' + m[2]] = picks[k];
        else np[k] = picks[k];
      });
      Object.keys(c.asi || {}).forEach(function (k) {
        var m = /^asi(\d+)$/.exec(k);
        asi[m && id ? 'asi.' + id + '.' + m[1] : k] = c.asi[k];
      });
      c.picks = np;
      c.asi = asi;
      if (c.spells && Array.isArray(c.spells.c)) {
        var sp = c.spells;
        c.spells = {};
        if (id) c.spells[id] = sp;
      }
      delete c.cls;
      delete c.level;
      delete c.subclass;
      delete c.variant;
    }
    if (!c.spells || Array.isArray(c.spells.c)) c.spells = {};
    // coins used to be one line of text
    if (!c.money) {
      c.money = { pp: 0, gp: 0, ep: 0, sp: 0, cp: 0 };
      var found = false;
      String(c.coins || '').replace(/([\d,]+)\s*(pp|gp|ep|sp|cp)\b/gi, function (m, n, u) {
        c.money[u.toLowerCase()] += parseInt(n.replace(/,/g, ''), 10) || 0;
        found = true;
      });
      if (c.coins && !found) c.gear = (c.gear ? c.gear + '\n' : '') + c.coins;
    }
    delete c.coins;
    if (!Array.isArray(c.items)) c.items = [];
    return c;
  };

  // ---------- lookups ----------
  R.cls = function (id) {
    return (
      D.classes.filter(function (c) {
        return c.id === id;
      })[0] || null
    );
  };
  R.subclass = function (id) {
    return (
      D.subclasses.filter(function (s) {
        return s.id === id;
      })[0] || null
    );
  };
  R.subclassesOf = function (cid) {
    return D.subclasses.filter(function (s) {
      return s.c === cid;
    });
  };
  R.lineage = function (id) {
    return (
      D.lineages.filter(function (l) {
        return l.id === id;
      })[0] || null
    );
  };
  R.background = function (n) {
    return (
      D.backgrounds.filter(function (b) {
        return b.n === n;
      })[0] || null
    );
  };
  R.feat = function (n) {
    return (
      D.feats.filter(function (f) {
        return f.n === n;
      })[0] || null
    );
  };
  R.allTools = function () {
    var o = [];
    for (var k in D.tools) o = o.concat(D.tools[k]);
    return o;
  };
  R.allLanguages = function () {
    return D.languages.standard.concat(D.languages.exotic, D.languages.other);
  };
  // What a player can pick when a rule says "a language of your choice": the standard and exotic tables only.
  // The other list (setting languages, Druidic, Thieves' Cant) is only granted by specific traits.
  R.choosableLanguages = function () {
    return D.languages.standard.concat(D.languages.exotic);
  };
  R.languageGroup = function (l) {
    return D.languages.standard.indexOf(l) >= 0 ? 'Standard' : D.languages.exotic.indexOf(l) >= 0 ? 'Exotic' : '';
  };

  function arr(x) {
    return x == null ? [] : Array.isArray(x) ? x : [x];
  }
  function uniq(a) {
    var s = {},
      o = [];
    a.forEach(function (x) {
      if (!s[x]) {
        s[x] = 1;
        o.push(x);
      }
    });
    return o;
  }

  // Merge a lineage version with one of its subraces into a single flat record.
  R.mergeLineage = function (lin, vi, si) {
    if (!lin) return null;
    var v = lin.versions[vi] || lin.versions[0];
    var s = (v.subs && (v.subs[si] || v.subs[0])) || null;
    var m = { name: v.n, source: v.s, tag: v.tag || lin.tag, subName: s ? s.n : '', versionName: v.n };
    if (s && s.tag) m.tag = s.tag;
    var a = v.a;
    if (s && s.a) {
      if (s.replaceAsi || a === 'flex' || s.a === 'flex') a = s.a;
      else {
        a = Object.assign({}, a);
        for (var k in s.a) a[k] = (a[k] || 0) + s.a[k];
      }
    }
    m.a = a || {};
    [
      'sz',
      'sp',
      'dv',
      'fly',
      'swim',
      'climb',
      'ac',
      'plus2',
      'naturalAC',
      'naturalACcon',
      'fixedAC',
      'acBonus',
      'initProf'
    ].forEach(function (k) {
      m[k] = s && s[k] !== undefined ? s[k] : v[k];
    });
    ['lang', 'sk', 'res', 'imm', 'saves'].forEach(function (k) {
      m[k] = uniq(arr(v[k]).concat(s ? arr(s[k]) : []));
    });
    ['lc', 'feat', 'hpPerLevel'].forEach(function (k) {
      m[k] = (v[k] || 0) + ((s && s[k]) || 0);
    });
    m.skc = arr(v.skc).concat(s ? arr(s.skc) : []);
    m.pick = arr(v.pick).concat(s ? arr(s.pick) : []);
    m.prof = { armor: [], weapons: [], tools: [] };
    [v.prof, s && s.prof].forEach(function (p) {
      if (p) for (var k in m.prof) m.prof[k] = m.prof[k].concat(p[k] || []);
    });
    var drop = (s && s.dropTraits) || [];
    m.tr = (v.tr || [])
      .filter(function (t) {
        return drop.indexOf(t[0]) < 0;
      })
      .concat((s && s.tr) || []);
    return m;
  };

  // ---------- spells granted by a trait or feat ----------
  // Lineage and feat texts say things like "Know Thaumaturgy. Cast Hellish Rebuke (3rd level) once per long rest,
  // using Charisma." This reads them into spells (with the character level they arrive at) and choices.
  var spellNamesByLength = null;
  var CLASSWORD = {
    wizard: 'wizard',
    druid: 'druid',
    cleric: 'cleric',
    bard: 'bard',
    sorcerer: 'sorcerer',
    warlock: 'warlock'
  };
  R.spellsInText = function (text) {
    var out = { spells: [], choices: [] };
    text = String(text || '');
    if (!/\b(Know|know|Cast|cast|Learn|learn|cantrip|spell)\b/.test(text)) return out;
    if (!spellNamesByLength)
      spellNamesByLength = Object.keys(D.spells)
        .map(function (k) {
          return D.spells[k].name;
        })
        .filter(function (n) {
          return !/\(UA\)|\(HB\)/.test(n);
        })
        .sort(function (a, b) {
          return b.length - a.length;
        });
    var abil =
      (text.match(/(?:using|cast with|with) (Intelligence|Wisdom|Charisma|Constitution|Dexterity)\b/) || [])[1] || '';
    var withSlots = /or with (?:spell )?slots|or with (?:your )?spell slots/.test(text);
    if (!abil && (withSlots || /^Know one/.test(text)))
      abil = 'Intelligence, Wisdom or Charisma (chosen with your lineage)';
    var optional = /\bChoose one\b/.test(text);
    // a choice among named spells: "Know one of Dancing Lights, Light or Sacred Flame."
    var oneOf = text.match(/\bone of ([^.;]+)/);
    var cm = text.match(/\b(one|two) (wizard|druid|cleric|bard|sorcerer|warlock) cantrips?\b/i);
    if (cm)
      out.choices.push({
        count: cm[1].toLowerCase() === 'two' ? 2 : 1,
        list: cm[2].toLowerCase(),
        level: 0,
        label: cm[2].charAt(0).toUpperCase() + cm[2].slice(1).toLowerCase() + ' cantrip',
        ability: abil,
        optional: optional
      });
    var taken = new Array(text.length + 1).join(' '),
      found = [];
    var alias = { Enlarge: 'Enlarge/Reduce' };
    spellNamesByLength.concat(Object.keys(alias)).forEach(function (n) {
      var re = new RegExp('(^|[^A-Za-z])' + n.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&') + '(?![A-Za-z/])', 'g'),
        m;
      while ((m = re.exec(text))) {
        var at = m.index + m[1].length;
        if (taken.slice(at, at + n.length).trim() !== '') continue;
        taken = taken.slice(0, at) + new Array(n.length + 1).join('#') + taken.slice(at + n.length);
        found.push({ name: alias[n] || n, at: at, len: n.length });
      }
    });
    found.sort(function (a, b) {
      return a.at - b.at;
    });
    var inChoice = [],
      seen = {};
    found.forEach(function (f, i) {
      var sp = D.findSpell(f.name);
      if (!sp || seen[sp.name]) return;
      seen[sp.name] = 1;
      if (oneOf && f.at >= oneOf.index && f.at < oneOf.index + oneOf[0].length) {
        inChoice.push(sp.name);
        return;
      }
      // the words up to the next spell (or the end of the sentence) say when and how often
      var end = text.indexOf('.', f.at + f.len);
      if (end < 0) end = text.length;
      var next = found[i + 1] && found[i + 1].at < end ? found[i + 1].at : end;
      var after = text.slice(f.at + f.len, next),
        tail = text.slice(f.at + f.len, end);
      var start = text.lastIndexOf('.', f.at) + 1,
        before = text.slice(start, f.at);
      var lv = (after.match(/^[^().]{0,20}\((\d+)(?:st|nd|rd|th) level/) ||
        after.match(/from (\d+)(?:st|nd|rd|th) level/) ||
        before.match(/From (\d+)(?:st|nd|rd|th) level/i) ||
        [])[1];
      var per = !sp.level
        ? ''
        : /at will/.test(after)
          ? 'at will'
          : /short or long rest/.test(tail)
            ? '1/short rest'
            : /long rest/.test(tail)
              ? '1/long rest'
              : /ritual/.test(tail)
                ? 'ritual'
                : '';
      out.spells.push({
        name: sp.name,
        minLevel: lv ? +lv : 1,
        ability: abil,
        per: per,
        slots: withSlots && sp.level > 0
      });
    });
    if (inChoice.length > 1)
      out.choices.push({ count: 1, names: inChoice, level: 0, label: 'Cantrip', ability: abil, optional: optional });
    return out;
  };

  // Work out whether a tool proficiency string is a fixed tool or a choice.
  var WORDNUM = { one: 1, two: 2, three: 3, four: 4 };
  R.parseTool = function (str) {
    var all = R.allTools(),
      low = str.toLowerCase();
    for (var i = 0; i < all.length; i++) if (all[i].toLowerCase() === low) return { fixed: all[i] };
    var count = WORDNUM[(low.match(/^(one|two|three|four)\b/) || [])[1]] || 1,
      from = [],
      lang = /additional language/.test(low);
    if (/artisan/.test(low)) from = from.concat(D.tools["Artisan's tools"]);
    if (/musical instrument/.test(low)) from = from.concat(D.tools['Musical instruments']);
    if (/gaming set/.test(low)) from = from.concat(D.tools['Gaming sets']);
    all.forEach(function (t) {
      var n = t.toLowerCase();
      if (low.indexOf(n) >= 0 && from.indexOf(t) < 0) from.push(t);
    });
    if (!from.length) {
      if (/tool|choice|origin|house/.test(low)) from = all;
      else return { fixed: str };
    }
    return { count: count, from: from, label: str, orLanguage: lang };
  };

  // ---------- spell slots ----------
  function ord(n) {
    return n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
  }
  R.ord = ord;
  // Artificer "Replicate Magic Item" tables (Tasha's Cauldron of Everything): [item, artificer level]
  R.replicable = function () {
    var L = {
      2: 'Alchemy Jug|Bag of Holding|Cap of Water Breathing|Goggles of Night|Rope of Climbing|Sending Stones|Wand of Magic Detection|Wand of Secrets',
      6: 'Boots of Elvenkind|Cloak of Elvenkind|Cloak of the Manta Ray|Eyes of Charming|Gloves of Thievery|Lantern of Revealing|Pipes of Haunting|Ring of Water Walking',
      10: 'Boots of Striding and Springing|Boots of the Winterlands|Bracers of Archery|Brooch of Shielding|Cloak of Protection|Eyes of the Eagle|Gauntlets of Ogre Power|Gloves of Missile Snaring|Gloves of Swimming and Climbing|Hat of Disguise|Headband of Intellect|Helm of Telepathy|Medallion of Thoughts|Necklace of Adaptation|Periapt of Wound Closure|Pipes of the Sewers|Quiver of Ehlonna|Ring of Jumping|Ring of Mind Shielding|Slippers of Spider Climbing|Ventilating Lungs|Winged Boots',
      14: 'Amulet of Health|Arcane Propulsion Arm|Belt of Hill Giant Strength|Boots of Levitation|Boots of Speed|Bracers of Defense|Cloak of the Bat|Dimensional Shackles|Gem of Seeing|Horn of Blasting|Ring of Free Action|Ring of Protection|Ring of the Ram'
    };
    return [].concat.apply(
      [],
      Object.keys(L).map(function (l) {
        return L[l].split('|').map(function (n) {
          return [n, +l];
        });
      })
    );
  };
  R.slotsFor = function (kind, level) {
    if (kind === 'full') return D.fullCasterSlots[level - 1];
    if (kind === 'half') return level < 2 ? [] : D.fullCasterSlots[Math.ceil(level / 2) - 1];
    if (kind === 'half-up') return D.fullCasterSlots[Math.ceil(level / 2) - 1];
    if (kind === 'third')
      return D.thirdCasterSlots[level - 1].filter(function (n) {
        return n > 0;
      });
    return [];
  };

  var EXPERTISE = {
    rogue: [
      [1, 2],
      [6, 2]
    ],
    bard: [
      [3, 2],
      [10, 2]
    ]
  };
  function steps(level, table) {
    var n = 0;
    table.forEach(function (t) {
      if (level >= t[0]) n = t[1];
    });
    return n;
  }
  function tagOk(tag, filters) {
    return !filters || filters[tag || 'official'] !== false;
  }
  R.tagOk = tagOk;

  // ---------- multiclassing tables ----------
  // Ability score minimums (every inner list is "one of these at 13+").
  var MC_REQ = {
    artificer: [['INT']],
    barbarian: [['STR']],
    bard: [['CHA']],
    'blood-hunter': [['INT'], ['STR', 'DEX']],
    cleric: [['WIS']],
    druid: [['WIS']],
    fighter: [['STR', 'DEX']],
    monk: [['DEX'], ['WIS']],
    paladin: [['STR'], ['CHA']],
    ranger: [['DEX'], ['WIS']],
    rogue: [['DEX']],
    sorcerer: [['CHA']],
    warlock: [['CHA']],
    wizard: [['INT']]
  };
  // Proficiencies gained when a class is added after level 1 (instead of its full starting list).
  var LM = ['Light armor', 'Medium armor', 'Shields'],
    SMW = ['Simple weapons', 'Martial weapons'];
  var MC_PROF = {
    artificer: { armor: LM, tools: ["Thieves' tools", "Tinker's tools"] },
    barbarian: { armor: ['Shields'], weapons: SMW },
    bard: { armor: ['Light armor'], skills: 1, skillFrom: 'any', tools: ['One musical instrument'] },
    'blood-hunter': { armor: LM, weapons: SMW },
    cleric: { armor: LM },
    druid: { armor: ['Light armor', 'Medium armor', 'Shields (nonmetal)'] },
    fighter: { armor: LM, weapons: SMW },
    monk: { weapons: ['Simple weapons', 'Shortswords'] },
    paladin: { armor: LM, weapons: SMW },
    ranger: { armor: LM, weapons: SMW, skills: 1 },
    rogue: { armor: ['Light armor'], skills: 1, tools: ["Thieves' tools"] },
    sorcerer: {},
    warlock: { armor: ['Light armor'], weapons: ['Simple weapons'] },
    wizard: {}
  };
  R.multiclassProf = function (id) {
    return MC_PROF[id] || {};
  };
  R.multiclassReq = function (id) {
    return (MC_REQ[id] || [])
      .map(function (g) {
        return (
          g
            .map(function (a) {
              return D.abilityNames[a];
            })
            .join(' or ') + ' 13'
        );
      })
      .join(' and ');
  };

  function normName(n) {
    return String(n)
      .toLowerCase()
      .replace(/\(optional\)/g, '')
      .replace(/[^a-z0-9]/g, '');
  }
  // Longer paraphrase for a class or subclass feature, when one was collected.
  R.longText = function (ownerId, name) {
    var t = (D.featureText || {})[ownerId];
    return (t && t[name]) || '';
  };
  R.spellText = function (name) {
    return (D.spellText || {})[name] || '';
  };

  // Clean up the saved class list: known classes only, no duplicates, 20 levels in total.
  R.classEntries = function (ch) {
    var seen = {},
      left = 20,
      out = [];
    arr(ch.classes).forEach(function (e) {
      var c = e && R.cls(e.cls);
      if (!c || seen[c.id] || left < 1) return;
      seen[c.id] = 1;
      var lv = Math.max(1, Math.min(left, e.level | 0 || 1));
      left -= lv;
      out.push({ cls: c, id: c.id, level: lv, subclass: e.subclass || '', first: !out.length });
    });
    return out;
  };

  // names the other parts of the rules use (js/rules-derive.js, js/rules-play.js)
  R._ = {
    AB: AB,
    arr: arr,
    uniq: uniq,
    ord: ord,
    EXPERTISE: EXPERTISE,
    steps: steps,
    tagOk: tagOk,
    MC_REQ: MC_REQ,
    MC_PROF: MC_PROF
  };

  root.Rules = R;
  // under Node (tests): the other parts load here, so require('rules.js') gives the whole engine
  if (typeof module !== 'undefined' && module.exports) {
    require('./rules-derive.js');
    require('./rules-play.js');
    module.exports = R;
  }
})(typeof window !== 'undefined' ? window : globalThis);
