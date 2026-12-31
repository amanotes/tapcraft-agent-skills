# TapCraft game contract

## Compatibility

| Contract | Baseline |
|---|---|
| Kit | `com.amanotes.tapcraft-kit` 2.3.0 verified, 2.1.0 minimum (protocol 2) |
| Engine | Cocos Creator 4.0.0-beta.1, profile `8ec328` |
| Screens | 9:16 to 9:21, and the same ratios turned when landscape is allowed |
| App | `tc.screen.setOrientation` needs TapCraft app 0.0.3+ |
| Start scene | `db://assets/boot/boot.scene` unless `game.json.startScene` overrides |
| Graphics | iOS Metal; Android GLES3/GLES2, arm64 |

A game cannot add native code or enable an engine module absent from the profile.

## API rules

- Import only from `'tapcraft'` and, in tests, `'tapcraft/testing'`; never `tapcraft/dist/…` or kit internals.
- No init, first-frame call or flush: the kit does them. `tc` is usable right after import.
- Async calls return `Result<T>` and never reject; nothing throws. `{ ok: true, value, error: null }` or `{ ok: false, value: null, error: { code, message } }`; branch on `error.code` (`ErrorCode`), `message` is for logs.
- Enums are const objects whose values are the wire strings (`Orientation.Landscape === 'landscape'`). Members can be added in any 2.x: every `switch` needs a `default`, and `if` chains must treat unknown values safely.
- State is a `Signal<T>`: `.value` now; `.watch(cb)` calls `cb` at once and on every change. `onX(cb)` events do not fire on subscribe. Both return an unsubscribe: call it in `onDestroy`.
- Optional services and capabilities have `.available` (never null); calls on an unavailable one do nothing or return `UNAVAILABLE`.

## Forbidden APIs

| Do not use | Use instead |
|---|---|
| `game.end`, `director.end`, `game.restart`, `sys.close`, quit UI | `tc.lifecycle.exit()` |
| `assetManager.loadBundle`, `loadRemote` (except a [loose file](content-assets.md#loader)), custom loaders, `native.AssetsManager`/`jsb.AssetsManager` | `tc.content` |
| `assetManager.cacheManager.clearCache()`/`clearLRU()`, deleting `gamecaches` | nothing: the app owns the cache |
| `setSearchPaths`, `setWritablePath`, absolute paths | app sandbox and kit APIs |
| `native.reflection`, `native.bridge`, `jsb.*`, `native/engine` edits | `tc` |
| native libraries, third-party ads/analytics/payment SDKs | request a platform capability |
| `eval`, `new Function`, downloaded code, scripts in remote bundles | all code in the pack |
| `localStorage.clear()`, game data in raw `localStorage` | `tc.storage` |
| Cocos orientation APIs, editing the build orientation, native audio session setup | `game.json` `orientations`, `tc.screen.setOrientation` |
| `./hub/…`, `Tapcraft.*`, `platform.*` | `import { tc } from 'tapcraft'` |

## Lifecycle

Every launch is cold. Keep module initialization cheap; do not touch the engine at module scope.

1. Draw the small local loading scene (the kit reports the first frame).
2. Optionally `tc.lifecycle.hidePlatformLoading()` once your loading UI shows; otherwise `tc.ready()` hides the app's loading screen.
3. Read storage, load local core/menu.
4. Call `tc.ready()` once, when the menu accepts input (`state`: `Loading` → `Running`).

The app covers the game for `PauseReason.AppMenu`, `Background`, `Ad`, `Exit`, `System`: stop input, gameplay, timers, physics, tweens and all audio; resume only from `onResume` (or `state` back to `Running`). `onBeforeUnload` is synchronous and short; storage written in it is kept.

Wrap each level, song or run in `tc.lifecycle.gameplayStart()` / `gameplayStop()`. Interstitials are skipped while gameplay is open.

## Storage

- `tc.storage.get/set/getJson/setJson/has/remove/keys/clear`, synchronous; the kit writes to disk after writes, on pause, hide, unload and exit.
- One value at most 1 MiB, one game at most 5 MiB (UTF-16 code units). `set`/`setJson` return `false` over a limit or when not stringifiable and change nothing: handle it. `tc.storage.usage` is a Signal of `{ used, valueMax, totalMax }`.
- Keep a version field in stored JSON and migrate on read.
- `keys()` and `clear()` cover this game's keys only. `tc.storage.available` false means memory only.
- No cloud sync. Large levels and replays are content, not storage.

## Orientation

- `game.json` `orientation` is the start orientation; `orientations` lists the allowed ones (default `[orientation]`) and must contain it.
- `await tc.screen.setOrientation(o)` settles after the resize; rotation never pauses the game. Landscape is left or right. Errors: `INVALID_ARGS` (not in `orientations`), `BUSY` (full-screen ad), `TIMEOUT`, `UNAVAILABLE` (old app); do not branch on them, keep layout bound to the Signals.
- Lay out from `tc.screen.orientation.watch(…)` and `tc.system.safeArea.watch(…)`, which also fire for rotations the game did not ask for (`tc.screen.onOrientationChange` fires on changes only).
- A game with more than one orientation must be served only to app 0.0.3+: confirm with the platform owners before publishing.

## Network and security

- The pack reaches menu and first gameplay offline.
- HTTPS only, through standard `fetch`, `XMLHttpRequest` or `WebSocket`. Never collect identifiers, contacts or location.
- No links to external stores; do not imitate the hub UI.
- Treat every non-`ok` `Result`, cancellation and no-fill as normal.

## `game.json`

```json
{
  "id": "beat-star",
  "orientation": "portrait",
  "orientations": ["portrait", "landscape"],
  "local": ["main", "core"],
  "prefetch": [],
  "budgets": { "packMB": 15 }
}
```

`id` is the permanent slug (`^[a-z0-9][a-z0-9-]{1,39}$`): catalog id, storage prefix and CDN folder; confirm it before the game is created on the platform. Omit `orientations` for one orientation. `local` lists every bundle needed by the start scene and offline path. `prefetch` is a hint and starts no download: call `tc.content.prefetch()` after the menu is ready.
