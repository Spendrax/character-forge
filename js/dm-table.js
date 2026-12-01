// DM page: the table (players, messages and notes, asks, handouts).
// Part of dm.js: it runs inside DMUI; K holds the names the files share.
(function (root) {
  'use strict';
  (root.DMUIParts = root.DMUIParts || {}).table = function (K) {
    var M = K.M,
      REF = K.REF,
      REFS = K.REFS,
      St = K.St,
      T = K.T,
      api = K.api,
      askKind = K.askKind,
      btn = K.btn,
      esc = K.esc,
      names = K.names,
      store = K.store,
      styleOf = K.styleOf,
      tbl = K.tbl,
      whoPills = K.whoPills;

    function statusHtml(p) {
      var s = p.status;
      if (!s) return '<span class="small muted">no news yet</span>';
      if (s.txt)
        return (
          '<span class="small">' +
          esc(s.txt) +
          '</span>' +
          (s.conds.length ? '<span class="small bad">' + esc(s.conds.join(', ')) + '</span>' : '')
        );
      var pct = s.max ? Math.max(0, Math.min(100, Math.round((s.hp / s.max) * 100))) : 0;
      return (
        '<span class="dm-hp' +
        (s.hp <= 0 ? ' down' : pct <= 50 ? ' low' : '') +
        '">' +
        s.hp +
        '/' +
        s.max +
        ' HP' +
        (s.temp ? ' +' + s.temp : '') +
        '</span><span class="small">AC ' +
        s.ac +
        '</span>' +
        (s.conc ? '<span class="small">◉ ' + esc(s.conc) + '</span>' : '') +
        (s.conds.length ? '<span class="small bad">' + esc(s.conds.join(', ')) + '</span>' : '')
      );
    }
    function tableHtml() {
      if (!T() || !root.RTCPeerConnection)
        return '<div class="panel"><p class="small muted">This browser can’t hold a table for phones.</p></div>';
      var t = tbl();
      if (!t)
        return (
          '<div class="panel compact-row"><b>📱 Players’ phones</b><span class="small muted">Open the table and the players join from their character’s Session page.</span>' +
          btn('dmOpen', 'Open the table', {}, 'btn small primary') +
          (M.msg ? '<span class="small bad">' + esc(M.msg) + '</span>' : '') +
          '</div>'
        );
      T().watch(
        t.code,
        function (st) {
          if (!st) {
            store.encTable = null;
            M.st = null;
            M.msg = 'The table closed. Open a new one.';
            api.render();
            return;
          }
          M.st = st;
          if (api.isHere()) api.render();
        },
        'dm'
      );
      var st = St() || { players: [] },
        url = location.origin + location.pathname + '#table=' + t.code;
      if (!M.qr || M.qrFor !== url) {
        M.qrFor = url;
        if (root.Transfer)
          root.Transfer.qr(url).then(
            function (u) {
              M.qr = u;
              api.render();
            },
            function () {}
          );
      }
      var h =
        '<div class="panel tbl-panel"><div class="toolbar" style="margin:0"><b>📱 Table <span class="tbl-code">' +
        t.code +
        '</span></b><span class="spacer"></span>' +
        btn('dmQr', M.showQr ? 'Hide the QR code' : 'QR code', {}, 'btn small') +
        btn('dmClose', 'Close the table', {}, 'btn small') +
        '</div>';
      if (M.showQr || !st.players.length)
        h +=
          '<div class="tbl-join">' +
          (M.qr ? '<img class="xfer-qr tbl-qr" src="' + M.qr + '" alt="QR code to join the table">' : '') +
          '<div class="small">Players scan this, or open their character’s <b>Session</b> page and type <b>' +
          t.code +
          '</b>. Keep the app open on this device while you play.</div></div>';
      if (st.players.length)
        h +=
          '<div class="toolbar">' +
          btn('dmInit', st.open ? 'Ask for initiative again' : 'Ask for initiative', {}, 'btn small') +
          (st.players.some(function (p) {
            return p.init != null;
          })
            ? '<span class="small">Order: ' +
              esc(
                st.players
                  .filter(function (p) {
                    return p.init != null;
                  })
                  .sort(function (a, b) {
                    return b.init - a.init;
                  })
                  .map(function (p) {
                    return p.name + ' ' + p.init;
                  })
                  .join(' · ')
              ) +
              '</span>'
            : '') +
          '</div>';
      h += st.players.length
        ? '<ul class="dm-players">' +
          st.players
            .map(function (p) {
              return (
                '<li><b>' +
                esc(p.name) +
                '</b>' +
                statusHtml(p) +
                (p.init != null ? '<span class="small">init <b>' + p.init + '</b></span>' : '') +
                '<span class="spacer"></span>' +
                btn('tblKick', '✕', { v: p.id }, 'btn tiny') +
                '</li>'
              );
            })
            .join('') +
          '</ul>'
        : '<p class="small muted">Nobody has joined yet.</p>';
      return h + (M.msg ? '<p class="small bad">' + esc(M.msg) + '</p>' : '') + '</div>';
    }
    function msgsHtml(st) {
      var list = (st.msgs || []).slice(-30);
      return (
        '<div class="panel"><div class="toolbar" style="margin:0"><h3 style="margin:0">Messages</h3><span class="spacer"></span>' +
        (list.length ? btn('dmMsgClear', 'Clear', {}, 'btn tiny') : '') +
        '</div>' +
        (list.length
          ? '<ul class="dm-msgs">' +
            list
              .map(function (m) {
                var mine = m.from === 'dm';
                return (
                  '<li class="' +
                  (mine ? 'out' : 'in') +
                  '"><span class="small muted">' +
                  (mine ? (m.whisper ? '🤫 Secret to ' : 'To ') + esc(names(st, m.to)) : 'From ' + esc(m.fromName)) +
                  '</span><div style="' +
                  (mine ? '' : styleOf(st, m.from)) +
                  '">' +
                  esc(m.text).replace(/\n/g, '<br>') +
                  '</div></li>'
                );
              })
              .join('') +
            '</ul>'
          : '<p class="small muted">Private notes to one player (“you notice the innkeeper is lying”), or to everyone. Their replies show up here.</p>') +
        '<span class="small">To:</span>' +
        whoPills(st, M.to, 'dmTo') +
        '<div class="toolbar"><textarea id="dm-text" data-dm="text" rows="2" placeholder="Write a message…" style="flex:1;min-width:12rem">' +
        esc(M.text) +
        '</textarea>' +
        btn('dmSend', 'Send', {}, 'btn primary') +
        '</div></div>'
      );
    }
    function kindLabel(k) {
      var l = '';
      askKind().list.forEach(function (g) {
        g[1].forEach(function (x) {
          if (x[0] === k) l = x[1];
        });
      });
      return l || k;
    }
    function asksHtml(st) {
      var k = askKind(),
        o = function (v, t) {
          return '<option value="' + esc(v) + '"' + (k.v === v ? ' selected' : '') + '>' + esc(t) + '</option>';
        };
      var h =
        '<div class="panel"><h3>Ask for a roll</h3><div class="toolbar"><select data-dm="kind" aria-label="What to roll">' +
        k.list
          .map(function (g) {
            return (
              '<optgroup label="' +
              esc(g[0]) +
              '">' +
              g[1]
                .map(function (x) {
                  return o(x[0], x[1]);
                })
                .join('') +
              '</optgroup>'
            );
          })
          .join('') +
        '</select>' +
        '<input type="number" id="dm-dc" data-dm="dc" value="' +
        esc(M.dc) +
        '" placeholder="DC" style="width:4.5rem" aria-label="DC (optional)">' +
        '<label class="small"><input type="checkbox" data-dm="secret"' +
        (M.secret ? ' checked' : '') +
        '> hide the DC</label></div>' +
        '<span class="small">Who rolls:</span>' +
        whoPills(st, M.askTo, 'dmAskTo') +
        '<div class="toolbar">' +
        btn('dmAsk', 'Ask', {}, 'btn primary') +
        '</div>';
      (st.asks || [])
        .slice()
        .reverse()
        .forEach(function (a) {
          var who =
            a.to === 'all'
              ? st.players.map(function (p) {
                  return p.id;
                })
              : a.to;
          h +=
            '<div class="dm-ask"><div class="toolbar" style="margin:0"><b>' +
            esc(a.label) +
            '</b>' +
            (a.dc ? '<span class="small">DC ' + a.dc + (a.secret ? ' (hidden)' : '') + '</span>' : '') +
            '<span class="spacer"></span>' +
            btn('dmAskDrop', '✕', { v: a.rid }, 'btn tiny') +
            '</div><ul class="dm-ans">' +
            who
              .map(function (id) {
                var p = st.players.filter(function (x) {
                    return x.id === id;
                  })[0],
                  r = a.ans[id];
                if (!p) return '';
                return (
                  '<li>' +
                  esc(p.name) +
                  ': ' +
                  (r
                    ? '<b>' +
                      r.total +
                      '</b>' +
                      (r.roll ? ' <span class="small muted">(d20 ' + r.roll + ')</span>' : '') +
                      (r.ok == null ? '' : r.ok ? ' <span class="good">✓</span>' : ' <span class="bad">✗</span>')
                    : '<span class="muted">waiting…</span>') +
                  '</li>'
                );
              })
              .join('') +
            '</ul></div>';
        });
      return h + '</div>';
    }
    function handoutsHtml(st) {
      var h =
        '<div class="panel"><h3>Handouts</h3><p class="small muted">A map, a letter, a portrait: pick a picture and it appears on the chosen players’ phones.</p>' +
        '<div class="toolbar"><input type="text" id="dm-title" data-dm="title" value="' +
        esc(M.title) +
        '" placeholder="Title (optional)" style="flex:1;min-width:10rem"><label class="btn">🖼 Pick a picture…<input type="file" id="dmHandoutFile" accept="image/*" hidden></label></div>' +
        '<textarea id="dm-hotext" data-dm="hoText" rows="2" placeholder="Text to go with it (optional; or send text alone)">' +
        esc(M.hoText || '') +
        '</textarea>' +
        '<span class="small">For:</span>' +
        whoPills(st, (M.hoTo = M.hoTo || {}), 'dmHoTo') +
        '<div class="toolbar">' +
        btn('dmHoText', 'Send the text only', {}, 'btn small') +
        '</div>' +
        (M.hoBusy ? '<p class="small muted">Sending…</p>' : '');
      var list = (st.handouts || []).slice().reverse();
      if (list.length)
        h +=
          '<div class="dm-handouts">' +
          list
            .map(function (x) {
              var img = T().handoutImg(x.hid);
              return (
                '<figure>' +
                (img ? '<img src="' + img + '" alt="' + esc(x.title || 'Handout') + '">' : '') +
                '<figcaption><b>' +
                esc(x.title || 'Handout') +
                '</b> <span class="small muted">for ' +
                esc(names(st, x.to)) +
                '</span> ' +
                btn('dmHoDrop', '✕', { v: x.hid }, 'btn tiny') +
                '</figcaption></figure>'
              );
            })
            .join('') +
          '</div>';
      return h + '</div>';
    }
    function refHtml() {
      if (REFS[api.game()] && !REFS[api.game()].length) return '';
      return (
        '<details class="panel dm-ref"><summary><b>Quick reference</b></summary><dl>' +
        (REFS[api.game()] || REF)
          .map(function (r) {
            return r.length === 1
              ? '<h4>' + esc(r[0]) + '</h4>'
              : '<dt>' + esc(r[0]) + '</dt><dd>' + esc(r[1]) + '</dd>';
          })
          .join('') +
        '</dl></details>'
      );
    }
    K.asksHtml = asksHtml;
    K.handoutsHtml = handoutsHtml;
    K.kindLabel = kindLabel;
    K.msgsHtml = msgsHtml;
    K.refHtml = refHtml;
    K.tableHtml = tableHtml;
  };
})(typeof window !== 'undefined' ? window : globalThis);
