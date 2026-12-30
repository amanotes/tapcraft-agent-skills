# Build on Linux (cloud machine, CI)

Read this when the machine is not a Mac, or is a Mac without Xcode. A pack is `build/<platform>-hub/data`; the app owns the engine and the native project, so iOS and Android packs need neither Xcode nor the Android SDK. Never install them, and never fake `xcodebuild`, to get a pack.

## Check the kit first

Linux support is in the kit when `node_modules/tapcraft/docs/linux.md` exists. Read that file: it is the setup and the limits for the installed version. When it is missing (kit 2.2.0 and older), `tapcraft build ios` fails on Linux: say so and ask before updating the dependency.

## Build

```bash
npx tapcraft build all
npx tapcraft check
npx tapcraft pack all --no-cdn     # drop --no-cdn once remote/ is uploaded
```

- The kit leaves out the Xcode project, starts `xvfb-run` and raises the Node heap itself. Do not wrap or patch the `cocos` command for these.
- A nonzero exit is a real failure. Never pack or publish what it left behind, and never copy `data/` out of a failed build.
- On a Mac without Xcode: `npx tapcraft build ios --no-native`.

## When it fails

| Message | Cause |
|---|---|
| `needs an X display on Linux` | `xvfb` is not installed |
| `texture compression did not run` (check) | no Linux `astcenc` in the Cocos CLI: `docs/linux.md` says which one and where |
| `Cocos was killed` | usually out of memory: run fewer builds at once, or use a larger machine |
| `left an incomplete pack` | Cocos stopped partway: read the errors above it in the log |
| `could not import N assets` | the named assets need a macOS or Windows converter: replace `.fbx` with `.glb`, or build on a Mac |
| `not a finished tapcraft build` (pack), `older than the last one, which failed` (check) | the last build failed: fix it and build again |
| `zip failed` | `zip` is not installed |
| errors for `default_skybox.hdr`, `primitives.fbx` on the first import | expected on Linux; ignore them when the game uses neither |

## Content rules on Linux

- Texture presets: only `hub-art` and `hub-ui`. Models as `.glb`; no `.fbx`, no `.hdr` skybox.
- Build one platform at a time in a project folder: Cocos locks the project. For parallel builds, use a copy per platform.

## Verify without a phone

Make the Web Mobile build with the CLI (command in `docs/linux.md`), then `npx tapcraft serve --no-tunnel` and open `/simulator` in headless Chromium. This checks play, layout, lifecycle and rotation. It does not check native textures, device audio latency, frame time or memory: list those as untested, and keep the device checklist in [dev-loop.md](dev-loop.md) for a release.
