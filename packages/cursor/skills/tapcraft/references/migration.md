# Migrating a kit 2.0 or 1.x game to kit 2.1+

Kit 2.1 is a clean break: the runtime is the npm package (alias `tapcraft`), no longer `assets/scripts/hub/`, and `tapcraft check` fails on every 2.0 import or API, with a hint. Full table: `docs/migration-2.1.md` in the tapcraft-kit repository.

## Steps

1. Ask before changing the dependency, then `npx com.amanotes.tapcraft-kit@^2.3.0 init` and `npm install`.
2. Delete `assets/scripts/hub/` with its `.meta` files.
3. Apply the renames until `npx tapcraft build` and `npx tapcraft check` pass.
4. In `game.json` keep `"orientation"`; add `"orientations"` only if the game rotates.
5. Rebuild, test (`/simulator`, device checklist), pack, publish a new version.

## Renames (2.0 → 2.1)

| Kit 2.0 | Kit 2.1 |
|---|---|
| `Tapcraft` from `./hub/tapcraft`; `./hub/content`, `./hub/saves`, `./hub/platform` | `tc` from `'tapcraft'`: `tc.content`, `tc.storage`; platform removed |
| `await Tapcraft.init(opts)` | delete; `debug` → `tc.debug`; fake providers → `createTestHost` |
| `lifecycle.firstFrameReady()` | delete |
| `lifecycle.hidePlatformLoadingScreen()` | `tc.lifecycle.hidePlatformLoading()` |
| `lifecycle.gameReady()` | `tc.ready()` |
| `lifecycle.requestExit()` | `tc.lifecycle.exit()` |
| `lifecycle.paused` | `tc.lifecycle.state` (`LifecycleState.Paused`) |
| `ads.isSupported`, `ads.isReady` + `onReadyChange` | `tc.ads.available`, `tc.ads.readyState(AdFormat.Rewarded, placement)` |
| `r.outcome === 'granted'` (`unavailable`/`error`) | `r.ok && r.value === RewardedStatus.Granted`; failures in `r.error.code` |
| `saves.*`, `flush`, `schema`, `setSchema` | `tc.storage.*`; no flush, no schema |
| `storage.bytesUsed`, `limits` | `tc.storage.usage` |
| `content.load(name, { priority: 'critical' })` → `{ ok, bundle / reason }` | `tc.content.load(name, { priority: Priority.Critical, onProgress })` → `Result<Bundle>` |
| `content.json` → `DataResult`, `content.prefetch` → `boolean` | `Result<{ data, stale }>`, `Result`; `content.asset` also takes a bundle name |
| `content.trim`, `onLowMemory`, `flushCache` | internal; free pools in `tc.lifecycle.onMemoryWarning` |
| `FailReason`, `DataReason` | `ErrorCode` |
| `system.safeArea`, `safeAreaPx`, `audioEnabled` | Signals (`.value`, `.watch`) |
| `caps.get('haptics')?.impact('light')`, `caps.has`, `caps.version` | `tc.haptics.impact(HapticImpact.Light)`, `tc.<cap>.available`, `.version` |
| `analytics.resource(flow, currency, amount, itemType, itemId)` | `tc.analytics.resource({ flow, currency, amount, itemType, itemId })` |
| `profile.playerId` … `consent`, `onChange` | `tc.profile.player`, `tc.profile.consent` Signals |
| `LaunchSource` `'deeplink'` | removed |

## Kit 1.x (`platform.*`)

Same steps; `platform.X` maps to the `tc` member of 2.0's `Tapcraft.X`: drop `init()` and `firstFrameReady()`; `gameReady()` → `tc.ready()`, `requestExit()` → `tc.lifecycle.exit()`, `onPause(reason)` → `onPause(e => e.reason)`, `isAdReady` → `tc.ads.readyState`, `haptic(kind)` → `tc.haptics.impact`/`notify`/`selection`, `hapticPattern` → `tc.haptics.pattern`, `system`/`launch` → `tc.system`/`tc.launch`.

Data: kit 2.0 storage carries over (same keys). Kit 1.x data is never read and `game.json.legacyKeys` is ignored; carrying progress over is the game's own one-time job.
