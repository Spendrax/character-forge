// The page frame: drawing the page, the top bar and sections, phone back button, theme, home and house rules.
// Part of the app: these files share one scope (see “How the code is organized” in README.md), loaded in order by index.html.
'use strict';

// ---------- frame ----------
// On a phone the steps are a row you slide sideways: keep its position across redraws, and keep the
// current step visible instead of jumping back to "Lineage"
function keepStepInView(navX) {
  var nav = document.querySelector('.steps'),
    on = nav && nav.querySelector('.step.on');
  if (!nav || nav.scrollWidth <= nav.clientWidth) return;
  nav.scrollLeft = navX;
  if (on) {
    var l = on.offsetLeft - nav.offsetLeft,
      r = l + on.offsetWidth;
    if (l < nav.scrollLeft) nav.scrollLeft = Math.max(0, l - 12);
    else if (r > nav.scrollLeft + nav.clientWidth) nav.scrollLeft = r - nav.clientWidth + 12;
  }
}
// Every tap redraws the page. Remember where the page and each scrolling list were, and put them back,
// so selecting something never jumps you back to the top.
var SCROLLERS =
  '.mon-list, .optlist, .scroll, .tablewrap, .imp-list, .look-controls, textarea, .pf-plist, .pf-tabs, .mm-tabs';
function scrollState() {
  var lists = {},
    count = {};
  Array.prototype.forEach.call(document.querySelectorAll(SCROLLERS), function (el) {
    var k = scrollKey(el, count);
    if (el.scrollTop || el.scrollLeft) lists[k] = [el.scrollTop, el.scrollLeft];
  });
  return { y: window.pageYOffset, x: window.pageXOffset, lists: lists };
}
function scrollKey(el, count) {
  var host = el.closest('.choice, .panel, main') || document.body;
  var label = (host.querySelector('.choice-head span, h3, h2') || {}).textContent || '';
  var k = el.className + '|' + label;
  count[k] = (count[k] || 0) + 1;
  return k + '|' + count[k];
}
function restoreScroll(st) {
  var count = {};
  Array.prototype.forEach.call(document.querySelectorAll(SCROLLERS), function (el) {
    var v = st.lists[scrollKey(el, count)];
    if (v) {
      el.scrollTop = v[0];
      el.scrollLeft = v[1];
    }
  });
  if (window.pageYOffset !== st.y || window.pageXOffset !== st.x) window.scrollTo(st.x, st.y);
}
// A finished character opens on Play with only the play pages; the building steps come back with Edit or Level up.
var PLAY_STEPS = ['play', 'myspells', 'equipment', 'items', 'companions', 'sheet', 'notes'];
function complete(c, dd) {
  return (
    !!(c.lineage && c.classes.length && c.background) &&
    !Object.keys(dd.todo).some(function (k) {
      return dd.todo[k];
    })
  );
}
function openMode() {
  ui.mode = complete(ch, R.derive(ch, store.filters)) ? 'play' : 'build';
  ui.step = ui.mode === 'play' ? 'play' : ui.step === 'play' ? 'lineage' : ui.step;
}
function visibleSteps() {
  if (ui.mode !== 'play') return STEPS;
  return [['play', 'Session']].concat(
    STEPS.filter(function (s) {
      return PLAY_STEPS.indexOf(s[0]) > 0 && (s[0] !== 'myspells' || d.casters.length || d.innate.length);
    })
  );
}
// Phone back button and back swipe: every page you move to is a step in the browser history,
// so Back returns to the previous page instead of leaving the app.
var navLast = null,
  navRestoring = false;
function navState() {
  return {
    g: gameOf(),
    s: ui.section,
    st: ui.step,
    m: ui.mode || '',
    c: store.current,
    mo: (ui.mon && ui.mon.open) || '',
    pf: paizoV() ? paizoV().navPart() : null
  };
}
function syncHistory() {
  var st = navState(),
    k = JSON.stringify(st);
  if (k === navLast) return;
  try {
    if (navLast === null || navRestoring) window.history.replaceState(st, '');
    else window.history.pushState(st, '');
  } catch (e) {
    /* history unavailable */
  }
  navLast = k;
  navRestoring = false;
}
window.addEventListener('popstate', function (e) {
  var st = e.state;
  if (!st || !st.s) return;
  navRestoring = true;
  if (st.g) store.game = st.g;
  ui.section = st.s;
  ui.step = st.st;
  if (st.m) ui.mode = st.m;
  if (byId(st.c)) store.current = st.c;
  if (ui.mon) {
    ui.mon.open = st.mo;
    ui.mon.edit = '';
  }
  if (st.pf && paizoV()) paizoV().restoreNav(st.pf);
  ui.scrollToStep = true;
  render();
  if (ui.section !== 'chars') window.scrollTo(0, 0);
});
function render() {
  // a game whose files aren't read yet (js/app/main.js, needGame): a moment of "Loading…"
  if (!gameReady(gameOf())) {
    var g = gameOf();
    needGame(g);
    document.getElementById('app').innerHTML =
      '<main class="home"><h1>' +
      { pf2: 'Pathfinder 2e', sf2: 'Starfinder 2e', mm: 'Mutants &amp; Masterminds 3e', sd: 'Shadowdark' }[g] +
      '</h1>' +
      (lazy[g] === 'error'
        ? '<p>Couldn’t load this game. Check your connection, then ' +
          btn('lazyRetry', 'try again', { v: g }, 'btn small primary') +
          ' or ' +
          btn('game', 'go back to D&amp;D', { v: 'dnd' }, 'btn small') +
          '</p>'
        : '<p class="muted" role="status">Loading…</p>' +
          '<div class="skel" aria-hidden="true"><span></span><span></span><span></span><span></span></div>') +
      '</main>';
    return;
  }
  if (!byId(store.current) && store.chars.length) store.current = store.chars[0].id;
  remember(); // record the change about to be drawn, so Undo is ready at once
  ch = byId(store.current);
  d = R.derive(ch, store.filters);
  var active = document.activeElement,
    fid = active && active.id,
    pos = null;
  try {
    pos = active && active.selectionStart;
  } catch (e) {
    pos = null;
  }
  if (ui.section !== 'chars') return renderSection(fid, pos);
  if (!ui.mode) openMode();
  if (
    ui.mode === 'play' &&
    !visibleSteps().some(function (x) {
      return x[0] === ui.step;
    })
  )
    ui.step = 'play';
  var body = {
    lineage: stepLineage,
    class: stepClass,
    abilities: stepAbilities,
    background: stepBackground,
    spells: stepSpells,
    myspells: stepMySpells,
    equipment: stepEquipment,
    items: stepItems,
    companions: stepCompanions,
    appearance: stepAppearance,
    details: stepDetails,
    sheet: stepSheet,
    notes: stepNotes,
    play: stepPlay
  }[ui.step]();
  if (ui.lvl && ui.lvl.id !== ch.id) ui.lvl = null;
  if (ui.lvl) body = stepLevelUp();
  else if (ui.lvlMsg) body = '<p class="panel rest-msg">⬆ ' + esc(ui.lvlMsg) + '</p>' + body;
  ui.lvlMsg = '';
  // a player's sheet sent from their phone to the DM's table: a copy, replaced when they connect again
  if (ch.fromTable)
    body =
      '<p class="panel small rest-msg">📱 ' +
      esc((ch.fromTable.player || 'A player') + '’s sheet, sent from their phone') +
      '. It is replaced each time they connect to your table, so changes made here don’t last.</p>' +
      body;
  var top =
    '<header class="top">' +
    btn('section', 'Character Forge', { v: 'home' }, 'brand linkish') +
    gameSwitch() +
    sectionNav() +
    '<select data-ui="current" aria-label="Character">' +
    store.chars
      .map(function (c) {
        return '<option value="' + c.id + '"' + (c.id === ch.id ? ' selected' : '') + '>' + esc(title(c)) + '</option>';
      })
      .join('') +
    '</select>' +
    '<button type="button" class="btn icon-btn top-search" data-act="section" data-v="search" title="Search everything" aria-label="Search everything">' +
    Icon('search') +
    '</button>' +
    '<button type="button" class="btn icon-btn" data-act="undo" title="Undo (Ctrl+Z)" aria-label="Undo"' +
    (undoStack.length ? '' : ' disabled') +
    '>↶</button>' +
    btn('charMenu', ui.charMenu ? '✕' : '⋯', {}, 'btn icon-btn' + (ui.charMenu ? ' on' : '')).replace(
      '<button',
      '<button aria-expanded="' + !!ui.charMenu + '" aria-label="More: new, import, sources…"'
    ) +
    (ui.importError
      ? '<span class="count" style="color:var(--warn)">' +
        esc(
          ui.importError === true
            ? 'That file is not a Character Forge export, a 5th Spellbook backup or a 5e Companion character.'
            : ui.importError
        ) +
        '</span>'
      : '') +
    // the rest, folded away until ⋯ is tapped: not needed all the time
    (ui.charMenu
      ? '<div class="char-menu"><div class="toolbar">' +
        '<button type="button" class="btn" data-act="redo" title="Redo (Ctrl+Y)"' +
        (redoStack.length ? '' : ' disabled') +
        '>↷ Redo</button>' +
        btn('new', 'New') +
        btn('dup', 'Duplicate') +
        btn('import', 'Import') +
        btn('export', 'Export') +
        (ui.confirmDelete
          ? btn('delete', 'Really delete?', {}, 'btn primary') + btn('cancelDelete', 'Cancel')
          : btn('askDelete', 'Delete', {}, 'btn danger')) +
        themeBtn() +
        (isInstalledApp() ? '' : btn('install', 'Install app', {}, installPrompt ? 'btn primary' : 'btn')) +
        '</div><div class="filters"><b>Sources:</b>' +
        TAGS.map(function (t) {
          return (
            '<label><input type="checkbox" data-filter="' +
            t[0] +
            '"' +
            (store.filters[t[0]] !== false ? ' checked' : '') +
            '> ' +
            t[1] +
            '</label>'
          );
        }).join('') +
        '<label title="Longer feature text and spell descriptions"><input type="checkbox" data-setting="detail"' +
        (store.detail !== false ? ' checked' : '') +
        '> Detailed text</label></div></div>'
      : '') +
    '<input type="file" id="importFile" hidden><input type="file" id="partImportFile" hidden></header>';
  var SHOWN = visibleSteps();
  var modeBar =
    ui.mode === 'play'
      ? ui.lvl
        ? ''
        : '<div class="toolbar mode-bar noprint">' +
          btn('levelUp', '⬆ Level up', {}, 'btn primary') +
          btn('editChar', '✎ Edit character') +
          '</div>'
      : complete(ch, d)
        ? '<div class="toolbar mode-bar noprint"><span class="small">This character is complete.</span>' +
          btn('donePlay', '✓ Done — go to Session', {}, 'btn primary') +
          '</div>'
        : '';
  body = modeBar + body;
  var nav =
    '<nav class="steps" aria-label="Steps">' +
    SHOWN.map(function (s) {
      var n = d.todo[s[0]],
        show =
          ['sheet', 'notes', 'details', 'equipment', 'items', 'companions', 'appearance', 'myspells', 'play'].indexOf(
            s[0]
          ) < 0;
      return (
        '<button type="button" class="step' +
        (ui.step === s[0] ? ' on' : '') +
        '" data-act="step" data-v="' +
        s[0] +
        '"><span>' +
        s[1] +
        '</span>' +
        (show
          ? n
            ? '<span class="badge" title="' + n + ' open">' + n + '</span>'
            : '<span class="badge done">✓</span>'
          : '') +
        '</button>'
      );
    }).join('') +
    '</nav>';
  var side =
    '<aside class="side">' +
    (ui.step !== 'appearance'
      ? '<div class="side-portrait" data-act="step" data-v="appearance" title="Edit appearance">' +
        (ch.picture ? pictureHtml('in-side') : avatarCanvas('side')) +
        '</div>'
      : '') +
    '<h4>' +
    esc(title(ch)) +
    '</h4><div class="muted">' +
    esc(summaryLine(ch, d)) +
    '</div><div class="stats">' +
    [
      ['AC', d.ac],
      ['HP', ch.track && ch.track.hp != null ? ch.track.hp + '/' + d.hp : d.hp],
      ['Speed', d.speed],
      ['Init', R.fmt(d.init)],
      ['Prof', R.fmt(d.pb)],
      ['Passive', d.passive]
    ]
      .map(function (x) {
        return '<div class="stat"><b>' + x[1] + '</b><span>' + x[0] + '</span></div>';
      })
      .join('') +
    '</div><div class="stats">' +
    AB.map(function (a) {
      return (
        '<div class="stat"><b>' +
        d.abilities[a].total +
        '</b><span>' +
        a +
        ' ' +
        R.fmt(d.abilities[a].mod) +
        '</span></div>'
      );
    }).join('') +
    '</div>' +
    d.casters
      .map(function (s) {
        return (
          '<div class="muted">' +
          (d.casters.length > 1 ? esc(s.name) + ': s' : 'S') +
          'pell DC ' +
          s.dc +
          ' · attack ' +
          R.fmt(s.atk) +
          '</div>'
        );
      })
      .join('') +
    (d.warnings.length
      ? '<ul class="warnings">' +
        d.warnings
          .map(function (w) {
            return '<li>' + esc(w) + '</li>';
          })
          .join('') +
        '</ul>'
      : '') +
    '</aside>';
  var i = SHOWN.map(function (s) {
    return s[0];
  }).indexOf(ui.step);
  var foot = ui.lvl
    ? ''
    : '<div class="toolbar noprint" style="margin-top:1.5rem">' +
      (i > 0 ? btn('step', '← ' + SHOWN[i - 1][1], { v: SHOWN[i - 1][0] }) : '') +
      (i < SHOWN.length - 1 ? btn('step', SHOWN[i + 1][1] + ' →', { v: SHOWN[i + 1][0] }, 'btn primary') : '') +
      '</div>';
  // on narrow screens the side panel is hidden: keep the character's numbers in view at the bottom
  var mini =
    '<div class="mini-bar noprint" aria-label="Character summary"><b>' +
    esc(title(ch)) +
    '</b>' +
    [
      ['AC', d.ac],
      ['HP', ch.track && ch.track.hp != null ? ch.track.hp + '/' + d.hp : d.hp],
      ['Spd', d.speed],
      ['Init', R.fmt(d.init)]
    ]
      .map(function (x) {
        return '<span>' + x[0] + ' <b>' + x[1] + '</b></span>';
      })
      .join('') +
    '<span class="mini-ab">' +
    AB.map(function (a) {
      return a + ' <b>' + R.fmt(d.abilities[a].mod) + '</b>';
    }).join(' ') +
    '</span></div>';
  var oldNav = document.querySelector('.steps'),
    navX = oldNav ? oldNav.scrollLeft : 0;
  var keep = scrollState();
  setApp(
    top +
      installHelpHtml() +
      xferInHtml() +
      import5eHtml() +
      '<div class="shell">' +
      nav +
      '<main>' +
      body +
      foot +
      '</main>' +
      side +
      '</div>' +
      mini
  );
  keepStepInView(navX);
  if (!ui.scrollToStep) restoreScroll(keep);
  if (ui.scrollToStep) {
    // a new step starts at its top; on a phone the step row stays visible above it
    ui.scrollToStep = false;
    var row = document.querySelector('.steps'),
      narrow = row && (row.scrollWidth > row.clientWidth || window.innerWidth < 800); // phone: play mode has fewer steps, so the row may not overflow
    window.scrollTo(0, narrow ? Math.max(0, row.getBoundingClientRect().top + window.pageYOffset - 6) : 0);
  }
  if (ui.jumpTo) {
    var jt = document.getElementById(ui.jumpTo);
    ui.jumpTo = null;
    if (jt) jt.scrollIntoView({ block: 'start' });
  }
  drawAvatars();
  AUD.after();
  Dice3D.place();
  AIHelper.place();
  syncHistory();
  if (fid) {
    var el = document.getElementById(fid);
    if (el && el !== document.activeElement) {
      try {
        el.focus({ preventScroll: true });
      } catch (e) {
        el.focus();
      }
      try {
        if (pos != null) el.setSelectionRange(pos, pos);
      } catch (e) {
        /* not a text field */
      }
    }
  }
  document.title = title(ch) + ' — Character Forge';
  saveNow();
}
// ---------- sections: the home page and the monsters ----------
// Two games side by side, each with its own sections; Audio, dice and your own books are shared.
// Light, dark, or follow the phone (auto). Kept on this device.
function themeNow() {
  try {
    return localStorage.getItem('cf-theme') || 'auto';
  } catch (e) {
    return 'auto';
  }
}
function applyTheme(t) {
  var el = document.documentElement;
  if (t === 'light' || t === 'dark') el.setAttribute('data-theme', t);
  else el.removeAttribute('data-theme');
  var dark =
    t === 'dark' || (t === 'auto' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
  var m = document.querySelector('meta[name="theme-color"]');
  // the phone's status bar: the game's colour in the light theme
  if (m)
    m.setAttribute('content', dark ? '#17161a' : getComputedStyle(el).getPropertyValue('--accent').trim() || '#8b2e23');
}
function themeBtn() {
  var t = themeNow(),
    lab = { auto: 'Theme: follows your phone', light: 'Theme: light', dark: 'Theme: dark' }[t];
  return (
    '<button type="button" class="btn theme-btn" data-act="theme" title="' +
    lab +
    ' (tap to change)" aria-label="' +
    lab +
    '">' +
    Icon(t === 'auto' ? 'auto' : t === 'light' ? 'sun' : 'moon') +
    '</button>'
  );
}
// the Pathfinder or Starfinder pages showing now (js/pf2-ui.js), if any
function paizoV() {
  return /^sf2-/.test(ui.section) ? SFV : /^pf2-/.test(ui.section) ? PFV : null;
}
function gameOf() {
  return /^(mm|pf2|sf2|sd)$/.test(store.game || '') ? store.game : 'dnd';
}
function gameSwitch() {
  return (
    '<div class="game-switch" role="group" aria-label="Game">' +
    [
      ['dnd', 'D&amp;D 5e'],
      ['pf2', 'PF2'],
      ['sf2', 'SF2'],
      ['mm', 'M&amp;M 3e'],
      ['sd', 'Shadowdark']
    ]
      .map(function (g) {
        return (
          '<button type="button" class="' +
          (gameOf() === g[0] ? 'on' : '') +
          '" data-act="game" data-v="' +
          g[0] +
          '"' +
          (gameOf() === g[0] ? ' aria-pressed="true"' : ' aria-pressed="false"') +
          '>' +
          g[1] +
          '</button>'
        );
      })
      .join('') +
    '</div>'
  );
}
// The sections of the current game. On a computer: a row of pills in the top bar. On a phone: a bar at the bottom
// of the screen, within thumb reach: the first four, then "More" for the rest (css: .sections).
function sectionNav() {
  var g = gameOf();
  var list =
    g === 'pf2' || g === 'sf2'
      ? [
          [g + '-home', 'Home', 'house'],
          [g + '-chars', 'Characters', 'sword'],
          ['dm', 'GM', 'eye'],
          [g + '-spells', 'Spells', 'wand'],
          ['books', 'Books', 'book'],
          [g + '-rules', 'Rules', 'tome'],
          ['audio', 'Audio', 'lute'],
          ['rules', 'House rules', 'scroll']
        ]
      : g === 'sd'
        ? [
            ['sd-home', 'Home', 'house'],
            ['sd-chars', 'Characters', 'sword'],
            ['dm', 'GM', 'eye'],
            ['sd-spells', 'Spells', 'wand'],
            ['books', 'Books', 'book'],
            ['audio', 'Audio', 'lute'],
            ['rules', 'House rules', 'scroll']
          ]
        : g === 'mm'
          ? [
              ['mm-home', 'Home', 'house'],
              ['mm-heroes', 'Heroes', 'mask'],
              ['dm', 'GM', 'eye'],
              ['mm-rules', 'Rules', 'tome'],
              ['audio', 'Audio', 'lute'],
              ['rules', 'House rules', 'scroll']
            ]
          : [
              ['home', 'Home', 'house'],
              ['roster', 'Characters', 'sword'],
              ['dm', 'DM', 'eye'],
              ['spells', 'Spells', 'wand'],
              ['books', 'Books', 'book'],
              ['items', 'Magic items', 'potion'],
              ['homebrew', 'Your own', 'scroll'],
              ['audio', 'Audio', 'lute'],
              ['rules', 'House rules', 'scroll']
            ];
  var isOn = function (x) {
    return (
      ui.section === x[0] ||
      (x[0] === 'roster' && ui.section === 'chars') ||
      (x[0] === 'dm' &&
        /^(party|encounters|monsters|treasure|gen|[ps]f2-(party|enc|mon|loot)|mm-(party|enc|foes|loot))$/.test(
          ui.section
        ))
    );
  };
  var one = function (x) {
    var on = isOn(x);
    return (
      '<button type="button" class="sec' +
      (on ? ' on' : '') +
      '" data-act="section" data-v="' +
      x[0] +
      '"' +
      (on ? ' aria-current="page"' : '') +
      '>' +
      Icon(x[2], 'sec-ico') +
      '<span>' +
      x[1] +
      '</span></button>'
    );
  };
  var rest = list.slice(4),
    open = ui.navMore === ui.section;
  return (
    '<nav class="sections' +
    (open ? ' more' : '') +
    '" aria-label="Sections">' +
    list.slice(0, 4).map(one).join('') +
    '<div class="sec-sheet">' +
    rest.map(one).join('') +
    '</div>' +
    '<button type="button" class="sec sec-more' +
    (rest.some(isOn) ? ' on' : '') +
    '" data-act="navMore" aria-expanded="' +
    open +
    '">' +
    Icon('more', 'sec-ico') +
    '<span>More</span></button>' +
    '</nav>'
  );
}
// the top bar's small buttons: search everything, the theme, undo
function topTools() {
  return (
    '<button type="button" class="btn icon-btn top-search' +
    (ui.section === 'search' ? ' on' : '') +
    '" data-act="section" data-v="search" title="Search everything" aria-label="Search everything">' +
    Icon('search') +
    '</button>' +
    themeBtn()
  );
}
function homeHtml() {
  var hub = window.homeHub([
    ['roster', 'sword', 'Characters'],
    ['dm', 'eye', 'DM'],
    ['spells', 'wand', 'Spells'],
    ['items', 'potion', 'Magic items'],
    ['books', 'book', 'Books'],
    ['audio', 'lute', 'Audio'],
    ['rules', 'scroll', 'House rules']
  ]);
  return (
    '<main class="home"><h1>Dungeons &amp; Dragons 5e</h1><p class="muted">Your table companion (2014 rules). Tap the d20 to roll.</p>' +
    hub +
    BKP.homeLine() +
    '</main>'
  );
}
// House rules: short titled notes for the table, searchable; saved with the characters.
function houseRules() {
  var k = { mm: 'mmRules', pf2: 'pf2Rules', sf2: 'sf2Rules', sd: 'sdRules' }[gameOf()] || 'rules';
  return (store[k] = store[k] || []);
}
function rulesHtml() {
  var list = houseRules(),
    q = ui.q.rules || '';
  var shown = list.filter(function (r) {
    return match(q, r.t + ' ' + r.x);
  });
  return (
    '<main class="home rules"><div class="toolbar"><h2 style="margin:0">House rules</h2><span class="spacer"></span>' +
    btn('ruleAdd', '+ Add a rule', {}, 'btn primary') +
    '</div>' +
    (list.length > 3 ? '<div class="toolbar">' + search('rules', 'Search rules…') + '</div>' : '') +
    (list.length
      ? ''
      : '<p class="muted">No house rules yet. Add the ones your table plays with, like “Critical hits roll max damage plus a roll” or “Potions as a bonus action”.</p>') +
    shown
      .map(function (r) {
        if (ui.editRule === r.id)
          return (
            '<div class="panel rule"><label class="field"><span>Title</span><input id="rule-t-' +
            r.id +
            '" data-rule="' +
            r.id +
            '" data-f="t" value="' +
            esc(r.t) +
            '"></label>' +
            '<label class="field"><span>Rule</span><textarea id="rule-x-' +
            r.id +
            '" data-rule="' +
            r.id +
            '" data-f="x" rows="4">' +
            esc(r.x) +
            '</textarea></label><div class="toolbar">' +
            btn('ruleDone', 'Save', {}, 'btn primary') +
            btn('ruleRm', 'Delete', { v: r.id }, 'btn danger') +
            '</div></div>'
          );
        return (
          '<div class="panel rule"><div class="toolbar" style="margin:0"><h3 style="margin:0">' +
          esc(r.t || 'Untitled rule') +
          '</h3><span class="spacer"></span>' +
          btn('ruleEdit', 'Edit', { v: r.id }, 'btn tiny') +
          '</div>' +
          (r.x ? '<p class="rule-text">' + esc(r.x).replace(/\n/g, '<br>') + '</p>' : '') +
          '</div>'
        );
      })
      .join('') +
    '</main>'
  );
}
// Redraw the page, but keep the box being typed in as the very same element: replacing it on every key
// made phone keyboards lose letters (their word-in-progress is tied to that element).
// a new page fades in (css: #app.page-in); a redraw of the same page doesn't
var pageKey = '';
function pageIn(app) {
  var key = gameOf() + ' ' + ui.section + ' ' + (ui.section === 'chars' ? ui.step : '');
  if (key === pageKey) return;
  pageKey = key;
  app.classList.remove('page-in');
  void app.offsetWidth; // start the animation again
  app.classList.add('page-in');
  // only this page change fades: a redraw of the page afterwards (a tap, a filter) must not fade again
  clearTimeout(pageIn.t);
  pageIn.t = setTimeout(function () {
    app.classList.remove('page-in');
  }, 500);
  // the search page: ready to type
  if (ui.section === 'search')
    setTimeout(function () {
      var i = document.getElementById('q-gs');
      if (i) i.focus();
    }, 0);
}
function setApp(html) {
  var app = document.getElementById('app'),
    keep = document.activeElement,
    root = document.documentElement;
  // each game has its own colour (css: :root[data-game=…])
  if (root.getAttribute('data-game') !== gameOf()) {
    root.setAttribute('data-game', gameOf());
    applyTheme(themeNow());
  }
  pageIn(app);
  var typing =
    keep &&
    keep.id &&
    app.contains(keep) &&
    (keep.tagName === 'TEXTAREA' || (keep.tagName === 'INPUT' && /^(text|search|url|email|number|)$/.test(keep.type)));
  if (!typing) {
    app.innerHTML = html;
    return;
  }
  var tpl = document.createElement('div');
  tpl.innerHTML = html;
  var twin = tpl.querySelector('#' + (window.CSS && CSS.escape ? CSS.escape(keep.id) : keep.id));
  if (!twin || twin.tagName !== keep.tagName) {
    app.innerHTML = html;
    return;
  }
  patchAround(app, tpl, keep, twin);
}
function syncAttrs(a, b, skipValue) {
  [].slice.call(a.attributes).forEach(function (x) {
    if (!b.hasAttribute(x.name)) a.removeAttribute(x.name);
  });
  [].slice.call(b.attributes).forEach(function (x) {
    if (skipValue && x.name === 'value') return;
    if (a.getAttribute(x.name) !== x.value) a.setAttribute(x.name, x.value);
  });
}
// old contains keep, neu contains twin: swap everything around the path down to keep, and keep itself stays
function patchAround(old, neu, keep, twin) {
  if (old === keep) {
    syncAttrs(keep, twin, true);
    return;
  }
  if (old !== document.getElementById('app')) syncAttrs(old, neu);
  var oc = [].slice.call(old.childNodes),
    nc = [].slice.call(neu.childNodes);
  var oi = oc.findIndex(function (n) {
      return n === keep || (n.contains && n.contains(keep));
    }),
    ni = nc.findIndex(function (n) {
      return n === twin || (n.contains && n.contains(twin));
    });
  var oNode = oc[oi],
    nNode = nc[ni];
  if (oNode !== keep && oNode.tagName !== nNode.tagName) {
    old.innerHTML = '';
    nc.forEach(function (n) {
      old.appendChild(n);
    });
    return;
  }
  oc.forEach(function (n, k) {
    if (k !== oi) old.removeChild(n);
  });
  nc.slice(0, ni).forEach(function (n) {
    old.insertBefore(n, oNode);
  });
  nc.slice(ni + 1).forEach(function (n) {
    old.appendChild(n);
  });
  patchAround(oNode, nNode, keep, twin);
}
function renderSection(fid, pos) {
  var keep = scrollState();
  var top =
    '<header class="top">' +
    btn(
      'section',
      'Character Forge',
      { v: { mm: 'mm-home', pf2: 'pf2-home', sf2: 'sf2-home', sd: 'sd-home' }[gameOf()] || 'home' },
      'brand linkish'
    ) +
    gameSwitch() +
    sectionNav() +
    '<span class="spacer"></span>' +
    topTools() +
    '<button type="button" class="btn top-undo" data-act="undo" title="Undo (Ctrl+Z)" aria-label="Undo"' +
    (undoStack.length ? '' : ' disabled') +
    '>↶<span class="top-lbl"> Undo</span></button>' +
    (isInstalledApp()
      ? ''
      : btn(
          'install',
          'Install<span class="top-lbl"> app</span>',
          {},
          (installPrompt ? 'btn primary' : 'btn') + ' top-install'
        )) +
    '</header>';
  var body = /^sd-/.test(ui.section)
    ? SDV.html(ui.section)
    : paizoV()
      ? paizoV().html(ui.section)
      : /^mm-(home|heroes)$/.test(ui.section)
        ? MMV.html(ui.section)
        : ui.section === 'mm-enc'
          ? MME.html()
          : ui.section === 'mm-party'
            ? MME.partyPage()
            : ui.section === 'mm-foes'
              ? MME.foesPage()
              : ui.section === 'mm-loot'
                ? MME.lootPage()
                : ui.section === 'mm-rules'
                  ? BOOKS.html()
                  : ui.section === 'monsters'
                    ? '<main class="mon-main">' + MON.html() + '</main>'
                    : ui.section === 'encounters'
                      ? ENC.html()
                      : ui.section === 'party'
                        ? ENC.partyPage()
                        : ui.section === 'roster'
                          ? rosterHtml()
                          : ui.section === 'treasure'
                            ? TRE.html()
                            : ui.section === 'items'
                              ? itemsPage()
                              : ui.section === 'gen'
                                ? GEN.html()
                                : ui.section === 'dm'
                                  ? DMV.html()
                                  : ui.section === 'books'
                                    ? BOOKS.html()
                                    : ui.section === 'audio'
                                      ? AUD.html()
                                      : ui.section === 'rules'
                                        ? rulesHtml()
                                        : ui.section === 'search'
                                          ? searchPage()
                                          : ui.section === 'homebrew'
                                            ? homebrewPage()
                                            : ui.section === 'spells'
                                              ? spellBookPage()
                                              : ui.section === 'backup'
                                                ? BKP.html()
                                                : homeHtml();
  setApp(
    top +
      installHelpHtml() +
      xferInHtml() +
      (ui.tblHint
        ? '<p class="panel small rest-msg">📱 Table ' +
          ui.tblHint +
          ': open your character, go to its Session page and tap Join. ' +
          btn('tblHintOk', 'OK', {}, 'btn tiny') +
          '</p>'
        : '') +
      (ui.xferDone && ui.section === 'roster' ? '<p class="panel small rest-msg">' + esc(ui.xferDone) + '</p>' : '') +
      body
  );
  if (ui.mon && ui.mon.scrollTop) {
    ui.mon.scrollTop = false;
    var r = document.querySelector('.mon-right');
    if (r && window.innerWidth < 800) r.scrollIntoView();
    else window.scrollTo(0, 0);
  } else restoreScroll(keep);
  if (ui.section === 'books' || ui.section === 'mm-rules') BOOKS.after();
  var mt = document.querySelector('.mm-tabs .on');
  if (mt) mt.parentNode.scrollLeft = Math.max(0, mt.offsetLeft - mt.parentNode.offsetLeft - 24); // keep the open tab in view
  if (ui.section === 'roster') drawRoster();
  if (paizoV() && paizoV().after) paizoV().after();
  AUD.after();
  Dice3D.place();
  AIHelper.place();
  syncHistory();
  if (fid) {
    var el = document.getElementById(fid);
    if (el && el !== document.activeElement) {
      try {
        el.focus({ preventScroll: true });
      } catch (e) {
        el.focus();
      }
      try {
        if (pos != null) el.setSelectionRange(pos, pos);
      } catch (e) {
        /* not text */
      }
    }
  }
  document.title =
    (/^sd-/.test(ui.section)
      ? SDV.title(ui.section)
      : paizoV()
        ? paizoV().title(ui.section)
        : /^mm-(home|heroes)$/.test(ui.section)
          ? MMV.title(ui.section)
          : ui.section === 'mm-enc'
            ? 'M&M encounters'
            : ui.section === 'mm-party'
              ? 'M&M party'
              : ui.section === 'mm-foes'
                ? 'M&M villains'
                : ui.section === 'mm-loot'
                  ? 'M&M rewards'
                  : ui.section === 'mm-rules'
                    ? 'M&M rules'
                    : ui.section === 'monsters'
                      ? 'Monsters'
                      : ui.section === 'encounters'
                        ? 'Encounters'
                        : ui.section === 'party'
                          ? 'Party'
                          : ui.section === 'roster'
                            ? 'Characters'
                            : ui.section === 'treasure'
                              ? 'Treasures'
                              : ui.section === 'items'
                                ? 'Magic items'
                                : ui.section === 'gen'
                                  ? 'Generators'
                                  : ui.section === 'dm'
                                    ? gameOf() === 'dnd'
                                      ? 'DM'
                                      : 'GM'
                                    : ui.section === 'books'
                                      ? 'Books'
                                      : ui.section === 'audio'
                                        ? 'Audio'
                                        : ui.section === 'rules'
                                          ? 'House rules'
                                          : ui.section === 'search'
                                            ? 'Search'
                                            : ui.section === 'homebrew'
                                              ? 'Your own'
                                              : ui.section === 'spells'
                                                ? 'Spells'
                                                : ui.section === 'backup'
                                                  ? 'Backup'
                                                  : 'Home') + ' — Character Forge';
  saveNow();
}
