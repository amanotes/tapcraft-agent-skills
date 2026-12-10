# TapCraft game contract

## Compatibility

| Contract | Baseline |
|---|---|
| Kit | `com.amanotes.tapcraft-kit` 2.1.0 (protocol 2), dependency alias `"tapcraft": "npm:com.amanotes.tapcraft-kit@^2.1.0"` |
| Engine | Cocos Creator 4.0.0-beta.1 |
| Engine profile | `8ec328` |
| Orientation | `game.json` `orientation` (initial) and `orientations` (allowed); design for 9:16 through 9:21 and, when landscape is allowed, the same ratios turned |
| App | runtime rotation (`tc.screen.setOrientation`) needs TapCraft app 0.0.3 or newer |
| Start scene | `db://assets/boot/boot.scene` unless `game.json.startScene` overrides |
| Graphics | iOS Metal; Android GLES3/GLES2, arm64 |

`tapcraft build` owns the type check, engine modules, `md5Cache`, texture presets, release/debug settings, source maps, orientation, and the native application template. A game cannot add native code or enable a module absent from the profile.

## API rules

- Import only from `'tapcraft'` (`tc`, the enums, the interfaces) and, in tests, `'tapcraft/testing'`. Never import `tapcraft/dist/…`, a copied `./hub/…` runtime, or kit internals.
- No public init, no `firstFrameReady`, no flush: the kit does them. `tc` is usable right after import.
- Async calls return `Result<T>` (`{ ok, value, error }`) and never reject; nothing throws. Read `value` only when `ok`; on failure branch on `error.code` (`ErrorCode`), log `error.message`.
- Enums are const objects with the wire strings as values (`Orientation.Landscape === 'landscape'`). Members can be added within 2.x: every `switch` needs a `default` branch, and `if` chains must treat an unknown value safely.
- State is a `Signal<T>`: `.value` now, `.watch(cb)` calls `cb` at once and on every change and returns an unsubscribe function.
- Optional services expose `.available` (never null): capabilities, `tc.ads`, `tc.storage`, `tc.system`. Calls on an unavailable one do nothing or return `UNAVAILABLE`.

## Forbidden APIs

| Do not use | Use instead |
|---|---|
| `game.end`, `director.end`, `game.restart`, `sys.close`, quit UI | `tc.lifecycle.exit()` |
| `assetManager.loadBundle`, `assetManager.loadRemote`, custom remote loaders, `jsb.AssetsManager` | `tc.content` |
| `setSearchPaths`, `setWritablePath`, absolute paths | app sandbox and kit APIs |
| `native.reflection`, `native.bridge`, `jsb.reflection` | `tc` |
| native libraries or third-party ads/analytics/payment SDKs | request a platform capability |
| `eval`, `new Function`, downloaded code, scripts in remote bundles | all code in the pack |
| `localStorage.clear()`, game data in raw `localStorage` | `tc.storage`, `tc.storage.clear()` |
| Cocos screen orientation APIs, editing the build orientation | `game.json` `orientations` and `tc.screen.setOrientation` |
| deep imports, `./hub/…`, `Tapcraft.*`, `platform.*` | `import { tc } from 'tapcraft'` |

## Lifecycle

Every launch is a cold launch. Keep module initialization cheap and do not touch the engine at module scope.

1. Draw the small local loading scene. The kit tells the app when its first frame has drawn.
2. Optionally call `tc.lifecycle.hidePlatformLoading()` once your own loading UI shows; otherwise `tc.ready()` hides the app's loading screen.
3. Read storage and load local core/menu.
4. Call `tc.ready()` once, only when the menu accepts input. `tc.lifecycle.state` goes from `Loading` to `Running`.

`tc.lifecycle.state` is `Paused` while the app covers the game (menu, background, ad). On every pause reason (`PauseReason.AppMenu`, `Background`, `Ad`, `Exit`, `System`) stop input, gameplay, timers, physics, tweens, and all audio. Resume only from `onResume` (or `state` back to `Running`). `onBeforeUnload` is synchronous and short; do not wait for promises. Storage written inside it is kept: the kit writes storage after the callbacks and flushes its content cache.

Wrap each level, song, or run in `tc.lifecycle.gameplayStart()` and `gameplayStop()`. Interstitials are skipped while gameplay is open.

## Storage

- Use `tc.storage.get/set/getJson/setJson/has/remove/keys/clear`. Reads and writes are synchronous against a buffer.
- The kit writes to disk 1 s after the last write, on pause, when the app hides, before unload, and in `tc.lifecycle.exit()`. There is no flush and no schema API.
- One value is at most 1 MiB and one game at most 5 MiB (UTF-16 code units). `set` / `setJson` return `false` over a limit (or when not stringifiable) and change nothing: handle it. `tc.storage.usage` is a Signal of `{ used, valueMax, totalMax }`.
- Version your own data: keep a version field inside the stored JSON and migrate on read; production data must remain readable.
- `keys()` and `clear()` cover this game's keys only (the kit's `__kit/` keys stay hidden). `tc.storage.available` false means memory only (values do not survive the session).
- Kit 2.0 data carries over (same keys). Kit 1.x data is never read (storage started fresh in kit 2.0); `game.json.legacyKeys` is ignored.
- No cloud sync is guaranteed. Large levels/replays are content, not storage.

## Orientation

- `game.json` `orientation` is the initial orientation (`portrait` or `landscape`); `orientations` lists the allowed ones (default `[orientation]`) and must contain `orientation`. `tapcraft build` allows exactly that list.
- `await tc.screen.setOrientation(Orientation.Landscape)` settles after the engine resized. Rotation never pauses the game. Landscape is sensor landscape (left or right).
- Lay out from `tc.screen.orientation.watch(…)` and `tc.system.safeArea.watch(…)`: both fire for rotations the game did not ask for too.
- More than one orientation means the catalog must serve the game only to app 0.0.3 or newer; confirm with the platform owners before publishing.

## Network and security

- The installed pack must reach menu and first gameplay offline.
- HTTPS only. Never collect identifiers, contacts, or location.
- Do not link to external stores or imitate the hub UI.
- Handle every non-`ok` `Result`, cancellation, and no-fill as normal outcomes. Ad calls have no timeout (they settle when the ad closes); add your own deadline where a flow must not wait.

## `game.json`

```json
{
  "id": "beat-star",
  "orientation": "portrait",
  "orientations": ["portrait", "landscape"],
  "local": ["main", "core"],
  "prefetch": [],
  "budgets": { "packMB": 8 }
}
```

`id` is the permanent platform slug (`^[a-z0-9][a-z0-9-]{1,39}$`),
catalog id, storage prefix, and CDN folder. Confirm it before first platform
creation. Omit `orientations` for a single-orientation game. `local` lists every
bundle needed by the start scene and offline-first path. `prefetch` is a manifest
hint/allowlist; it does not start downloads by itself. Game code still calls
`tc.content.prefetch()` after the menu is ready.
