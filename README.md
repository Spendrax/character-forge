# Character Forge

A self-hosted D&D 5e character builder. Static site: no build step, no dependencies, no accounts.

## Run it

- **Simplest:** open `index.html` in a browser.
- **Local server:** `node server.js` (or `node server.js 3000`), then visit http://localhost:8080.
- **Any static host:** copy the folder to nginx, Caddy, Apache, GitHub Pages, a NAS… e.g. nginx: `root /srv/character-forge; index index.html;`

Characters are saved in the browser's localStorage. Use **Export** / **Import** (JSON) to back up or move them.

### Import from 5th Spellbook

**Import** also accepts a backup from the *5th Spellbook* Android app (the file its backup feature saves, for example to Google Drive).
Pick the characters you want. Each one can come in as a **new character**, or **update a character you already made** (picked automatically when the names match): tick the parts to bring in (lineage, class, abilities and feats, background, spells, armour and weapons, items and coins, picture, details and notes); everything else stays as it is. A new character comes in with its race and subrace (dragon ancestry, tiefling bloodline…), classes with levels and subclasses (and variants such as the Genie's kind), and the spells of each class.
The spellcasting ability is set from the modifier saved in the backup; other ability scores aren't in the backup and start at 10.
Spells that aren't on that class's list in this app, or go past the class's limit, are written into the character's notes instead.
On the **Spells** step, **Import spells from 5th Spellbook** does the same for the character you are editing only: pick the backup (and, if it has several characters, whose spells to use) and only that character's spells change.
The backup is read in the browser by `js/sqlite-read.js` (a small read-only SQLite reader), so nothing is uploaded anywhere.

### Import from 5e Companion

**Import** also accepts a character shared from the *5e Companion App* (its "share character" file, plain JSON).
It comes in complete: race, background, alignment, classes with levels and subclasses, ability scores (the exact totals), skills, languages, tools,
feats, worn armour and shield, weapons, inventory, coins, personality, notes, spells and the character's picture.
5e Companion only stores final ability scores, so ability improvement choices are filled in to match those totals.
Anything with no match here (a homebrew item, a skill from a house rule) is listed in Details → Other notes.
As with 5th Spellbook, a shared character can instead **only update the spells** of a character you already have, and the Spells step's import button accepts these files too.

### Import one part at a time

Every step (Lineage, Class, Abilities, Background, Spells, Equipment, Items, Appearance, Details) has its own **Import** button that changes only that part of the
character you are editing, from a 5e Companion character (all parts) or a 5th Spellbook backup (lineage, classes, spells). Imported ability scores land on the
file's exact totals with your own lineage and feats counted.

### Dice roller

The round red button at the bottom right opens a 3D dice roller on a wooden table: pick any mix of d4, d6, d8, d10, d12, d20 and d100 (a real 100-sided die; its result face is ringed in gold) plus a bonus, then Roll.
The dice tumble and land showing their result; the total and each die are shown at the top (a single d20 also flags a natural 20 or 1). Tap the table to roll the same dice again. Once the dice have landed you can pick one up: drag it and let go with a flick to throw it again (only that die is re-rolled), drag slowly to just move it, or tap it for a little toss. ✕/Back closes.
Five dice colours; your last choice is remembered. Results come from the browser's secure random source; the animation is drawn by `js/dice3d.js` (no library), and it works offline.

### Share from 5e Companion

### Magic item texts of your own

The **Magic items** section on the home page (or Items → Add items → Magic items) has **Import item texts**: it reads item descriptions you have yourself: `.md` / `.txt` files (one item per file with a front-matter header or a `# Name` heading, or several items under `#` headings), a `.zip` of them, or a JSON item list (`[{name, rarity, type, entries or description}]`, or `{"item": [...]}`). They are kept in this browser only (IndexedDB), show when you tap ▸ on an item, and items not already in the app's list are added to it.

### From D&D Beyond

On the Characters page, tap **From D&D Beyond** and paste a character's link (the character must be set to Public in its D&D Beyond settings). Everything on the sheet comes across like a 5e Companion import: race, background, classes and subclasses, ability scores, skills, languages, tools, feats, armour, weapons, inventory, coins, personality, notes and spells. If the browser can't reach D&D Beyond directly, the app tries its own server (`node server.js` serves `/api/ddb/<id>`), and otherwise shows a link to the character's data to copy and paste instead. A saved D&D Beyond JSON file also works with Import. This uses the data D&D Beyond's own character page loads; it is not an official export and may stop working if D&D Beyond changes it.

Once Character Forge is installed as an app on Android, it appears in the share menu: in 5e Companion, share a character and pick Character Forge,
and the import opens by itself (the file is handed over through the service worker, `share_target` in `manifest.webmanifest`). iPhone and iPad don't support sharing into web apps; save the file and use Import there.

### Limits and extras

Details → **Limits and extras**, per character: switch off the spell maximum (add as many spells as you like, still from your own class lists), the ability score maximum of 20 (up to 30),
and the worked-out hit points (set your own maximum). Attunement is never blocked: going past the usual limit only shows a reminder. add extra bonuses (each ability score, AC, hit points, speed, initiative,
passive Perception, spell save DC and attack) and extra proficiencies (skills with expertise, saving throws, languages, tools, armour, weapons).

### Undo

**Undo** (↶ next to the character) and **Redo** (in the ⋯ menu, with New, Duplicate, Import, Export, Delete, the theme and the Sources filters) (or Ctrl+Z and Ctrl+Y / Ctrl+Shift+Z outside text boxes) step back and forward through the last 40 changes, including imports and deleting a character. The history lasts until the page is closed.

### Backup (Google Drive)

**☁ Backup** (under the wheel on each home page) saves everything in the app (D&D, Pathfinder and M&M characters, house rules, encounters, notes) as one file in a **Character Forge** folder of your Google Drive: `Character Forge backup.json`, plus a dated copy each day (the last 14 are kept). After the first backup it backs up by itself about 20 seconds after each change, while Google's sign-in lasts (one hour, Google's limit for apps without a server). After that, the first tap in the app (after opening it, or after a change) signs in again by itself: Google's small window opens and closes at once (on a phone, a quick tab switch), with the account remembered, then the waiting changes are backed up. Browsers only allow that window on a tap, so it can't happen with no tap at all. If it fails (signed out of Google), it waits 30 minutes before trying again, and the home page shows *Changes not backed up yet*: tap it, then **Back up now**. On a new device (or a new version of the app), connect and tap **Restore from Drive…**; a restore can be undone right after. A device that has never backed up or restored doesn't back up by itself, so a fresh, empty app can't overwrite your backup.
The app asks only for Google's `drive.file` permission: it sees the files it made itself, never the rest of your Drive. Setup is once per copy of the app: a free Google Cloud project with the Drive API, a *Web application* OAuth client whose JavaScript origin is the site (`https://spendrax.github.io`) and redirect URI the app's address (`https://spendrax.github.io/character-forge/`); the Backup page walks through it. On spendrax.github.io this is done: the Client ID is in `CLIENT_ID` in `js/gdrive.js`, so anyone just taps Connect (a Client ID is the app's public name at Google, not a secret key; it only works from the addresses listed in its client). A copy of the app on another address needs its own: empty `CLIENT_ID` and paste one on the Backup page.
The backup is plain JSON with a short note on where everything is, so any app can read it. **Download backup file** gives the same file without Google; **Import** (or *Restore from a file*) brings it back. Imported books, monsters and item texts are not included.

### Install as an app

On the GitHub Pages site, use **Install app** in the top bar (Chrome, Edge, Android), or the browser's own install / *Add to Home Screen* (Safari on iPhone and iPad: Share → Add to Home Screen).
The installed app opens in its own window, works offline, and picks up new versions as described below. It opens from its saved copy, so it starts at once even on weak Wi-Fi or offline. While it is open, it looks for a new version every 15 minutes and whenever you come back to it, and downloads it in the background; then a bar at the top offers **Update now** (your work is saved, then the page reloads on the new version) or **Later** (the new version starts the next time the app is closed and opened).
If you changed which files the page loads, add them to the list in `sw.js` and bump `VERSION` there (the test checks the list).

**Earlier versions on this device.** The Backup page also lists up to 10 copies of everything that the app keeps by itself (IndexedDB): one when it opens, one for each hour of use, one just before a backup or an earlier version is brought back. **Bring back** restores one (with an Undo right after). The page shows how full the device's storage is and warns when it is nearly full; the app also asks the browser not to clear its storage.

**Maneuvers on the Session page.** Under each superiority die, the maneuvers chosen for it are listed with what they do: the Battle Master's under *Superiority Dice*, Martial Adept's under its own die. With none chosen yet, a link goes to the step where they are picked.

**Tags on your playlists (Audio).** Each playlist you add can have tags ("creepy, tavern, rain"): when adding it, or later with 🏷 Tags. Your tags show above the list; tap one to see every playlist of yours that has it, wherever you put it. The Find box matches your playlists' names and tags too. Code: `js/audio-tags.js`.

**People and quests into notes.** On a player's Session page, each person or quest the DM shows has **📝 Note it**: it starts a note in the character's Notes with the name as the title, the category (People or Quests) and what the DM wrote.

### Your own spells, magic items and feats

**Your own** (in More, or *+ Your own spell* on Spells and *+ Your own magic item* on Magic items) makes up spells, magic items and feats. They join the game's lists marked Homebrew: a spell goes on the class lists you tick, so the builder offers it; feats show with the others; items show on Magic items with their text. The Homebrew source filter hides them. Kept with your characters (`store.homebrew`), in backups and Undo. Code: `js/app/homebrew.js`. Your own monsters are made on the Monsters page.

**Timed conditions (Encounters).** While a fight runs, *+ Condition* puts a condition on a fighter, with a number of rounds if you want (1 minute = 10). It counts down when that fighter's turn starts and goes away at 0; players see the conditions in the turn order on their phones. Code: `js/cond-timers.js`.

### Spells

Each game with spells has a **Spells** section:
- **D&D 5e**: all 566 spells, filtered by level, class, school, concentration and ritual. A spell opens in place with its text; **Add as another spell** puts it in a character's *Other spells* (Spells step). Code: `js/app/spell-book.js`.
- **Pathfinder 2e and Starfinder 2e**: every spell, cantrip, focus spell and ritual, filtered by tradition, kind and level (rank in Starfinder). Code: `spellsHtml` in `js/pf2-ui-rules.js`.
- **Shadowdark**: the spells your casters know, by tier: cast, lost / get it back, rest, and **Find in your books** (the spell texts are in your Shadowdark book, not in the app).
- M&M has powers rather than spells: they stay on the hero sheet.

### Search, phone layout, colours

- **Search** (🔎 at the top) finds a spell, feat, magic item, monster, condition, one of your characters or a page of the app, in the game you are in (Pathfinder and Starfinder: feats, spells, items, creatures, actions, conditions; M&M: effects, extras, flaws, advantages, conditions, foes; Shadowdark: characters and pages, as its rules text is not in the app). A result opens in place; **Search the rule books** carries the words to the Books page, which searches the full texts. Code: `js/app/search.js`.
- **On a phone** the top bar is short (search, theme, undo, the games) and the sections sit in a bar at the bottom of the screen: the first four, the rest under **More**. On a computer they stay in the top bar.
- **Each game has its own colour** (D&D red, Pathfinder teal, Starfinder indigo, M&M blue, Shadowdark black and white), in the light and dark themes: `:root[data-game=…]` in `css/style.css`.
- A new page fades in and buttons answer a press; with the device's **reduce motion** setting on, nothing moves.

### Speed and network

- The Pathfinder and Starfinder rules load in two parts: the lists first (names, levels, traits: `data/pf2/feats.js`…), their long texts right after in the background (`feats-text.js`…, made by `tools/split_text.py`, which the build scripts run). They are kept in their own offline copy (`DATA` in `sw.js`), so an app update doesn't download them again.
- The app may only connect to itself and the services it uses (Google Drive, the AI you chose, Spotify, D&D Beyond, Pathbuilder, PeerJS for the table, your own Ollama address): the list is in `js/boot.js`. The helper's settings have **Forget my keys**.

## Sections

The app opens on a **home page** with its sections: **Characters** (the builder below, with your characters listed for one-tap opening) and **Monsters**.

### Monsters

All 334 monsters of the 2014 System Reference Document (SRD 5.1) with their full stat blocks: search by name, filter by type, size and challenge, sort by name or CR.
Tap any attack bonus, damage dice, hit dice or ability score in a stat block to roll it. **Add your own monster** (or **Copy as my own** to start from an SRD one) for homebrew or creatures from other books;
yours are saved with your characters.

It also lists 617 monsters from the other 2014-era books (the rest of the Monster Manual, Monsters of the Multiverse, Fizban's, Glory of the Giants, Tasha's, adventures…),
with their challenge, type, size, AC, hit points, movement, alignment and book, filterable by **Book**. Their stat blocks aren't free to share, so each one has a button that opens it on AideDD,
and its full stat block shows inside the app from AideDD when you're online.

**⎘ Paste a stat block** turns a stat block you copy (from AideDD, your book or a PDF) into a monster of yours: name, type, AC, hit points, speed, ability scores, properties, traits, actions,
bonus actions, reactions and legendary actions, with rollable attacks, saved on your device and usable offline. **Export mine** saves your monsters to a file and **Import** adds a friend's.
**Import** also reads stat block files you have (a `.zip` of `.md` files, or `.md` / `.txt` files): they're read on your device and kept in the browser's own storage, never in the app's files. **Remove imported** deletes them.

### Encounters

In the style of Kobold Fight Club. Set your party (groups of players by level, or your own characters), add monsters from every list in the Monsters section, and the page rates the fight Easy, Medium, Hard or Deadly with the 2014 Dungeon Master's Guide rules (XP thresholds per level, the multiplier for the number of monsters, one step up for parties under 3 and one step down for 6 or more). **Place** (Arctic, Coast, Desert, Forest, Grassland, Hill, Mountain, Swamp, Underdark, Underwater, City) keeps the monster list and random encounters to creatures that live there; the match is a best guess from the monster's name, and creatures with no known home (most fiends, for example) only show under Anywhere. **Random encounter** picks monsters to hit a chosen difficulty. **Plan it for later** (on the Encounters page of all three games): give the encounter a name and notes (where it happens, tactics, what the monsters carry), **Save**, then start a **New encounter**. The saved ones are listed with their monsters and difficulty: **Open** to change one (then **Save changes**, or **Save as new** for a variant), **Run it** to start the fight straight away, ✕ twice to delete.

**Run it** rolls initiative for the monsters (and for your own characters), with boxes for the players' rolls. Track each monster's hit points (−10 −5 −1 +1 +5 +10 buttons, or type `7` for damage and `+5` for healing), step through turns and rounds, and tap a monster to read its stat block.

### Treasures

Quick random loot. **Pocket money** is what each creature carries: a few coins for bandits, more for stronger creatures, and nothing for beasts, oozes or constructs. A **hoard** is a boss's or lair's stash, with more coins, gems, art objects and magic items (from the app's item list, rarer as the challenge goes up). Coin, gem and art amounts follow the Dungeon Master's Guide (2014) treasure tables; magic items are picked by rarity from the app's item list, with chances close to the book's.

When you press **End fight** in Encounters, the app asks whether to roll treasure. Say yes and it opens Treasures with loot that fits the fight: a hoard if one monster was as strong as the party (its challenge rating at least the party's average level), pocket money otherwise. You can switch between the two before rolling again.

### Audio

Laid out like DnDify. Tabs: **All**, **Ambient** (Blacksmith, Campfire, Cavern, Chambers of Torture, Farmland, Forest, Haunted Place, Mountain Pass, Ocean, Ship, Storm, Tavern, Underwater, Workshop…), **Atmosphere** (Capital, Cathedral, Desert, Dungeon, Fey, Manor, Road, Saloon, Tavern, Town, Underdark, Wilderness), **Combat** (Assassins, Duel, Epic, Horrifying, Lighthearted), **Creatures** (Dwarves, Elves, Lizardfolk), **Monsters** (Aberrations to Vampires), **Mood** (Broken to Triumphant) and **Situation** (Bards, Chase, Halloween, Stealth), plus a search box. Tap a name to play it, tap again to stop; **⋯** shows its playlists and takes your own Spotify or Qobuz links.

The round **⚔** button is always there: **Tough**, **Standard** or **Boss** fight music at once (tap the same one again for another playlist; at sea it starts with pirate combat, among the undead with undead combat). The Spotify player sits at the bottom and keeps playing while you use the app: **⏮** back to the start of the song, **⏯** play/pause, **⏭** next song, **≡** the song list (tap one to play it), **✕** close. M&M has its own modern scenes.

**Whole songs with Spotify Premium:** the player inside the page only plays 30-second previews on phones. In Audio, open **🎧 Whole songs** and follow the steps once: create a free app on [developer.spotify.com/dashboard](https://developer.spotify.com/dashboard) with the Redirect URI the page shows (for the online version: `https://spendrax.github.io/character-forge/`), tick Web API, paste its Client ID and tap **Connect**. Then every tap plays on your own Spotify app (phone or computer), whole songs, and ⏮ ⏯ ⏭ control it. Only the DM needs this: by default the music is the DM's alone. While the table is open, a box on Audio lets the players' phones play it too; then players who join get your Client ID by itself and just tap **Connect** (each needs Premium, and Spotify allows 5 people per personal app: add them with their Spotify account email in User Management). The Client ID and login stay in that browser; the app only talks to Spotify.

### Books

The free official rules, the System Reference Document 5.1, are built in: races, classes, backgrounds, equipment, feats, playing the game (ability checks, adventuring, combat), spellcasting and every SRD spell, conditions and other game-master rules, and magic items. Read them by chapter, or search the whole book; results jump to the right section with the words highlighted.

**+ Add a book** adds your own PDF, Markdown or text file to the game you are in (its shelf only; **Show this book in** under the contents adds it to other games' shelves). It is kept in this browser's storage on this device, never uploaded or put in the app's files, so each person adds their own copies. PDFs are shown page by page (with [pdf.js](https://mozilla.github.io/pdf.js/), Apache 2.0) and can be searched when they contain text; scanned PDFs can be read but not searched.

**PDFs as sections**: a PDF you add opens as **📖 Sections**: its chapters and sections in a contents list that folds and unfolds, each section as clean text with its smaller headings, searchable, with a button to its page in the PDF (**📄 Pages** shows the pages themselves). The sections come from the book's bookmarks when it has them, otherwise from its headings (bigger letters), with page numbers and running headers left out (`js/pdf-sections.js`). It runs once on this device, the first time you open the book, and the result is kept with the book; **Find the sections again** redoes it.

### House rules

A **House rules** section (next to Characters and Monsters) holds your table's own rules as short titled notes you can search and read quickly during a game.

## What it does

Lineage → Class and subclass (levels 1–20, single class or multiclass) → Ability scores (standard array, point buy, manual/rolled; ASIs or feats) → Background → Spells → My spells → Equipment → Items → Appearance → Details → printable Sheet → Play.
It computes HP, AC, saves, skills, initiative, passive Perception, attacks, spell slots, save DC and spell attack, and tracks unfilled choices per step.
The **Sources** checkboxes hide or show Official, Setting, Unearthed Arcana and Homebrew content. **Detailed text** switches between short and long feature text and shows or hides spell descriptions.

### My spells

One page with every spell the character can cast, by spell level with slots: class cantrips and spells (prepared, known or in the spellbook — tap ☆/★ to prepare wizard spells right there),
always-prepared subclass spells, and spells from the **lineage** and **feats** (Tiefling Infernal Legacy, Drow Magic, Fey Touched…), each with how often it can be cast, the level it arrives at and its save DC.
Lineages that let you pick a cantrip (High Elf, Astral Elf, Kobold…) or a spellcasting ability (Mordenkainen's lineages) ask on the Lineage step.
**Other spells** adds any spell by hand, with where it comes from (Magic Initiate, a magic item, a boon). Imported spells that fit none of the character's class lists land there too.

### Feats

Feats ask for what they let you choose, under the feat on the step where you took it: Martial Adept (maneuvers), Metamagic Adept (Metamagic), Eldritch Adept (an invocation), Fighting Initiate (a fighting style),
Magic Initiate, Ritual Caster, Artificer Initiate, Fey Touched, Shadow Touched, Spell Sniper, the Strixhaven, Dragonlance and Planescape spell feats (their spells), Skilled (any mix of skills and tools), Weapon Master (four weapons), Prodigy, Squat Nimbleness, Elemental Adept and more.
Their effects count too: weapon and tool proficiencies, resistances, Medium Armor Master's +3 Dexterity, and limited uses (Lucky, superiority die, sorcery points, proficiency-bonus uses) on the Play page.

### Finished characters

A character with every choice made opens on **Session**, with only Session, My spells, Items and Sheet as tabs. **⬆ Level up** opens the level-up screen: pick the class that gains the level (or a new one to multiclass), take the **average** hit points or **roll** the hit die (🎲 in the app, or type your own roll; Constitution is added), see what the new level brings, then confirm; it takes you to the step with any new choice to make (subclass, feat, spells). Rolled hit points add up level by level. **✎ Edit character** brings the building steps back; **✓ Done — go to Session** hides them again.
On phones and narrow windows a bar at the bottom keeps the character's AC, HP, speed, initiative and ability modifiers in view.

### Session: keep track during a game

The **Session** page has a box for each use of a spell slot, pact slot, once-per-rest lineage or feat spell, and class ability (Rage, Bardic Inspiration, Channel Divinity, Wild Shape, Second Wind, Action Surge, Ki, Sorcery Points, Lay on Hands, Superiority Dice…) and lineage ability (Breath Weapon, Relentless Endurance…).
Tap a filled box to use one and an empty one to get it back. It also tracks current and temporary hit points, hit dice and death saves, plus **your own counters** for item charges or anything else.
**☾ Short rest** brings back pact slots and short-rest abilities; **☀ Long rest** brings back everything, full hit points and half your hit dice. Spell slot boxes are on My spells too.

### Your own armor and weapons

On the Equipment step, **Add your own armor** (name, light/medium/heavy/natural, base AC, how much Dexterity counts, magic bonus, Strength needed, weight)
and **Add your own weapon** (damage dice and type, melee or ranged, which ability it attacks with, attack and damage bonuses, properties, weight).
They count for AC, attacks, the pixel figure and carried weight, and the shield's bonus can be changed too. Homebrew armor and weapons from 5e Companion come in this way.

### Items

The Items step holds the inventory: 902 magic items from the wiki (filter by rarity and type, attunement tracked against the limit of 3, or more for artificers),
103 pieces of adventuring gear with cost and weight, your own custom items, and coins. Carried weight is compared with Strength × 15.
Adding an equipment pack (Burglar's, Diplomat's, Dungeoneer's, Entertainer's, Explorer's, Priest's, Scholar's) puts everything it holds in the inventory, and the Equipment step offers a button to unpack the pack from your starting equipment.
Magic items carry name, rarity, type and attunement only; each links to its wiki page for the description.

### Appearance

The Appearance step has two parts.
**Character picture:** add your own image of the character (a drawing, a token, anything). It is shrunk to at most 640 px, saved in the browser with the character, included in exports, and shown in the side panel and on the sheet. **Move, zoom and turn** fits it in its square frame (drag, pinch or mouse wheel, slider, 90° turns); the same framing is used everywhere. It can also be shown whole, without cropping.
**Pixel figure:** an original pixel-art figure on a terrain base, drawn in code by `js/avatar.js`.
Height, build, head shape, ears, horns, tail and wings start from the lineage; skin, eyes, hair, beard, clothes and ground can be changed, and the changes are kept.
Armour (none, light, medium, heavy), shield and weapons from the Equipment step are drawn on the body, and wearable inventory items are matched by name
(cloaks, robes, hats, helms, circlets, boots, gloves, belts, amulets, rings, goggles, orbs, magic weapons, armour and shields). Each one can be hidden.
Magic items add a sparkle in their rarity colour. The figure shows in the side panel when there is no picture, and both appear at the top of the sheet.

### Multiclassing

Add classes on the Class step; the first one is the starting class. The builder applies the standard rules:
proficiency bonus from total level; hit points and hit dice per class; saving throws and starting equipment from the starting class only;
the reduced proficiency list for each added class; features, subclass and ability score improvements by each class's own level;
shared spell slots from the combined caster level (full + half + third, artificer rounded up) with pact slots kept separate;
spells known or prepared per class; Unarmored Defense only from whichever class granted it first. Ability score prerequisites are shown as warnings, not enforced.

## Party (for the DM)

The Party page keeps your players’ characters: name, class, level, AC and hit points (or add one of your own characters and its numbers are copied in). Damage and healing in a fight carry over to the party; “Long rest” fills everyone back up.
In Encounters, choose the party and the difficulty meter uses their levels; it also warns when one monster is far above their level or when a character is badly hurt. When you run the fight, the party shows with its AC and current hit points.

## M&M encounters

Pick the heroes’ power level and how many there are, then the kind of fight (villain + minions, one big villain, a villain team, only minions) and optionally the villain type (brute, blaster, speedster, martial artist, mentalist, armored villain, controller, infiltrator).
Each villain is built like a hero, with abilities, powers, skills, advantages, tactics and a motivation, and stays within the power level limits (checked for every role and level in the tests). Make a new one, remove it, or copy it to your heroes to edit.
Run the fight: initiative for foes and the heroes you pick, then type a hit’s damage rank and the app rolls the Toughness check and fills in the damage track (−1 Toughness, dazed, staggered, incapacitated; minions drop after any failed check).

## M&M party

The Party page keeps your players’ heroes: power level, Toughness, Dodge, Parry, Fortitude, Will and hero points (or copy one of your heroes in). Damage taken in an encounter is saved back to the party; “New session” heals everyone and resets hero points to 1. “Plan an encounter for them” sets the power level and number of heroes in Encounters. Both games’ home pages show their sections as round buttons around a d20.

## Pathfinder 2e (pre-Remaster)

A third game next to D&D 5e and M&M 3e: tap **PF2** at the top. The rules are the original (pre-Remaster) ones: Core Rulebook, Advanced Player's Guide, Secrets of Magic, Guns & Gears, Dark Archive, Rage of Elements, the Lost Omens books and the Bestiaries.

- **Characters**: build level by level like Pathbuilder: ancestry, heritage, background, class, ability boosts (pre-Remaster scores, +1 above 18), trained skills and skill increases, every ancestry, class, skill and general feat slot, and the choices inside features and feats (rackets, muses, bloodlines, doctrines, Versatile Heritage, General Training…). Pickers have Common/Uncommon/Rare, Core/Expanded and level filters, and check prerequisites.
- **Sheet**: HP, AC, saves, Perception, class DC, speed, senses and resistances, worked out from the rules data itself (each feat and feature's own rules), with play tracking (HP, temp HP, hero points, focus points, dying, wounded, conditions). Skills and Strikes roll with the 3D dice (multiple attack penalty, runes, sneak attack). Spells: class and multiclass spellcasting with slots, repertoire, focus and innate spells. Gear with runes, worn and invested items, bulk and coins.
- **Import from Pathbuilder**: paste the text from Pathbuilder's Export JSON link. The tests import two real exports and check that every ability, skill, save, AC, attack, damage bonus and spell slot matches Pathbuilder.
- **Party and Encounters** for the GM: the XP budget (trivial to extreme), creatures from the Bestiaries with elite and weak versions and full stat blocks, and fights with initiative and hit points that carry over to the party.
- **Monsters**: all 1,500+ creatures with filters (level, trait, size, book), full stat blocks, a sound, and + Add to encounter.
- **Treasures**: the Core Rulebook's Party Treasure by Level: a whole level's worth or one fight's share, with real permanent items, consumables, gems and money (the Treasure button in a running fight rolls one for that party).
- **Books**: a readable Pathfinder rules book (basics, conditions, actions, ancestries, heritages, backgrounds, classes with all their features, deities), next to your own books.
- **Rules**: everything searchable, plus a short page of basics.
- **Traits**: tap a red trait (agile, bulwark, deadly d10…) anywhere (pickers, sheet, gear, stat blocks, rules) to see what it means, from the system's own trait descriptions (`data/pf2/traits.js`, `data/sf2/traits.js`, loaded on the first tap). Starfinder too. Traits the system leaves undescribed (class and ancestry traits, creature types and families, traversal, expend…) get a short description in our own words from `tools/traits_extra.py`.

Data: `python3 tools/pf2-build.py <foundry-pf2e 5.8.0> <foundry-pf2e 4.12.0>` builds `data/pf2/` from the Foundry VTT pf2e system (rules are Open Game Content, OGL 1.0a; Rage of Elements under the ORC license). Only pre-Remaster entries are kept; a few spells that 5.8.0 had already replaced with Remaster versions come from 4.12.0. This app uses trademarks and/or copyrights owned by Paizo Inc., used under Paizo's Community Use Policy (paizo.com/licenses/communityuse); it is not published, endorsed, or specifically approved by Paizo, and is free to use.

## The helper (AI)

The round ✦ button above the dice opens a chat that sees what you are working on: the game, the page, your character or hero with its open choices, costs and warnings.
Ask it things like “what should I pick for this?”, “why is my hero over the limit?” or tap one of the suggested questions.
Ask it to add something (“add Power Attack”, “make me a high elf wizard”) and its answer comes with **Apply** buttons: nothing changes until you tap one, every change is checked against the rules data, and Undo takes it back.
D&D: lineage, class (level, subclass), background, name and any open choice (spells, skills, feats…). M&M: abilities, defenses, skills, advantages, powers (with extras and flaws), complications, name and power level.

It needs an AI to talk to. Pick one in its Settings:

- **Your server (recommended for a group):** the computer that hosts the app holds one key, and everyone using that server gets the helper without a key of their own:
  `GEMINI_API_KEY=AIza… node server.js` (free key from aistudio.google.com/apikey; the free daily limit is shared by everyone) or `ANTHROPIC_API_KEY=sk-ant-… node server.js` (Claude, paid per use). (add `AI_CODE=something` to require an access code, typed once in the helper's settings, and `AI_MODEL=…` to pick another model).
  Keys come from console.anthropic.com and are billed per use, separately from a Claude subscription.
- **Google Gemini (free):** get a free key at aistudio.google.com/apikey and paste it into the helper's settings (kept only in that browser). Works on a phone with no server; the app picks the newest free Flash model for the key. The free tier has daily limits, and Google may use free-tier questions to improve its products.
- **Your own Claude key:** pasted into the helper's settings; kept only in that browser.
- **Ollama:** a free AI on a computer on your network. Start it with `OLLAMA_ORIGINS=*` and give the helper its address and model.

Only your question and a summary of the page you are on are sent to the AI you pick.

## Starfinder 2e

Tap **SF2** at the top. Starfinder Second Edition (2025) is built on the Pathfinder 2e Remaster rules, so it uses the same pages as Pathfinder with Starfinder's own engine and data: attribute modifiers instead of scores, no alignment, the Computers and Piloting skills, credits, weapon and armor **grades** and **upgrades** instead of runes, and its classes (envoy, mechanic, mystic, operative, solarian, soldier, technomancer, witchwarper).

- **Characters**: built level by level like Pathfinder (60 ancestries, 340+ heritages, 160+ backgrounds, 2,400+ feats, the choices inside class features), with the sheet, Session page, spells, gear and the GM's table.
- **GM**: Party, Encounters (XP budget, creatures with full stat blocks), **Aliens** (264 creatures from Alien Core and Absalom Station) and **Treasures** in credits (the Starfinder GM Core's Party Treasure by Level, which is Pathfinder's table with 1 gp = 10 credits: checked level by level against the table on Archives of Nethys).
- **Books and Rules**: a readable Starfinder rules book and everything searchable.
- **Checked**: the tests rebuild the 35 iconic and pregenerated characters of the Foundry sf2e system and check their hit points and every skill rank (`test/sf2.test.js`).

Data: `python3 tools/sf2-build.py <foundry pf2e repository at a sf2e-* tag>` builds `data/sf2/` from the Foundry VTT Starfinder Second Edition system. The rules text is licensed under the ORC License (the full attribution is in Rules → License). This app uses trademarks and/or copyrights owned by Paizo Inc., used under Paizo's Community Use Policy (paizo.com/licenses/communityuse); it is not published, endorsed, or specifically approved by Paizo, and is free to use.

## Mutants & Masterminds 3e

The switch at the top (D&D 5e | M&M 3e) moves between the two games; each has its own home page, characters and house rules (dice and your own books are shared; Audio has modern moods for M&M: headquarters, city at night, chase, villain, hacking, noir…).

- **Heroes:** build heroes on power points (15 per power level, plus points earned in play): abilities, defenses, skills (with Close/Ranged Combat and Expertise specialties), advantages, powers built from the 40 effects with any extras and flaws, and complications. Costs are worked out as you go (per-rank and flat modifiers, 1 point per 2+ ranks when cheap, Removable per 5 points), and the power level limits are checked: attack + effect, Dodge/Parry + Toughness, Fortitude + Will, skills ≤ PL + 10. A printable sheet lists everything, with each attack's bonus and DC.
- **Villains:** 24 ready-made foes from the M&M 3e SRD (thugs, police, turrets, robots, zombies and named villains from PL 2 to 11) with stat blocks, filters and + Add to encounter; they run in the fight tracker like generated ones.
- **Rewards:** roll what a beaten villain leaves behind (two gadgets written up at the heroes' power level, a lead, evidence) by style: tech, mystic, alien, criminal or government; plus the power point and hero point guidelines.
- **Rules:** a searchable book of summaries: core rules, abilities and defenses, skills, all advantages, every power effect with its action, range, duration and cost, every extra and flaw, combat and conditions. Add your own copy of the Hero's Handbook (PDF) to read it alongside.

Names, costs and stats come from the game's Open Game Content as published at [d20herosrd.com](https://www.d20herosrd.com); the descriptions are short summaries in our own words (`data/mm.js`).
Mutants & Masterminds is a trademark of Green Ronin Publishing. This is an unofficial fan tool, not affiliated with or endorsed by Green Ronin.

## Shadowdark

Pick **Shadowdark** at the top. The app has **no Shadowdark rules text**: the Shadowdark RPG Third-Party License doesn't let apps reprint classes, talents, tables or the like, so they come from your own book or from Shadowdarklings.

- **Make characters on [Shadowdarklings.net](https://shadowdarklings.net)** (free account), export them as JSON, then **Characters → ⇩ Import from Shadowdarklings** (or Import on the D&D Characters page, which sends it here). Stats, ancestry, class, title, level, XP, alignment, background, deity, languages, hit points, AC, the talents with what each does, spells, gear with slots, treasure and coins come across; weapons become attacks (add their damage from your book).
- **Or fill in the sheet yourself**: a 🎲 button rolls 3d6 for each stat in order; modifiers, gear slots used (and the total: STR or 10, the higher, unless you set it), attack and spellcasting bonuses are worked out for you.
- **Session**: hit points, luck tokens, your own **light timer** (a real hour, pause, ±10 min, it buzzes when it goes out), stat checks and attacks with the dice, spells with their DC (10 + tier), *lost it* and back on a rest, conditions, and level up (type the hit points you rolled and the new talent).
- **Torches from your gear**: lighting a torch takes one out of your gear (its slots shrink with it) and warns you at your last one; a lantern or a light spell lights without using one.
- **Dying countdown**: at 0 HP the Dying box opens: type the rounds your book gives you, tap **Next turn** each turn, roll the d20, then **Stabilized** or **Back up (1 HP)**. Healing ends it.
- **Focus spells**: tap **Focus** on a spell; a box reminds you to roll each turn (with the spell's DC), asks if your focus holds when you're hurt, and drops it at 0 HP.
- **Re-import**: importing a character with the same name again offers to **update** it (level, stats, talents, spells, gear) while keeping your hit points, luck, notes, lost spells and the damage you typed.
- **Crawling rounds (GM page)**: a round counter with a reminder to check for a random encounter every few rounds, with the die you choose (both as your book or table plays it).
- **At the GM's table**: everything the table does for the other games (damage, healing, conditions, a **luck token**, rest, XP and level up, roll requests for stat checks, messages, whispers, notes, the player's sheet for the GM), plus **the party's light**: the GM lights it on the Table tab and it counts down on every phone.
- **Useful tools** (Shadowdark home, and the GM page): links to Shadowdarklings, the free Quickstart, the free [SoloDark](https://www.thearcanelibrary.com/collections/shadowdark-rpg/products/solodark-solo-rules-for-shadowdark-rpg-pdf) solo rules, and [Shadowdark Tools](https://www.shadowdarktools.com/) (monsters, and generators for NPCs, rival crawlers, known spells, shops, taverns and magic items). They open in a new tab; nothing is copied from them.
- **Rules**: add the free [Shadowdark Quickstart](https://www.thearcanelibrary.com/products/shadowdark-rpg-quickstart-set-pdf) or your rulebook PDF in **Books**; it stays on your device and can be searched while you play.

Character Forge is an independent product published under the Shadowdark RPG Third-Party License and is not affiliated with The Arcane Library, LLC. Shadowdark RPG © 2023 The Arcane Library, LLC.

## Limits

- Feat and multiclass prerequisites are shown but not enforced.
- Rules text is paraphrased, not the books' wording. Spells link to the wiki for the full text.
- Homebrew subclasses and the UA spell *Icingdeath's Frost* only have the short text.
- The figure has one front-facing pose. Items use a generic shape per kind (all cloaks look alike); items that don't match a kind are not drawn.
- Archived / superseded Unearthed Arcana from the wiki is not included.
- Spell grants from lineages and feats are described in their text, not added to the spell picker.

## How the code is organized

Plain JavaScript files loaded by `index.html` in order, no build step. Each file starts with a comment saying what it does.

**Big pages in parts.** The same is done for `dm.js` (`dm-table.js`, `dm-play.js`, `dm-actions.js`), `sd.js` (`sd-spells.js`, `sd-sheet.js`, `sd-actions.js`) and `books.js` (`books-read.js`, `books-actions.js`). A game's screens are one function (`root.PF2UI = function (api) {…}`) whose helpers share names. When that grew past a few thousand lines it was cut into part files: each part registers `root.PF2UIParts.build = function (K) {…}`, starts by reading the shared names it uses (`var esc = K.esc, cur = K.cur…`), and puts its own functions on `K` at the end; the main file builds `K` and runs the parts in order. Inside a part, a function from another part is written `K.name(…)`.

Pathfinder, M&M and Shadowdark (and the long D&D feature and spell texts) are not in `index.html`: `js/app/main.js` loads them the first time you switch to that game (`LAZY`, `needGame`), so a D&D player's phone reads about 0.5 MB less code. They are still in the offline copy (`sw.js`).

**The D&D app** (`js/app/`, loaded in this order). These files share one scope: what one declares at the top (`store`, `ui`, `ch` the open character, `d` its computed sheet, `render`, `esc`, `btn`…) the others can use.

    core.js           shared state, saving, undo, small helpers
    widgets.js        lists of options to pick from
    builder.js        building steps: lineage, class, abilities, background
    spells.js         Spells step and My spells
    session.js        Session page: uses and rests, the DM's table, concentration, conditions, Wild Shape
    equipment.js      Equipment step
    items.js          magic item texts, the Magic items section, Items step
    characters.js     pictures, the character list, moving to another device, imports
    sheet.js          Appearance, Details, Notes and Sheet steps
    frame.js          drawing the page: top bar, sections, home, theme, phone back button
    helper-bridge.js  what the AI helper sees and may change
    actions.js        every button: data-act="name" in the page runs actions.name
    events.js         taps, typing and changes, routed to the right section; installing the app
    main.js           start-up: connects the sections below, loads and draws

How a tap works: a button has `data-act="name"`, the click goes to `actions.name`, the state changes, and `render()` redraws the page from the state.

**Sections**, each a self-contained file that `main.js` connects (they receive `esc`, `btn`, `ui`, `store`… and return their page and actions):

    rules.js          D&D rules engine: turns picks into a sheet (no page code; also runs in Node for tests);
                      rules-derive.js holds the main derivation, rules-play.js trackers and rests
    monsters.js, encounter.js, treasure.js, generators.js, books.js, audio.js, dm.js (DM/GM page)
    pf2.js, pf2-ui.js, pf2-enc.js, pf2-import.js        Pathfinder 2e and Starfinder 2e (PF2UI.PF2 / PF2UI.SF2): rules, pages, encounters/treasure, import
    pf2-ui-build.js, -sheet.js, -gear.js, -rules.js, -actions.js   the parts of pf2-ui.js (see below)
    pf2-enc-party.js, -run.js, -monsters.js, -loot.js, -actions.js   the parts of pf2-enc.js (DM tools)
    mm.js, mm-enc.js, mm-foes.js                        Mutants & Masterminds 3e
    mm-ui-build.js, -sheet.js, -actions.js, -helper.js   the parts of mm.js's hero pages
    mm-enc-build.js, -party.js, -run.js, -pages.js, -actions.js   the parts of mm-enc.js (GM tools)
    sd.js, torch.js                                     Shadowdark (sheet, Shadowdarklings import) and the light timer
    table.js          the table between the DM's device and the players' phones (PeerJS)
    table-ui.js       a Pathfinder or M&M character at the table; table-share.js sends treasure to phones
    transfer.js, import-5e.js, import-companion.js, import-ddb.js, item-import.js, sqlite-read.js   moving and importing
    avatar.js, dice3d.js, icons.js, sounds.js, ai.js, boot.js       figures, dice, icons, sounds, AI helper, start-up checks

**Everything else**

    index.html        the page and script load order
    css/style.css     styles (light, dark, print)
    data/*.js         game data, plain scripts that fill window.DND (and PF2DATA, MM)
    js/vendor/        third-party libraries (PeerJS, QR codes)
    manifest.webmanifest, sw.js, icons/   installable app and offline copy (bump VERSION in sw.js when files change)
    server.js         optional local server (`node server.js`)
    test/             `npm test` (rules, no browser) and `npm run test:app` (the app in a real browser: every game,
                      level up, Books, Backup with Google faked, Shadowdark, the GM's table with a phone; run
                      `npm install` once for Playwright and a local PeerJS server)

Code style: [Prettier](https://prettier.io) with `.prettierrc.json` (run `npx prettier --write .`).

- Instead of chaining `.filter(…).map(…)`, use one `.reduce(…)` that pushes what it keeps:

      var names = list.reduce(function (out, x) {
        if (x.ready) out.push(x.name);
        return out;
      }, []);

To add content, append an entry to the matching file in `data/` following its neighbours.

## Attribution

- Shadowdark: Character Forge is an independent product published under the Shadowdark RPG Third-Party License and is not affiliated with The Arcane Library, LLC. Shadowdark RPG © 2023 The Arcane Library, LLC. No Shadowdark rules text is included.

- The Books section includes material taken from the System Reference Document 5.1 ("SRD 5.1") by Wizards of the Coast LLC, available at https://dnd.wizards.com/resources/systems-reference-document, licensed under the Creative Commons Attribution 4.0 International License (https://creativecommons.org/licenses/by/4.0/legalcode). Markdown text from OldManUmby's SRD v5.1 reForged (https://github.com/OldManUmby/DND.SRD.Wiki).
- PDF viewing uses Mozilla's pdf.js (Apache License 2.0), in `js/vendor/pdfjs/` with its license.
- Monster sounds (`sounds/`) are from "80 CC0 Creature SFX" and "80 CC0 Creature SFX #2" by rubberduck on OpenGameArt.org (https://opengameart.org/content/80-cc0-creature-sfx, https://opengameart.org/content/80-cc0-creature-sfx-2), CC0 public domain, converted to MP3. Each monster gets a sound that fits its kind (`js/sounds.js`); tap the speaker beside its name in Monsters or in a running encounter.

Monster stat blocks: this work includes material taken from the System Reference Document 5.1 ("SRD 5.1") by Wizards of the Coast LLC, available at https://dnd.wizards.com/resources/systems-reference-document,
licensed under the Creative Commons Attribution 4.0 International License (https://creativecommons.org/licenses/by/4.0/). Converted from the 5e-database project (MIT license).
The list of monsters from other books (names and basic facts only) comes from AideDD's monster list: https://www.aidedd.org/dnd-filters/monsters.php


Game data is summarised from [dnd5e.wikidot.com](https://dnd5e.wikidot.com/), whose content is licensed
[CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/); the files in `data/` are shared under the same licence.
Dungeons & Dragons is a trademark of Wizards of the Coast. This is an unofficial fan tool; if you make it public, keep this notice.

## At the table (new)

- **Session page (D&D):** concentration (pick the spell; damage fills in the Constitution save DC and the app rolls it, War Caster included), conditions with what they do and exhaustion levels (speed updates), spend hit dice on a short rest with one tap, Wild Shape (the beasts a druid can turn into at its level, Circle of the Moon included, with the form's hit points and stat block; damage past 0 carries over).
- **Pets page (D&D):** its own tab for familiars, a ranger’s beast, mounts and summons (any creature, Find Familiar shortcuts, hit points and stat block) and pets of your own (name, what it is, hit points if any), each with notes.
- **Sheet shortcuts:** a row at the top of the Sheet (Abilities, Skills, Spellcasting, each class’s features, Feats, Equipment, Story…): tap one and the page goes there. On a phone the row stays at the top while you scroll.
- **Sheet:** Print spell cards (playing-card size, 9 per page).
- **Treasures:** share it out: coins split evenly between the ticked characters (the rest stays in the pot), items handed to whoever you pick.
- **Generators:** NPCs (name, job, a physical description fitting the lineage: age, height, build, skin or scales, hair, eyes, a lineage feature like horns or tusks, clothes fitting the job, and one detail that stands out; manner, wants, secret), taverns (menu, prices, rumors, owner) and shops (stock with prices, owner, quirk); keep the ones you like. Random encounters are on the Encounters page.
- **To another device:** Characters → 📲 To another device makes a link (and a QR code when it is small enough) with your D&D, PF2 and M&M characters; opening it on the other device adds them or updates the ones sent before. Or share a file, pictures included.
- **PF2 spells:** quick filters (1, 2, 3 actions, reaction, free, sustained, longer). **M&M:** a Session tab with hero points, the damage track with Toughness checks, and conditions.

## Players' phones at the table

Nothing to install: it works from the normal app, on any network (same room or online).

- **DM:** the **DM** page (home → DM) gathers the DM tools (Party, Encounters, Monsters, Treasures, Generators) and the table. **📱 Open the table** there or on Encounters shows a 4-digit code and a QR code. **Run it** asks the players for initiative; their rolls land in the initiative order (matched by name, or taking a "Player 1" slot). **Next turn** is shown on their phones. Keep the Encounters page open during the fight (a reload reopens the same table).
- **Players:** scan the QR code, or open the character → Session → type the code → **Join**. Then **🎲 Roll** for initiative, or type the total rolled with real dice and **Send**. The phone shows the round and whose turn it is, and buzzes on your turn.
- **Treasure:** on Treasures, players at the table show up with 📱 in **Share it out**: their share of the coins and the items you hand them go straight to their phone, where they tap **Add to (character)**.
- **Roll for it:** when several players want the same item, tap **🎲 Roll for it** next to it. Players tap **I want it** on their phone (or the DM ticks who wants it), then **Roll!**: everyone gets a d20, ties roll again, and the item goes to the winner. The result shows on every phone.
- **On the DM page** (tabs: Table, Messages and notes, Rolls, Story): each player's HP, AC, conditions and concentration, updated from their phone.
  - **On their characters:** pick players, then **Damage** or **Heal** (M&M: a hit with a damage rank, or recover), add or remove a **condition**, give **inspiration** (a hero point in Pathfinder and M&M), call a **short or long rest** (players tap Take it), give **XP** (M&M: power points) or a **milestone level-up**. It lands on the phone at once: hit points go down, a concentration check shows up, and when the XP reach the next level the phone offers **Level up now**.
  - **Ask for a roll**: a save, skill or ability check with an optional DC (it can be hidden); players roll on their phone or type their total, and the DM sees each result with ✓ or ✗.
  - **Rolls:** what the players roll with the app's dice shows up in **Table rolls** (each player chooses: everyone sees it, only the DM, or not shared). **Secret roll:** roll a skill, save or passive Perception for chosen players with the bonuses their phones sent; only the DM sees it.
  - **Messages** to one player, a few, or everyone, and players write back. **Shared notes:** the DM and the players share notes with some or all of the table; whoever receives one can save it to their own notes. **Handouts:** a picture and/or text for the chosen phones. **📱 Show the players** on a monster, a magic item or a villain sends its name and description (never the numbers).
  - **Story:** your **people and quests**, each with what the players know, your private notes and a portrait; tap **Hidden** to reveal one on the phones (private notes never leave the DM's device). The **session log** keeps what happened (joins, fights, loot, roll-offs, damage, XP); **Start from the log** drafts the **recap**, and **Send to everyone's notes** puts it in every character's notes.
  - **Music:** when the DM plays a mood on Audio, players can tap **Play it here** to follow it on their phone.
  - During a fight every phone shows the **initiative order** (who is acting, and "You're up next", with a buzz). A **quick reference** (DCs, cover, light, travel, falling, death saves).
- **Pathfinder 2e and M&M 3e:** the same **GM** page (home → GM) with that game's tools (Party, Encounters, Monsters or Villains, Treasures or Rewards), roll requests in that game's terms (PF2 saves, Perception, skills, flat checks; M&M resistance checks, skills, abilities) and its own quick reference. **Ask for initiative** is on the GM page. Players join from their character's **Session** tab (new for Pathfinder: hit points, hero points, dying and conditions, plus AC, saves and Perception), and the GM sees their HP (Pathfinder) or Toughness and damage condition (M&M). **Run it** on their Encounters pages asks the phones for initiative, puts the rolls in the order and shows each turn on the phones. On **Treasures** (Pathfinder) and **Rewards** (M&M), **📱 Send to the players** gives an item to one player, lets the dice pick between those who tap **I want it**, or splits the gold evenly; on the phone, **Add to (character)** puts items in the Pathfinder gear and coins in the purse, or writes M&M finds into the hero's notes.
- **Players' sheets on the DM's device:** each phone sends its character to the DM when it connects to the table (and again when it changes). The DM finds them on **Party** (all three games) under **📱 Players' sheets**: **Open** shows the whole sheet, any time, even with no session going. They are read-only copies, replaced at each connection; private notes stay on the player's phone.
- **🤫 Secrets for one player** (on Party and on the GM page): pick a player, then a ready-made hint ("You feel like you're being watched", "You sense something is hidden nearby", "Your instincts tell you this person is lying", "You recognise this place… but from where?"…) or write your own. Only that player gets it, hidden on their phone until they tap it.
- **Note style:** each character picks a colour and a font (Handwriting, Typewriter, Old scroll, Book…) in Details (D&D), Notes (Pathfinder) or Basics (M&M). Their notes use it, and so do the notes and messages they share at the table.
- How: the phones talk directly to the DM's device (WebRTC, encrypted). The free PeerJS service (peerjs.com) only helps them find each other. Each phone only receives what is meant for it.

Everywhere a roll is made for you (concentration saves, hit dice, initiative), you can also type what you rolled with your own dice.

## Security

- [privacy.html](privacy.html) is the privacy page (Google asks for one to publish the sign-in for the Drive backup).

- Saving: everything is saved in the browser twice, in localStorage (quick to open) and IndexedDB (much larger), so pictures and many characters never fill it up; if a save ever fails, a bar says so and points to Backup.
- No accounts and no tracking: characters (and, if you turn it on, their backup in your own Google Drive, reached only with the `drive.file` permission), books, imported texts and AI keys stay in your browser (localStorage / IndexedDB). Keys are never in this repository; a server key lives only in the server's environment variables.
- The page has a Content Security Policy: scripts run only from the app itself (and Spotify's player), so text inside an imported file can't run code. Imported pictures must be real image data.
- `server.js` serves only the app's own files (no hidden files like `.git`, not the server, tests or tools), sends safe headers (no framing, no MIME sniffing, no referrer), checks the AI access code in constant time, and limits the AI and D&D Beyond routes to a few requests a minute per address.
