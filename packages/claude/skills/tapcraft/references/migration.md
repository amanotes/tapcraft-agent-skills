# Migrate a kit 1.x game to 2.0.0

A game is on kit 1 when `package.json` has `com.amanotes.tapcraft-kit` 1.x, code imports `./hub/platform`, or the project has `tools/tapcraft/`. Kit 2.0.0 replaces AmaGDK with the `Tapcraft` SDK and speaks protocol 2. Tell the user before changing the dependency, then migrate before any other change.

`./hub/platform` stays as a deprecated shim over `Tapcraft` until kit 3.0: kit 1 code compiles unchanged, so migration is safe in steps. New code never uses it.

## Steps

1. `npm i -D com.amanotes.tapcraft-kit@2.0.0`, then `npx tapcraft init`. `init` refreshes `assets/scripts/hub/*.ts` and `vendor/tapcraft-sdk.*`, removes `vendor/amagdk.*` and `tools/tapcraft/`, and replaces `build-templates/native/application.ejs`. Game files and `game.json` stay. Commit the result with its `.meta` files.
2. Replace every `platform.*` call with `Tapcraft.*` (table below) and import from `./hub/tapcraft`. `npx tapcraft check` warns about each file still importing `./hub/platform`.
3. `npx tapcraft build ios && npx tapcraft check && npx tapcraft pack all`. Every pack zip now carries `tapcraft.json` (`{ "kit": "2.x.y", "protocol": 2 }`), which marks the build as protocol 2.
4. Test on a Tap Craft 2.0 app through `npx tapcraft serve`: boot, pause/resume, an ad, a save, a restart.

The engine profile is unchanged.

## `platform.*` → `Tapcraft.*`

| kit 1 | kit 2 |
|---|---|
| `await platform.init()` → boolean | `await Tapcraft.init()` → `{ ok, provider, reason }`; never rejects, the game runs on `noop` when the host is broken |
| `platform.game` / `launch` / `system` | `Tapcraft.game` / `launch` / `system` (never null; also `system.available`, `safeAreaPx`) |
| `platform.audioEnabled` | `Tapcraft.system.audioEnabled` |
| `platform.firstFrameReady()`, `hidePlatformLoadingScreen()`, `gameReady()` | `Tapcraft.lifecycle.` + the same names |
| `platform.gameplayStart()` / `gameplayStop()` | `Tapcraft.lifecycle.gameplayStart()` / `gameplayStop()` |
| `platform.requestExit()` | `Tapcraft.lifecycle.requestExit()` |
| `platform.onPause(reason => …)` / `onResume` | `Tapcraft.lifecycle.onPause(e => … e.reason)` / `onResume`; both return an unsubscribe function |
| `platform.isAdReady(format, placement)` | `Tapcraft.ads.isReady(format, placement)` |
| `await platform.showRewarded(p)` → outcome | `(await Tapcraft.ads.showRewarded(p)).outcome` |
| `await platform.showInterstitial(p)` → outcome | `(await Tapcraft.ads.showInterstitial(p)).outcome` |
| `platform.haptic(kind)` | `Tapcraft.caps.get('haptics')?.impact(style)` (`light`, `medium`, `heavy`, `rigid`, `soft`), `.notify('success' \| 'warning' \| 'error')`, `.selection()` |
| `platform.hapticPattern(events)` | `Tapcraft.caps.get('haptics')?.pattern(events)` |

## What does not carry over

- **Saves start fresh.** Kit 2 stores keys as `tapcraft:<game id>:<key>` and never reads, moves or deletes kit 1 keys; `game.json` `legacyKeys` is ignored (`check` warns while set). A game that must keep player progress copies it once from the engine's `localStorage` into `saves` itself.
- **Catalog rule.** The pack's `tapcraft.json` decides the protocol. Catalog schema 6 lists only protocol 2 builds, so 2.0 apps see only kit 2 builds and older apps only kit 1 builds. Which version older apps keep showing for a live game is decided in tapcraft-api: ask its owners before the first kit 2 release of a live game.

Full text: `docs/migration-2.md` in the kit repo and package.
