# Build machine

A pack is `build/<platform>-hub/data`: scripts, assets and settings. The app owns the engine and the native project, so **building packs needs no Xcode, Android SDK, NDK or Java**. Do not install them, and never fake `xcodebuild`, to get a pack. (Building the TapCraft app itself does need them; a game task never does.)

Needed: Node, Cocos Creator 4.0.0-beta.1 with `cocos` on PATH, and `zip`.

## Kit version

Linux builds and `--no-native` need kit **2.3.0** or newer: the installed kit has them when `node_modules/tapcraft/docs/linux.md` exists. On an older kit, an iOS pack needs a Mac with Xcode. Say so, and ask before updating the dependency.

## Command by machine

| Machine | Build |
|---|---|
| Mac with Xcode | `npx tapcraft build all` |
| Mac without Xcode | `npx tapcraft build ios --no-native`, then `npx tapcraft build android` |
| Linux (cloud, CI) | set up as `node_modules/tapcraft/docs/linux.md` says, then `npx tapcraft build all` |

Then `npx tapcraft check` and `npx tapcraft pack all` (add `--no-cdn` while `remote/` is not uploaded).

On a Mac without Xcode, plain `build ios` fails and `build all` stops at iOS. Android needs no flag.

**Installer prompt:** on a Mac without the Command Line Tools, `build ios --no-native` can still make Cocos run `xcode-select --install`, which opens Apple's installer. The pack does not need the tools: warn the user before the build and have them dismiss the prompt.

A nonzero exit is a failed build: fix it and rebuild; never pack, copy or publish what it left.

## Linux

`build` leaves out the Xcode project, starts `xvfb-run` and raises the Node heap itself: do not wrap or patch `cocos`.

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
