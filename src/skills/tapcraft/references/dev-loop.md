# Build, check, and device loop

Run from the game root. The CLI comes from the project's `tapcraft` dependency.

## Build

```bash
npx tapcraft build ios|android|all
```

The kit type-checks first (`tsc`; the Cocos CLI's own type check checks nothing), then applies the engine profile, release settings, `md5Cache`, texture presets, orientations and the native template. Output is `build/<platform>-hub/data/`. No native tools are needed; kit version and Linux: [build-machine.md](build-machine.md).

## Check

```bash
npx tapcraft check          # --json for tools
```

Errors block release, e.g.:

- invalid `game.json`, engine/profile mismatch, non-kit, stale or unfinished build;
- `./hub/…` imports or the kit 2.0 `Tapcraft` API;
- offline start depending on a remote bundle; missing bundle config/dependency; scripts in remote content; compression failure;
- forbidden exit, bridge, path and hot-update APIs; debug hosts, localhost/private IPs or debug flag files;
- sizes over the [limits](performance.md#size-limits).

Review every warning: sizes near a limit, large/uncompressed images, large WAV files, metadata, hard-coded CDN hosts, `assetManager.loadBundle`/`loadRemote` in game scripts, `playOneShot`, missing `tc.ready()`.

## Serve and simulator

```bash
npx tapcraft serve
```

In the internal TapCraft app, set Dev content server to the printed URL. Rebuild and restart the server after content changes.

`/simulator` runs the **Web Mobile** build (`build/web-mobile`; Creator: Project → Build → Web Mobile, or without Creator see [build-machine.md](build-machine.md)) in phone and iPad frames on the mock host, with safe-area overlay, home/back/return, lifecycle status and live rotation. Kit logs: `?tapcraftDebug=1` or `tc.debug = true`.

## Tests without the app

```ts
import { tc, Orientation } from 'tapcraft';
import { createTestHost } from 'tapcraft/testing';

const host = createTestHost({          // also: platform, locale, country, deviceTier, safeArea
  orientation: Orientation.Portrait,
  adFill: { level_end: false },        // or true / false for every placement
  storage: { progress: '{"best":3}' },
  capabilities: { haptics: 1 },
});
host.press('home');                    // onPause(AppMenu); 'return' resumes, 'back' asks to leave
host.rotate(Orientation.Landscape);
host.background(); host.foreground(); host.memoryWarning();
host.setAdFill('revive', false);
host.sent;                             // messages the game sent: { method, args }
host.dispose();
```

## Profile and find leaks

- On a device (internal TapCraft app, iOS and Android): 10 quick taps on the **Profile** title → **Show FPS overlay** (FPS and RAM). Store builds have no developer menu.
- Draw calls: `profiler.showStats()` from `cc`; remove it before release.
- Leaks: enter and leave the same content several times and compare overlay RAM and `assetManager.assets.count` after each round; a steady rise is a retained asset ([releasing memory](cocos-creator/asset-bundles.md#releasing-memory)). For retained JS objects, compare heap snapshots of the Web Mobile build in Chrome DevTools.

## Device checklist

- [ ] Airplane mode reaches menu and first gameplay.
- [ ] Platform loading hides only after the local loading UI draws.
- [ ] `tc.ready()` fires once, when menu input works.
- [ ] Remote failure shows placeholder/retry without blocking local play.
- [ ] Gameplay holds target frame time without decode hitches.
- [ ] Memory returns near baseline after leaving content.
- [ ] Twenty exit/relaunch cycles preserve storage and do not grow memory.
- [ ] Background/resume and ads pause gameplay and every audio path.
- [ ] With several orientations: rotating (device and `setOrientation`) keeps layout and safe area right and never pauses play.
- [ ] Release logs have no hot-loop spam or uncaught errors.
- [ ] iOS and Android both load the same remote bundles.

Preview, simulator and unit tests do not replace this device loop.
