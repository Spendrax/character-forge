// Books: reading the free rules, a text book or a PDF (pdf.js), and searching them.
// Part of books.js: it runs inside BooksUI; K holds the names the files share.
(function (root) {
  'use strict';
  (root.BooksUIParts = root.BooksUIParts || {}).read = function (K) {
    var B = K.B,
      btn = K.btn,
      esc = K.esc,
      get = K.get,
      loadScript = K.loadScript,
      lower = K.lower,
      md = K.md,
      pdf = K.pdf,
      pos = K.pos,
      render = K.render,
      slug = K.slug;

    // ---------- reading the free rules or a text book ----------
    function tocHtml(book, id) {
      var p = B.part || pos()[id] || '0.0';
      return (
        '<nav class="bk-toc" aria-label="Contents">' +
        book.chapters
          .map(function (c, ci) {
            var openCh = String(p).split('.')[0] === String(ci) || B.q;
            return (
              '<details' +
              (openCh ? ' open' : '') +
              '><summary>' +
              esc(c.t) +
              '</summary>' +
              c.parts
                .map(function (x, pi) {
                  var k = ci + '.' + pi;
                  return (
                    '<button type="button" class="bk-link' +
                    (k === p ? ' on' : '') +
                    '" data-act="bkPart" data-v="' +
                    k +
                    '">' +
                    esc(x.t) +
                    '</button>'
                  );
                })
                .join('') +
              '</details>'
            );
          })
          .join('') +
        '</nav>'
      );
    }
    function searchHtml(book, id) {
      var q = B.q.trim().toLowerCase();
      if (q.length < 3) return '<p class="muted small">Type at least 3 letters.</p>';
      if (!lower[id]) {
        lower[id] = [];
        book.chapters.forEach(function (c, ci) {
          c.parts.forEach(function (x, pi) {
            lower[id].push([ci, pi, x.md.toLowerCase()]);
          });
        });
      }
      var hits = [];
      lower[id].some(function (e) {
        var from = 0,
          at,
          md0 = book.chapters[e[0]].parts[e[1]].md;
        while ((at = e[2].indexOf(q, from)) >= 0 && hits.length < 80) {
          var before = md0.lastIndexOf('\n#', at),
            h = before >= 0 ? md0.slice(before + 1, md0.indexOf('\n', before + 1) >>> 0).replace(/^#+\s*/, '') : '';
          var a = Math.max(0, at - 70),
            snip = md0
              .slice(a, at + q.length + 90)
              .replace(/[#*>|_]/g, ' ')
              .replace(/\s+/g, ' ');
          hits.push({
            k: e[0] + '.' + e[1],
            part: book.chapters[e[0]].parts[e[1]].t,
            h: h.replace(/[*_]/g, ''),
            snip: snip
          });
          from = at + q.length + 400; // one hit per passage
        }
        return hits.length >= 80;
      });
      if (!hits.length) return '<p class="muted">Nothing found for “' + esc(B.q) + '”.</p>';
      var rx = new RegExp(B.q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'ig');
      return (
        '<p class="small muted">' +
        hits.length +
        (hits.length >= 80 ? '+' : '') +
        ' results</p><div class="bk-hits">' +
        hits
          .map(function (x) {
            return (
              '<button type="button" class="bk-hit" data-act="bkHit" data-v="' +
              x.k +
              '" data-h="' +
              esc(slug(x.h)) +
              '"><b>' +
              esc(x.h || x.part) +
              '</b> <span class="small muted">' +
              esc(x.part) +
              '</span><span class="small">…' +
              esc(x.snip).replace(rx, function (s) {
                return '<mark>' + s + '</mark>';
              }) +
              '…</span></button>'
            );
          })
          .join('') +
        '</div>'
      );
    }
    function readerHtml(book, id) {
      var k = B.part || pos()[id] || '0.0',
        ix = k.split('.').map(Number),
        c = book.chapters[ix[0]] || book.chapters[0],
        p = c.parts[ix[1]] || c.parts[0];
      var heads = [],
        body = md(p.md, heads),
        sub = heads.filter(function (h) {
          return h.lvl === 3;
        });
      if (B.q.trim().length >= 3) {
        var rx = new RegExp('(' + B.q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')(?![^<]*>)', 'ig');
        body = body.replace(rx, '<mark>$1</mark>');
      }
      var all = [];
      book.chapters.forEach(function (cc, ci) {
        cc.parts.forEach(function (_, pi) {
          all.push(ci + '.' + pi);
        });
      });
      var at = all.indexOf(ix[0] + '.' + ix[1]),
        prev = all[at - 1],
        next = all[at + 1];
      var name = function (kk) {
        var j = kk.split('.').map(Number);
        return book.chapters[j[0]].parts[j[1]].t;
      };
      return (
        '<article class="bk-page">' +
        '<p class="small muted bk-crumb">' +
        esc(book.title || '') +
        ' › ' +
        esc(c.t) +
        '</p>' +
        (sub.length > 3
          ? '<details class="bk-jump"><summary>On this page (' +
            sub.length +
            ')</summary><div>' +
            sub
              .map(function (h) {
                return (
                  '<button type="button" class="linkbtn" data-act="bkJump" data-v="' +
                  h.id +
                  '">' +
                  esc(h.t) +
                  '</button>'
                );
              })
              .join('') +
            '</div></details>'
          : '') +
        body +
        '<div class="toolbar bk-nav">' +
        (prev ? btn('bkPart', '‹ ' + esc(name(prev)), { v: prev }, 'btn') : '') +
        '<span class="spacer"></span>' +
        (next ? btn('bkPart', esc(name(next)) + ' ›', { v: next }, 'btn') : '') +
        '</div></article>'
      );
    }

    // ---------- reading a PDF with pdf.js ----------
    function pdfLib() {
      if (root.pdfjsLib) return Promise.resolve(root.pdfjsLib);
      return loadScript('js/vendor/pdfjs/pdf.js').then(function () {
        root.pdfjsLib.GlobalWorkerOptions.workerSrc = 'js/vendor/pdfjs/pdf.worker.js';
        return root.pdfjsLib;
      });
    }
    function openPdf(id) {
      if (pdf.id === id && (pdf.doc || pdf.busy)) return;
      pdf.id = id;
      pdf.doc = null;
      pdf.busy = true;
      pdf.err = '';
      pdf.text = null;
      pdf.page = +(pos()[id] || 1);
      Promise.all([pdfLib(), get('book:' + id)])
        .then(function (r) {
          if (!r[1]) throw new Error('missing');
          return r[0].getDocument({ data: new Uint8Array(r[1]) }).promise;
        })
        .then(
          function (doc) {
            if (pdf.id !== id) return;
            pdf.doc = doc;
            pdf.pages = doc.numPages;
            pdf.page = Math.min(pdf.page, doc.numPages);
            pdf.busy = false;
            render();
          },
          function (e) {
            pdf.busy = false;
            pdf.err =
              e && e.message === 'missing'
                ? 'This book’s file is missing. Remove it and add it again.'
                : 'Couldn’t open this PDF (' + ((e && e.message) || 'unknown error') + ').';
            render();
          }
        );
    }
    function drawPdf() {
      var cv = document.getElementById('bk-canvas');
      if (!cv || !pdf.doc) return;
      var want = pdf.page;
      pdf.doc.getPage(want).then(function (page) {
        if (want !== pdf.page) return;
        var box = cv.parentNode.clientWidth || 800,
          v1 = page.getViewport({ scale: 1 }),
          scale = box / v1.width,
          dpr = Math.min(2, root.devicePixelRatio || 1),
          vp = page.getViewport({ scale: scale * dpr });
        cv.width = vp.width;
        cv.height = vp.height;
        cv.style.width = Math.floor(vp.width / dpr) + 'px';
        if (pdf.task)
          try {
            pdf.task.cancel();
          } catch (e) {
            /* already done */
          }
        pdf.task = page.render({ canvasContext: cv.getContext('2d'), viewport: vp });
        pdf.task.promise.catch(function () {
          /* replaced by a newer page */
        });
      });
    }
    function pdfSearch() {
      var q = B.q.trim().toLowerCase();
      if (q.length < 3) return '<p class="muted small">Type at least 3 letters.</p>';
      if (!pdf.text) {
        if (!pdf.indexing) {
          pdf.indexing = true;
          pdf.text = null;
          var pages = [],
            n = pdf.pages,
            done = 0;
          (function next(i) {
            if (i > n || pdf.id == null) {
              pdf.text = pages;
              pdf.indexing = false;
              render();
              return;
            }
            pdf.doc
              .getPage(i)
              .then(function (pg) {
                return pg.getTextContent();
              })
              .then(
                function (tc) {
                  pages[i] = tc.items
                    .map(function (x) {
                      return x.str;
                    })
                    .join(' ');
                  done++;
                  if (done % 40 === 0) {
                    B.progress = done + ' / ' + n;
                    render();
                  }
                  next(i + 1);
                },
                function () {
                  pages[i] = '';
                  next(i + 1);
                }
              );
          })(1);
        }
        return '<p class="muted small">Reading the book’s text for search… ' + esc(B.progress || '') + '</p>';
      }
      var any = pdf.text.some(function (t) {
        return t && t.trim();
      });
      if (!any)
        return '<p class="muted">This PDF has no text to search. It is probably scanned pictures of pages. You can still read it page by page.</p>';
      var hits = [];
      pdf.text.forEach(function (t, i) {
        if (!t || hits.length >= 80) return;
        var l = t.toLowerCase(),
          at = l.indexOf(q);
        if (at >= 0) hits.push({ p: i, snip: t.slice(Math.max(0, at - 70), at + q.length + 90).replace(/\s+/g, ' ') });
      });
      if (!hits.length) return '<p class="muted">Nothing found for “' + esc(B.q) + '”.</p>';
      var rx = new RegExp(B.q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'ig');
      return (
        '<p class="small muted">' +
        hits.length +
        (hits.length === 1 ? ' page' : ' pages') +
        '</p><div class="bk-hits">' +
        hits
          .map(function (x) {
            return (
              '<button type="button" class="bk-hit" data-act="bkPage" data-v="' +
              x.p +
              '"><b>Page ' +
              x.p +
              '</b><span class="small">…' +
              esc(x.snip).replace(rx, function (s) {
                return '<mark>' + s + '</mark>';
              }) +
              '…</span></button>'
            );
          })
          .join('') +
        '</div>'
      );
    }
    function pdfHtml(meta) {
      openPdf(meta.id);
      if (pdf.err) return '<p class="rest-msg">' + esc(pdf.err) + '</p>';
      if (!pdf.doc) return '<p class="muted">Opening ' + esc(meta.name) + '…</p>';
      var nav =
        '<div class="toolbar bk-pdfnav">' +
        btn('bkPage', '‹ Previous', { v: pdf.page - 1 }, 'btn') +
        '<label class="mon-f">Page <input type="number" id="bk-pg" data-bkpage="1" min="1" max="' +
        pdf.pages +
        '" value="' +
        pdf.page +
        '"> of ' +
        pdf.pages +
        '</label>' +
        btn('bkPage', 'Next ›', { v: pdf.page + 1 }, 'btn') +
        '</div>';
      return (
        nav + '<div class="bk-pdf"><canvas id="bk-canvas" aria-label="Page ' + pdf.page + '"></canvas></div>' + nav
      );
    }
    K.drawPdf = drawPdf;
    K.openPdf = openPdf;
    K.pdfHtml = pdfHtml;
    K.pdfSearch = pdfSearch;
    K.readerHtml = readerHtml;
    K.searchHtml = searchHtml;
    K.tocHtml = tocHtml;
  };
})(typeof window !== 'undefined' ? window : globalThis);
