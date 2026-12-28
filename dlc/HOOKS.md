# Beyond the Line — authoring guide (hooks, saves, content packs)

This is the living guide. If it ever disagrees with the code, the code (`src/*.js`) is the truth — please fix this file.

## 1. How the game is built
`python3 build.py` joins the core scripts in `src/` (fixed list) into `index.html`, then appends every content pack found in `dlc/<id>/`, then calls `DLC.boot()`. No bundler, no server. `./deploy.sh` publishes the page and copies `dlc/` beside it so packs can be inspected.

## 2. The event bus — `HOOKS` (ui.js)
`HOOKS.on(event, fn)` to listen, `HOOKS.emit(event, data)` to announce. Each listener runs inside `try/catch`, so a broken listener never stops the others. Do not make a second bus.

| Event | Payload | When |
|---|---|---|
| `portEnter` | port id, e.g. `'nassau'` | the ship anchors in a port |
| `prizeTaken` | `{ npc, coins, goods }` | a prize is taken (battle.js `takePrize`) |
| `trade` | `{ port, good, q }` | goods bought or sold |
| `crewChange` | number of hands signed on | hiring, recruits |
| `pardon` | `G` | the player asks for the King's pardon |
| `captured` | how it happened (text) | the player is taken — career over |
| `ending` | ending key (see `ENDINGS`) | a career ending is shown |
| `articleVote` | `{ k, ok, pass }` | the crew votes on an article |
| `baseBuild` | building type | a Nassau camp building is put up |
| `stageStub` | stage key | an old placeholder screen opens |
| `dlcReady` | list of loaded pack ids | once, after packs have started |

A new event must be added to the core code **and** to this table.

## 3. Saves
- Autosaves rotate in `btl.save.auto…` (save2.js); manual slots are `btl.save.1|2|3`. The save is the whole `G` object.
- Settings live in `localStorage['btl.set.v1']` (`SET`, core.js). `SET.dlcOff` remembers packs the player switched off.
- **Every new field needs a default on load.** Old saves do not have it. Core code defaults in `loadFrom` wrappers; packs use `D.defaults(() => ({ field: value }))`.
- `G.dlc` records the packs active in this career (`[{id, v}]`). `G.dlcData[packId]` holds each pack's own fields — it is kept even when the pack is off, so turning it back on restores it.
- A finished career (`G.over`) is never overwritten.

## 4. Content packs
### Folder
```
dlc/my-pack/
  manifest.json   who the pack is and what it needs
  module.js       its content (runs with a helper called D)
  lines.js        optional, extra lines joined in before module.js
  img/            optional pictures
```
Copy `dlc/sample-packet/`, rename the folder and the `id`, and rebuild.

### manifest.json
| Field | Meaning |
|---|---|
| `id` | short unique slug, e.g. `sample-packet` |
| `name` | short display name |
| `version` | the pack's own version, e.g. `1.0.0` |
| `requiredBaseVersion` | lowest game version it works with (compared with `GAME_VER` in src/dlc.js) |
| `dependencies` | `{ "other-pack": "1.0.0" }` — other packs it needs, with a minimum version |
| `description` | one or two lines |
| `author` | who made it |
| `provides` | any of `missions, ports, dialogue, crew, encyclopedia, events, items, combat` |
| optional `loadAfter` | packs to start before this one, without needing them |
| optional `dateStart` / `dateEnd` | `[year, month, day]` — the pack's hooks and voyages only act inside these dates |
| optional `labelInvented` | `true` if the pack is openly fictional; its Encyclopedia entries and events say so |
| optional `override` | list of core keys the pack may replace (each replacement is logged) |

### What the game checks
The manifest is checked before any pack code runs. A pack is **not loaded** — with a plain message in *Captain's desk → Content packs* — if a field is missing, the game is too old, a dependency is missing, off or too old, or the load order goes in a circle. Pack start-up runs inside `try/catch`. The base game, New voyage and Continue always still work. Packs only ever come from the game's own `dlc/` folder.

### The helper `D`
| Call | Does |
|---|---|
| `D.on(event, fn)` | listen on `HOOKS` (only inside the pack's dates) |
| `D.defaults(() => ({...}))` | default save fields, filled on new career and on load |
| `D.data()` | this pack's save object, `G.dlcData[id]` |
| `D.voyage(() => goal)` | offer a short voyage in the notebook (`{k:'visit', port, t, why, r}` finishes itself on arrival; `k:'sell'` with `port` and `g` finishes on sale) |
| `D.chatter([{ role, t, from, to }])` | crew lines; `role` is `qm, bosun, gunner, surgeon, carpenter, pilot` |
| `D.enc(category, title, html)` | an Encyclopedia entry (categories: `Guns & Shot`, `Law & Politics`, `Life at Sea`, `Sailing`) |
| `D.event({ key, day, until, kick, title, html })` | a one-time dated card |
| `D.merge(table, key, value)` | add to a core table without replacing it |
| `D.card({...})` | add a card to the card-battle mode (section 5) |

`D.merge` tables: `PORTS, NATS, GOODS, SHIPS, ROOMS, NPC_KINDS, CAPTAINS, CARDS, ENEMY_DECKS, POWERS, WRH, CONVOYS, LOOT`. Adding an existing key throws (the pack is refused) unless the manifest's `override` names it.

### Examples for kinds the sample does not use
```js
// a port (copy the shape of an entry in PORTS, data.js)
D.merge('PORTS', 'eleuthera', { n: 'Eleuthera', nat: 'B', lo: -76.2, la: 25.2, sell: ['hides'], buy: ['rum'], d: 'A thin island of farmers and wreckers.' });
// a tavern recruit or crew backstory: listen for port entry and offer them
D.on('portEnter', id => { if (id === 'nassau' && !D.data().met) { D.data().met = 1; toast('A sailmaker asks for a berth.'); } });
// an item (copy the shape of an entry in LOOT, loot.js)
D.merge('LOOT', 'brassTelescope', { n: 'Brass telescope', rar: 'r', set: 'nav', d: 'A good glass from London.' });
// a What Really Happened card
D.merge('WRH', 'myPackCard', { t: 'The real story', y: '1718', x: 'Plain, sourced text…' });
```

## 5. Card battles (Weather Gage — cards)
Card battles reuse the classic numbers: `fireCalc`, `applyDmg`, `strikeCheck`, `endBattle`, `takePrize`, and `prizeTaken` still fires. A pack card must resolve through those functions — never a hidden second maths. Switch modes in *Settings → Sea fights* (between fights only). The tutorial's first fight stays classic.

A pack card (see `src/cardbattle.js`):
```js
D.card({ id: 'packWarp', n: 'Kedge off', ico: '⚓', c: 1,
  d: 'Row an anchor out in the boat and haul the ship round on its cable — a real way to turn in a calm.',
  need: () => true,                       // is it in this ship's deck?
  legal: () => B.me.plan.helm !== 0 ? 'You have already given a helm order.' : null,
  play: P => { P.helm = 1; } });          // only ever set the classic plan: helm, sail, shot, act
```
A card's `play` may only set `P.helm` (−1, 0, 1), `P.sail` ('battle' or 'full'), `P.shot` (a key of `SHOT`) or `P.act` ('repair'), or call `toBoarding(false)`. Surgeon cards and once-a-battle Legendary cards are not in the mode yet, because the classic fight has no matching rule to resolve them.

## 6. The rules every pack keeps
- **History:** real people, ships and events appear only on their real dates. Say plainly when something is a composite or invented. Myths are labelled myths.
- **Comfort:** no music, ever. Touch or mouse only — nothing needs a keyboard. Text about 14–15px. One step at a time.
- **Fit:** check 390×664, 360×640, 844×390 and iPad. No essential button off-screen.
- **Beauty:** use the ornate pieces (`orn(kicker, title)`, `.ornC`, `.parchC`) and the text styles: **bold** for the key word, *italics* for speech and ship names, dotted underline (`.term`) for tappable terms, gold underline (`.now`) for the one step to do now, gold for money (`.money`), sea-green for gains (`.gain`), red only for danger (`.loss`).
- **Menu:** new buttons go inside the Learning library or Captain's desk groups (`GRP.lib.add`, `GRP.desk.add`), never on the flat menu.

## The Broadside (news.js) — adding your own news
The period newspaper records deeds in `G.news.deeds` and rebuilds each edition from a stored seed, so back issues never change.
- `BROADSIDE.note(type, data)` — record a deed now (e.g. `BROADSIDE.note('grace', { choice: 'take' })`). Built-in types: `prize`, `sunk`, `beaten`, `fled`, `escaped`, `port`, `pardon`, `captured`, `grace`, `prisoner`, `wanted`, `strongbox`, `surgery`, `carving`, `brandy`, and `note` (`{ head, text, dl, w }` printed as given).
- `BROADSIDE.addStory(type, fn)` — `fn(deed, ctx)` returns `{ dl, head, text, w, cut, cap }` (`w` = weight for the lead story; `cut` = `battle|sail|gallows|brandy`).
- `BROADSIDE.addGen(fn)` — `fn(ctx)` returns extra items; give an item `kind: 'ad'` to print it among the advertisements.
- It already listens for these HOOKS events if a system emits them: `actOfGrace` / `graceChoice` (`{ choice }`), `prisoner` / `prisonerFate` (`{ n, fate }`), `wanted` (`{ bounty }`), `strongbox` (`{ ok, what }`), `surgery` (`{ saved, lost }`), `carving` (`{ n }`).
- Brandy's discoveries (brandyfind.js) note `brandy` deeds; `BRANDY_FIND.find('port'|'beach'|'hold')` makes one happen.
