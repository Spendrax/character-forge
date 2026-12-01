// Shadowdark: the Spells page (what each caster knows, ready or lost).
// Part of sd.js: it runs inside SDUI; K holds the names the files share.
(function (root) {
  'use strict';
  (root.SDUIParts = root.SDUIParts || {}).spells = function (K) {
    var S = K.S,
      U = K.U,
      btn = K.btn,
      derive = K.derive,
      esc = K.esc,
      fmt = K.fmt;

    // ---------- Spells: what each of your casters knows, ready or lost ----------
    // The spell texts are in your Shadowdark book (not in the app): "Find in your books" searches the ones you added.
    function spellsPage() {
      var casters = S().chars.reduce(function (a, c) {
        if ((c.spells || []).length || c.spellStat) a.push(c);
        return a;
      }, []);
      var h =
        '<main class="home sd-spells"><h2>Spells</h2><p class="muted">The spells your Shadowdark characters know, by tier. A lost spell comes back when its caster rests. The spell texts are in your Shadowdark book: add it on the Books page, then tap a spell’s 📖 to find it there.</p>' +
        (U.spMsg ? '<p class="rest-msg">' + esc(U.spMsg) + '</p>' : '');
      if (!casters.length)
        return (
          h +
          '<div class="panel"><p>None of your characters casts spells yet. Wizards and priests add theirs on the character’s Talents &amp; spells tab.</p><div class="toolbar">' +
          btn('section', 'Go to Characters', { v: 'sd-chars' }, 'btn primary') +
          '</div></div></main>'
        );
      return (
        h +
        casters
          .map(function (c) {
            var d = derive(c),
              list = (c.spells || [])
                .map(function (s, i) {
                  return { s: s, i: i };
                })
                .sort(function (a, b) {
                  return (+a.s.tier || 1) - (+b.s.tier || 1) || String(a.s.n).localeCompare(String(b.s.n));
                }),
              lost = list.reduce(function (n, x) {
                return n + (x.s.lost ? 1 : 0);
              }, 0);
            return (
              '<section class="panel"><h3>' +
              esc(c.name || 'Unnamed') +
              ' <small class="muted">' +
              esc([c.cls, 'level ' + (c.level || 1)].filter(Boolean).join(', ')) +
              (d.spell != null ? ' · spellcasting ' + fmt(d.spell) : '') +
              '</small></h3>' +
              (list.length
                ? '<ul class="lines">' +
                  list
                    .map(function (x) {
                      var s = x.s,
                        dc = 10 + (+s.tier || 1);
                      return (
                        '<li class="' +
                        (s.lost ? 'sd-lost' : '') +
                        '"><b>' +
                        esc(s.n || 'Spell') +
                        '</b> <span class="small muted">tier ' +
                        (+s.tier || 1) +
                        ', DC ' +
                        dc +
                        (s.lost ? ', lost' : '') +
                        '</span>' +
                        (s.note ? '<div class="small">' + esc(s.note) + '</div>' : '') +
                        '<div class="toolbar">' +
                        (d.spell != null && !s.lost
                          ? btn(
                              'sdRoll',
                              '🎲 Cast ' + fmt(d.spell),
                              { v: d.spell, l: s.n + ' (DC ' + dc + ')' },
                              'btn small'
                            )
                          : '') +
                        btn(
                          'sdSpLost',
                          s.lost ? 'Get it back' : 'Lost it',
                          { v: c.id, i: x.i },
                          'btn small' + (s.lost ? ' danger' : '')
                        ) +
                        (s.n ? btn('sdSpFind', '📖 Find in your books', { v: s.n }, 'btn small') : '') +
                        '</div></li>'
                      );
                    })
                    .join('') +
                  '</ul>'
                : '<p class="small muted">No spells listed yet.</p>') +
              '<div class="toolbar">' +
              (lost ? btn('sdSpRest', 'Rest: get the ' + lost + ' lost back', { v: c.id }, 'btn small') : '') +
              btn('sdSpEdit', 'Add or change spells', { v: c.id }, 'btn small') +
              '</div></section>'
            );
          })
          .join('') +
        '</main>'
      );
    }
    K.spellsPage = spellsPage;
  };
})(typeof window !== 'undefined' ? window : globalThis);
