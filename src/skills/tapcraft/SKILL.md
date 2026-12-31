---
name: tapcraft
description: Develop, port, debug, optimize, test, and publish Cocos Creator games for the TapCraft platform (com.amanotes.tapcraft-kit, the `tc` API from 'tapcraft', remote asset bundles, the TapCraft MCP). Use for every task in a TapCraft game, when the user mentions TapCraft, when a project depends on com.amanotes.tapcraft-kit or imports 'tapcraft', or for tapcraft build/check/serve/pack, game.json, performance budgets or publishing. TapCraft rules override generic Cocos guidance.
---

# TapCraft

TapCraft runs many games inside one shared Cocos engine, so a normal Cocos solution can break the hub or the next game. **The TapCraft contract overrides generic Cocos defaults.**

## Start every task

1. Run `node <skill-directory>/scripts/check-updates.mjs` (read-only; work offline if it cannot reach GitHub or npm).
2. Read `package.json`, `game.json` and the current build. A game importing `./hub/…`, `Tapcraft` or `platform` is on kit 2.0 or 1.x: read [migration.md](references/migration.md) before changing code.
3. Baseline: `com.amanotes.tapcraft-kit` as `"tapcraft"` in `dependencies`: new projects `npm:com.amanotes.tapcraft-kit@^2.3.0`, existing games **2.1.0** or newer 2.x; Cocos engine **4.0.0-beta.1**, engine profile **8ec328**; protocol 2. Ask before changing an existing dependency.
4. Read only the references the task needs.

## Rules

**Content** ([content-assets.md](references/content-assets.md))
- Load bundles only through `tc.content`; never `assetManager.loadBundle` or a custom loader. `assetManager.loadRemote` is only for a [loose file](references/content-assets.md#loader) from `tc.content.url`.
- Every asset is in a bundle. Boot, menu, first gameplay and anything needed offline stay local; later content goes in remote bundles, which hold assets, never scripts.
- JSON in `files/data/` via `tc.content.json`; raw files in `files/assets/` via `tc.content.url`. No hard-coded CDN, version or path.

**Runtime** ([game-contract.md](references/game-contract.md): read before writing game code; [platform.md](references/platform.md): `tc` API, ads)
- Import only from `'tapcraft'` (and `'tapcraft/testing'` in tests). No deep imports, native code or bridges, ad/payment SDKs or Cocos quit APIs.
- Call `tc.ready()` **once**, when the menu takes input. Exit with `tc.lifecycle.exit()`.
- Calls return `Result` and never reject: check `r.ok`. Every `switch` over a kit enum has a `default`.
- Store with `tc.storage`. Pause gameplay and all audio on every `tc.lifecycle.onPause`.

**Build and verify** ([dev-loop.md](references/dev-loop.md), [performance.md](references/performance.md): budgets)
- `npx tapcraft build ios|android|all`, then `npx tapcraft check`: fix every error, review every warning.
- "Set up my machine", `cocos: command not found`, a first build on a machine, or a build asking for Xcode or an Android SDK: [build-machine.md](references/build-machine.md). Game work needs no Xcode, Android SDK, NDK or Java (kit 2.3.0+).
- Test with `createTestHost`, `npx tapcraft serve` → `/simulator`, then the internal app.

**Publish** ([publishing.md](references/publishing.md))
- Only the TapCraft MCP writes platform storage.
- Always ask before `publish_version`, `unpublish`, `delete_files`, `delete_version`, `move_game`, or membership/role changes. MCP prompts and resources win over this plugin's prose.

## Cocos references

| Topic | Read |
|---|---|
| Cocos 4 pitfalls on TapCraft | [cocos.md](references/cocos.md) |
| Bundles, shared assets, releasing memory | [asset-bundles.md](references/cocos-creator/asset-bundles.md) |
| Components, UI, batching, tween, audio, Spine | [scripting-ui.md](references/cocos-creator/scripting-ui.md) |
| Build output, engine modules, profiling | [build-native.md](references/cocos-creator/build-native.md) |
| Textures, fonts, materials, shaders, physics | [rendering-assets.md](references/cocos-creator/rendering-assets.md) |
| Boot component example | [boot.ts](templates/boot.ts) |

## Done means

`tapcraft build` and `tapcraft check` pass; it plays offline from the pack, survives remote failure, follows the lifecycle, storage, exit and orientation rules, stays within budget, and has no undocumented platform dependency. Report anything not tested on a device.
