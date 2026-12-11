# Migrating a kit 2.0 or 1.x game to kit 2.1

Kit 2.1 is a clean break: the runtime is no longer copied into `assets/scripts/hub/`, games import the npm package under the alias `tapcraft`, and every 2.0 name below is gone (`tapcraft check` fails on `./hub/…` imports and the old `Tapcraft` API, with a hint). The full table is `docs/migration-2.1.md` in the tapcraft-kit repository; the package's `CHANGELOG.md` (`node_modules/tapcraft/CHANGELOG.md`) summarises it.

## Steps

1. `npx com.amanotes.tapcraft-kit@2.1.0 init`, then `npm install`. `init` adds `"tapcraft": "npm:com.amanotes.tapcraft-kit@^2.1.0"` to `dependencies` and refreshes the application template and presets. Ask before changing the dependency.
2. Delete `assets/scripts/hub/` (with its `.meta` files) if it is still there.
3. Replace imports with `import { tc, … } from 'tapcraft'` and apply the renames below until `npx tapcraft build` (it runs `tsc`) and `npx tapcraft check` pass.
4. In `game.json`, keep `"orientation"`; add `"orientations"` only if the game rotates.
5. Rebuild, test (`/simulator`, device checklist), pack, and publish a new version.

## Key renames (2.0 → 2.1)

| Kit 2.0 | Kit 2.1 |
|---|---|
| `import { Tapcraft } from './hub/tapcraft'`; `./hub/content`; `./hub/saves`; `./hub/platform` | `import { tc } from 'tapcraft'`; `tc.content`; `tc.storage`; removed |
| `await Tapcraft.init(opts)` | delete (automatic); `debug` → `tc.debug`; fake providers → `createTestHost` from `tapcraft/testing` |
| `lifecycle.firstFrameReady()` | delete (the kit sends it) |
| `lifecycle.hidePlatformLoadingScreen()` | `tc.lifecycle.hidePlatformLoading()` (optional) |
| `lifecycle.gameReady()` | `tc.ready()` |
| `lifecycle.requestExit()` | `tc.lifecycle.exit()` |
| `lifecycle.paused` | `tc.lifecycle.state` (`LifecycleState.Paused`) |
| `ads.isSupported`, `ads.isReady` + `onReadyChange` | `tc.ads.readyState(AdFormat.Rewarded, placement)` Signal; `tc.ads.available` |
| `r.outcome === 'granted'` (and `unavailable` / `error` outcomes) | `r.ok && r.value === RewardedStatus.Granted`; failures in `r.error.code` |
| `saves.*` with `flush`, `schema`, `setSchema` | `tc.storage.*`, written automatically; no flush, no schema |
| `storage.bytesUsed`, `limits` | `tc.storage.usage` Signal |
| `content.load(name, { priority: 'critical' })` → `{ ok, bundle }` / `{ ok, reason }` | `tc.content.load(name, { priority: Priority.Critical, onProgress })` → `Result<Bundle>` (`r.value`) |
| `content.asset(bundle, …)`, `content.json` → `DataResult`, `content.prefetch` → `boolean` | `asset` also takes a bundle name; `json` → `Result<{ data, stale }>`; `prefetch` → `Result` |
| `content.trim`, `onLowMemory`, `flushCache` | internal; free pools in `tc.lifecycle.onMemoryWarning` |
| `FailReason`, `DataReason` | `ErrorCode` |
| `system.safeArea`, `safeAreaPx`, `audioEnabled` | Signals (`.value`, `.watch`) |
| `caps.get('haptics')?.impact('light')`, `caps.has(id)`, `caps.version(id)` | `tc.haptics.impact(HapticImpact.Light)`, `tc.<cap>.available`, `.version` |
| `analytics.resource(flow, currency, amount, itemType, itemId)` | `tc.analytics.resource({ flow, currency, amount, itemType, itemId })` |
| `profile.playerId` … `consent`, `onChange` | `tc.profile.player`, `tc.profile.consent` Signals |
| `LaunchSource` `'deeplink'` | removed |
| `game.json` portrait only | `orientation` + optional `orientations`; `tc.screen` |

## Kit 1.x games (`platform.*`)

Same steps; `platform.X` maps to the same `tc` member as kit 2.0's `Tapcraft.X` above: `platform.init()` and `firstFrameReady()` go, `gameReady()` → `tc.ready()`, `requestExit()` → `tc.lifecycle.exit()`, `onPause(reason => …)` → `tc.lifecycle.onPause(e => … e.reason)`, `isAdReady` → `tc.ads.readyState`, `haptic(kind)` → `tc.haptics.impact` / `notify` / `selection`, `hapticPattern` → `tc.haptics.pattern`, `platform.system` / `launch` → `tc.system` / `tc.launch`. Data saved by kit 1 builds is never read (storage started fresh in kit 2.0) and `game.json.legacyKeys` is ignored; carrying progress over is the game's own one-time job.
