// The DM's corner (D&D, Pathfinder 2e, M&M 3e): the DM tools in one place, and the table with the players' phones:
// who is there and how they're doing, what happens to their characters (damage, conditions, inspiration, rests, XP),
// roll requests and secret rolls, messages, shared notes, handouts, the NPCs and quests they know, and the session log.
(function (root) {
  'use strict';
  var AB = ['STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA'];
  var TOOLS = {
    dnd: [
      ['party', 'campfire', 'Party'],
      ['encounters', 'swords', 'Encounters'],
      ['monsters', 'dragon', 'Monsters'],
      ['treasure', 'coins', 'Treasures'],
      ['gen', 'sparkle', 'Generators']
    ],
    pf2: [
      ['pf2-party', 'campfire', 'Party'],
      ['pf2-enc', 'swords', 'Encounters'],
      ['pf2-mon', 'dragon', 'Monsters'],
      ['pf2-loot', 'coins', 'Treasures']
    ],
    sf2: [
      ['sf2-party', 'campfire', 'Party'],
      ['sf2-enc', 'swords', 'Encounters'],
      ['sf2-mon', 'dragon', 'Aliens'],
      ['sf2-loot', 'coins', 'Treasures']
    ],
    mm: [
      ['mm-party', 'campfire', 'Party'],
      ['mm-enc', 'swords', 'Encounters'],
      ['mm-foes', 'mask', 'Villains'],
      ['mm-loot', 'coins', 'Rewards']
    ],
    sd: [
      ['sd-chars', 'sword', 'Characters'],
      ['gen', 'sparkle', 'Generators']
    ]
  };
  var PF_SK = [
    'Acrobatics',
    'Arcana',
    'Athletics',
    'Crafting',
    'Deception',
    'Diplomacy',
    'Intimidation',
    'Medicine',
    'Nature',
    'Occultism',
    'Performance',
    'Religion',
    'Society',
    'Stealth',
    'Survival',
    'Thievery'
  ];
  // the conditions the DM can put on a character, per game (the names each game's character pages use)
  var CONDS = {
    dnd: [
      'Blinded',
      'Charmed',
      'Deafened',
      'Frightened',
      'Grappled',
      'Incapacitated',
      'Invisible',
      'Paralyzed',
      'Petrified',
      'Poisoned',
      'Prone',
      'Restrained',
      'Stunned',
      'Unconscious'
    ],
    pf2: [
      'Blinded',
      'Clumsy',
      'Concealed',
      'Confused',
      'Controlled',
      'Dazzled',
      'Deafened',
      'Doomed',
      'Drained',
      'Encumbered',
      'Enfeebled',
      'Fascinated',
      'Fatigued',
      'Fleeing',
      'Frightened',
      'Grabbed',
      'Hidden',
      'Immobilized',
      'Invisible',
      'Off-Guard',
      'Paralyzed',
      'Persistent Damage',
      'Petrified',
      'Prone',
      'Quickened',
      'Restrained',
      'Sickened',
      'Slowed',
      'Stunned',
      'Stupefied',
      'Unconscious',
      'Wounded'
    ],
    // Shadowdark: plain words only (the rules are in the GM's book)
    sd: [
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
    // Starfinder 2e: the Remaster's conditions, plus its own
    sf2: [
      'Blinded',
      'Clumsy',
      'Concealed',
      'Confused',
      'Controlled',
      'Dazzled',
      'Deafened',
      'Doomed',
      'Drained',
      'Encumbered',
      'Enfeebled',
      'Fascinated',
      'Fatigued',
      'Fleeing',
      'Frightened',
      'Glitching',
      'Grabbed',
      'Hidden',
      'Immobilized',
      'Invisible',
      'Off-Guard',
      'Paralyzed',
      'Persistent Damage',
      'Petrified',
      'Prone',
      'Quickened',
      'Restrained',
      'Sickened',
      'Slowed',
      'Stunned',
      'Stupefied',
      'Suppressed',
      'Unconscious',
      'Untethered',
      'Wounded'
    ],
    mm: [
      'Asleep',
      'Blind',
      'Bound',
      'Compelled',
      'Controlled',
      'Dazed',
      'Deaf',
      'Debilitated',
      'Defenseless',
      'Disabled',
      'Entranced',
      'Exhausted',
      'Fatigued',
      'Hindered',
      'Immobile',
      'Impaired',
      'Incapacitated',
      'Paralyzed',
      'Prone',
      'Restrained',
      'Staggered',
      'Stunned',
      'Surprised',
      'Transformed',
      'Unaware',
      'Vulnerable',
      'Weakened'
    ]
  };
  var MM_AB = ['STR', 'STA', 'AGL', 'DEX', 'FGT', 'INT', 'AWE', 'PRE'];
  var MM_SK = [
    'Acrobatics',
    'Athletics',
    'Deception',
    'Insight',
    'Intimidation',
    'Investigation',
    'Perception',
    'Persuasion',
    'Sleight of Hand',
    'Stealth',
    'Technology',
    'Treatment',
    'Vehicles'
  ];
  // what the DM can ask for, per game: [group, [[value, label]]]
  function kinds(game, dndSkills) {
    if (game === 'pf2' || game === 'sf2')
      return [
        [
          'Saving throws',
          ['Fortitude', 'Reflex', 'Will'].map(function (x) {
            return ['save:' + x.toLowerCase(), x + ' save'];
          })
        ],
        ['Perception', [['perception:', 'Perception']]],
        [
          'Skills',
          (game === 'sf2' ? PF_SK.concat(['Computers', 'Piloting']).sort() : PF_SK).map(function (x) {
            return ['skill:' + x, x];
          })
        ],
        ['Flat check', [['flat:', 'Flat check (no bonus)']]]
      ];
    if (game === 'sd')
      return [
        [
          'Checks',
          AB.map(function (a) {
            return ['check:' + a, a + ' check'];
          })
        ]
      ];
    if (game === 'mm')
      return [
        [
          'Resistance checks',
          [
            ['def:fort', 'Fortitude'],
            ['def:will', 'Will'],
            ['def:tough', 'Toughness'],
            ['def:dodge', 'Dodge'],
            ['def:parry', 'Parry']
          ]
        ],
        [
          'Skills',
          MM_SK.map(function (x) {
            return ['skill:' + x, x];
          })
        ],
        [
          'Ability checks',
          MM_AB.map(function (a) {
            return ['ab:' + a, a + ' check'];
          })
        ]
      ];
    return [
      [
        'Saving throws',
        AB.map(function (a) {
          return ['save:' + a, a + ' save'];
        })
      ],
      [
        'Skills',
        dndSkills.map(function (x) {
          return ['skill:' + x, x];
        })
      ],
      [
        'Ability checks',
        AB.map(function (a) {
          return ['check:' + a, a + ' check'];
        })
      ]
    ];
  }
  var REFS = { sd: [] }; // Shadowdark: no rules text here (see your book)
  REFS.pf2 = [
    ['Simple DCs', 'Untrained 10 · Trained 15 · Expert 20 · Master 30 · Legendary 40'],
    [
      'Degrees of success',
      'Beat the DC by 10: critical success · miss it by 10: critical failure · a natural 20 is one step better, a natural 1 one step worse'
    ],
    ['Cover', 'Lesser +1 AC · Standard +2 AC, Reflex and Stealth · Greater +4'],
    ['Multiple attack penalty', 'Second attack −5, third and later −10 (agile weapons −4 / −8)'],
    [
      'Dying',
      'At 0 HP: dying 1 (+ wounded value; dying 2 from a critical hit) · recovery check: flat DC 10 + dying value · dying 4: dead'
    ],
    ['Falling', 'Bludgeoning damage equal to half the distance fallen in feet: 5 damage per 10 ft · you land prone']
  ];
  REFS.mm = [
    ['Difficulty', 'Easy 5 · Average 10 · Tough 15 · Challenging 20 · Formidable 25 · Heroic 30 · Superheroic 35'],
    [
      'Damage',
      'Toughness vs DC 15 + rank · fail: bruised (−1 Toughness) · by 2 degrees: dazed · 3: staggered · 4: incapacitated'
    ],
    ['Afflictions', 'Resist DC 10 + rank · each degree of failure: the next condition'],
    ['Degrees', 'Every 5 points over or under the DC is one more degree of success or failure'],
    [
      'Cover and concealment',
      'Partial cover +2 to active defenses, total +5 · partial concealment −2 to attacks, total −5'
    ],
    [
      'Hero points',
      'Reroll (under 11 counts as 10 + the roll), edit a scene, recover, an instant counter · the GM awards one when a complication causes trouble'
    ]
  ];
  REFS.sf2 = REFS.pf2;
  // D&D 5e (2014 rules, like the rest of the app). Distances in feet, as the game measures them; travel in kilometres,
  // not miles. A line with one text is a heading.
  var REF = [
    ['Checks and combat'],
    ['Difficulty', 'Very easy 5 · Easy 10 · Medium 15 · Hard 20 · Very hard 25 · Nearly impossible 30'],
    ['Cover', 'Half: +2 AC and Dex saves · Three-quarters: +5 · Total: can’t be targeted directly'],
    ['Critical hit', 'Natural 20 on an attack: roll the damage dice twice, add the modifier once'],
    ['Surprise', 'A surprised creature can’t move or act on its first turn, and can’t react until that turn ends'],
    ['Opportunity attack', 'Reaction when a creature you can see leaves your reach · Disengage avoids it'],
    [
      'Two weapons',
      'Attack with a light weapon: bonus action attack with another light one, no ability modifier to its damage'
    ],
    [
      'Grapple and shove',
      'Your Athletics vs their Athletics or Acrobatics · target at most one size larger · replaces one attack'
    ],
    ['Concentration', 'Damaged: Con save DC 10 or half the damage, whichever is higher · ends if incapacitated'],
    ['Movement and senses'],
    ['Light', 'Dim light: disadvantage on Perception by sight · Darkness: effectively blinded'],
    ['Darkvision', 'Usually 60 ft: dim light counts as bright, darkness as dim (no colours)'],
    ['Difficult terrain', 'Each foot costs 2 · 30 ft of speed covers 15 ft'],
    [
      'Jumping',
      'Long: your Strength score in ft with a 10 ft run-up, half standing · High: 3 + Str mod ft, half standing'
    ],
    ['Climbing and swimming', 'Each foot costs 2 (unless you have a climb or swim speed)'],
    ['Space', 'Tiny 2.5 ft · Small and Medium 5 ft · Large 10 ft · Huge 15 ft · Gargantuan 20 ft or more'],
    [
      'Travel',
      'Fast about 6.5 km/h, 50 km a day (−5 passive Perception) · Normal about 5 km/h, 40 km a day · Slow about 3 km/h, 30 km a day (can sneak) · a day is 8 hours'
    ],
    ['Hazards'],
    [
      'Falling',
      '1d6 bludgeoning per 10 ft fallen, up to 20d6 at 200 ft; you land prone · speed (optional rule, Xanathar’s): 500 ft at once, then 500 ft at the end of each turn'
    ],
    ['Suffocating', 'Hold breath 1 + Con mod minutes (at least 30 s), then Con mod rounds (at least 1), then 0 HP'],
    [
      'Underwater',
      'Melee: disadvantage unless you have a swim speed or use a dagger, javelin, shortsword, spear or trident · ranged: misses beyond normal range, disadvantage within (not crossbows, nets, thrown javelins…)'
    ],
    [
      'Food and water',
      'A day: 0.5 kg (1 lb) of food and 4 L (1 gallon) of water, twice that in heat · go without: exhaustion'
    ],
    [
      'Exhaustion',
      '1: disadvantage on checks · 2: speed halved · 3: disadvantage on attacks and saves · 4: HP max halved · 5: speed 0 · 6: death · a long rest with food and water removes one'
    ],
    ['Rest and recovery'],
    ['Short rest', '1 hour · spend hit dice: roll each + Con mod and heal that much'],
    ['Long rest', '8 hours (up to 2 of light activity) · all HP back and half your hit dice (at least 1) · once a day'],
    [
      'Death saves',
      'DC 10 · 3 successes: stable · 3 failures: dead · 1: two failures · 20: back with 1 HP · damage at 0 HP: a failure (a crit: two)'
    ],
    ['Carrying', 'Strength × 15 lb (about × 7 kg) · push, drag or lift twice that, at 5 ft of speed']
  ];

  root.DMUI = function (api) {
    var esc = api.esc,
      btn = api.btn,
      ui = api.ui,
      store = api.store,
      M = (ui.dmUi = ui.dmUi || { to: {}, askTo: {}, kind: {}, dc: '', text: '', title: '' });
    function askKind() {
      var g = api.game(),
        ks = kinds(g, api.skills());
      if (!M.kind[g]) M.kind[g] = ks[0][1][0][0];
      return { list: ks, v: M.kind[g] };
    }
    function T() {
      return root.Table;
    }
    function tbl() {
      return store.encTable || null;
    }
    function St() {
      var i = T() && T().hostInfo();
      return (i && i.state) || M.st || null;
    }
    function names(st, to) {
      if (to === 'all') return 'everyone';
      return (to || [])
        .map(function (id) {
          if (id === 'dm') return 'DM';
          var p = st.players.filter(function (x) {
            return x.id === id;
          })[0];
          return p ? p.name : '?';
        })
        .join(', ');
    }
    // what a player writes, in their note style (js/note-style.js)
    function styleOf(st, pid) {
      var p = st.players.filter(function (x) {
        return x.id === pid;
      })[0];
      return root.NoteStyle && p && p.status ? root.NoteStyle.css(p.status.style) : '';
    }
    function picked(sel) {
      var ids = Object.keys(sel).filter(function (k) {
        return sel[k];
      });
      return sel.all || !ids.length ? 'all' : ids;
    }
    function whoPills(st, sel, act) {
      return (
        '<div class="pills">' +
        btn(
          act,
          'Everyone',
          { v: 'all' },
          'pill small' +
            (sel.all ||
            !Object.keys(sel).some(function (k) {
              return sel[k];
            })
              ? ' on'
              : '')
        ) +
        st.players
          .map(function (p) {
            return btn(act, esc(p.name), { v: p.id }, 'pill small' + (sel[p.id] && !sel.all ? ' on' : ''));
          })
          .join('') +
        '</div>'
      );
    }
    function toggle(sel, v) {
      if (v === 'all') {
        Object.keys(sel).forEach(function (k) {
          delete sel[k];
        });
        sel.all = true;
        return;
      }
      delete sel.all;
      sel[v] = !sel[v];
    }
    function dm(what) {
      var t = tbl();
      if (!t) return;
      T()
        .dm(t.code, t.key, what)
        .then(
          function (st) {
            if (st && st.players) M.st = st;
            api.render();
          },
          function (e) {
            M.msg = e.message;
            api.render();
          }
        );
    }

    function tilesHtml() {
      return (
        '<nav class="dm-tiles" aria-label="DM tools">' +
        TOOLS[api.game()]
          .map(function (x, i) {
            return (
              '<button type="button" class="dm-tile hub-item c' +
              i +
              '" data-act="section" data-v="' +
              x[0] +
              '"><span class="hub-dot">' +
              root.Icon(x[1]) +
              '</span><span class="hub-lbl">' +
              x[2] +
              '</span></button>'
            );
          })
          .join('') +
        '</nav>'
      );
    }
    function html() {
      var st = St(),
        on = tbl() && st,
        tab = M.tab || 'table';
      if (on) K.pushLore(st);
      // share the DM's Spotify Client ID with the table: players then connect their Spotify with one tap
      var spid =
        root.SpotifyRemote && root.SpotifyRemote.connected() && (store.audio || {}).share
          ? root.SpotifyRemote.clientId()
          : '';
      if (on && spid && st.spid !== spid && M.spidSent !== spid) {
        M.spidSent = spid;
        dm({ spid: spid });
      }
      var body = '';
      if (on && st.players.length) {
        if (tab === 'table')
          body = (api.pt ? api.pt.whisperHtml() : '') + K.torchHtml(st) + K.fxHtml(st) + K.asksHtml(st);
        else if (tab === 'talk') body = K.msgsHtml(st) + K.notesHtml(st) + K.handoutsHtml(st);
        else if (tab === 'rolls') body = K.rollsHtml(st);
      } else if (tab !== 'story')
        body = on
          ? '<p class="small muted">Once players join you can act on their characters, message them, send handouts and ask for rolls here.</p>'
          : '';
      if (tab === 'story') body = K.loreHtml() + (on ? K.sessionHtml(st) : '');
      return (
        '<main class="home dm-page"><h2>' +
        (api.game() === 'dnd' ? 'DM' : 'GM') +
        '</h2>' +
        tilesHtml() +
        K.tableHtml() +
        (api.game() === 'sd' ? K.crawlHtml() : '') +
        (api.game() === 'sd' && root.SDRules
          ? '<details class="panel"><summary><b>Monsters, generators and rules</b></summary>' +
            root.SDRules.links('gm') +
            '</details>'
          : '') +
        '<nav class="mm-tabs dm-tabs">' +
        K.TABS.map(function (t) {
          return btn('dmTab', t[1], { v: t[0] }, 'mm-tab' + (tab === t[0] ? ' on' : ''));
        }).join('') +
        '</nav>' +
        body +
        K.refHtml() +
        '</main>'
      );
    }
    // the parts (dm-table.js, dm-play.js, dm-actions.js) share these names through K
    var K = {
      CONDS: CONDS,
      M: M,
      REF: REF,
      REFS: REFS,
      St: St,
      T: T,
      api: api,
      askKind: askKind,
      btn: btn,
      dm: dm,
      esc: esc,
      names: names,
      picked: picked,
      store: store,
      styleOf: styleOf,
      tbl: tbl,
      toggle: toggle,
      whoPills: whoPills
    };
    ['table', 'play', 'actions'].forEach(function (p) {
      root.DMUIParts[p](K);
    });
    return { html: html, actions: K.actions, onInput: K.onInput, onChange: K.onChange };
  };
  // "Show to the table" from anywhere (a monster, an item, a villain): a handout for every player
  root.DMUI.show = function (title, text, img) {
    var T = root.Table,
      h = T && T.hostInfo && T.hostInfo();
    if (!h || !h.state.players.length) return false;
    T.dm(h.code, h.key, {
      handout: { title: title, text: text, img: img || '', to: 'all' },
      event: 'Showed the players: ' + title + '.'
    }).catch(function () {});
    return true;
  };
  // the button that does it, shown only to a DM whose table has players
  root.DMUI.button = function (title, text) {
    if (!root.DMUI.ready()) return '';
    var e = function (s) {
      return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
      });
    };
    return (
      '<button type="button" class="btn tiny dm-show noprint" data-act="dmShow" data-t="' +
      e(title) +
      '" data-x="' +
      e(String(text || '').slice(0, 5000)) +
      '" title="Show the players (name and description, not the numbers)">📱 Show the players</button>'
    );
  };
  root.DMUI.ready = function () {
    var T = root.Table,
      h = T && T.hostInfo && T.hostInfo();
    return !!(h && h.state.players.length);
  };
})(typeof window !== 'undefined' ? window : globalThis);
