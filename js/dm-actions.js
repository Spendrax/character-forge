// DM page: what taps and typing change.
// Part of dm.js: it runs inside DMUI; K holds the names the files share.
(function (root) {
  'use strict';
  (root.DMUIParts = root.DMUIParts || {}).actions = function (K) {
    var CONDS = K.CONDS,
      M = K.M,
      St = K.St,
      T = K.T,
      api = K.api,
      askKind = K.askKind,
      dm = K.dm,
      picked = K.picked,
      store = K.store,
      tbl = K.tbl,
      toggle = K.toggle;

    // a picture, shrunk so it travels quickly to the phones
    function shrink(file, size) {
      return new Promise(function (ok, no) {
        var fr = new FileReader();
        fr.onload = function () {
          var im = new Image();
          im.onload = function () {
            var k = Math.min(1, (size || 1280) / Math.max(im.width, im.height)),
              c = document.createElement('canvas');
            c.width = Math.round(im.width * k);
            c.height = Math.round(im.height * k);
            c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
            ok(c.toDataURL('image/jpeg', size ? 0.7 : 0.8));
          };
          im.onerror = function () {
            no(new Error('That file isn’t a picture this browser can read.'));
          };
          im.src = fr.result;
        };
        fr.onerror = function () {
          no(fr.error);
        };
        fr.readAsDataURL(file);
      });
    }
    function targets(st, sel) {
      var p = picked(sel);
      return p === 'all'
        ? st.players
        : st.players.filter(function (x) {
            return p.indexOf(x.id) >= 0;
          });
    }
    var actions = {
      dmShow: function (v, el) {
        root.DMUI.show(el.getAttribute('data-t'), el.getAttribute('data-x'));
        M.shown = el.getAttribute('data-t');
        el.textContent = '📱 Shown';
        return false;
      },
      dmTab: function (v) {
        M.tab = v;
      },
      dmOpen: function () {
        M.msg = '';
        T()
          .create()
          .then(
            function (j) {
              store.encTable = { code: j.code, key: j.key };
              M.st = null;
              M.showQr = true;
              M.loreSent = '';
              api.save();
              api.render();
            },
            function (e) {
              M.msg = e.message;
              api.render();
            }
          );
        return false;
      },
      dmClose: function () {
        var t = tbl();
        if (t)
          T()
            .dm(t.code, t.key, { close: true })
            .catch(function () {});
        store.encTable = null;
        M.st = null;
        api.save();
      },
      dmQr: function () {
        M.showQr = !M.showQr;
      },
      dmTo: function (v) {
        toggle(M.to, v);
      },
      dmAskTo: function (v) {
        toggle(M.askTo, v);
      },
      dmHoTo: function (v) {
        toggle(M.hoTo, v);
      },
      dmFxTo: function (v) {
        toggle(M.fxTo, v);
      },
      dmSecTo: function (v) {
        toggle(M.secTo, v);
      },
      dmNTo: function (v) {
        toggle(M.nTo, v);
      },
      dmSend: function () {
        var el = document.getElementById('dm-text'),
          tx = (el ? el.value : M.text).trim();
        if (!tx) return false;
        dm({ msg: { to: picked(M.to), text: tx } });
        M.text = '';
      },
      dmMsgClear: function () {
        dm({ clearMsgs: true });
        return false;
      },
      dmCrawl: function (v) {
        var C = K.crawl();
        if (v === 'next') C.n++;
        else if (v === 'back') C.n = Math.max(0, C.n - 1);
        else if (v === 'reset') {
          C.n = 0;
          C.last = '';
        } else if (v === 'roll') {
          var a = new Uint32Array(1);
          crypto.getRandomValues(a);
          var r = 1 + (a[0] % (C.die || 6));
          C.last = 'Round ' + C.n + ': encounter check d' + C.die + ' → ' + r;
        }
        if (v === 'next' && St()) dm({ event: 'Crawling round ' + C.n + '.' });
        api.save();
        return v === 'next' && St() ? false : undefined;
      },
      dmTorch: function (v) {
        var st = St();
        if (!st) return false;
        var t = root.Torch.change(st.torch, v, 'Torch');
        dm({
          torch: t,
          event: v === 'start' ? 'A torch is lit.' : v === 'out' ? 'The light goes out.' : ''
        });
        return false;
      },
      dmInit: function () {
        dm({ open: true, reset: true });
        return false;
      },
      dmAsk: function () {
        var kv = askKind().v,
          p = kv.split(':');
        dm({
          ask: {
            kind: p[0],
            key: p[1],
            label: K.kindLabel(kv),
            dc: +M.dc || 0,
            secret: !!M.secret,
            to: picked(M.askTo)
          },
          event: 'Asked for ' + K.kindLabel(kv) + (M.dc ? ' (DC ' + M.dc + ')' : '') + '.'
        });
        return false;
      },
      dmAskDrop: function (v) {
        dm({ askDrop: v });
        return false;
      },
      dmHoText: function () {
        var el = document.getElementById('dm-hotext'),
          tx = String((el ? el.value : M.hoText) || '').trim();
        if (!tx) return false;
        dm({ handout: { img: '', title: M.title, text: tx, to: picked(M.hoTo || {}) } });
        M.title = M.hoText = '';
      },
      dmHoDrop: function (v) {
        dm({ handoutDrop: v });
        return false;
      },
      // damage, healing, a condition, inspiration, a rest, XP or a level-up, for the chosen players
      dmFx: function (v) {
        var st = St(),
          who = targets(st, M.fxTo || {}),
          g = api.game(),
          ids = who.map(function (p) {
            return p.id;
          }),
          names = who
            .map(function (p) {
              return p.name;
            })
            .join(', '),
          amt = Math.abs(Math.round(+M.amt || 0)),
          xp = Math.abs(Math.round(+M.xp || 0)),
          fx,
          ev;
        if (!ids.length) return;
        if (v === 'dmg' || v === 'heal') {
          if (!amt && !(g === 'mm' && v === 'heal')) {
            M.fxMsg = 'Type the amount first.';
            return;
          }
          fx = { k: v, n: amt };
          ev =
            v === 'dmg'
              ? names + (g === 'mm' ? ' took a hit, rank ' + amt : ' took ' + amt + ' damage')
              : names + (g === 'mm' ? ' recovered' : ' healed ' + amt);
        } else if (v === 'condOn' || v === 'condOff') {
          var c = CONDS[g].indexOf(M.cond) >= 0 ? M.cond : CONDS[g][0];
          fx = { k: 'cond', c: c, on: v === 'condOn' };
          ev = names + (v === 'condOn' ? ' became ' : ' is no longer ') + c.toLowerCase();
        } else if (v === 'insp') {
          fx = { k: 'insp' };
          ev = names + (g === 'dnd' ? ' got inspiration' : g === 'sd' ? ' got a luck token' : ' got a hero point');
        } else if (/^rest:/.test(v)) {
          fx = { k: 'rest', c: v.slice(5) };
          ev = 'The ' + (v === 'rest:short' ? 'party took a short rest' : 'party rested');
        } else if (v === 'xp') {
          if (!xp) {
            M.fxMsg = 'Type the ' + (g === 'mm' ? 'points' : 'XP') + ' first.';
            return;
          }
          fx = { k: 'xp', n: xp };
          ev = names + ' earned ' + xp + (g === 'mm' ? ' power point' + (xp === 1 ? '' : 's') : ' XP');
        } else if (v === 'level') {
          fx = { k: 'level' };
          ev = names + ' levelled up';
        }
        fx.to = ids;
        dm({ fx: fx, event: ev + '.' });
        M.fxMsg = ev + '.';
        M.amt = '';
        return false;
      },
      dmSecret: function () {
        var st = St(),
          k = M.sec,
          passive = /^Passive/.test(k);
        M.secLabel = k + ', rolled ' + K.clock(Date.now());
        M.secRes = targets(st, M.secTo || {}).reduce(function (out, p) {
          if (!(p.status && p.status.bon && p.status.bon[k] != null)) return out;
          var b = p.status.bon[k],
            r = 1 + Math.floor(Math.random() * 20);
          out.push({ n: p.name, b: b, roll: r, total: passive ? b : r + b, passive: passive });
          return out;
        }, []);
      },
      dmLogClear: function () {
        dm({ clearLog: true });
        return false;
      },
      dmNote: function () {
        var ti = (document.getElementById('dm-ntitle') || {}).value || M.ntitle || '',
          tx = (document.getElementById('dm-ntext') || {}).value || M.ntext || '';
        if (!String(ti + tx).trim()) return false;
        dm({ note: { to: picked(M.nTo || {}), title: ti, text: tx } });
        M.ntitle = M.ntext = '';
      },
      dmNoteDrop: function (v) {
        dm({ noteDrop: v });
        return false;
      },
      dmLoreAdd: function (v) {
        var l = {
          lid: 'l' + Date.now().toString(36),
          kind: v,
          name: '',
          text: '',
          secret: '',
          shown: false,
          done: false,
          pic: ''
        };
        K.lore().push(l);
        M.loreEdit = l.lid;
        api.save();
      },
      dmLoreEdit: function (v) {
        M.loreEdit = v;
      },
      dmLoreDone: function () {
        M.loreEdit = '';
        M.loreSent = '';
        api.save();
      },
      dmLoreRm: function (v) {
        var L = K.lore();
        L.splice(
          L.map(function (l) {
            return l.lid;
          }).indexOf(v),
          1
        );
        M.loreEdit = '';
        api.save();
      },
      dmLoreShow: function (v) {
        K.lore().forEach(function (l) {
          if (l.lid === v) l.shown = !l.shown;
        });
        api.save();
      },
      dmLoreDoneQ: function (v) {
        K.lore().forEach(function (l) {
          if (l.lid === v) l.done = !l.done;
        });
        api.save();
      },
      dmRecapFill: function () {
        var ev = (St() || {}).events || [];
        M.recap = ev
          .reduce(function (out, e) {
            if (!/joined the table|table opened|new session/i.test(e.text)) out.push('- ' + e.text);
            return out;
          }, [])
          .join('\n');
      },
      dmRecap: function () {
        var el = document.getElementById('dm-recap'),
          tx = String((el ? el.value : M.recap) || '').trim();
        if (!tx) {
          M.recapMsg = 'Write the recap first.';
          return;
        }
        dm({
          note: { to: 'all', title: 'Session recap, ' + new Date().toLocaleDateString(), text: tx, recap: true },
          event: 'Recap sent to the players.'
        });
        M.recapMsg = 'Sent: it is now in every player’s notes.';
        M.recap = '';
      },
      dmNewSession: function () {
        dm({ clearEvents: true, clearLog: true });
        M.recapMsg = '';
        return false;
      }
    };
    function onInput(t) {
      var k = t.getAttribute('data-dm'),
        l = t.getAttribute('data-dml');
      if (l) {
        K.lore().forEach(function (x) {
          if (x.lid === M.loreEdit) x[l] = t.value;
        });
        api.save();
        return 'keep';
      }
      if (!k || k === 'kind' || k === 'secret' || k === 'cond' || k === 'sec') return null;
      if (k === 'crawlEvery' || k === 'crawlDie') {
        K.crawl()[k === 'crawlEvery' ? 'every' : 'die'] =
          Math.max(k === 'crawlDie' ? 2 : 1, Math.min(100, Math.round(+t.value) || 0)) || (k === 'crawlDie' ? 6 : 3);
        api.save();
        return 'keep';
      }
      M[k] = t.value;
      return 'keep';
    }
    function onChange(t) {
      if (t.id === 'dmHandoutFile' || t.id === 'dmLorePic') {
        var f = t.files && t.files[0],
          pic = t.id === 'dmLorePic';
        t.value = '';
        if (!f) return 'render';
        M.hoBusy = !pic;
        shrink(f, pic ? 160 : 0).then(
          function (img) {
            M.hoBusy = false;
            if (pic) {
              K.lore().forEach(function (x) {
                if (x.lid === M.loreEdit) x.pic = img;
              });
              api.save();
              api.render();
            } else {
              dm({ handout: { img: img, title: M.title, text: M.hoText || '', to: picked(M.hoTo) } });
              M.title = M.hoText = '';
            }
          },
          function (e) {
            M.hoBusy = false;
            M.msg = e.message;
            api.render();
          }
        );
        return 'render';
      }
      if (t.getAttribute('data-dml')) return 'keep';
      var k = t.getAttribute('data-dm');
      if (!k) return null;
      if (k === 'secret') M.secret = t.checked;
      else if (k === 'kind') M.kind[api.game()] = t.value;
      else M[k] = t.value;
      return k === 'kind' || k === 'secret' || k === 'sec' ? 'render' : 'keep';
    }
    K.actions = actions;
    K.onChange = onChange;
    K.onInput = onInput;
  };
})(typeof window !== 'undefined' ? window : globalThis);
