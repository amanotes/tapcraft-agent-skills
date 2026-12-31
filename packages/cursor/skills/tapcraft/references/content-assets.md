# Assets and content

The pack is small and offline-first; later content streams from immutable remote bundles.

## Project layout

```text
game.json
package.json                 "tapcraft": "npm:com.amanotes.tapcraft-kit@^2.3.0"
tsconfig.json                `tapcraft build` type-checks with it
assets/boot/                 start scene, tiny loading UI
assets/scripts/              all game scripts (no kit copy)
assets/core/                 local bundle, hub-local preset
assets/content/<bundle>/     remote bundles, no scripts
build-templates/native/application.ejs
files/data/                  runtime JSON
files/assets/                raw files loaded by URL
settings/cocos.config.json
```

New project: `npx com.amanotes.tapcraft-kit@^2.3.0 create <slug>`. Existing: `npx com.amanotes.tapcraft-kit@^2.3.0 init`, then `npm install`. Re-run `init` after a kit update so kit-owned templates match.

## Local or remote

1. Keep boot, loading UI, menu, first level/song, shared UI/SFX, and anything needed in the first 30 seconds or offline in local bundles.
2. Group later content by one player decision (world, song, level set, shop section). Sizes: [limits](performance.md#size-limits).
3. Data that changes without a build may be JSON in `files/data/`, with a compatible local fallback. Never prefabs, textures, audio, Spine, scenes or scripts there; no art or audio from arbitrary URLs.

## Bundle rules

- Names are stable lowercase `[a-z0-9-]`.
- Remote bundles contain no scripts.
- An asset shared by bundles belongs in a higher-priority shared bundle ([why](cocos-creator/asset-bundles.md#priority-and-shared-assets)).
- Load SpriteFrames as `path/spriteFrame`, without extension.
- Keep `resources/` small: it is always packed.
- Texture presets `hub-art` / `hub-ui`; atlases at most 2048 px.

## Loader

```ts
import { AudioClip } from 'cc';
import { tc, Priority } from 'tapcraft';

const loaded = await tc.content.load('song-a', {
  priority: Priority.Critical,                     // default High
  onProgress: (p) => (bar.progress = p),           // 0..1
});
if (!loaded.ok) return showRetry(loaded.error.code); // NETWORK, TIMEOUT, UNKNOWN_BUNDLE, DEPENDENCY, …

const clip = await tc.content.asset(loaded.value, 'song', AudioClip);
if (!clip.ok) return showRetry(clip.error.code);    // NOT_FOUND, …

tc.content.prefetch('song-b');                     // disk only, Wi-Fi unless { anyNetwork: true }
tc.content.pin('song-a');
tc.content.release('song-a');
const songs = await tc.content.json<Song[]>('data/songs.json');
if (songs.ok && songs.value.stale) showOfflineBadge(); // network failed: last good copy in songs.value.data
const bannerUrl = tc.content.url('assets/banner.json');
```

- `load` resolves dependency bundles first, retries after 0.5/1.5/4 s, and fails with `TIMEOUT` after a 15 s stall. A `DEPENDENCY` error names the bundle in `message`.
- Each `ok` load takes one reference (so does `asset` when given a bundle name). Pair each with one `release`, after destroying the nodes that use it.
- `prefetch` downloads without decoding; off Wi-Fi it returns `UNAVAILABLE` unless `anyNetwork`.
- Free game pools in `tc.lifecycle.onMemoryWarning`; the kit then trims idle bundles.
- `loaded.value` is the engine's `AssetManager.Bundle`: use its `loadDir`, `preloadDir`, `preloadScene`, `loadScene` (then `director.runScene`) and `get` for what `asset` does not cover. Release through `tc.content.release`, never `removeBundle`.
- A loose image or audio file has no kit loader: `assetManager.loadRemote(tc.content.url('assets/x.png'), cb)` (pass `{ ext: '.png' }` when the URL has no extension). It gives raw types only (`ImageAsset`, `AudioClip`), has none of the kit's retries, and you `addRef`/`decRef` it. `tapcraft check` warns; that warning is expected.
- The kit retries itself and sets `assetManager.downloader.maxRetryCount = 0`. Downloader settings are global and change the kit's loads too: leave them, and steer with `priority`, `prefetch` and `onProgress`.
- Remote content needs a local placeholder, visible retry and a way back to local play. A missing skin or song never blocks the menu.

## Disk cache [4.0 src]

- Every remote file is stored under `<writablePath>/gamecaches/<bundle>/…` (one folder per game; survives restarts and pack updates). Lookup: pack → cache → download. A cached bundle loads in airplane mode.
- The cache is keyed by URL, never revalidated, has no size limit and is always on. A changed file needs a new URL (`md5Cache` gives it one); never change a published file in place.
- `release` frees memory, not disk. The OS or app can clear the cache, so always handle `load` failure.
- Never clear the cache, and never keep your own copy of downloaded files (`tc.storage`, `localStorage`).

## Designing songs and levels

- One song = one bundle `song-<id>` (audio, chart, song art). The song list is JSON in `files/data/`, so a new song needs no new pack. Tutorial and day-one offline songs are local.
- Prefetch when the player opens a song detail or scrolls near it; release after the song unless a replay is likely; `pin` only the song playing.
- Shared song UI, hit sounds and note skins go in a higher-priority shared bundle (or local), not in each song.
- Levels go in packs by progress (`levels-001-030` local, `levels-031-090` remote…), not one bundle per level or one for all. Shared level art goes in a shared bundle.
- In pack *n*, prefetch *n + 1* about two thirds through; release *n − 1* after leaving it.
