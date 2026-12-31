# Build machine

A pack is `build/<platform>-hub/data`: scripts, assets and settings. The TapCraft app is the native host, so building, checking, packing and publishing a game needs **no Xcode, Android SDK, NDK or Java**, and nobody builds a native app. Never install them or fake `xcodebuild` for a game task. Setting up the Cocos CLI, once per machine, may need the Command Line Tools ([below](#set-up-macos)).

Needed: Node 18.17+, `zip`, and the Cocos CLI 0.2.0-beta.1 (engine 4.0.0-beta.1) as `cocos` on PATH. No Cocos Creator install provides it.

## Check

| Tool | Command | Expected | Otherwise |
|---|---|---|---|
| Cocos CLI | `cocos --version` | `0.2.0-beta.1` | [set up](#set-up-macos); leave another version installed and ask before the new `cocos` takes its place |
| Node | `node -v` | 18.17 or newer | install it |
| zip | `zip -v` | `Zip 3.…` | part of macOS; Linux: `apt-get install zip` |
| Kit, in a game | `node_modules/tapcraft/package.json` `version` | 2.3.0 or newer | [kit version](#kit-version) |

## Set up (macOS)

Ask before installing anything. Follow the README of [github.com/cocos/cocos-cli](https://github.com/cocos/cocos-cli/tree/0.2.0-beta.1) at tag `0.2.0-beta.1`, unmodified. What must match:

- CLI tag `0.2.0-beta.1`; engine `4.0.0-beta.1`.
- Node 22 (tested 22.17.0) runs the CLI. `cocos` takes the first `node` on PATH: if the developer's default is another major, wrap `cocos` to call Node 22.
- The npm package `cocos-cli` is something else.
- The official setup needs git, Python and a C++ compiler. On macOS the Command Line Tools provide them; full Xcode is not needed, although the README lists it. Check with `xcode-select -p` first: a path means they are there, so install nothing; only on an error run `xcode-select --install` (no Apple ID needed).

### Prove it

```bash
npx --yes com.amanotes.tapcraft-kit@^2.3.0 create my-game && cd my-game && npm install
npx tapcraft build all && npx tapcraft check && npx tapcraft pack all --no-cdn
```

Done when `check` prints `OK` and both zips are in `build/`. Cocos `ERROR [build…]` lines are normal when the command exits 0.

### Connect the TapCraft MCP

The developer signs in to the plugin's `tapcraft` MCP (Claude Code: `/mcp`; Cursor: Settings → MCP). Done when `whoami` names them and their studio.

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

Set the machine up as `node_modules/tapcraft/docs/linux.md` says; before a game exists, read [the same file in the kit package](https://www.npmjs.com/package/com.amanotes.tapcraft-kit). `build` starts `xvfb-run` and raises the Node heap itself: do not wrap or patch `cocos`.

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

Without a phone: make the Web Mobile build with the command in `docs/linux.md` (macOS: the same without `xvfb-run -a`), run `npx tapcraft serve --no-tunnel`, and open `/simulator` in headless Chromium. This checks play, layout, lifecycle and rotation, not native textures, audio latency, frame time or memory: report those as untested, and keep the [device checklist](dev-loop.md#device-checklist) for a release.
