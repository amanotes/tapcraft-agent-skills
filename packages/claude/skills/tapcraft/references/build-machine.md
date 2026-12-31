# Build machine

A pack is `build/<platform>-hub/data`: scripts, assets and settings. The TapCraft app is the native host, so developing and publishing a game needs **no Xcode, Command Line Tools, git, Python, Android SDK, NDK or Java**, and nobody builds a native app. Never install them or fake `xcodebuild` for a game task.

Needed: Node, the Cocos CLI 0.2.0-beta.1 (engine 4.0.0-beta.1) as `cocos` on PATH, and `zip`. No Cocos Creator install is needed: there is no editor download for this engine, and Creator 3.x is something else.

## Check

| Tool | Command | Expected | Otherwise |
|---|---|---|---|
| Cocos CLI | `cocos --version` | `0.2.0-beta.1` | [set up](#set-up-macos). Another version, or the npm package `cocos-cli`: leave it installed, set up beside it, and ask before the new `cocos` takes its place on PATH |
| Node for the game | `node -v` | 18.17 or newer | use the Node 22.17.0 that the setup installs |
| zip | `zip -v` | `Zip 3.…` | part of macOS; Linux: `apt-get install zip` |
| Kit, in a game | `node_modules/tapcraft/package.json` `version` | 2.3.0 or newer | [kit version](#kit-version) |

The CLI runs only on Node 22; its wrapper calls its own 22.17.0, so the developer's other Node stays as it is.

## Set up (macOS)

**Ask before installing.** Say what it takes: about 1.1 GB of downloads, 5 GB of disk, 10 minutes; folders under `~/.local`; sources from nodejs.org, GitHub (`cocos`), npm registries (Cocos also locks `registry.npmmirror.com`) and download.cocos.com (tools over plain HTTP). Tested on Apple Silicon; on an Intel Mac, say it is untested and use the `darwin-x64` Node.

Run as one script. It downloads with `curl`, so nothing needs git or a compiler.

```bash
set -e
NODE=$HOME/.local/node-v22.17.0-darwin-arm64
CLI=$HOME/.local/src/cocos-cli-0.2.0-beta.1
DL=$HOME/.local/tapcraft-dl
mkdir -p "$HOME/.local/bin" "$CLI/packages/engine/native/external" "$DL" && cd "$DL"

curl -fsSLO https://nodejs.org/dist/v22.17.0/node-v22.17.0-darwin-arm64.tar.gz
curl -fsSL https://nodejs.org/dist/v22.17.0/SHASUMS256.txt | grep ' node-v22.17.0-darwin-arm64.tar.gz$' | shasum -a 256 -c -
tar -xzf node-v22.17.0-darwin-arm64.tar.gz -C "$HOME/.local"

curl -fsSL -o cli.tar.gz https://github.com/cocos/cocos-cli/archive/refs/tags/0.2.0-beta.1.tar.gz
curl -fsSL -o engine.tar.gz https://github.com/cocos/cocos4/archive/refs/tags/4.0.0-beta.1.tar.gz
curl -fsSL -o external.tar.gz https://github.com/cocos/cocos-engine-external/archive/refs/tags/v4.0.0-10.tar.gz
shasum -a 256 -c - <<'SUMS'
7a7fdfced037370785ffdbfa0f2ccbd088519ef532b125380da2f3ef06e4be52  cli.tar.gz
84cc6e84b4d69f36d47a9929475a0abc469bb27e1a151b6c8c623fdd7077932f  engine.tar.gz
164f46cecf6acd3928c8ddcb4c7f2f17e3a7def97bf742068328f094612258b2  external.tar.gz
SUMS
tar -xzf cli.tar.gz -C "$CLI" --strip-components 1
tar -xzf engine.tar.gz -C "$CLI/packages/engine" --strip-components 1
tar -xzf external.tar.gz -C "$CLI/packages/engine/native/external" --strip-components 1

export PATH="$NODE/bin:$PATH" FORCE_UPDATE=true COCOS_STRICT_TOOL_DOWNLOADS=true
export npm_config_strict_ssl=true   # cocos-cli's .npmrc turns TLS checks off
(cd "$CLI/packages/engine" && npm install --no-audit --no-fund)
cd "$CLI"
npm pkg set dependencies.gl=8.1.6   # see below
npm install --no-audit --no-fund    # also compiles the CLI and fetches its tools

printf '#!/bin/sh\nexec "%s/bin/node" "%s/dist/cli.js" "$@"\n' "$NODE" "$CLI" > "$HOME/.local/bin/cocos"
chmod +x "$HOME/.local/bin/cocos"
"$HOME/.local/bin/cocos" --version
rm -rf "$DL"
```

`gl` 8.1.6 is the one change to Cocos' sources: the version it pins (9.0.0-rc.10) has no macOS binary and would need Python and a C++ compiler. Pack data was byte-identical to a compiled CLI. Do not take another `gl` version: 9.0.0-rc.3 is killed by macOS.

Then put the tools on PATH in `~/.zshrc` (ask first), and open a new shell:

```bash
export PATH="$HOME/.local/bin:$PATH"
# only when the developer has no Node 18.17+ of their own:
export PATH="$HOME/.local/node-v22.17.0-darwin-arm64/bin:$PATH"
```

`npm install` messages about `fsevents`, `python` or `brew` are harmless when it exits 0. A failed step: fix its cause and run the script again; never install a compiler to get past it.

### Prove it

In a new folder (an existing game: from its root, start at `npm install`):

```bash
npx --yes com.amanotes.tapcraft-kit@^2.3.0 create my-game && cd my-game && npm install
npx tapcraft build all && npx tapcraft check && npx tapcraft pack all --no-cdn
```

Done when `check` prints `OK` and both zips are in `build/`. The `ERROR [buildPolyfillsCommand]` and `[buildEngineCommand]` lines from Cocos are normal when the command exits 0.

### Connect the TapCraft MCP

The plugin adds the `tapcraft` MCP server; the developer signs in by hand (Claude Code: `/mcp` → `tapcraft` → authenticate; Cursor: Settings → MCP). Then call `whoami`: done when it names them and their studio.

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
