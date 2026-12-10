---
name: tapcraft
description: Develop, port, debug, optimize, test, and publish Cocos Creator games for the TapCraft platform using com.amanotes.tapcraft-kit (the `tc` API imported from 'tapcraft'), remote asset bundles, and the TapCraft MCP. Use for every task in a TapCraft game, whenever the user mentions TapCraft or tapcraft, when a project depends on com.amanotes.tapcraft-kit or imports 'tapcraft', or when working with tapcraft build, check, serve, pack, game.json, tc.lifecycle, tc.ads, tc.storage, tc.content, tc.screen, TapCraft performance budgets, or TapCraft publishing. TapCraft rules override generic Cocos guidance.
---

# TapCraft

TapCraft runs many games inside one shared Cocos engine. A normal Cocos solution can break the hub or the next game. **The TapCraft contract overrides generic Cocos defaults** for assets, content loading, lifecycle, exit, storage, platform services, orientation, engine modules, build settings, performance, and publishing.

## Start every TapCraft task

1. Run the bundled read-only version check:

   ```bash
   node <skill-directory>/scripts/check-updates.mjs
   ```

   It must not update the plugin, install packages, or edit the game. Work offline when the check cannot reach GitHub or npm.
2. Inspect `package.json`, `game.json`, and the current build before proposing changes. A game that imports `./hub/…`, `Tapcraft`, or `platform` is on kit 2.0 or 1.x: read [references/migration.md](references/migration.md) before changing code.
3. Baseline contract: `com.amanotes.tapcraft-kit` **2.1.0**, also the minimum, installed under the alias `"tapcraft": "npm:com.amanotes.tapcraft-kit@^2.1.0"` in the game's `dependencies`; Cocos Creator **4.0.0-beta.1**, engine profile **8ec328**; protocol 2. Changing orientation at runtime needs TapCraft app 0.0.3 or newer. Prefer a newer stable 2.x kit only after reading its changelog and confirming compatibility with the installed TapCraft app. Ask before changing an existing dependency.
4. Read only the references required by the task.

## Non-negotiable overrides

### Assets and content

- Game code loads through `tc.content`; never call `assetManager.loadBundle` or `assetManager.loadRemote` directly (`tapcraft check` warns), and do not invent another loader.
- Every Cocos asset belongs to a bundle. Keep boot, menu, first gameplay, shared UI/SFX, and everything needed in the first 30 seconds or offline in local bundles. Put later content in remote bundles.
- Remote bundles contain assets, never scripts. Load them by stable bundle name; the kit resolves dependencies, retries, references, cache, and release.
- Runtime JSON belongs under project `files/data/` and is read with `tc.content.json`. Raw files belong under `files/assets/` and use `tc.content.url`. Do not hard-code a CDN, content version, or storage path.
- Release dynamically loaded content with `tc.content.release`; clear game-owned pools in `tc.lifecycle.onMemoryWarning`.

Read [references/content-assets.md](references/content-assets.md).

### Runtime and platform

- Import only `import { tc, … } from 'tapcraft'` (plus `'tapcraft/testing'` in tests). No deep imports into the package, no copied runtime. Game code never calls native bridges, ad SDKs, payment SDKs, or the Cocos quit lifecycle directly.
- There is no init: `tc` works right after import, and the kit reports the first frame itself. Boot order: draw the small local loading scene → optional `tc.lifecycle.hidePlatformLoading()` once your own loading UI shows → load local core/menu → `tc.ready()` **once**, when the menu accepts input.
- Async calls return `Result` and never reject: check `r.ok`, then `r.value`, else `r.error.code` (`ErrorCode`). Compare enums through their const objects (`RewardedStatus.Granted`, `Orientation.Landscape`) and give every `switch` over a kit enum a `default` branch: members can be added in any 2.x.
- Exit with `tc.lifecycle.exit()`. Never call `game.end`, `director.end`, `game.restart`, `sys.close`, or native reflection/bridge APIs.
- Store with `tc.storage`; the kit writes it to disk by itself (there is no flush). Never call `localStorage.clear()`. Pause gameplay and all audio for every `tc.lifecycle.onPause` reason; a component that subscribes (`onPause`, `onResume`, `Signal.watch`) calls the returned unsubscribe function in `onDestroy`.
- Wrap actual runs in `tc.lifecycle.gameplayStart()` / `gameplayStop()` and close every pair.
- Orientation comes from `game.json` (`orientation`, optional `orientations`); rotate only with `tc.screen.setOrientation` and lay out from `tc.screen.orientation` / `tc.system.safeArea`.

Read [references/game-contract.md](references/game-contract.md) and [references/platform.md](references/platform.md).

### Build and verification

- Use `npx tapcraft build ios|android|all`; do not use a hand-written Cocos build configuration for a release. It type-checks the game with `tsc` first.
- Run `npx tapcraft check` and resolve every error. Review every warning rather than suppressing it.
- Test logic with `createTestHost` from `tapcraft/testing`, the flow in `npx tapcraft serve` → `/simulator`, then on the internal app, including airplane mode, background/resume, ads, rotation, exit/relaunch, remote failure, frame time, and memory return.
- Pack target is 8 MB, hard limit 15 MB. First frame target is 1.5 s, playable target 3 s offline, gameplay p95 17 ms, and peak memory target 300 MB on low-tier devices.

Read [references/dev-loop.md](references/dev-loop.md) and [references/performance.md](references/performance.md).

### Publishing

- Only the TapCraft MCP writes platform storage. Do not upload with Firebase, GCS, or custom scripts.
- Build → check → upload `remote/`, `data/`, and any `assets/` used by `tc.content.url` with MCP → `tapcraft pack all` → create builds → create/update version → show final state → ask before publish.
- Always ask before `publish_version`, `unpublish`, `delete_files`, `delete_version`, `move_game`, or changing membership/roles.
- The MCP prompts and resources are authoritative when they differ from prose bundled in this plugin.

Read [references/publishing.md](references/publishing.md).

## Task routing

| Task | Read |
|---|---|
| Rules, forbidden APIs, lifecycle, storage, orientation, `game.json` | [references/game-contract.md](references/game-contract.md) |
| Local/remote split, loaders, remote cache for songs and levels, release | [references/content-assets.md](references/content-assets.md) |
| `tc` services, `Result` and enums, ads, screen, capabilities | [references/platform.md](references/platform.md) |
| Build, check, serve, simulator, tests, device checklist | [references/dev-loop.md](references/dev-loop.md) |
| Startup, pack size, frame time, memory | [references/performance.md](references/performance.md) |
| MCP uploads, builds, versions, store page | [references/publishing.md](references/publishing.md) |
| Game on kit 2.0 (`./hub/…`, `Tapcraft`) or kit 1.x (`platform`) | [references/migration.md](references/migration.md) |
| Cocos 4 pitfalls specific to TapCraft | [references/cocos.md](references/cocos.md) |
| Cocos bundles, assetManager, disk cache, releasing memory | [references/cocos-creator/asset-bundles.md](references/cocos-creator/asset-bundles.md) |
| Cocos components, events, UI and batching, Widget, Label, tween, audio, animation, Spine | [references/cocos-creator/scripting-ui.md](references/cocos-creator/scripting-ui.md) |
| Cocos build output, `settings.json`, engine modules, debugging and profiling | [references/cocos-creator/build-native.md](references/cocos-creator/build-native.md) |
| Cocos textures, atlases, compression, fonts, materials, shaders, physics | [references/cocos-creator/rendering-assets.md](references/cocos-creator/rendering-assets.md) |
| Boot component example | [templates/boot.ts](templates/boot.ts) |

## Completion standard

A change is not done because it works in Preview. It is done when the native TapCraft build passes `tapcraft build` (type check included) and `tapcraft check`, remains playable offline from the pack, handles remote failure, obeys lifecycle/storage/exit/orientation rules, stays within budgets, and has no undocumented platform dependency.
