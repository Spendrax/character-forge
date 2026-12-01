// Your own content (D&D): spells, magic items and feats you make up. They are kept with your characters
// (store.homebrew) and added to the game's lists, tagged Homebrew, so they show in the builder, the Spells page,
// Magic items and the search like the official ones (the Homebrew source filter hides them).
// Your own monsters are made on the Monsters page (js/monsters.js).
// Part of the app: these files share one scope (see “How the code is organized” in README.md), loaded in order by index.html.
'use strict';

var HB_SCHOOLS = [
  'Abjuration',
  'Conjuration',
  'Divination',
  'Enchantment',
  'Evocation',
  'Illusion',
  'Necromancy',
  'Transmutation'
];
var HB_RARITY = ['Common', 'Uncommon', 'Rare', 'Very Rare', 'Legendary', 'Artifact'];
var hbAdded = { spells: [], items: [], feats: [] }; // what hbApply put into D, taken out again before the next apply
var hbOrig = null; // the official D.findSpell and R.spellText, wrapped below

function hbStore() {
  var H = (store.homebrew = store.homebrew || {});
  ['spells', 'items', 'feats'].forEach(function (k) {
    H[k] = Array.isArray(H[k]) ? H[k] : [];
  });
  return H;
}
function hbNorm(s) {
  return String(s || '')
    .trim()
    .toLowerCase();
}
// your own entry of a kind by name, or null
function hbFind(kind, name) {
  var n = hbNorm(name);
  return (
    hbStore()[kind].filter(function (x) {
      return hbNorm(x.name) === n;
    })[0] || null
  );
}
// put your own content into the game's lists (after loading, after a backup, after each save here)
function hbApply() {
  var H = hbStore();
  if (!hbOrig) {
    hbOrig = { find: D.findSpell, text: R.spellText };
    D.findSpell = function (n) {
      var x = hbFind('spells', n);
      return hbOrig.find(n) || (x && D.spells[x.name]) || null;
    };
    R.spellText = function (n) {
      var x = hbFind('spells', n);
      return x ? x.text || '' : hbOrig.text(n);
    };
  }
  // take out the last apply
  hbAdded.spells.forEach(function (n) {
    delete D.spells[n];
    Object.keys(D.spellLists).forEach(function (k) {
      var i = D.spellLists[k].indexOf(n);
      if (i >= 0) D.spellLists[k].splice(i, 1);
    });
  });
  D.feats = D.feats.reduce(function (out, f) {
    if (f.tag !== 'homebrew' || hbAdded.feats.indexOf(f.n) < 0) out.push(f);
    return out;
  }, []);
  D.magicItems = D.magicItems.reduce(function (out, m) {
    if (hbAdded.items.indexOf(m[0]) < 0) out.push(m);
    return out;
  }, []);
  hbAdded = { spells: [], items: [], feats: [] };
  // and put the current ones in
  H.spells.forEach(function (s) {
    if (!s.name || D.spells[s.name]) return; // an official spell keeps its name
    D.spells[s.name] = {
      name: s.name,
      level: +s.level || 0,
      school: s.school || 'Evocation',
      time: s.time || '1 action',
      ritual: !!s.ritual,
      range: s.range || 'Self',
      duration: s.duration || 'Instantaneous',
      conc: !!s.conc,
      comp: s.comp || 'V, S',
      tag: 'homebrew',
      url: ''
    };
    (s.classes || []).forEach(function (k) {
      if (D.spellLists[k] && D.spellLists[k].indexOf(s.name) < 0) D.spellLists[k].push(s.name);
    });
    hbAdded.spells.push(s.name);
  });
  H.feats.forEach(function (f) {
    if (!f.name) return;
    D.feats.push({ n: f.name, s: 'Homebrew', pre: f.pre || '', asi: [], t: f.text || '', tag: 'homebrew' });
    hbAdded.feats.push(f.name);
  });
  H.items.forEach(function (m) {
    if (!m.name) return;
    D.magicItems.push([m.name, [m.rarity || 'Uncommon'], m.type || 'Wondrous Item', m.att ? 1 : 0, '']);
    hbAdded.items.push(m.name);
  });
}
// the text of your own magic item (js/app/items.js shows it like an official one)
function hbItemText(name) {
  var x = hbFind('items', name);
  return x ? x.text || '' : '';
}

// ---------- the page: Your own (spells, magic items, feats) ----------
function hbState() {
  return (ui.hb = ui.hb || { tab: 'spells', draft: null, msg: '' });
}
var HB_TABS = [
  ['spells', 'Spells'],
  ['items', 'Magic items'],
  ['feats', 'Feats']
];
function hbBlank(kind) {
  return kind === 'spells'
    ? {
        name: '',
        level: 1,
        school: 'Evocation',
        time: '1 action',
        range: '60 feet',
        comp: 'V, S',
        duration: 'Instantaneous',
        conc: false,
        ritual: false,
        classes: [],
        text: ''
      }
    : kind === 'items'
      ? { name: '', rarity: 'Uncommon', type: 'Wondrous Item', att: false, text: '' }
      : { name: '', pre: '', text: '' };
}
function hbField(k, label, v, type) {
  return (
    '<label class="field hb-f"><span>' +
    label +
    '</span><input type="' +
    (type || 'text') +
    '" data-hb="' +
    k +
    '" id="hb-' +
    k +
    '" value="' +
    esc(v == null ? '' : v) +
    '"></label>'
  );
}
function hbSelect(k, label, v, opts) {
  return (
    '<label class="field hb-f"><span>' +
    label +
    '</span><select data-hb="' +
    k +
    '" id="hb-' +
    k +
    '">' +
    opts
      .map(function (o) {
        o = [].concat(o);
        return (
          '<option value="' +
          esc(o[0]) +
          '"' +
          (String(v) === String(o[0]) ? ' selected' : '') +
          '>' +
          esc(o[1] || o[0]) +
          '</option>'
        );
      })
      .join('') +
    '</select></label>'
  );
}
function hbCheck(k, label, on) {
  return (
    '<label class="hb-check"><input type="checkbox" data-hb="' +
    k +
    '"' +
    (on ? ' checked' : '') +
    '> ' +
    label +
    '</label>'
  );
}
function hbForm(kind, x) {
  var h = hbField('name', 'Name', x.name);
  if (kind === 'spells') {
    var lv = [['0', 'Cantrip']];
    for (var i = 1; i <= 9; i++) lv.push([String(i), 'Level ' + i]);
    h +=
      hbSelect('level', 'Level', x.level, lv) +
      hbSelect('school', 'School', x.school, HB_SCHOOLS) +
      hbField('time', 'Casting time', x.time) +
      hbField('range', 'Range', x.range) +
      hbField('comp', 'Components', x.comp) +
      hbField('duration', 'Duration', x.duration) +
      '<div class="hb-checks">' +
      hbCheck('conc', 'Concentration', x.conc) +
      hbCheck('ritual', 'Ritual', x.ritual) +
      '</div><fieldset class="hb-classes"><legend>On the spell lists of</legend>' +
      Object.keys(D.spellLists)
        .sort()
        .map(function (k) {
          return hbCheck('cls:' + k, k.charAt(0).toUpperCase() + k.slice(1), (x.classes || []).indexOf(k) >= 0);
        })
        .join('') +
      '</fieldset>';
  } else if (kind === 'items') {
    h +=
      hbSelect('rarity', 'Rarity', x.rarity, HB_RARITY) +
      hbField('type', 'Type', x.type) +
      '<div class="hb-checks">' +
      hbCheck('att', 'Requires attunement', x.att) +
      '</div>';
  } else h += hbField('pre', 'Prerequisite (optional)', x.pre);
  return (
    '<div class="panel hb-form"><h3>' +
    (x.id ? 'Change ' + esc(x.name || 'it') : 'New ' + { spells: 'spell', items: 'magic item', feats: 'feat' }[kind]) +
    '</h3><div class="hb-grid">' +
    h +
    '</div><label class="field"><span>What it does</span><textarea data-hb="text" id="hb-text" rows="6">' +
    esc(x.text || '') +
    '</textarea></label><div class="toolbar">' +
    btn('hbSave', 'Save', {}, 'btn primary') +
    btn('hbCancel', 'Cancel', {}, 'btn') +
    '</div></div>'
  );
}
function homebrewPage() {
  var S = hbState(),
    H = hbStore(),
    list = H[S.tab];
  var h =
    '<main class="mon-main hb"><h2>Your own</h2><p class="muted">Spells, magic items and feats you make up. They show everywhere the official ones do (the character builder, Spells, Magic items, Search), marked Homebrew. They are kept with your characters and in backups. Your own monsters are made on the Monsters page.</p>' +
    '<nav class="mm-tabs" aria-label="Kind">' +
    HB_TABS.map(function (t) {
      return btn(
        'hbTab',
        t[1] + ' <small>' + H[t[0]].length + '</small>',
        { v: t[0] },
        'mm-tab' + (S.tab === t[0] ? ' on' : '')
      );
    }).join('') +
    '</nav>' +
    (S.msg ? '<p class="notice">' + esc(S.msg) + '</p>' : '');
  if (S.draft) return h + hbForm(S.tab, S.draft) + '</main>';
  h +=
    '<div class="toolbar">' +
    btn('hbNew', '+ New ' + { spells: 'spell', items: 'magic item', feats: 'feat' }[S.tab], {}, 'btn primary') +
    '</div>';
  if (!list.length) return h + '<p class="muted">None yet.</p></main>';
  return (
    h +
    list
      .map(function (x) {
        var meta =
          S.tab === 'spells'
            ? (+x.level ? 'Level ' + x.level + ' ' + (x.school || '').toLowerCase() : (x.school || '') + ' cantrip') +
              ((x.classes || []).length ? ' · ' + x.classes.join(', ') : '')
            : S.tab === 'items'
              ? (x.rarity || '') + ' · ' + (x.type || '') + (x.att ? ' · attunement' : '')
              : x.pre
                ? 'Prerequisite: ' + x.pre
                : 'Feat';
        return (
          '<div class="panel hb-row"><div class="toolbar"><b>' +
          esc(x.name) +
          '</b><span class="small muted">' +
          esc(meta) +
          '</span><span class="spacer"></span>' +
          btn('hbEdit', 'Change', { v: x.id }, 'btn small') +
          btn('hbDel', '✕', { v: x.id }, 'btn small') +
          '</div>' +
          (x.text ? '<div class="small">' + BOOKS_MD(x.text) + '</div>' : '') +
          '</div>'
        );
      })
      .join('') +
    '</main>'
  );
}
var hbActions = {
  // from the Spells or Magic items page
  hbGo: function (v) {
    var S = hbState();
    S.tab = v;
    S.draft = hbBlank(v);
    S.msg = '';
    ui.section = 'homebrew';
    window.scrollTo(0, 0);
  },
  hbTab: function (v) {
    var S = hbState();
    S.tab = v;
    S.draft = null;
    S.msg = '';
  },
  hbNew: function () {
    var S = hbState();
    S.draft = hbBlank(S.tab);
    S.msg = '';
  },
  hbEdit: function (v) {
    var S = hbState(),
      x = hbStore()[S.tab].filter(function (e) {
        return e.id === v;
      })[0];
    if (x) S.draft = JSON.parse(JSON.stringify(x));
  },
  hbCancel: function () {
    hbState().draft = null;
  },
  hbDel: function (v) {
    var S = hbState(),
      H = hbStore();
    H[S.tab] = H[S.tab].reduce(function (out, e) {
      if (e.id !== v) out.push(e);
      return out;
    }, []);
    hbApply();
    S.msg = 'Removed. Undo (top bar) brings it back.';
  },
  hbSave: function () {
    var S = hbState(),
      H = hbStore(),
      x = S.draft;
    if (!x) return;
    x.name = String(x.name || '').trim();
    if (!x.name) return void (S.msg = 'Give it a name first.');
    var other = hbFind(S.tab, x.name),
      official =
        S.tab === 'spells'
          ? hbOrig && hbOrig.find(x.name)
          : S.tab === 'feats'
            ? D.feats.some(function (f) {
                return f.tag !== 'homebrew' && hbNorm(f.n) === hbNorm(x.name);
              })
            : D.magicItems.some(function (m) {
                return hbAdded.items.indexOf(m[0]) < 0 && hbNorm(m[0]) === hbNorm(x.name);
              });
    if (official || (other && other.id !== x.id))
      return void (S.msg = 'There is already one called ' + x.name + ': pick another name.');
    if (x.id)
      H[S.tab] = H[S.tab].map(function (e) {
        return e.id === x.id ? x : e;
      });
    else {
      x.id = R.uid();
      H[S.tab].unshift(x);
    }
    S.draft = null;
    S.msg = x.name + ' saved.';
    hbApply();
  }
};
// the form's boxes write into the draft
function hbInput(t) {
  var k = t.getAttribute && t.getAttribute('data-hb'),
    x = hbState().draft;
  if (!k || !x) return false;
  if (/^cls:/.test(k)) {
    var c = k.slice(4);
    x.classes = (x.classes || []).reduce(function (out, e) {
      if (e !== c) out.push(e);
      return out;
    }, []);
    if (t.checked) x.classes.push(c);
  } else x[k] = t.type === 'checkbox' ? t.checked : t.value;
  return true;
}
