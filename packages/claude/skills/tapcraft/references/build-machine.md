# Build machine

A pack is `build/<platform>-hub/data`: scripts, assets and settings. The TapCraft app is the native host, so developing and publishing a game needs **no Xcode, Command Line Tools, Android SDK, NDK or Java**, and nobody builds a native app. Never install them or fake `xcodebuild` for a game task.

Needed: Node, Cocos Creator 4.0.0-beta.1 with `cocos` on PATH, and `zip`.

## Kit version

This takes kit **2.3.0** or newer. Check `node_modules/tapcraft/package.json` `version`. On an older kit (it may fail on `build ios` without Xcode, or open Apple's installer), upgrade the kit instead of installing anything: ask before changing the dependency, then

```bash
npm install tapcraft@npm:com.amanotes.tapcraft-kit@^2.3.0
npx tapcraft init
```

## Build

macOS and Linux, same commands, no flags:

```bash
npx tapcraft build all       # or ios, android
npx tapcraft check
npx tapcraft pack all        # --no-cdn while remote/ is not uploaded
```

A nonzero exit is a failed build: fix it and rebuild; never pack, copy or publish what it left.

## Linux (cloud, CI)

Set the machine up as `node_modules/tapcraft/docs/linux.md` says. `build` starts `xvfb-run` and raises the Node heap itself: do not wrap or patch `cocos`.

- Texture presets: only `hub-art` and `hub-ui`. Models as `.glb`; no `.fbx`, no `.hdr` skybox.
- Build one platform at a time per project folder (Cocos locks the project); for parallel builds, one copy per platform.

| Message | Cause |
|---|---|
| `needs an X display on Linux` | `xvfb` is not installed |
| `texture compression did not run` (check) | no Linux `astcenc` in the Cocos CLI: `docs/linux.md` says which one and where |
| `Cocos was killed` | usually out of memory: fewer builds at once, or a larger machine |
| `left an incomplete pack` | Cocos stopped partway: read the errors above it |
| `could not import N assets` | those assets need a macOS or Windows converter: replace `.fbx` with `.glb`, or build on a Mac |
| `not a finished tapcraft build` (pack), `older than the last one, which failed` (check) | the last build failed: fix it and rebuild |
| `zip failed` | `zip` is not installed |
| errors for `default_skybox.hdr`, `primitives.fbx` on first import | expected; ignore when the game uses neither |

Without a phone: make the Web Mobile build with the command in `docs/linux.md`, run `npx tapcraft serve --no-tunnel`, and open `/simulator` in headless Chromium. This checks play, layout, lifecycle and rotation, not native textures, audio latency, frame time or memory: report those as untested, and keep the [device checklist](dev-loop.md#device-checklist) for a release.
