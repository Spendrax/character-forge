// The app in a real browser: opens every game, builds and levels a character, the Books shelf, Backup (with Google
// faked), Shadowdark (import, torches, dying), the Pets tab, the sheet shortcuts, and the GM's table with a phone
// (needs the `peer` package for a local PeerJS server; skipped without it).
// Run: npm run test:app   (needs `npm install` once: playwright, peer)
'use strict';
var assert = require('assert'),
  path = require('path'),
  fs = require('fs'),
  spawn = require('child_process').spawn;
var chromium = require('playwright').chromium;
var ROOT = path.join(__dirname, '..'),
  PORT = 8790 + Math.floor(Math.random() * 100),
  PEER = PORT + 1,
  BASE = 'http://localhost:' + PORT + '/',
  FIX = path.join(__dirname, 'fixtures');
var passed = 0,
  failed = [],
  skipped = [];

function wait(ms) {
  return new Promise(function (r) {
    setTimeout(r, ms);
  });
}
async function test(name, fn) {
  try {
    await fn();
    passed++;
    console.log('  ✓ ' + name);
  } catch (e) {
    failed.push(name);
    console.log('  ✗ ' + name + '\n      ' + String((e && e.stack) || e).split('\n').slice(0, 3).join('\n      '));
  }
}
var browser, errors = [];
async function page(width, opts) {
  // bypassCSP: the local PeerJS server is plain ws://, which the page's policy (wss: only) would block
  var ctx = await browser.newContext(
    Object.assign({ viewport: { width: width || 390, height: 900 }, bypassCSP: true }, opts || {})
  );
  await ctx.addInitScript(
    'window.TABLE_PEER_OPTS={host:"127.0.0.1",port:' + PEER + ',path:"/",secure:false,config:{iceServers:[]}}'
  );
  var p = await ctx.newPage();
  p.on('pageerror', function (e) {
    errors.push(String(e));
  });
  await p.goto(BASE);
  await p.waitForSelector('.hub');
  p.ctx = ctx;
  return p;
}
function text(p, sel) {
  return p.locator(sel).first().innerText();
}

// Google, faked: sign-in comes straight back with a token; Drive keeps files in memory
function fakeGoogle(ctx, drive) {
  var ids = 1;
  ctx.route('https://accounts.google.com/**', function (route) {
    var q = new URL(route.request().url()).searchParams;
    route.fulfill({
      status: 302,
      headers: {
        Location: q.get('redirect_uri') + '#access_token=tok&token_type=Bearer&expires_in=3599&state=' + q.get('state')
      }
    });
  });
  ctx.route('https://oauth2.googleapis.com/**', function (r) {
    r.fulfill({ status: 200, body: '{}' });
  });
  ctx.route('https://www.googleapis.com/**', function (route) {
    var r = route.request(),
      u = new URL(r.url()),
      m = r.method(),
      ok = function (o) {
        route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(o) });
      };
    if (/\/about$/.test(u.pathname)) return ok({ user: { emailAddress: 'me@example.com' } });
    if (/^\/upload\//.test(u.pathname)) {
      if (m === 'POST') {
        var parts = r.postData().split('\r\n\r\n'),
          meta = JSON.parse(parts[1].split('\r\n--')[0]),
          body = parts[2].slice(0, parts[2].lastIndexOf('\r\n--')),
          id = String(ids++);
        drive[id] = { id: id, name: meta.name, parents: meta.parents, content: body, modifiedTime: new Date().toISOString() };
        return ok({ id: id });
      }
      var fid = u.pathname.split('/').pop();
      if (!drive[fid]) return route.fulfill({ status: 404, body: '{}' });
      drive[fid].content = r.postData();
      return ok({ id: fid });
    }
    if (m === 'POST') {
      var fm = JSON.parse(r.postData()),
        nid = String(ids++);
      drive[nid] = { id: nid, name: fm.name, folder: true };
      return ok({ id: nid });
    }
    if (m === 'DELETE') {
      delete drive[u.pathname.split('/').pop()];
      return route.fulfill({ status: 204 });
    }
    if (u.searchParams.get('alt') === 'media')
      return route.fulfill({ status: 200, contentType: 'application/json', body: drive[u.pathname.split('/').pop()].content });
    var qq = u.searchParams.get('q') || '';
    if (/folder/.test(qq))
      return ok({
        files: Object.values(drive).reduce(function (a, f) {
          if (f.folder) a.push({ id: f.id });
          return a;
        }, [])
      });
    var par = /'(\w+)' in parents/.exec(qq)[1];
    ok({
      files: Object.values(drive).reduce(function (a, f) {
        if ((f.parents || []).indexOf(par) >= 0) a.push({ id: f.id, name: f.name, modifiedTime: f.modifiedTime, size: f.content.length });
        return a;
      }, [])
    });
  });
}

(async function () {
  var server = spawn(process.execPath, ['server.js', String(PORT)], { cwd: ROOT, stdio: 'ignore' }),
    peer = null;
  try {
    var express = require('express'),
      http = require('http'),
      app = express();
    peer = http.createServer(app);
    app.use('/', require('peer').ExpressPeerServer(peer, { path: '/' }));
    peer.listen(PEER, '127.0.0.1');
  } catch (e) {
    peer = null;
  }
  await wait(800);
  browser = await chromium.launch();
  console.log('App tests (' + BASE + ')');
  try {
    await test('every game opens', async function () {
      var p = await page();
      var titles = [];
      for (var g of ['pf2', 'mm', 'sd', 'dnd']) {
        await p.click('[data-act=game][data-v=' + g + ']');
        await wait(300);
        titles.push(await p.title());
      }
      assert.deepEqual(titles.map(function (t) { return t.split(' — ')[0]; }), ['Pathfinder 2e', 'M&M 3e', 'Shadowdark', 'Home']);
      await p.ctx.close();
    });

    await test('other games load only when chosen, and their pages work', async function () {
      var p = await page();
      var before = await p.evaluate(function () {
        return [typeof PF2UI, typeof MMUI, typeof SDUI];
      });
      assert.deepEqual(before, ['undefined', 'undefined', 'undefined'], 'not read at start');
      await p.click('[data-act=game][data-v=pf2]');
      await p.waitForSelector('.hub-item[data-v=pf2-chars]');
      await p.click('.hub-item[data-v=pf2-chars]');
      await wait(1500);
      assert.ok((await p.locator('main').innerText()).length > 50, 'PF2 characters page');
      await p.click('[data-act=game][data-v=mm]');
      await p.waitForSelector('.hub-item[data-v=mm-heroes]');
      await p.click('.hub-item[data-v=mm-heroes]');
      await p.waitForSelector('.mm-tabs');
      await p.click('[data-act=section][data-v=dm]');
      await p.waitForSelector('.dm-page');
      var after = await p.evaluate(function () {
        return [typeof PF2UI, typeof MMUI, typeof SDUI, !!(DND.spellText && DND.featureText)];
      });
      assert.deepEqual(after, ['function', 'function', 'undefined', true]);
      await p.reload();
      await p.waitForSelector('.mm-tabs, .hub, .dm-page');
      assert.ok(/M&M/.test(await p.title()), 'reopens in M&M: ' + (await p.title()));
      await p.ctx.close();
    });

    await test('D&D: level-up screen adds a level and average hit points', async function () {
      var p = await page();
      await p.click('.hub-item[data-v=roster]');
      await p.locator('.roster-card').first().click();
      await p.evaluate(function () {
        var s = Forge.store;
        s.chars[0].classes = [{ cls: 'fighter', level: 3, subclass: '' }];
        Forge.ui.mode = 'play';
        Forge.ui.step = 'play';
        Forge.render();
      });
      var hp0 = await p.evaluate(function () { return Forge.derived().hp; });
      await p.click('[data-act=levelUp]');
      await p.click('[data-act=lvlHow][data-v=avg]');
      await p.click('[data-act=lvlOk]');
      var after = await p.evaluate(function () { return [Forge.derived().level, Forge.derived().hp]; });
      assert.equal(after[0], 4);
      assert.ok(after[1] > hp0, 'more hit points');
      await p.ctx.close();
    });

    await test('character bar folds, Pets tab, sheet shortcuts', async function () {
      var p = await page();
      await p.click('.hub-item[data-v=roster]');
      await p.locator('.roster-card').first().click();
      assert.equal(await p.locator('[data-act=new]').count(), 0, 'New is folded away');
      await p.click('[data-act=charMenu]');
      assert.equal(await p.locator('[data-act=new]').count(), 1);
      await p.evaluate(function () {
        Forge.store.chars[0].classes = [{ cls: 'wizard', level: 3, subclass: '' }];
        Forge.ui.mode = 'play';
        Forge.ui.step = 'companions';
        Forge.render();
      });
      await p.fill('#comp-new-n', 'Biscuit');
      await p.fill('#comp-new-k', 'cat');
      await p.click('[data-act=compCustom]');
      assert.ok((await text(p, 'main')).indexOf('Biscuit') >= 0);
      await p.click('[data-act=step][data-v=sheet]');
      var chips = await p.locator('.sheet-jump .pill').allInnerTexts();
      assert.ok(chips.indexOf('Wizard') >= 0 && chips.indexOf('Skills') >= 0, chips.join(','));
      await p.ctx.close();
    });

    await test('saving: a full localStorage falls back to IndexedDB; nothing saved shows a warning', async function () {
      var ctx = await browser.newContext({ viewport: { width: 390, height: 900 } });
      // this device's localStorage is "full" for the characters
      await ctx.addInitScript(function () {
        var set = Storage.prototype.setItem;
        Storage.prototype.setItem = function (k, v) {
          if (k === 'character-forge.v1') throw new DOMException('full', 'QuotaExceededError');
          return set.call(this, k, v);
        };
      });
      var p = await ctx.newPage();
      p.on('pageerror', function (e) {
        errors.push(String(e));
      });
      await p.goto(BASE);
      await p.waitForSelector('.hub');
      await p.evaluate(function () {
        Forge.store.chars[0].name = 'Saved in IndexedDB';
      });
      await p.evaluate(function () {
        window.dispatchEvent(new Event('pagehide'));
      });
      await wait(500);
      await p.reload();
      await p.waitForSelector('.hub');
      await wait(500);
      var name = await p.evaluate(function () {
        return Forge.store.chars[0].name;
      });
      assert.equal(name, 'Saved in IndexedDB');
      // and now IndexedDB fails too
      await p.evaluate(function () {
        IDBObjectStore.prototype.put = function () {
          throw new Error('blocked');
        };
        Forge.store.chars[0].name = 'Lost';
        window.dispatchEvent(new Event('pagehide'));
      });
      await wait(500);
      assert.equal(await p.locator('.save-bar').count(), 1, 'warning shown');
      await ctx.close();
    });

    await test('Books shelf opens a book (not the backup file picker)', async function () {
      var p = await page();
      await p.click('.hub-item[data-v=books]');
      await p.waitForSelector('[data-act=bkOpen]');
      await p.locator('[data-act=bkOpen]').first().click();
      assert.equal(await p.locator('.bk-main').count(), 1);
      await p.ctx.close();
    });

    await test('Books: a PDF you add reads as chapters and sections, searchable, with its page', async function () {
      var p = await page();
      await p.click('[data-act=game][data-v=sd]');
      await p.waitForSelector('[data-v=sd-spells]', { state: 'attached' });
      await p.click('[data-act=navMore]'); // a phone: Books is under More
      await p.click('.sec-sheet [data-v=books]');
      await p.waitForSelector('#bookFile', { state: 'attached' });
      await p.setInputFiles('#bookFile', path.join(__dirname, 'fixtures', 'sections-sample.pdf'));
      await p.waitForSelector('.bk-toc', { timeout: 20000 });
      var toc = await text(p, '.bk-toc');
      assert.ok(/Character Creation/.test(toc) && /Playing the Game/.test(toc) && /Spells/.test(toc), toc);
      await p.locator('.bk-toc summary', { hasText: 'Character Creation' }).click();
      await p.locator('[data-act=bkPart]', { hasText: 'Ancestries' }).click();
      var t = await text(p, '.bk-page');
      assert.ok(/Ancestries/.test(t) && /Option One/.test(t), t.slice(0, 200));
      assert.ok(!/TORCHLIGHT RPG/.test(t), 'running footer left out');
      await p.click('[data-act=bkToPage]');
      await p.waitForSelector('#bk-canvas');
      await p.click('[data-act=bkView][data-v=sections]');
      await p.waitForSelector('.bk-page');
      // a book belongs to the game it was added in; "Show this book in" adds others
      var shelf = async function (g) {
        await p.click('[data-act=game][data-v=' + g + ']');
        await wait(1500);
        var sec = '.sections [data-v=' + (g === 'mm' ? 'mm-rules' : 'books') + ']';
        if (!(await p.isVisible(sec))) await p.click('[data-act=navMore]'); // a phone: under More
        await p.click(sec);
        await wait(800);
        return text(p, '.bk-shelf');
      };
      assert.ok(!/sections sample/i.test(await shelf('mm')), 'not on the M&M shelf');
      assert.ok(/sections sample/i.test(await shelf('sd')), 'on the Shadowdark shelf');
      await p.locator('[data-act=bkOpen]', { hasText: 'sections sample' }).click();
      await p.click('[data-act=bkGame][data-v=mm]');
      assert.ok(/sections sample/i.test(await shelf('mm')), 'shown in M&M too');
      await p.ctx.close();
    });

    await test('Generators: NPCs come with a physical description', async function () {
      var p = await page();
      await p.evaluate(function () {
        Forge.ui.section = 'gen';
        Forge.render();
      });
      await p.click('[data-act=genRoll]');
      var t = await text(p, '.gen-card');
      assert.ok(/Body:/.test(t) && /Face:/.test(t) && /Wears:/.test(t), t);
      await p.ctx.close();
    });

    await test('Starfinder 2e: build a vesk soldier, every tab, rules, treasures in credits; Pathfinder untouched', async function () {
      var p = await page();
      await p.click('[data-act=game][data-v=sf2]');
      await p.waitForSelector('.hub-item[data-v=sf2-chars]');
      await p.click('.hub-item[data-v=sf2-chars]');
      await p.waitForSelector('[data-act=pfNew]');
      await p.click('[data-act=pfNew]');
      await wait(1500);
      var pick = async function (k, name) {
        await p.click('[data-act=pfPick][data-k=' + k + ']');
        await p.waitForSelector('.pf-plist [data-act]');
        var rows = p.locator('.pf-plist [data-act]'),
          all = await rows.allInnerTexts(),
          i = all.findIndex(function (t) {
            return t.toLowerCase().indexOf(name.toLowerCase()) >= 0;
          });
        assert.ok(i >= 0, k + ': ' + name);
        await rows.nth(i).click();
        await wait(300);
        if (await p.locator('.pf-picker [data-act=pfChoose]').count()) await p.locator('.pf-picker [data-act=pfChoose]').first().click();
        await wait(300);
        if (await p.locator('.pf-picker').count()) await p.click('[data-act=pfPickClose]');
        await wait(200);
      };
      await pick('ancestry', 'Vesk');
      await pick('background', 'Bounty Hunter');
      await pick('class', 'Soldier');
      var t = await text(p, 'main');
      assert.ok(/Vesk · Soldier 1/.test(t) && /Attributes/.test(t) && !/Ability scores/.test(t), t.slice(0, 300));
      for (var tab of ['sheet', 'defense', 'offense', 'skills', 'spells', 'gear', 'feats', 'actions', 'notes', 'play']) {
        await p.click('[data-act=pfTab][data-v=' + tab + ']');
        await wait(300);
      }
      await p.click('[data-act=pfTab][data-v=skills]');
      t = await text(p, 'main');
      assert.ok(/Computers/.test(t) && /Piloting/.test(t), 'Starfinder skills');
      await p.click('[data-act=pfTab][data-v=gear]');
      assert.ok(/Credits/.test(await text(p, 'main')), 'credits');
      await p.click('[data-act=navMore]'); // a phone: Rules is under More
      await p.click('[data-act=section][data-v=sf2-rules]');
      await p.waitForSelector('[data-act=pfRCat]');
      await p.click('[data-act=pfRCat][data-v=classes]');
      await wait(800);
      t = await text(p, 'main');
      assert.ok(/Solarian/.test(t) && /Witchwarper/.test(t), 'classes in the rules');
      // a red trait says what it means when tapped
      await p.click('[data-act=pfRCat][data-v=items]');
      await wait(800);
      var rows = p.locator('[data-act=pfROpen]');
      for (var r = 0; r < 12 && !(await p.locator('.pf-trait').count()); r++) {
        await rows.nth(r).click();
        await wait(250);
      }
      var tr = p.locator('.pf-trait').first();
      var trName = (await tr.innerText()).toLowerCase();
      await tr.click();
      await p.waitForSelector('.pf-traitpop b');
      var pop = await text(p, '.pf-traitpop');
      assert.ok(pop.length > 20 && pop.toLowerCase().indexOf(trName.split(' ')[0]) >= 0, 'trait meaning: ' + pop);
      await tr.click();
      assert.equal(await p.locator('.pf-traitpop').count(), 0, 'second tap closes it');
      await p.evaluate(function () {
        Forge.ui.section = 'sf2-loot';
        Forge.render();
      });
      await wait(1500);
      assert.ok(/credits/.test(await text(p, 'main')), 'treasure in credits');
      // the same pages for Pathfinder still show Pathfinder
      await p.click('[data-act=game][data-v=pf2]');
      await p.waitForSelector('.hub-item[data-v=pf2-chars]');
      await p.click('.hub-item[data-v=pf2-chars]');
      await wait(1500);
      t = await text(p, 'main');
      assert.ok(/Pathbuilder/.test(t) && !/Vesk/.test(t), 'Pathfinder characters are separate');
      await p.ctx.close();
    });

    await test('Pathfinder: the lists load first, the long texts right after', async function () {
      var p = await page();
      await p.click('[data-act=game][data-v=pf2]');
      await p.waitForSelector('.hub-item[data-v=pf2-chars]');
      await p.evaluate(function () {
        Forge.ui.section = 'pf2-mon';
        Forge.render();
      });
      await p.waitForFunction(function () {
        return window.PF2DATA && PF2DATA.bestiaryText && PF2DATA.coreText;
      });
      var got = await p.evaluate(function () {
        var g = PF2DATA.bestiary.filter(function (m) {
          return m.n === 'Goblin Warrior';
        })[0];
        return { abil: (g.abil || []).length, d: !!PF2DATA.core.backgrounds[0].d, wait: document.querySelectorAll('.pf-textwait').length };
      });
      assert.ok(got.abil > 0 && got.d && !got.wait, 'texts merged: ' + JSON.stringify(got));
      await p.ctx.close();
    });

    await test('Backup: earlier versions are kept on the device and come back', async function () {
      var p = await page();
      await p.evaluate(function () {
        Forge.store.chars[0].name = 'Before';
        Forge.save();
      });
      await p.waitForTimeout(600);
      await p.reload();
      await p.waitForSelector('.hub');
      await p.waitForTimeout(500); // the copy kept when the app opens
      await p.evaluate(function () {
        Forge.store.chars[0].name = 'After';
        Forge.save();
        Forge.ui.section = 'backup';
        Forge.render();
      });
      await p.click('[data-act=buHist]');
      await p.waitForSelector('.bu-hist li');
      await p.locator('[data-act=buHistPick]').first().click();
      await p.click('[data-act=buRestoreOk]');
      assert.equal(
        await p.evaluate(function () {
          return Forge.store.chars[0].name;
        }),
        'Before'
      );
      await p.click('[data-act=buUndo]');
      assert.equal(
        await p.evaluate(function () {
          return Forge.store.chars[0].name;
        }),
        'After'
      );
      await p.ctx.close();
    });

    await test('Search everything: a spell opens in place, the words carry to the books; phone bar and More', async function () {
      var p = await page();
      await p.setViewportSize({ width: 390, height: 800 });
      assert.equal(
        await p.evaluate(function () {
          return getComputedStyle(document.querySelector('.sections')).position;
        }),
        'fixed',
        'the sections sit at the bottom on a phone'
      );
      await p.click('[data-act=navMore]');
      await p.click('.sec-sheet [data-v=rules]');
      assert.equal(
        await p.evaluate(function () {
          return Forge.ui.section;
        }),
        'rules'
      );
      await p.click('.top-search');
      await p.fill('#q-gs', 'fireb');
      await p.locator('.gs-hit', { hasText: 'Fireball' }).first().click();
      assert.ok(/8d6/.test(await text(p, '.gs-detail')), 'the spell text shows');
      await p.click('[data-act=gsBooks]');
      await p.waitForFunction(function () {
        return Forge.ui.section === 'books' && /fireb/i.test(document.querySelector('main').innerText);
      });
      await p.click('[data-act=game][data-v=pf2]');
      await p.click('.top-search');
      await p.fill('#q-gs', 'grapple');
      await p.waitForSelector('.gs-group');
      assert.equal(
        await p.evaluate(function () {
          return document.documentElement.getAttribute('data-game');
        }),
        'pf2'
      );
      await p.click('[data-act=game][data-v=mm]');
      await p.click('.top-search');
      await p.fill('#q-gs', 'afflic');
      await p.waitForSelector('.gs-group');
      assert.ok(/Effects \(powers\)[\s\S]*Affliction/.test(await text(p, 'main')), 'M&M powers are searched');
      await p.ctx.close();
    });

    await test('Spells pages: D&D filters and gives a spell, Pathfinder filters by tradition', async function () {
      var p = await page();
      await p.click('.sections [data-v=spells]');
      await p.selectOption('[data-sb=cls]', 'wizard');
      await p.selectOption('[data-sb=lvl]', '3');
      await p.locator('.gs-hit', { hasText: 'Fireball' }).click();
      assert.ok(/8d6/.test(await text(p, '.gs-detail')), 'the spell text shows');
      await p.click('[data-act=sbGive]');
      assert.equal(
        await p.evaluate(function () {
          return (Forge.store.chars[0].extraSpells || [])[0].n;
        }),
        'Fireball'
      );
      await p.click('[data-act=game][data-v=pf2]');
      await p.click('.sections [data-v=pf2-spells]');
      await p.waitForSelector('[data-pfsp=trad]');
      await p.selectOption('[data-pfsp=trad]', 'divine');
      await p.selectOption('[data-pfsp=rank]', '0');
      assert.ok(/^\d+ found/.test(await text(p, '.pf-count')));
      await p.locator('.pf-pname').first().click();
      assert.ok(/divine/i.test(await text(p, '.pf-desc')));
      await p.ctx.close();
    });

    await test('Session: maneuvers show under their superiority die (Battle Master and Martial Adept)', async function () {
      var p = await page();
      await p.click('.hub-item[data-v=roster]');
      await p.locator('.roster-card').first().click();
      var got = await p.evaluate(function () {
        var c = Forge.store.chars[0];
        c.lineage = 'dwarf';
        c.classes = [{ cls: 'fighter', level: 4, subclass: 'fighter:battle-master' }];
        c.asi = { 'asi.fighter.4': 'feat' };
        c.picks = { 'asi.fighter.4.feat': ['Martial Adept'] };
        Forge.ui.mode = 'play';
        Forge.ui.step = 'play';
        Forge.render();
        var empty = document.querySelectorAll('p.trk-man').length;
        c.picks['asi.fighter.4.man'] = ['Riposte', 'Parry'];
        var cm = Forge.derived().choices.filter(function (x) {
          return x.group === 'Maneuver' && x.step === 'class';
        })[0];
        c.picks[cm.key] = ['Trip Attack', 'Rally', 'Precision Attack'];
        Forge.render();
        var rows = [].slice.call(document.querySelectorAll('.trk-row')).reduce(function (a, r) {
          if (r.querySelector('ul.trk-man')) a.push(r.innerText);
          return a;
        }, []);
        return { empty: empty, rows: rows };
      });
      assert.equal(got.empty, 2, 'both dice say none are chosen yet');
      assert.ok(/^Superiority Dice[\s\S]*Trip Attack/.test(got.rows[0]) && !/Riposte/.test(got.rows[0]), got.rows[0]);
      assert.ok(/Martial Adept[\s\S]*Riposte[\s\S]*Reaction/.test(got.rows[1]) && !/Trip Attack/.test(got.rows[1]), got.rows[1]);
      await p.ctx.close();
    });

    await test('Audio: tags on your own playlists, a tag shows the playlists that have it', async function () {
      var p = await page();
      await p.evaluate(function () {
        Forge.ui.section = 'audio';
        Forge.render();
      });
      await p.locator('.audio-more-btn').first().click();
      await p.fill('#aud-add', 'https://open.spotify.com/playlist/37i9dQZF1DX8NTLI2TtZa6');
      await p.fill('#aud-name', 'Spooky crypt');
      await p.fill('#aud-newtags', 'Creepy, #dungeon');
      await p.click('[data-act=audAdd]');
      await p.click('[data-act=audTagEdit]');
      await p.fill('#aud-tags', 'creepy, dungeon, rain');
      await p.click('[data-act=audTagSave]');
      var saved = await p.evaluate(function () {
        var L = Forge.store.audio.lists;
        return Object.keys(L).reduce(function (a, k) {
          return a.concat(L[k]);
        }, [])[0].tags;
      });
      assert.deepEqual(saved, ['creepy', 'dungeon', 'rain']);
      await p.locator('.audio-tagbar [data-act=audTagF]', { hasText: '#rain' }).click();
      assert.ok(/tagged #rain[\s\S]*Spooky crypt/.test(await text(p, 'main')));
      assert.equal(await p.locator('.audio-row').count(), 0, 'only the tagged playlists show');
      await p.ctx.close();
    });

    await test('Encounters: a timed condition counts down each turn and ends', async function () {
      var p = await page();
      await p.evaluate(function () {
        Forge.ui.section = 'encounters';
        Forge.render();
      });
      await p.waitForSelector('[data-act=encAdd]');
      await p.locator('[data-act=encAdd]').first().click();
      await p.click('[data-act=encRun]');
      var k = await p.evaluate(function () {
        return Forge.store.encRun.list[0].k;
      });
      await p.click('[data-act=encCondOpen][data-v="' + k + '"]');
      await p.selectOption('#cond-n-' + k, 'Poisoned');
      await p.fill('#cond-r-' + k, '1');
      await p.click('[data-act=encCondAdd]');
      assert.ok(/Poisoned 1/.test(await text(p, '.enc-cond')));
      var n = await p.evaluate(function () {
        return Forge.store.encRun.list.length;
      });
      for (var i = 0; i < n; i++) await p.click('[data-act=encNext]'); // back to the first fighter's turn
      assert.equal(await p.locator('.enc-cond').count(), 0, 'the condition ended');
      assert.ok(/Poisoned ended/.test(await text(p, '.enc-run')));
      await p.ctx.close();
    });

    await test('Your own: a homebrew spell joins the spell lists and the Spells page, and stays after a reload', async function () {
      var p = await page();
      await p.click('.sections [data-v=spells]');
      await p.click('[data-act=hbGo]');
      await p.fill('#hb-name', 'Frost Lance');
      await p.selectOption('#hb-level', '2');
      await p.check('[data-hb="cls:wizard"]');
      await p.fill('#hb-text', 'A lance of ice: 3d8 cold damage.');
      await p.click('[data-act=hbSave]');
      await p.waitForTimeout(700); // saved
      await p.reload();
      await p.waitForSelector('.hub');
      var got = await p.evaluate(function () {
        var s = D.findSpell('frost lance');
        return [s && s.tag, D.spellLists.wizard.indexOf('Frost Lance') >= 0, R.spellText('Frost Lance')];
      });
      assert.deepEqual(got, ['homebrew', true, 'A lance of ice: 3d8 cold damage.']);
      await p.ctx.close();
    });

    await test('Monsters: the list draws in parts, more on scroll, search starts over', async function () {
      var p = await page();
      await p.evaluate(function () {
        Forge.ui.section = 'monsters';
        Forge.render();
      });
      await p.waitForSelector('.mon-row');
      await wait(1500);
      assert.equal(await p.locator('.mon-row').count(), 100, 'first 100 rows');
      for (var i = 0; i < 3; i++) {
        await p.mouse.wheel(0, 8000);
        await wait(300);
      }
      assert.ok((await p.locator('.mon-row').count()) > 100, 'more rows after scrolling');
      await p.fill('#mon-q', 'goblin');
      await wait(400);
      var n = await p.locator('.mon-row').count();
      assert.ok(n > 0 && n < 100, 'search: ' + n);
      await p.ctx.close();
    });

    await test('Shadowdark: import, torches from the gear, dying, re-import updates', async function () {
      var p = await page();
      await p.click('[data-act=game][data-v=sd]');
      await p.click('.hub-item[data-v=sd-chars]');
      await p.setInputFiles('#sdImportFile', path.join(FIX, 'shadowdarklings-sample.json'));
      await p.waitForSelector('.sd-bar');
      assert.ok(/Dwarf · Priest · level 1/.test(await text(p, '.sd-bar')));
      await p.click('[data-act=sdTab][data-v=play]');
      await p.click('[data-act=sdTorch][data-v=start]');
      assert.ok(/2 left/.test(await text(p, '.rest-msg')));
      await p.click('[data-act=sdHp][data-v="-5"]');
      await p.click('[data-act=sdHp][data-v="-5"]');
      assert.equal(await p.locator('.sd-dying').count(), 1, 'dying box at 0 HP');
      await p.click('[data-act=sdDieUp]');
      assert.equal(await p.locator('.sd-dying').count(), 0);
      var j = JSON.parse(fs.readFileSync(path.join(FIX, 'shadowdarklings-sample.json')));
      j.level = 2;
      j.maxHitPoints = 11;
      var tmp = path.join(require('os').tmpdir(), 'cf-sdl2-' + PORT + '.json');
      fs.writeFileSync(tmp, JSON.stringify(j));
      await p.setInputFiles('#sdImportFile', tmp);
      await p.click('[data-act=sdReUpdate]');
      var c = await p.evaluate(function () {
        var s = Forge.store.sd;
        return [s.chars.length, s.chars[0].level, s.chars[0].track.hp];
      });
      assert.deepEqual(c, [1, 2, 1], 'one character, level 2, hit points kept');
      fs.unlinkSync(tmp);
      await p.ctx.close();
    });

    await test('Backup: to the (fake) Drive, and back on another device', async function () {
      var drive = {};
      var a = await page();
      fakeGoogle(a.ctx, drive);
      await a.evaluate(function () {
        Forge.store.chars[0].name = 'Thorin';
        Forge.store.chars[0].classes = [{ cls: 'fighter', level: 2, subclass: '' }];
        Forge.render();
      });
      await a.click('.home-backup button');
      await a.click('[data-act=buConnect]');
      await wait(2500);
      var main = Object.values(drive).filter(function (f) { return f.name === 'Character Forge backup.json'; })[0];
      assert.ok(main && /Thorin/.test(main.content), 'backup file in the Drive');
      var b = await page();
      fakeGoogle(b.ctx, drive);
      await b.click('.home-backup button');
      await b.click('[data-act=buConnect]');
      await wait(2500);
      await b.locator('.bk-files [data-act=buPick]').first().click();
      await b.click('[data-act=buRestoreOk]');
      var names = await b.evaluate(function () { return Forge.store.chars.map(function (c) { return c.name; }); });
      assert.deepEqual(names, ['Thorin']);
      await a.ctx.close();
      await b.ctx.close();
    });

    if (!peer) skipped.push('the GM’s table (install the peer package)');
    else
      await test('the GM’s table: a phone joins, damage and the party’s light arrive', async function () {
        var dm = await page(1100),
          pl = await page();
        await dm.click('[data-act=game][data-v=sd]');
        await dm.click('.hub-item[data-v=dm]');
        await dm.click('[data-act=dmOpen]');
        await dm.waitForSelector('.tbl-code', { timeout: 8000 }).catch(async function (e) {
          console.log((await text(dm, 'main')).slice(0, 600));
          throw e;
        });
        var code = (await text(dm, '.tbl-code')).trim();
        await pl.click('[data-act=game][data-v=sd]');
        await pl.click('.hub-item[data-v=sd-chars]');
        await pl.setInputFiles('#sdImportFile', path.join(FIX, 'shadowdarklings-sample.json'));
        await pl.click('[data-act=sdTab][data-v=play]');
        await pl.fill('#tp-code', code);
        await pl.click('[data-act=tpJoin]');
        await wait(2500);
        await dm.click('[data-act=dmTorch][data-v=start]');
        await dm.fill('#dm-amt', '3');
        await dm.click('[data-act=dmFx][data-v=dmg]');
        await wait(2000);
        assert.ok(/HP 3\/6/.test(await text(pl, '.sd-bar')), 'damage arrived');
        assert.ok(/party’s light/.test(await text(pl, '.torch')), 'party light shown');
        await dm.ctx.close();
        await pl.ctx.close();
      });

    if (peer)
      await test('the DM’s table (D&D): a person the DM shows becomes a note on the player’s phone', async function () {
        var dm = await page(1100),
          pl = await page();
        await dm.click('.hub-item[data-v=dm]');
        await dm.click('[data-act=dmOpen]');
        await dm.waitForSelector('.tbl-code', { timeout: 8000 });
        var code = (await text(dm, '.tbl-code')).trim();
        await dm.click('[data-act=dmTab][data-v=story]');
        await dm.click('[data-act=dmLoreAdd][data-v=npc]');
        await dm.fill('#dm-l-name', 'Captain Varo');
        await dm.fill('#dm-l-text', 'Harbour master, owes the party a favour.');
        await dm.click('[data-act=dmLoreDone]');
        await dm.click('[data-act=dmLoreShow]');
        await pl.evaluate(function () {
          Forge.store.chars[0].name = 'Mira';
          Forge.ui.section = 'chars';
          Forge.ui.mode = 'play';
          Forge.ui.step = 'play';
          Forge.render();
        });
        await pl.fill('#tp-code', code);
        await pl.click('[data-act=tpJoin]');
        await pl.waitForSelector('[data-act=tpLoreNote]', { state: 'attached', timeout: 8000 });
        await pl.evaluate(function () {
          document.querySelector('[data-act=tpLoreNote]').click();
        });
        var n = await pl.evaluate(function () {
          var c = Forge.store.chars[0];
          return [Forge.ui.step, c.notes.draftTitle, c.notes.draftCat, c.notes.session];
        });
        assert.deepEqual(n, ['notes', 'Captain Varo', 'People', 'Harbour master, owes the party a favour.']);
        await dm.ctx.close();
        await pl.ctx.close();
      });

    await test('no errors on any page', async function () {
      assert.deepEqual(errors, []);
    });
  } finally {
    await browser.close();
    server.kill();
    if (peer && peer.close) peer.close();
  }
  console.log(
    '\n' + passed + ' passed' + (failed.length ? ', ' + failed.length + ' failed' : '') + (skipped.length ? ', skipped: ' + skipped.join('; ') : '')
  );
  process.exit(failed.length ? 1 : 0);
})();
