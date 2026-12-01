// Conditions with a duration on a creature in a fight (Encounters): "Poisoned, 10 rounds". The rounds count down when
// the creature's turn starts; at 0 the condition goes away. A condition with no rounds stays until removed.
// Kept on each fighter as c.conds = [{ n: 'Poisoned', r: 3 }] (r: rounds left, 0 for no limit). Used by js/encounter.js.
(function (root) {
  'use strict';
  var NAMES = [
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
    'Unconscious',
    'Concentrating'
  ];
  // the fighter's turn starts: one round less on each timed condition; returns the names that just ended
  function tick(c) {
    var ended = [];
    c.conds = (c.conds || []).reduce(function (keep, x) {
      if (x.r > 0 && --x.r === 0) ended.push(x.n);
      else keep.push(x);
      return keep;
    }, []);
    return ended;
  }
  function add(c, n, rounds) {
    if (!n) return;
    c.conds = (c.conds || []).reduce(function (keep, x) {
      if (x.n !== n) keep.push(x);
      return keep;
    }, []);
    c.conds.push({ n: n, r: Math.max(0, Math.min(999, Math.round(+rounds) || 0)) });
  }
  function remove(c, i) {
    (c.conds || []).splice(+i, 1);
  }
  // the chips under a fighter, and the small form to add one (open for the fighter k)
  function html(c, open, esc, btn) {
    var h = (c.conds || [])
      .map(function (x, i) {
        var tip = x.r
          ? x.n + ', ' + x.r + ' round' + (x.r > 1 ? 's' : '') + ' left. Tap to remove'
          : x.n + '. Tap to remove';
        return (
          '<button type="button" class="enc-cond" data-act="encCondRm" data-v="' +
          esc(c.k) +
          '" data-i="' +
          i +
          '" title="' +
          esc(tip) +
          '" aria-label="' +
          esc(tip) +
          '">' +
          esc(x.n) +
          (x.r ? ' <b>' + x.r + '</b>' : '') +
          ' ✕</button>'
        );
      })
      .join('');
    if (open)
      h +=
        '<span class="enc-condadd"><select id="cond-n-' +
        esc(c.k) +
        '" aria-label="Condition">' +
        NAMES.map(function (n) {
          return '<option>' + n + '</option>';
        }).join('') +
        '</select><input type="number" min="0" id="cond-r-' +
        esc(c.k) +
        '" placeholder="rounds" aria-label="Rounds (empty: until removed)">' +
        btn('encCondAdd', 'Add', { v: c.k }, 'btn small primary') +
        btn('encCondOpen', 'Cancel', { v: '' }, 'btn small') +
        '<span class="small muted">1 minute = 10 rounds · empty: until you remove it</span></span>';
    else h += btn('encCondOpen', '+ Condition', { v: c.k }, 'btn small enc-condbtn');
    return '<div class="enc-conds">' + h + '</div>';
  }
  root.CondTimers = { tick: tick, add: add, remove: remove, html: html, NAMES: NAMES };
})(typeof window !== 'undefined' ? window : globalThis);
