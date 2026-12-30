---
name: tapcraft
description: Develop, port, debug, optimize, test, and publish Cocos Creator games for the TapCraft platform using com.amanotes.tapcraft-kit (the `tc` API imported from 'tapcraft'), remote asset bundles, and the TapCraft MCP. Use for every task in a TapCraft game, whenever the user mentions TapCraft or tapcraft, when a project depends on com.amanotes.tapcraft-kit or imports 'tapcraft', or when working with tapcraft build, check, serve, pack, game.json, tc.lifecycle, tc.ads, tc.storage, tc.content, tc.screen, TapCraft performance budgets, or TapCraft publishing. TapCraft rules override generic Cocos guidance.
---

# TapCraft

TapCraft runs many games inside one shared Cocos engine, so a normal Cocos solution can break the hub or the next game. **The TapCraft contract overrides generic Cocos defaults.**

## Start every task

1. Run `node <skill-directory>/scripts/check-updates.mjs` (read-only; work offline if it cannot reach GitHub or npm).
2. Read `package.json`, `game.json` and the current build first. A game importing `./hub/…`, `Tapcraft` or `platform` is on kit 2.0 or 1.x: read [references/migration.md](references/migration.md) before changing code.
3. Baseline: `com.amanotes.tapcraft-kit` **2.1.0** or newer 2.x, as `"tapcraft": "npm:com.amanotes.tapcraft-kit@^2.1.0"` in `dependencies`; Cocos Creator **4.0.0-beta.1**, engine profile **8ec328**; protocol 2; runtime orientation changes need TapCraft app 0.0.3+. Ask before changing an existing dependency.
4. Read only the references the task needs.

## Rules

**Content** ([content-assets.md](references/content-assets.md))
- Load only through `tc.content`; never `assetManager.loadBundle`/`loadRemote`, never a custom loader.
- Every asset is in a bundle. Boot, menu, first gameplay and anything needed offline stay local; later content goes in remote bundles, which hold assets, never scripts.
- JSON in `files/data/` via `tc.content.json`; raw files in `files/assets/` via `tc.content.url`. No hard-coded CDN, version or path.
- Release with `tc.content.release`; clear pools in `tc.lifecycle.onMemoryWarning`.

**Runtime** ([game-contract.md](references/game-contract.md), [platform.md](references/platform.md))
- Import only `import { tc, … } from 'tapcraft'` (and `'tapcraft/testing'` in tests). No deep imports, native bridges, ad/payment SDKs or Cocos quit APIs.
- No init: the kit reports the first frame. Boot: small local loading scene → optional `tc.lifecycle.hidePlatformLoading()` → load menu → `tc.ready()` **once**, when the menu takes input.
- Calls return `Result` and never reject: check `r.ok`, then `r.value` or `r.error.code`. Compare enums via their const objects (`RewardedStatus.Granted`); every `switch` over a kit enum has a `default`.
- Exit with `tc.lifecycle.exit()`; never `game.end`, `director.end`, `game.restart`, `sys.close`.
- Store with `tc.storage` (written to disk by the kit, no flush); never `localStorage.clear()`.
- Pause gameplay and audio on every `tc.lifecycle.onPause`; unsubscribe (`onPause`, `onResume`, `Signal.watch`) in `onDestroy`. Pair every `gameplayStart()` with `gameplayStop()`.
- Orientation from `game.json` (`orientation`, `orientations`); rotate only with `tc.screen.setOrientation`; lay out from `tc.screen.orientation` and `tc.system.safeArea`.

**Build and verify** ([dev-loop.md](references/dev-loop.md), [performance.md](references/performance.md))
- `npx tapcraft build ios|android|all` (runs `tsc` first), then `npx tapcraft check`: fix every error, review every warning.
- On Linux (cloud, CI) or a Mac without Xcode, read [cloud-linux.md](references/cloud-linux.md) first: packs need no Xcode and no Android SDK.
- Test with `createTestHost` (`tapcraft/testing`), `npx tapcraft serve` → `/simulator`, then the internal app: airplane mode, background/resume, ads, rotation, exit/relaunch, remote failure, frame time, memory.
- Budgets: pack 8 MB (hard 15 MB), first frame 1.5 s, playable 3 s offline, p95 frame 17 ms, peak memory 300 MB on low-tier devices.

**Publish** ([publishing.md](references/publishing.md))
- Only the TapCraft MCP writes platform storage. Build → check → upload `remote/`, `data/`, `assets/` → `tapcraft pack all` → builds → version → show state → ask before publishing.
- Always ask before `publish_version`, `unpublish`, `delete_files`, `delete_version`, `move_game`, or membership/role changes. MCP prompts and resources win over this plugin's prose.

## Other references

| Topic | Read |
|---|---|
| Cocos 4 pitfalls on TapCraft | [references/cocos.md](references/cocos.md) |
| Bundles, assetManager, cache, memory | [references/cocos-creator/asset-bundles.md](references/cocos-creator/asset-bundles.md) |
| Components, UI, batching, tween, audio, Spine | [references/cocos-creator/scripting-ui.md](references/cocos-creator/scripting-ui.md) |
| Build output, engine modules, profiling | [references/cocos-creator/build-native.md](references/cocos-creator/build-native.md) |
| Textures, fonts, materials, shaders, physics | [references/cocos-creator/rendering-assets.md](references/cocos-creator/rendering-assets.md) |
| Boot component example | [templates/boot.ts](templates/boot.ts) |

## Done means

`tapcraft build` and `tapcraft check` pass on the native build; it plays offline from the pack, survives remote failure, follows the lifecycle, storage, exit and orientation rules, stays within budget, and has no undocumented platform dependency.
