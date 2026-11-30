---
name: tapcraft
description: Develop, port, debug, optimize, test, and publish Cocos Creator games for the TapCraft platform using com.amanotes.tapcraft-kit 2.x (the `Tapcraft` SDK), remote asset bundles, and the TapCraft MCP. Use for every task in a TapCraft game, whenever the user mentions TapCraft or tapcraft, when a project depends on com.amanotes.tapcraft-kit, or when working with tapcraft build, check, serve, pack, game.json, Tapcraft, content, saves, TapCraft performance budgets, or TapCraft publishing. TapCraft rules override generic Cocos guidance.
---

# TapCraft

TapCraft runs many games inside one shared Cocos engine. A normal Cocos solution can break the hub or the next game. **The TapCraft contract overrides generic Cocos defaults** for assets, content loading, lifecycle, exit, saves, platform services, engine modules, build settings, performance, and publishing.

## Start every TapCraft task

1. Run the bundled read-only version check:

   ```bash
   node <skill-directory>/scripts/check-updates.mjs
   ```

   It must not update the plugin, install packages, or edit the game. Work offline when the check cannot reach GitHub or npm.
2. Inspect `package.json`, `game.json`, and the current build before proposing changes.
3. Baseline contract: `com.amanotes.tapcraft-kit` **2.0.0** (protocol 2, the `Tapcraft` SDK), also the minimum. Cocos Creator **4.0.0-beta.1**, engine profile **8ec328**. Prefer a newer stable kit only after reading its changelog and confirming compatibility with the installed TapCraft app. Ask before changing an existing dependency.
4. Migrate first: when `package.json` has `com.amanotes.tapcraft-kit` 1.x, or game code imports `./hub/platform`, or the project has `tools/tapcraft/`, the game is on kit 1 and moves to 2.0.0 before any other change. Tell the user, then follow [references/migration.md](references/migration.md).
5. Read only the references required by the task.

## Non-negotiable overrides

### Assets and content

- Game code uses the kit's `content`; do not call `assetManager.loadBundle` or invent another loader.
- Every Cocos asset belongs to a bundle. Keep boot, menu, first gameplay, shared UI/SFX, and everything needed in the first 30 seconds or offline in local bundles. Put later content in remote bundles.
- Remote bundles contain assets, never scripts. Load them by stable bundle name; the kit resolves dependencies, retries, references, cache, and release.
- Runtime JSON belongs under project `files/data/` and is read with `content.json`. Raw files belong under `files/assets/` and use `content.url`. Do not hard-code a CDN, content version, or storage path.
- Release dynamically loaded content with `content.release`; clear game-owned pools in `content.onLowMemory`.

Read [references/content-assets.md](references/content-assets.md).

### Runtime and platform

- Game code imports `Tapcraft` from `./hub/tapcraft`, plus the kit modules `content` and `saves`. It never imports `./hub/vendor/*`, and never calls native bridges, ad SDKs, payment SDKs, or the Cocos quit lifecycle directly. `./hub/platform` is the deprecated kit 1 API, kept until kit 3.0 and never used in new code.
- Boot order: `await Tapcraft.init()` → first loading frame → `Tapcraft.lifecycle.firstFrameReady()` → `hidePlatformLoadingScreen()` → load local core/menu → `gameReady()`.
- Exit with `Tapcraft.lifecycle.requestExit()`. Never call `game.end`, `director.end`, `game.restart`, `sys.close`, or native reflection/bridge APIs.
- Save with `saves`; never call `localStorage.clear()`. Pause gameplay and all audio for every `Tapcraft.lifecycle.onPause` reason (`hubMenu`, `background`, `ad`, `exit`, `system`); a component that subscribes calls the returned unsubscribe function in `onDestroy`.
- Wrap actual runs in `Tapcraft.lifecycle.gameplayStart()` / `gameplayStop()` and close every pair.
- Ads go through `Tapcraft.ads`; grant a reward only on outcome `'granted'`.

Read [references/game-contract.md](references/game-contract.md) and [references/platform.md](references/platform.md).

### Build and verification

- Use `npx tapcraft build ios|android|all`; do not use a hand-written Cocos build configuration for a release.
- Run `npx tapcraft check` and resolve every error. Review every warning rather than suppressing it.
- Test through `npx tapcraft serve` on the internal app (https only, see the dev loop), including airplane mode, background/resume, ads, exit/relaunch, remote failure, frame time, and memory return.
- Pack target is 8 MB, hard limit 15 MB. First frame target is 1.5 s, playable target 3 s offline, gameplay p95 17 ms, and peak memory target 300 MB on low-tier devices.

Read [references/dev-loop.md](references/dev-loop.md) and [references/performance.md](references/performance.md).

### Publishing

- Only the TapCraft MCP writes platform storage. Do not upload with Firebase, GCS, or custom scripts.
- Build → check → upload `remote/`, `data/`, and any `assets/` used by `content.url` with MCP → `tapcraft pack all` → create builds → create/update version → show final state → ask before publish.
- Always ask before `publish_version`, `unpublish`, `delete_files`, `delete_version`, `move_game`, or changing membership/roles.
- The MCP prompts and resources are authoritative when they differ from prose bundled in this plugin.

Read [references/publishing.md](references/publishing.md).

## Task routing

| Task | Read |
|---|---|
| Rules, forbidden APIs, lifecycle, storage, `game.json` | [references/game-contract.md](references/game-contract.md) |
| Local/remote split, loaders, remote cache for songs and levels, release | [references/content-assets.md](references/content-assets.md) |
| `Tapcraft` SDK: lifecycle, ads, storage, haptics, safe area, unavailable capabilities | [references/platform.md](references/platform.md) |
| Kit 1.x game: migrate to 2.0.0 | [references/migration.md](references/migration.md) |
| Build, check, serve, device checklist | [references/dev-loop.md](references/dev-loop.md) |
| Startup, pack size, frame time, memory | [references/performance.md](references/performance.md) |
| MCP uploads, builds, versions, store page | [references/publishing.md](references/publishing.md) |
| Cocos 4 pitfalls specific to TapCraft | [references/cocos.md](references/cocos.md) |
| Cocos bundles, assetManager, disk cache, releasing memory | [references/cocos-creator/asset-bundles.md](references/cocos-creator/asset-bundles.md) |
| Cocos components, events, UI and batching, Widget, Label, tween, audio, animation, Spine | [references/cocos-creator/scripting-ui.md](references/cocos-creator/scripting-ui.md) |
| Cocos build output, `settings.json`, engine modules, debugging and profiling | [references/cocos-creator/build-native.md](references/cocos-creator/build-native.md) |
| Cocos textures, atlases, compression, fonts, materials, shaders, physics | [references/cocos-creator/rendering-assets.md](references/cocos-creator/rendering-assets.md) |
| Boot component example | [templates/boot.ts](templates/boot.ts) |

## Completion standard

A change is not done because it works in Preview. It is done when the native TapCraft build passes `tapcraft check`, remains playable offline from the pack, handles remote failure, obeys lifecycle/save/exit rules, stays within budgets, and has no undocumented platform dependency.
