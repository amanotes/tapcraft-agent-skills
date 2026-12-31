# Build output, engine modules, debugging

Release builds come only from `npx tapcraft build`; games ship only `data/`, never native code.

## Build output

```text
build/<platform>-hub/data/   assets/<bundle>/ (local), remote/<bundle>/ (upload), src/settings.json,
                             src/chunks, cocos-js/, main.js, application.js
build/<platform>-hub/proj/   generated IDE project; not part of the pack
build/web-mobile/            web preview build
```

- `settings.json` sections **[4.0 src]**: `assets{server, remoteBundles, bundleVers, preloadBundles, projectBundles, …}`, `launch`, `engine{macros, engineModules}`, `screen`, `rendering`, `physics`, `plugins`, `profiling{showFPS}`. The server address is `assets.server` (the app sets it).
- Release = UUIDs compressed (`Build.Utils.decompressUuid` decodes), scripts minified, JSON merged.
- Runtime 404 after build: asset loaded by path but not in a bundle, failed import, or deleted dependency.
- Source of truth: commit `assets/` (with `.meta`), `settings/`, `extensions/`, `package.json`, `build-templates/`; `library/`, `temp/`, `build/` are disposable.

## Engine modules

The engine profile fixes them: a game cannot enable one, and using an absent module fails at runtime, not at compile time. Ids include `spine-3.8`/`spine-4.2`, `dragon-bones`, `physics-{ammo,physx,cannon,builtin}`, `physics-2d-{box2d,box2d-wasm,box2d-jsb,builtin}`. Builtin 3D physics has triggers only; builtin 2D has no rigidbodies or joints.

## Debugging and profiling

- Preview first: a scene that fails in preview fails in the build; script errors block `settings.json`.
- JS on device (debug build, same LAN): `devtools://devtools/bundled/js_app.html?v8only=true&ws=<device-ip>:6086/00010002-0003-4004-8005-000600070008`. **[4.0 src]** port 6086 (the manual's 5086/43086 are old; check the app log).
- `profiler.showStats()` or `profiling.showFPS` for FPS and draw calls.
