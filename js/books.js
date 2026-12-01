// Books: the free rules (SRD 5.1) built in, plus books you add yourself (PDF, Markdown or text),
// which stay in this browser's storage and are never uploaded anywhere.
(function (root) {
  'use strict';

  // ---------- a small Markdown renderer (headings, lists, tables, quotes, bold/italic, links) ----------
  function slug(s) {
    return (
      'h-' +
      String(s)
        .toLowerCase()
        .replace(/<[^>]+>/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
    );
  }
  function escHtml(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function inline(s) {
    s = escHtml(s);
    s = s
      .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
      .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1');
    s = s
      .replace(/\*\*\*(.+?)\*\*\*/g, '<b><i>$1</i></b>')
      .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
      .replace(/(^|[^*])\*([^*\s][^*]*?)\*/g, '$1<i>$2</i>')
      .replace(/`([^`]+)`/g, '<code>$1</code>');
    return s;
  }
  function md(text, heads) {
    var lines = String(text).replace(/\r/g, '').split('\n'),
      out = [],
      i = 0,
      para = [];
    function flush() {
      if (para.length) {
        out.push('<p>' + inline(para.join(' ')) + '</p>');
        para = [];
      }
    }
    while (i < lines.length) {
      var l = lines[i],
        m;
      if (/^\s*$/.test(l)) {
        flush();
        i++;
        continue;
      }
      if ((m = l.match(/^(#{1,6})\s+(.*)$/))) {
        flush();
        var lvl = Math.min(6, m[1].length + 1),
          t = m[2].replace(/#+\s*$/, ''),
          id = slug(t);
        if (heads) heads.push({ id: id, t: t.replace(/[*_]/g, ''), lvl: lvl });
        out.push('<h' + lvl + ' id="' + id + '">' + inline(t) + '</h' + lvl + '>');
        i++;
        continue;
      }
      if (/^\s*(-{3,}|\*{3,})\s*$/.test(l)) {
        flush();
        out.push('<hr>');
        i++;
        continue;
      }
      if (/^>/.test(l)) {
        flush();
        var q = [];
        while (i < lines.length && /^>/.test(lines[i])) q.push(lines[i++].replace(/^>\s?/, ''));
        out.push('<aside class="bk-box">' + md(q.join('\n'), heads) + '</aside>');
        continue;
      }
      if (/^\|/.test(l)) {
        flush();
        var rows = [];
        while (i < lines.length && /^\|/.test(lines[i])) rows.push(lines[i++]);
        var cells = function (r) {
          return r
            .replace(/^\||\|\s*$/g, '')
            .split('|')
            .map(function (c) {
              return inline(c.trim());
            });
        };
        var sep = rows[1] && /^\|?\s*:?-+/.test(rows[1]),
          head = sep ? cells(rows[0]) : null,
          body = rows.slice(sep ? 2 : 0);
        out.push(
          '<div class="bk-table"><table>' +
            (head ? '<thead><tr><th>' + head.join('</th><th>') + '</th></tr></thead>' : '') +
            '<tbody>' +
            body
              .map(function (r) {
                return '<tr><td>' + cells(r).join('</td><td>') + '</td></tr>';
              })
              .join('') +
            '</tbody></table></div>'
        );
        continue;
      }
      if ((m = l.match(/^\s*([-*+]|\d+\.)\s+/))) {
        flush();
        var ol = /\d/.test(m[1]),
          items = [];
        while (i < lines.length && /^\s*([-*+]|\d+\.)\s+/.test(lines[i])) {
          var it = lines[i++].replace(/^\s*([-*+]|\d+\.)\s+/, '');
          while (i < lines.length && /^\s{2,}\S/.test(lines[i]) && !/^\s*([-*+]|\d+\.)\s+/.test(lines[i]))
            it += ' ' + lines[i++].trim();
          items.push('<li>' + inline(it) + '</li>');
        }
        out.push((ol ? '<ol>' : '<ul>') + items.join('') + (ol ? '</ol>' : '</ul>'));
        continue;
      }
      para.push(l.trim());
      i++;
    }
    flush();
    return out.join('');
  }
  // Split a plain or Markdown book into parts at its top-level headings.
  function splitText(name, text) {
    var parts = [],
      cur = null,
      lines = String(text).replace(/\r/g, '').split('\n'),
      top = /^#\s/.test(text) || /\n#\s/.test(text) ? /^#\s+(.*)/ : /^##\s+(.*)/;
    lines.forEach(function (l) {
      var m = l.match(top);
      if (m) {
        cur = { t: m[1].trim(), md: l };
        parts.push(cur);
      } else {
        if (!cur) {
          cur = { t: name, md: '' };
          parts.push(cur);
        }
        cur.md += '\n' + l;
      }
    });
    if (!parts.length) parts.push({ t: name, md: text });
    return { chapters: [{ t: name, parts: parts }] };
  }

  // ---------- "Rules from the books": a searchable book built from the summaries the builder already uses ----------
  function ord(n) {
    return n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
  }
  function rulesBook(D) {
    var FT = D.featureText || {},
      ST = D.spellText || {},
      TAG = { setting: ' · setting', ua: ' · Unearthed Arcana', homebrew: ' · homebrew' };
    var src = function (s, tag) {
      return '*' + (s || '') + (TAG[tag] || '') + '*';
    };
    var list = function (a) {
      return a && a.length ? [].concat(a).join(', ') : 'None';
    };
    var abil = function (a) {
      return a === 'flex'
        ? '+2 and +1, or three +1s, to scores of your choice'
        : a
          ? Object.keys(a)
              .map(function (k) {
                return k + ' +' + a[k];
              })
              .join(', ')
          : '';
    };
    var byLetter = function (rows, name, one) {
      var parts = [],
        cur = null;
      rows
        .slice()
        .sort(function (a, b) {
          return name(a).localeCompare(name(b));
        })
        .forEach(function (r) {
          var L = name(r)[0].toUpperCase();
          if (!cur || cur.t !== L) {
            cur = { t: L, md: '# ' + L };
            parts.push(cur);
          }
          cur.md += '\n\n' + one(r);
        });
      return parts;
    };
    var classes = D.classes.map(function (c) {
      var ft = FT[c.id] || {},
        byLvl = {},
        k = c.casting,
        cols = Object.keys(c.columns || {}).map(function (n) {
          return [
            n,
            function (i) {
              var v = c.columns[n][i];
              return v === 0 ? '—' : v;
            }
          ];
        });
      var nz = function (a) {
        return (
          a &&
          a.some(function (v) {
            return v;
          })
        );
      };
      if (k) {
        if (nz(k.cantrips))
          cols.push([
            'Cantrips',
            function (i) {
              return k.cantrips[i] || '—';
            }
          ]);
        if (!k.prepared && nz(k.known))
          cols.push([
            'Spells known',
            function (i) {
              return k.known[i] || '—';
            }
          ]);
        if (k.kind === 'pact')
          cols.push(
            [
              'Slots',
              function (i) {
                return k.pactSlots[i];
              }
            ],
            [
              'Slot level',
              function (i) {
                return ord(k.pactLevel[i]);
              }
            ]
          );
        else {
          var sl = function (i) {
              var L = i + 1,
                r =
                  k.kind === 'full'
                    ? D.fullCasterSlots[L - 1]
                    : k.kind === 'half' && L < 2
                      ? []
                      : D.fullCasterSlots[Math.ceil(L / 2) - 1];
              return r || [];
            },
            top = sl(19).length;
          for (var j = 0; j < top; j++)
            (function (j) {
              cols.push([
                ord(j + 1),
                function (i) {
                  return sl(i)[j] || '—';
                }
              ]);
            })(j);
        }
      }
      c.features.forEach(function (f) {
        (byLvl[f.l] = byLvl[f.l] || []).push(f.n);
      });
      (c.asiLevels || []).forEach(function (l) {
        (byLvl[l] = byLvl[l] || []).push('Ability Score Improvement');
      });
      (byLvl[c.subclassLevel] = byLvl[c.subclassLevel] || []).push(c.subclassTerm);
      D.subclasses.forEach(function (s) {
        if (s.c === c.id)
          (s.features || []).forEach(function (f) {
            var L = (byLvl[f.l] = byLvl[f.l] || []),
              n = c.subclassTerm + ' feature';
            if (f.l > c.subclassLevel && L.indexOf(n) < 0) L.push(n);
          });
      });
      var m = [
        '# ' + c.name,
        src('Class', c.tag),
        '**Hit die:** d' +
          c.hitDie +
          ' · **Saving throws:** ' +
          list(c.saves) +
          ' · **Multiclassing:** ' +
          (c.multiclass || 'none'),
        '## Proficiencies',
        '- **Armor:** ' +
          list(c.armor) +
          '\n- **Weapons:** ' +
          list(c.weapons) +
          '\n- **Tools:** ' +
          list(c.tools) +
          '\n- **Skills:** choose ' +
          c.skillChoose +
          ' from ' +
          list(c.skillList),
        '## Equipment',
        c.equipment
          .map(function (e) {
            return '- ' + e;
          })
          .join('\n'),
        '## ' + c.name + ' table',
        '| Level | Prof. | Features |' +
          cols
            .map(function (x) {
              return ' ' + x[0] + ' |';
            })
            .join('') +
          '\n|' +
          '---|'.repeat(3 + cols.length) +
          '\n' +
          Array.from({ length: 20 }, function (_, i) {
            return (
              '| ' +
              ord(i + 1) +
              ' | +' +
              (Math.ceil((i + 1) / 4) + 1) +
              ' | ' +
              (byLvl[i + 1] || ['—']).join(', ') +
              ' |' +
              cols
                .map(function (x) {
                  return ' ' + x[1](i) + ' |';
                })
                .join('')
            );
          }).join('\n'),
        '## Class features'
      ];
      c.features.forEach(function (f) {
        m.push('### ' + f.n + ' (' + ord(f.l) + ' level)', ft[f.n] || f.t);
      });
      if (c.asiLevels)
        m.push(
          '### Ability Score Improvement',
          'At ' +
            c.asiLevels.map(ord).join(', ') +
            ' level, raise one ability score by 2 or two by 1 (max 20), or take a feat.'
        );
      if (c.fightingStyles && D.fightingStyles)
        m.push(
          '### Fighting Style options',
          c.fightingStyles
            .map(function (n) {
              return '- **' + n + '.** ' + (D.fightingStyles[n] || '');
            })
            .join('\n')
        );
      m.push('## ' + c.subclassTerm + 's');
      D.subclasses
        .filter(function (s) {
          return s.c === c.id;
        })
        .forEach(function (s) {
          var sft = FT[s.id] || {};
          m.push('### ' + s.name, src(s.source, s.tag));
          if (s.spells)
            m.push(
              '**Spells:** ' +
                Object.keys(s.spells)
                  .map(function (l) {
                    return ord(+l) + ': ' + s.spells[l].join(', ');
                  })
                  .join(' · ')
            );
          (s.features || []).forEach(function (f) {
            m.push('**' + f.n + ' (' + ord(f.l) + ').** ' + (sft[f.n] || f.t));
          });
        });
      return { t: c.name, md: m.join('\n\n') };
    });
    var opt = [
      ['Fighting styles', D.fightingStyles],
      ['Metamagic', D.metamagic],
      ['Pact boons', D.pactBoons],
      ['Eldritch invocations', D.invocations],
      ['Artificer infusions', D.infusions],
      ['Battle Master maneuvers', D.maneuvers],
      ['Elemental disciplines', D.disciplines],
      ['Blood curses', D.bloodCurses],
      ['Arcane shots', D.arcaneShots],
      ['Runes', D.runes]
    ].reduce(function (out, o) {
      if (!o[1]) return out;
      var rows = Array.isArray(o[1])
        ? o[1]
        : Object.keys(o[1]).map(function (k) {
            return [k, o[1][k]];
          });
      out.push({
        t: o[0],
        md:
          '# ' +
          o[0] +
          '\n\n' +
          rows
            .map(function (r) {
              var mid =
                r.length > 2 && r[1] !== '' ? ' *(' + (typeof r[1] === 'number' ? r[1] + ' ki' : r[1]) + ')*' : '';
              return '**' + r[0] + '.**' + mid + ' ' + r[r.length - 1];
            })
            .join('\n\n')
      });
      return out;
    }, []);
    var traits = function (v) {
      var bits = [],
        sp = v.sp
          ? v.sp +
            ' ft' +
            (v.fly ? ', fly ' + (v.fly === true ? 'equal to walking' : v.fly + ' ft') : '') +
            (v.swim ? ', swim ' + (v.swim === true ? 'equal to walking' : v.swim + ' ft') : '') +
            (v.climb ? ', climb ' + (v.climb === true ? 'equal to walking' : v.climb + ' ft') : '')
          : '';
      if (v.a) bits.push('**Ability scores:** ' + abil(v.a));
      if (v.sz) bits.push('**Size:** ' + v.sz);
      if (sp) bits.push('**Speed:** ' + sp);
      if (v.dv) bits.push('**Darkvision:** ' + v.dv + ' ft');
      if (v.lang || v.lc)
        bits.push('**Languages:** ' + (v.lang || []).concat(v.lc ? [v.lc + ' of your choice'] : []).join(', '));
      return (
        (bits.length ? bits.join(' · ') + '\n\n' : '') +
        (v.tr || [])
          .map(function (t) {
            return '**' + t[0] + '.** ' + t[1];
          })
          .join('\n\n')
      );
    };
    var races = D.lineages.map(function (l) {
      return {
        t: l.name,
        md:
          '# ' +
          l.name +
          '\n\n' +
          l.versions
            .map(function (v) {
              return (
                '## ' +
                v.n +
                '\n\n' +
                src(v.s, v.tag || l.tag) +
                '\n\n' +
                traits(v) +
                (v.pick ? '\n\n**' + v.pick.label + ':** ' + v.pick.from.join(', ') : '') +
                (v.subs || [])
                  .reduce(function (out, s) {
                    if (s.tr || s.a) out.push('\n\n### ' + s.n + '\n\n' + src(s.s, s.tag) + '\n\n' + traits(s));
                    return out;
                  }, [])
                  .join('')
              );
            })
            .join('\n\n')
      };
    });
    var bgs = byLetter(
      D.backgrounds,
      function (b) {
        return b.n;
      },
      function (b) {
        var sk = (b.sk || []).concat(b.skc ? ['choose ' + b.skc.n + ' from ' + list(b.skc.from)] : []);
        return (
          '## ' +
          b.n +
          '\n\n' +
          src(b.s, b.tag) +
          '\n\n- **Skills:** ' +
          list(sk) +
          (b.tools ? '\n- **Tools:** ' + list([].concat(b.tools)) : '') +
          (b.lang || b.lc
            ? '\n- **Languages:** ' + (b.lang || []).concat(b.lc ? [b.lc + ' of your choice'] : []).join(', ')
            : '') +
          (b.eq ? '\n- **Equipment:** ' + b.eq : '') +
          (b.f ? '\n\n**Feature: ' + b.f[0] + '.** ' + b.f[1] : '')
        );
      }
    );
    var feats = byLetter(
      D.feats,
      function (f) {
        return f.n;
      },
      function (f) {
        return (
          '## ' +
          f.n +
          '\n\n' +
          src(f.s, f.tag) +
          (f.pre ? ' · Prerequisite: ' + f.pre : '') +
          (f.asi && f.asi.length ? ' · +1 to ' + (f.asi[0] === 'ANY' ? 'any ability' : f.asi.join(' or ')) : '') +
          '\n\n' +
          f.t
        );
      }
    );
    var spells = Object.keys(D.spells).map(function (k) {
      return D.spells[k];
    });
    var levels = Array.from({ length: 10 }, function (_, l) {
      var t = l ? ord(l) + ' level' : 'Cantrips',
        rows = spells
          .filter(function (s) {
            return s.level === l;
          })
          .sort(function (a, b) {
            return a.name.localeCompare(b.name);
          });
      return {
        t: t,
        md:
          '# ' +
          t +
          ' spells\n\n' +
          rows
            .map(function (s) {
              var cls = Object.keys(D.spellLists || {}).filter(function (c) {
                return D.spellLists[c].indexOf(s.name) >= 0;
              });
              return (
                '## ' +
                s.name +
                '\n\n*' +
                (l ? ord(l) + '-level ' + s.school.toLowerCase() : s.school + ' cantrip') +
                (s.ritual ? ' (ritual)' : '') +
                (TAG[s.tag] || '') +
                '*\n\n' +
                '**Casting time:** ' +
                s.time +
                ' · **Range:** ' +
                s.range +
                ' · **Components:** ' +
                s.comp +
                ' · **Duration:** ' +
                (s.conc ? 'Concentration, ' : '') +
                s.duration +
                (cls.length ? '\n\n**Classes:** ' + cls.join(', ') : '') +
                '\n\n' +
                (ST[s.name] || '[Full text on the wiki](' + s.url + ')')
              );
            })
            .join('\n\n')
      };
    });
    return {
      id: 'rules',
      title: 'Rules from the books (summaries)',
      chapters: [
        { t: 'Classes', parts: classes },
        { t: 'Class options', parts: opt },
        { t: 'Races', parts: races },
        { t: 'Backgrounds', parts: bgs },
        { t: 'Feats', parts: feats },
        { t: 'Spells', parts: levels }
      ]
    };
  }

  // One book: the summaries, then the SRD chapters they don't cover (equipment, playing, spellcasting, game master, magic items).
  function withSrd(book, srd) {
    var dup = { Races: 1, Classes: 1, 'Personality and background': 1, Feats: 1, 'Spells A–Z': 1 };
    book.title = 'Rules';
    book.chapters = book.chapters.concat(
      srd.chapters.filter(function (c) {
        return !dup[c.t];
      })
    );
    return book;
  }

  // ---------- storage for your own books (IndexedDB, same database as imported monsters) ----------
  var DB = null;
  function idb() {
    if (!DB)
      DB = new Promise(function (ok, no) {
        var r = root.indexedDB.open('character-forge', 1);
        r.onupgradeneeded = function () {
          r.result.createObjectStore('kv');
        };
        r.onsuccess = function () {
          ok(r.result);
        };
        r.onerror = function () {
          no(r.error);
        };
      });
    return DB;
  }
  function get(k) {
    return idb().then(function (db) {
      return new Promise(function (ok, no) {
        var q = db.transaction('kv').objectStore('kv').get(k);
        q.onsuccess = function () {
          ok(q.result);
        };
        q.onerror = function () {
          no(q.error);
        };
      });
    });
  }
  function put(k, v) {
    return idb().then(function (db) {
      return new Promise(function (ok, no) {
        var t = db.transaction('kv', 'readwrite');
        if (v === undefined) t.objectStore('kv').delete(k);
        else t.objectStore('kv').put(v, k);
        t.oncomplete = function () {
          ok();
        };
        t.onerror = function () {
          no(t.error);
        };
      });
    });
  }

  function loadScript(src) {
    return new Promise(function (ok, no) {
      var s = document.createElement('script');
      s.src = src;
      s.onload = ok;
      s.onerror = no;
      document.head.appendChild(s);
    });
  }

  root.BooksUI = function (api) {
    var esc = api.esc,
      btn = api.btn,
      ui = api.ui,
      store = api.store,
      render = api.render;
    var B = (ui.books = ui.books || { open: 'rules', part: null, q: '', toc: true });
    // the names the parts share (js/books-read.js, js/books-actions.js): filled in below; K.mine is your list of
    // books, [{id, name, kind, size}] (null until read from the device)
    var K = { mine: null };
    var texts = {}; // id → book object made from a Markdown/text file
    var pdf = { id: null, doc: null, page: 1, pages: 0, text: null, busy: false, err: '' };
    var lower = {}; // search cache: bookId → [[chapterIdx, partIdx, lowercased md]]

    function srdReady() {
      return root.DND && root.DND.book;
    }
    function ensure() {
      if (/^(dnd)?$/.test(store.game || '') && !srdReady() && !B.loading) {
        B.loading = true;
        loadScript('data/srd-book.js').then(
          function () {
            B.loading = false;
            render();
          },
          function () {
            B.loading = false;
            B.err = 'Couldn’t load the free rules. Check your connection and try again.';
            render();
          }
        );
      }
      if (!K.mine && root.indexedDB) {
        K.mine = [];
        get('books').then(
          function (l) {
            K.mine = l || [];
            render();
          },
          function () {
            K.mine = [];
          }
        );
      }
    }
    var rules = null,
      mmBook = null;
    function built() {
      if (store.game === 'sd') return []; // Shadowdark: no rules built in (license), only the books you add
      return store.game === 'mm'
        ? [{ id: 'mm', kind: 'mmrules', name: 'M&M 3e rules' }]
        : store.game === 'pf2'
          ? [{ id: 'pf2', kind: 'pf2rules', name: 'Pathfinder 2e rules' }]
          : store.game === 'sf2'
            ? [{ id: 'sf2', kind: 'sf2rules', name: 'Starfinder 2e rules' }]
            : [{ id: 'rules', kind: 'rules', name: 'Rules' }];
    } // each game shows its own rules; your own books show in both
    function bookObj(id) {
      return id === 'rules'
        ? (rules = rules || withSrd(rulesBook(root.DND), root.DND.book))
        : id === 'mm'
          ? (mmBook = mmBook || root.MMRules.book())
          : id === 'pf2'
            ? api.pf2Book()
            : id === 'sf2'
              ? api.sf2Book()
              : texts[id];
    }
    function pos() {
      return (store.bookPos = store.bookPos || {});
    }

    // ---------- the page ----------
    // each book you add belongs to the game you added it in (you can show it in others); books added before
    // that are placed by their name ("Shadowdark…" → Shadowdark), or shown everywhere when the name says nothing
    var GAMES = [
      ['dnd', 'D&D'],
      ['pf2', 'PF2'],
      ['sf2', 'SF2'],
      ['mm', 'M&M'],
      ['sd', 'Shadowdark']
    ];
    function gameNow() {
      return /^(pf2|sf2|mm|sd)$/.test(store.game || '') ? store.game : 'dnd';
    }
    function bookGames(b) {
      if (Array.isArray(b.games) && b.games.length) return b.games;
      var n = String(b.name || '');
      if (/shadow\s*dark/i.test(n)) return ['sd'];
      if (/starfinder/i.test(n)) return ['sf2'];
      if (/pathfinder/i.test(n)) return ['pf2'];
      if (/mutants|masterminds|m&m|hero.?s handbook/i.test(n)) return ['mm'];
      if (/d&d|dnd|dungeons|5e|player.?s handbook|monster manual|dungeon master/i.test(n)) return ['dnd'];
      return GAMES.map(function (g) {
        return g[0];
      });
    }
    function mineHere() {
      var g = gameNow();
      return (K.mine || []).filter(function (b) {
        return bookGames(b).indexOf(g) >= 0;
      });
    }
    function gamesHtml(meta) {
      var on = bookGames(meta);
      return (
        '<div class="small bk-games">Show this book in: ' +
        GAMES.map(function (g) {
          return btn('bkGame', g[1], { v: g[0] }, 'pill small' + (on.indexOf(g[0]) >= 0 ? ' on' : ''));
        }).join('') +
        '</div>'
      );
    }
    function shelfHtml() {
      var list = built().concat(mineHere());
      return (
        '<div class="bk-shelf">' +
        list
          .map(function (b) {
            return (
              '<button type="button" class="pill' +
              (B.open === b.id ? ' on' : '') +
              '" data-act="bkOpen" data-v="' +
              esc(b.id) +
              '">' +
              root.Icon(b.kind === 'pdf' ? 'tome' : 'book') +
              ' ' +
              esc(b.name) +
              '</button>'
            );
          })
          .join('') +
        '<label class="btn small bk-add">+ Add a book<input type="file" id="bookFile" accept=".pdf,.md,.markdown,.txt,application/pdf,text/plain,text/markdown" hidden></label></div>'
      );
    }
    function html() {
      ensure();
      var meta = built()
        .concat(mineHere())
        .filter(function (b) {
          return b.id === B.open;
        })[0];
      if (!meta) {
        meta = built()[0] || mineHere()[0];
        if (!meta)
          return (
            '<main class="mon-main bk-main"><h2>Books</h2>' +
            shelfHtml() +
            (B.msg ? '<p class="small rest-msg">' + esc(B.msg) + '</p>' : '') +
            '<div class="panel"><p>Shadowdark’s rules aren’t built into the app (its license doesn’t allow it). Add your own copy: the free <a href="https://www.thearcanelibrary.com/products/shadowdark-rpg-quickstart-set-pdf" target="_blank" rel="noopener">Shadowdark Quickstart</a> from The Arcane Library, or your rulebook PDF, with <b>+ Add a book</b>. It stays on this device, and you can search it during play.</p></div></main>'
          );
        B.open = meta.id;
        B.part = null;
      }
      var own = meta.kind === 'pdf' || meta.kind === 'text';
      var h =
        '<main class="mon-main bk-main"><h2>' +
        (store.game === 'mm' ? 'Rules' : 'Books') +
        '</h2>' +
        shelfHtml() +
        (B.msg ? '<p class="small rest-msg">' + esc(B.msg) + '</p>' : '');
      var search =
        '<input type="search" id="bk-q" data-bk="q" placeholder="Search ' +
        esc(meta.name) +
        '…" value="' +
        esc(B.q) +
        '">';
      var tools = own
        ? '<div class="toolbar">' +
          (B.confirmRm === meta.id
            ? '<span class="small">Remove “' +
              esc(meta.name) +
              '” from this device?</span>' +
              btn('bkRemove', 'Remove', { v: meta.id }, 'btn danger') +
              btn('bkRemoveCancel', 'Keep', {}, 'btn')
            : btn('bkRemoveAsk', 'Remove this book', { v: meta.id }, 'btn small')) +
          '</div>' +
          gamesHtml(meta)
        : '';
      // the PDF as sections, or page by page
      var viewBar =
        meta.kind === 'pdf'
          ? '<div class="pills bk-view">' +
            btn('bkView', '📖 Sections', { v: 'sections' }, 'pill small' + (K.asSections(meta) ? ' on' : '')) +
            btn('bkView', '📄 Pages', { v: 'pages' }, 'pill small' + (K.asSections(meta) ? '' : ' on')) +
            '</div>'
          : '';
      if (K.asSections(meta)) {
        var sb = K.sectionsFor(meta),
          sid = meta.id + ':s';
        if (!sb)
          return (
            h +
            viewBar +
            '<div class="panel">' +
            (B.secErr
              ? '<p class="rest-msg">' + esc(B.secErr) + '</p><p class="small">You can still read it page by page.</p>'
              : '<p>Finding the chapters and sections of <b>' +
                esc(meta.name) +
                '</b>… ' +
                esc(B.secProgress ? 'page ' + B.secProgress : '') +
                '</p><div class="bk-bar"><span style="width:' +
                (B.secPct || 0) +
                '%"></span></div><p class="small muted">Only the first time (about a minute for a big book on a phone): the result is kept on this device. You can read 📄 Pages meanwhile.</p>') +
            '</div></main>'
          );
        var at = B.part || pos()[sid] || '0.0',
          ix = String(at).split('.').map(Number),
          cur = (sb.chapters[ix[0]] || sb.chapters[0]).parts[ix[1]] || sb.chapters[0].parts[0];
        if (!B.part) B.part = pos()[sid] || null;
        h +=
          viewBar +
          '<div class="bk-layout"><aside class="bk-side' +
          (B.toc ? '' : ' closed') +
          '">' +
          search +
          (B.q ? K.searchHtml(sb, sid) : K.tocHtml(sb, sid)) +
          '<div class="toolbar">' +
          btn('bkResec', 'Find the sections again', { v: meta.id }, 'btn small') +
          '</div>' +
          tools +
          '</aside><section class="bk-read">' +
          '<div class="toolbar"><button type="button" class="btn small bk-tocbtn" data-act="bkToc">' +
          (B.toc ? 'Hide contents' : '☰ Contents') +
          '</button>' +
          (cur && cur.pg ? btn('bkToPage', '📄 Page ' + cur.pg + ' in the PDF', { v: cur.pg }, 'btn small') : '') +
          '</div>' +
          K.readerHtml(sb, sid) +
          '</section></div>' +
          '<p class="small muted">Sections found ' +
          (sb.by === 'bookmarks' ? 'from the book’s bookmarks' : 'from the book’s headings') +
          ', on this device. Tables and pictures read best in 📄 Pages.</p>';
      } else if (meta.kind === 'pdf') {
        h +=
          viewBar +
          '<div class="bk-layout bk-layout-pdf"><aside class="bk-side">' +
          search +
          (B.q
            ? pdf.doc
              ? K.pdfSearch()
              : ''
            : '<p class="small muted">Search finds the pages that mention a word.</p>') +
          tools +
          '</aside><section class="bk-read">' +
          K.pdfHtml(meta) +
          '</section></div>';
      } else {
        if (meta.kind === 'pf2rules' && !bookObj('pf2'))
          return h + '<p class="muted">Loading the Pathfinder rules…</p></main>';
        if (meta.kind === 'sf2rules' && !bookObj('sf2'))
          return h + '<p class="muted">Loading the Starfinder rules…</p></main>';
        if (meta.kind === 'rules' && !srdReady())
          return h + '<p class="muted">' + esc(B.err || 'Loading the free rules…') + '</p></main>';
        if (own && !texts[meta.id]) {
          if (!B.loadingText) {
            B.loadingText = true;
            get('book:' + meta.id).then(
              function (t) {
                B.loadingText = false;
                texts[meta.id] = splitText(meta.name, typeof t === 'string' ? t : '');
                texts[meta.id].title = meta.name;
                render();
              },
              function () {
                B.loadingText = false;
              }
            );
          }
          return h + '<p class="muted">Opening…</p></main>';
        }
        var book = bookObj(meta.id);
        h +=
          '<div class="bk-layout"><aside class="bk-side' +
          (B.toc ? '' : ' closed') +
          '">' +
          search +
          (B.q ? K.searchHtml(book, meta.id) : K.tocHtml(book, meta.id)) +
          tools +
          '</aside><section class="bk-read">' +
          '<button type="button" class="btn small bk-tocbtn" data-act="bkToc">' +
          (B.toc ? 'Hide contents' : '☰ Contents') +
          '</button>' +
          K.readerHtml(book, meta.id) +
          '</section></div>';
      }
      if (meta.kind === 'rules')
        h +=
          '<p class="small muted">The equipment, play, spellcasting, game master and magic item chapters are from the official free rules. This work includes material taken from the System Reference Document 5.1 (“SRD 5.1”) by Wizards of the Coast LLC, available at <a href="https://dnd.wizards.com/resources/systems-reference-document" target="_blank" rel="noopener">dnd.wizards.com</a>, licensed under the <a href="https://creativecommons.org/licenses/by/4.0/legalcode" target="_blank" rel="noopener">Creative Commons Attribution 4.0 International License</a>. Text prepared by <a href="https://github.com/OldManUmby/DND.SRD.Wiki" target="_blank" rel="noopener">OldManUmby’s SRD reForged</a>.</p>';
      if (meta.kind === 'rules')
        h +=
          '<p class="small muted">The classes, class options, races, backgrounds, feats and spells are short summaries in our own words, from <a href="https://dnd5e.wikidot.com" target="_blank" rel="noopener">dnd5e.wikidot.com</a>. They are not the books’ text: check the book for exact wording.</p>';
      else if (meta.kind === 'pf2rules')
        h +=
          '<p class="small muted">Pre-Remaster Pathfinder 2e rules from the Foundry VTT system, Open Game Content under the OGL 1.0a (Rage of Elements under the ORC License), used under Paizo’s Community Use Policy; see the last chapter. Feats, spells and equipment are in Rules, with search.</p>';
      else if (meta.kind === 'sf2rules')
        h +=
          '<p class="small muted">Starfinder Second Edition rules from the Foundry VTT sf2e system, licensed under the ORC License, used under Paizo’s Community Use Policy; see the last chapter. Feats, spells and equipment are in Rules, with search.</p>';
      else if (meta.kind === 'mmrules')
        h +=
          '<p class="small muted">Short summaries in our own words of the Mutants &amp; Masterminds 3rd edition rules, with names, costs and stats from its Open Game Content. For the full rules text see <a href="https://www.d20herosrd.com" target="_blank" rel="noopener">d20herosrd.com</a>, or add your own copy of the Hero’s Handbook (PDF) with + Add a book. Mutants &amp; Masterminds is a trademark of Green Ronin Publishing; this is an unofficial fan tool.</p>';
      else
        h +=
          '<p class="small muted">Books you add stay in this browser on this device. They are never uploaded or shared.</p>';
      return h + '</main>';
    }
    // the parts (books-read.js, books-actions.js) share these names through K
    Object.assign(K, {
      B: B,
      GAMES: GAMES,
      bookGames: bookGames,
      btn: btn,
      built: built,
      esc: esc,
      gameNow: gameNow,
      get: get,
      loadScript: loadScript,
      lower: lower,
      md: md,
      mineHere: mineHere,
      pdf: pdf,
      pos: pos,
      put: put,
      render: render,
      slug: slug,
      store: store,
      texts: texts
    });
    ['read', 'actions'].forEach(function (p) {
      root.BooksUIParts[p](K);
    });
    return {
      html: html,
      after: K.after,
      actions: K.actions,
      onInput: K.onInput,
      onChange: K.onChange,
      importFile: K.importFile
    };
  };
  root.BooksUI.md = md;
  root.BooksUI.splitText = splitText;
  root.BooksUI.rulesBook = rulesBook;
  root.BooksUI.withSrd = withSrd;
})(typeof window !== 'undefined' ? window : globalThis);
