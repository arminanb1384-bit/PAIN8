# GAME_SPEC.md — Single Source of Truth

## 1. Core Identity
- **Title:** **YOU'RE NOT ALONE**
- **Genre & Form Factor:** 9:16 mobile-portrait 2.5D survival horror / room-defense / extraction game.
- **Tech Stack:** React 19, TypeScript, HTML5 Canvas 2D, procedural WebAudio (`src/game/audio.ts`), zero external art assets.

## 2. Non-Negotiable Architecture & Rules
- **Role Lock:** 100% **Survivor-only** playable role (1 Human + 3 AI Survivor Bots); the Monster is 100% AI-controlled.
- **Layer Separation:** Keep deterministic simulation (`src/game/engine.ts`, `nav.ts`, `bots.ts`, `aiDirector.ts`, `blackMarket.ts`, `src/monster/*`) strictly decoupled from Canvas rendering (`renderer.ts`, `rendererWorld.ts`, `rendererVfx.ts`) and React UI (`src/components/*`).
- **Match Structure (4:00 / 240s):** `15s` Prep + `3 Nights` (`55s` each) + `2 Days` (`30s` each) = `240s` total; base Survivor Max HP = `100`.
- **Account-Level Progression Milestones (Lv.1–30):**
  - **Lv.1–2:** Mansion + Common cards/gear; Base Hunter boss (`460 HP | 20 dmg`).
  - **Lv.3:** North Forest Gate (`Whispering Canopy`) + Warding Shrine unlock.
  - **Lv.5:** Cursed Emeralds, Southern Hell Zone, `blood_lycan`, Brute 20% Emerald drop, & In-Match Black Market (`$60` unlock each run).
  - **Lv.7:** West Forest Gate (`Bramble Hollow`) + Emerald Stalker (`165 HP`, sight-only, guaranteed `1E + $25`, `40s` respawn).
  - **Lv.10:** East Forest Gate (`Sunken Glade`), Night 3 Raid, & Rare Cursed Contracts unlock; hidden turret DR capped at `5%` (Lv.10–19).
  - **Lv.15:** Zone 2 Deep Forest (4 random monsters) unlocks.
  - **Lv.20:** `blood_weaver` & Epic Cursed Contracts unlock; hidden turret DR capped at `10%` (Lv.20–30).
  - **Lv.25:** Turret Evolution Lv.5 (`Shock` 46 DPS vs `Executioner` 58 DPS / 82 DPS <50% Boss HP) + Legendary start unlock.
  - **Lv.30:** `doppelganger` + East Mini-Boss unlock (`1600 HP | 75 dmg` base).
- **Economy & Upgrades:** Beds, Printers, Turrets, & Auto-Repair Drones (max 1 per room) upgrade with Cash up to Lv.3 and require Emeralds for Lv.4–5; Doors upgrade with Cash up to Lv.3 and require Emeralds for Lv.4–6; Shared Weapon Track (Lv.1–4) requires Emeralds for Lv.3–4.
- **Boss Behavior Rules (Queued for Phase 2):** `roar` temporarily disabled; below `30%` HP = Last Stand (does not flee); below `8%` HP = Crippled Crawl (`~35%` speed + blood trail); in-match boss level multipliers capped at Lv.4 (`1.0x -> 2.75x HP`, `1.0x -> 2.45x Door`).
- **Weapons & Black Market (Queued for Phase 3):** 5 weapons (`Shotgun`, `Rifle`, `Barbed Whip`, `Devil's Roulette`, cash-burning `Flamethrower`) with `2` simultaneous weapon slots; `6` Black Market items with `2` pocket slots.
- **Contracts & Meta Economy:** 11 Build-Defining Cursed Contracts (`4` Rare, `4` Epic with reduced draft weight on Mercenary Guns, `3` Legendary including Phoenix Pact at `-35%` max HP) and 4-Currency Meta Economy + 15 Daily Missions.
- **Visibility & Controls:**
  - Permanent atmospheric darkness + personal vision halo + glowing enemy eyes (crimson Monster, amber/yellow Zombies).
  - Minimap hidden by default (dev `MAP` toggle only).
  - Right-hand steering / left-hand combat (`DODGE`, `AUTO/MANUAL`, `FIRE`).
  - Explicit Bed Lock while sleeping + smooth camera peek + explicit `WAKE UP` button.
- **AI Balance Laws:**
  - Two-Brain AI Director (`aiDirector.ts` + `bots.ts`) targets 60–70% real door-siege & chase pressure on the Human Player (never 0% ignoring, never 100% door-camping).
  - AI bots obey a non-lethal boss damage floor (can repel at fortified doors, never solo-kill the Monster off-screen).
  - Monster must kill lagging bots and grow steadily without runaway HP inflation.

## 3. Current Map of Key Files
### `src/game/`
- `config.ts`: Core tuning constants, building/door/gun tables, skill cooldowns, Monster/Zombie scaling curves.
- `types.ts`: Shared simulation, HUD snapshot, command bus, and world entity interfaces.
- `worldGeometry.ts`: Mansion footprint, 3-sided Forest wings (`north`, `west`, `east`), gate coordinates, depth/zone helpers.
- `nav.ts`: 18×32 Mansion tile map, Forest/Hell gate gating, A* pathfinding, circle-vs-tile/tree collision, LOS raycasting.
- `engine.ts`: Core `GameEngine` loop, phase state machine (`PREP`/`NIGHT`/`DAY`), Black Market hooks, thin Woods/Combat/RoomDefense/HUD delegators.
- `roomDefenseSystem.ts`: Extracted room setup (`createRooms`), room claiming, passive/printer/Overclock income rate, doorway kill-zone/LOS checks, and room-defense simulation (`updateRooms`: door regen/brace/SOS, printers, drones, frost coils, turrets).
- `hudViewModel.ts`: Extracted read-only HUD snapshot and contextual drawer view-model builders (`getHudSnapshot`, `getDrawerViewModel`).
- `woodsSystem.ts`: Extracted Cursed Forest trees, Warding Shrines, breakable Wooden/Silver Crates, geometric pickups, and Stalker/Brute & Raid Zombie simulation.
- `zone2System.ts`: Dedicated Zone 2 Deep Forest simulation (Account Lv.15+), strict Zone 2 border enforcement, 100% randomized spawning of Hollow Lancer, Lantern Wraith, Iron Butcher, and Mire Spitter (+1 with Abyssal Poacher), plus the Lv.30 East Forest Mini-Boss (2,000 HP, Blood Key drop).
- `combatSystem.ts`: Extracted firearm/shotgun/rifle firing, survivor & monster damage intake, HP threshold spoils, dodge i-frames & Perfect Dodge, Monster melee & Perfect Brace parry, and projectile collision simulation.
- `aiDirector.ts`: Brain 1 director — region tracking, Sawtooth Menace pacing, 60–70% Player pressure regulation, DDA.
- `bots.ts`: Brain 2 `BotController` — AI Survivor FSM + AI Monster directional vision/sound hunting, door sieges, retreats.
- `blackMarket.ts`: Black Market repair/trading, Blood Bait, Power Cut, Mimic Crates, structure mutations, Cursed Emeralds.
- `cursedContracts.ts` & `metaProgression.ts`: Match-start Cursed Contracts and account progression / gear / perks.
- `renderer.ts`, `rendererWorld.ts`, & `rendererVfx.ts`: Canvas 2D entity/lighting/darkness/minimap rendering (pre-baked radial light-mask stamps), cached offscreen static world terrain/walls/gates layer, and VFX helpers.
- `runtime.ts`, `audio.ts`, `assets.ts`, `uiAssets.ts`: Frame driver, WebAudio synth, procedural palette/icon helpers.
- `*.test.ts`: Headless suites (`progressionGates`, `tacticalLoops`, `aiDirector`, `bots`, `balanceSim`, `zombies`, `overhaul`, `monsterOverhaul`, `engine`).

### `src/monster/`
- `hellZone.ts`: Bottom Hell Zone sanctuary, lava hazards, Hell Demons, Blood Crystals, capped AI healing & cooldowns.
- `monsterRaces.ts` & `monsterRaceEngine.ts`: Bloodline definitions (`blood_lycan`, `blood_weaver`, `doppelganger`) & ability runtime.
- `monsterSkills.ts`, `monsterSkillEngine.ts`, `monsterProgression.ts`: Draftable Monster skills, active skill execution, XP tiers.
- `MonsterMatchHUD.tsx`, `MonsterMenuTheme.tsx`: Monster presentation metadata and theming utilities.

### `src/components/`
- `GameHud.tsx`: Top HUD bar, player HP bar, notification stack, wake-up button, and bottom quick-action dock.
- `BottomContextDrawer.tsx`: Memoized contextual room/slot/bed/door/Black-Market drawer panel (`React.memo`).
- `CombatControlsCluster.tsx`: Memoized lower-left combat cluster (`React.memo`: Auto/Manual toggle, Dodge dash, Manual Fire).
- `HudSettingsModal.tsx`: Title-menu HUD button size customizer modal with live 1:1 full-width thumb preview.
- `MatchLogsModal.tsx`: Playtest match log viewer with selective delete, clear confirmation, and 1-click copyable balance report.

### `src/services/`
- `uiSettings.ts`: Dedicated `localStorage` (`yna_ui_settings_v1`) persistence and `--hud-btn-scale` CSS custom property manager.
- `matchLogger.ts`: Isolated `localStorage` (`yna_match_logs_v1`, max 50 runs) match telemetry recorder and AI-friendly report formatter.

## 4. Mandatory Agent Hygiene Rule
Before editing any feature, **read `GAME_SPEC.md` and `learnings.md`**. Whenever a non-trivial bug is diagnosed and fixed, **append a concise 2-line root-cause entry to `learnings.md`** so future chats never repeat the mistake.
