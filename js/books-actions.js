// Books: PDF sections, and what taps, typing and imports change.
// Part of books.js: it runs inside BooksUI; K holds the names the files share.
(function (root) {
  'use strict';
  (root.BooksUIParts = root.BooksUIParts || {}).actions = function (K) {
    var B = K.B,
      GAMES = K.GAMES,
      bookGames = K.bookGames,
      built = K.built,
      gameNow = K.gameNow,
      get = K.get,
      loadScript = K.loadScript,
      lower = K.lower,
      mineHere = K.mineHere,
      pdf = K.pdf,
      pos = K.pos,
      put = K.put,
      render = K.render,
      store = K.store,
      texts = K.texts;

    // After the page is drawn: scroll to a heading, draw the PDF page.
    function after() {
      if (B.jump) {
        var el = document.getElementById(B.jump);
        B.jump = null;
        if (el) el.scrollIntoView({ block: 'start' });
      } else if (B.top) {
        B.top = false;
        var r = document.querySelector('.bk-read');
        if (r) r.scrollIntoView({ block: 'start' });
      }
      if (pdf.doc && document.getElementById('bk-canvas')) K.drawPdf();
    }
    // ---------- a PDF read as sections (js/pdf-sections.js): built once on this device, kept with the book ----------
    var SEC_V = 1;
    function views() {
      return (store.bookView = store.bookView || {});
    }
    function asSections(meta) {
      return meta && meta.kind === 'pdf' && views()[meta.id] !== 'pages';
    }
    var building = {}; // book id → the one build running for it (never two at once)
    function sectionsFor(meta) {
      var sid = meta.id + ':s';
      if (texts[sid]) return texts[sid];
      if (building[meta.id] || (B.secErr && B.secErrFor === meta.id)) return null;
      var token = (building[meta.id] = {});
      B.secErr = '';
      B.secProgress = '';
      B.secPct = 0;
      get('booksec:' + meta.id)
        .then(function (saved) {
          if (saved && saved.v === SEC_V && saved.book) return saved.book;
          // not built yet: open the PDF and find its sections
          K.openPdf(meta.id);
          return Promise.all([
            loadScript('js/pdf-sections.js'),
            new Promise(function (ok, no) {
              (function wait() {
                if (pdf.doc && pdf.id === meta.id) return ok(pdf.doc);
                if (pdf.err && pdf.id === meta.id) return no(new Error(pdf.err));
                if (pdf.id !== meta.id) K.openPdf(meta.id);
                setTimeout(wait, 150);
              })();
            })
          ]).then(function (r) {
            return root.PdfSections.build(r[1], meta.name, function (i, n) {
              if (building[meta.id] !== token) return;
              B.secProgress = i + ' / ' + n;
              B.secPct = Math.round((i / n) * 100);
              render();
            }).then(function (book) {
              put('booksec:' + meta.id, { v: SEC_V, book: book });
              return book;
            });
          });
        })
        .then(
          function (book) {
            delete building[meta.id];
            book.title = meta.name;
            texts[sid] = book;
            render();
          },
          function (e) {
            delete building[meta.id];
            B.secErr = (e && e.message) || 'Couldn’t find the sections.';
            B.secErrFor = meta.id;
            render();
          }
        );
      return null;
    }
    function goPart(k) {
      B.part = k;
      var meta = (K.mine || []).filter(function (b) {
        return b.id === B.open;
      })[0];
      pos()[B.open + (asSections(meta) ? ':s' : '')] = k;
      B.top = true;
      if (root.innerWidth < 800) B.toc = false;
    }
    var actions = {
      bkOpen: function (v) {
        B.open = v;
        B.part = null;
        B.q = '';
        B.msg = '';
        B.confirmRm = null;
        B.toc = true;
      },
      bkPart: function (v) {
        goPart(v);
      },
      bkHit: function (v, el) {
        goPart(v);
        B.jump = el.getAttribute('data-h') || null;
        B.top = !B.jump;
      },
      bkJump: function (v) {
        B.jump = v;
      },
      bkToc: function () {
        B.toc = !B.toc;
      },
      bkPage: function (v) {
        var n = Math.max(1, Math.min(pdf.pages || 1, +v));
        pdf.page = n;
        pos()[B.open] = n;
        B.top = true;
      },
      bkView: function (v) {
        views()[B.open] = v === 'pages' ? 'pages' : 'sections';
        if (v !== 'pages') B.secErr = '';
        B.part = null;
        B.q = '';
      },
      // from a section to its page in the PDF
      bkToPage: function (v) {
        views()[B.open] = 'pages';
        pdf.page = Math.max(1, +v || 1);
        pos()[B.open] = pdf.page;
        B.top = true;
      },
      bkResec: function (v) {
        B.secErr = '';
        delete texts[v + ':s'];
        delete lower[v + ':s'];
        put('booksec:' + v, undefined);
        B.part = null;
      },
      // which games show this book (at least one)
      bkGame: function (v) {
        var b = (K.mine || []).filter(function (x) {
          return x.id === B.open;
        })[0];
        if (!b) return;
        var on = bookGames(b).slice(),
          i = on.indexOf(v);
        if (i >= 0) {
          if (on.length === 1) return false;
          on.splice(i, 1);
        } else on.push(v);
        b.games = on;
        put('books', K.mine);
        if (on.indexOf(gameNow()) < 0) {
          B.msg =
            '“' +
            b.name +
            '” now shows in ' +
            GAMES.reduce(function (a, g) {
              if (on.indexOf(g[0]) >= 0) a.push(g[1]);
              return a;
            }, []).join(', ') +
            '.';
          B.open = (built()[0] || mineHere()[0] || {}).id || '';
          B.part = null;
        }
      },
      bkRemoveAsk: function (v) {
        B.confirmRm = v;
      },
      bkRemoveCancel: function () {
        B.confirmRm = null;
      },
      bkRemove: function (v) {
        K.mine = (K.mine || []).filter(function (b) {
          return b.id !== v;
        });
        delete texts[v];
        delete lower[v];
        if (pdf.id === v) {
          pdf.id = null;
          pdf.doc = null;
        }
        put('books', K.mine);
        put('book:' + v, undefined);
        put('booksec:' + v, undefined);
        delete texts[v + ':s'];
        B.open = (built()[0] || mineHere()[0] || {}).id || '';
        B.confirmRm = null;
        B.msg = 'Book removed from this device.';
      }
    };
    function onInput(t) {
      if (t.getAttribute('data-bk') === 'q') {
        B.q = t.value;
        return 'render';
      }
      if (t.getAttribute('data-bkpage')) return 'none';
      return null;
    }
    function onChange(t) {
      if (t.getAttribute('data-bkpage')) {
        actions.bkPage(t.value);
        return 'render';
      }
      return null;
    }
    function importFile(input) {
      var f = input.files && input.files[0];
      input.value = '';
      if (!f) return;
      var isPdf = /\.pdf$/i.test(f.name) || f.type === 'application/pdf',
        isText = /\.(md|markdown|txt)$/i.test(f.name) || /^text\//.test(f.type);
      if (!isPdf && !isText) {
        B.msg = 'Books can be PDF, Markdown (.md) or text (.txt) files.';
        render();
        return;
      }
      if (!root.indexedDB) {
        B.msg = 'This browser can’t store books.';
        render();
        return;
      }
      B.msg = 'Adding ' + f.name + '…';
      render();
      var id = 'b' + Date.now().toString(36),
        name = f.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ');
      (isPdf ? f.arrayBuffer() : f.text())
        .then(function (data) {
          return put('book:' + id, data).then(function () {
            K.mine = (K.mine || []).concat([
              { id: id, name: name, kind: isPdf ? 'pdf' : 'text', size: f.size, games: [gameNow()] }
            ]);
            return put('books', K.mine);
          });
        })
        .then(
          function () {
            B.open = id;
            B.part = null;
            B.q = '';
            B.msg = 'Added “' + name + '”. It stays on this device only.';
            render();
          },
          function (e) {
            B.msg =
              'Couldn’t store the book' +
              (e && e.name === 'QuotaExceededError' ? ': the browser is out of space.' : '.');
            render();
          }
        );
    }
    K.actions = actions;
    K.after = after;
    K.asSections = asSections;
    K.importFile = importFile;
    K.onChange = onChange;
    K.onInput = onInput;
    K.sectionsFor = sectionsFor;
  };
})(typeof window !== 'undefined' ? window : globalThis);
