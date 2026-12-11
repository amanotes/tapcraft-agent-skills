# Assets and content on TapCraft

TapCraft asset policy is stricter than normal Cocos development. The installed pack is small and offline-first; later content streams from immutable remote bundles.

## Project layout

```text
game/
├── game.json
├── package.json               "tapcraft": "npm:com.amanotes.tapcraft-kit@^2.1.0"
├── tsconfig.json              `tapcraft build` type-checks with it
├── assets/
│   ├── boot/                  start scene and tiny loading UI
│   ├── scripts/               all game scripts (no kit runtime copy)
│   ├── core/                  local bundle, hub-local preset
│   └── content/
│       ├── shared/            shared remote assets
│       └── song-a/            remote content bundles, no scripts
├── build-templates/native/application.ejs
├── files/
│   ├── data/                  runtime JSON
│   └── assets/                supported raw files
└── settings/cocos.config.json
```

Run `npx com.amanotes.tapcraft-kit@2.1.0 create <slug>` for a new project. For an existing one run `npx com.amanotes.tapcraft-kit@2.1.0 init`, then `npm install`: `init` adds the `tapcraft` alias to `dependencies` and copies the application template and presets. Re-run `init` after a kit update so kit-owned templates match. The kit runtime lives in `node_modules`; a game still holding `assets/scripts/hub/` is on kit 2.0 or older ([migration.md](migration.md)).

## Decide local versus remote

1. Every Cocos asset belongs to a bundle.
2. Keep boot, loading UI, menu, first level/song, shared UI/SFX, and anything needed during the first 30 seconds or offline in local bundles.
3. Group later content by one player decision: a world, song, level set, or shop section.
4. Prefer 1–5 MB per remote bundle; hard limit 20 MB. One remote file is at most 2 MB; all remote content is at most 250 MB.
5. Data that changes without a build may be JSON in `files/data/`; include a compatible local fallback.

Do not place prefabs, textures, audio, Spine, scenes, or scripts in `files/data`. Do not fetch art/audio from arbitrary URLs.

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

tc.content.prefetch('song-b');                     // Promise<Result>: disk only, Wi-Fi unless { anyNetwork: true }
tc.content.pin('song-a');
tc.content.release('song-a');
const songs = await tc.content.json<Song[]>('data/songs.json');
if (songs.ok && songs.value.stale) showOfflineBadge(); // network failed: last good copy in songs.value.data
const bannerUrl = tc.content.url('assets/banner.json');
```

- Handle every `Result`; do not assume network success. Errors are `ErrorCode` values: `UNKNOWN_BUNDLE`, `NETWORK`, `TIMEOUT`, `DEPENDENCY` (the failing dependency is named in `message`), `NOT_FOUND`, `PARSE`.
- `tc.content.load` resolves dependency bundles first, retries after 0.5/1.5/4 s, and fails with `TIMEOUT` after a 15 s stall.
- Each `ok` load takes one reference; `tc.content.asset('song-a', …)` with a bundle name loads the bundle first and takes one too. Pair every reference with one `tc.content.release`.
- Prefetch downloads but does not decode; instantiate/decode at a natural break. It returns `UNAVAILABLE` off Wi-Fi unless `anyNetwork`.
- Destroy nodes and game references before `tc.content.release`.
- Free game-owned pools in `tc.lifecycle.onMemoryWarning`; the kit trims idle bundles itself afterwards.
- Never clear the engine download cache manually.

## Remote cache: designing songs and levels

Cocos keeps every remote file it downloads on disk, and TapCraft relies on that so content downloaded once plays offline afterwards. Know how the cache behaves before you cut songs and levels into bundles.

**How the native cache works [4.0 src]**

- Each downloaded file is stored under `<writablePath>/gamecaches/<bundle>/…` (the app gives every game its own writable folder; the cache survives app restarts and pack updates) and indexed in `gamecaches/cacheList.json` (written about 2 s after the last download; the kit writes it before the game unloads).
- Lookup order on every load: in the pack → in the disk cache → download into the cache. Once a song or level bundle is in the cache, `tc.content.load` works in airplane mode, also after the app restarts.
- The cache is **keyed by URL and never revalidated**, always on, with no size limit. `md5Cache` makes every changed file a new URL, so a new build fetches only what changed; old files stay on disk until the cache is cleared.
- `tc.content.release` frees **memory** (assets and the loaded bundle), not disk. A released bundle loads again from disk without network.
- `tc.content.prefetch` downloads into the disk cache without decoding (Wi-Fi only unless `{ anyNetwork: true }`). The next `tc.content.load` reads from disk.

**Song design (one song = one remote bundle)**

- Bundle per song: `song-<id>` holding the audio clip, chart/beatmap asset and song-specific art. The song list itself is JSON in `files/data/` (`tc.content.json('data/songs.json')`), so a new song needs no new pack.
- First songs (the tutorial song and anything playable offline on day one) stay local.
- When the player opens a song detail or the list scrolls near it, `tc.content.prefetch('song-<id>')`; `tc.content.load` at play time then reads from disk.
- Show "downloaded" state honestly: a song played or prefetched once is cached, but the cache can be cleared by the OS or the app, so always handle `load` failure with retry, never assume it is still there.
- Shared song UI, hit sounds and note skins go in a higher-priority shared bundle (or local), not copied into every song bundle.
- After a song ends, release it (`tc.content.release`) unless the player is likely to replay; `pin` only the song currently playing.

**Level design (level packs, not one bundle per level)**

- Group levels into packs by player progress, e.g. `levels-001-030` (local), `levels-031-090`, `levels-091-150` (remote). One bundle per level means hundreds of small manifests and requests; one bundle for all levels means a huge first download.
- Level layouts that are pure data can be JSON inside the pack bundle; level art shared across packs belongs in a shared bundle so each pack stays small.
- While the player is in pack *n*, prefetch pack *n + 1* when they pass about two thirds of it; release pack *n − 1* after they leave it.
- Never change a published level in place: a fix ships as new md5 files in a new build (the old cached file is never refetched at the same URL).

**What not to do**

- Do not call `assetManager.cacheManager.clearCache()` / `clearLRU()` or delete `gamecaches`: it throws away every downloaded song and level, breaks offline play and costs the player data. Cache housekeeping belongs to the app.
- Do not use `assetManager.loadRemote` with your own URLs to "cache" art or audio; it bypasses bundles, md5 versioning and the kit's retries.
- Do not cache downloaded bytes yourself in `tc.storage` or `localStorage`.

Details: [cocos-creator/asset-bundles.md](cocos-creator/asset-bundles.md) §6 (caching) and §7 (releasing memory); Cocos manual <https://docs.cocos.com/creator/4.0/manual/en/asset/cache-manager.html>, <https://docs.cocos.com/creator/4.0/manual/en/asset/preload-load.html>, <https://docs.cocos.com/creator/4.0/manual/en/asset/release-manager.html>.

## Cocos bundle rules

- Bundle names are stable lowercase `[a-z0-9-]`.
- Remote bundles contain no scripts.
- An asset shared by bundles belongs in a higher-priority shared bundle.
- `md5Cache` is on (the kit build sets it); names and bundle manifests become immutable/versioned.
- Load SpriteFrames as `path/spriteFrame`, without a file extension.
- Keep `resources/` small because it is always packed.
- Use kit texture presets `hub-art` and `hub-ui`; cap atlases at 2048 px.

## Required failure behavior

Remote content must have a local placeholder, visible retry, and a route back to playable local content. A missing shop skin or song must not block the menu or crash the game.
