# Build, check, and device loop

Run commands from the game root. The CLI comes from the project's `tapcraft` dependency (`npm:com.amanotes.tapcraft-kit@^2.1.0`).

## Build

```bash
npx tapcraft build ios
npx tapcraft build android
npx tapcraft build all
```

The kit first runs `tsc -p tsconfig.json --noEmit` (the Cocos CLI's own type check checks nothing), so a type error fails the build. It then applies the engine profile, release settings, `md5Cache`, texture presets, the orientations from `game.json`, and the native application hook. Output is `build/<platform>-hub/data/`. On Linux or without Xcode: [cloud-linux.md](cloud-linux.md).

## Check

```bash
npx tapcraft check
npx tapcraft check --json
```

Errors block release. Typical errors include:

- invalid `game.json` (`orientation` not in `orientations`), engine/profile mismatch, or non-kit build;
- a game script that imports `./hub/…` or the kit 2.0 `Tapcraft` API (the message says how to migrate);
- offline start depending on a remote bundle;
- missing bundle config/dependency, scripts in remote content, or compression failure;
- forbidden exit, bridge, path, and hot-update APIs;
- pack over 15 MB, remote bundle over 20 MB, remote file over 2 MB, or total remote over 250 MB;
- debug hosts, localhost/private IPs, or debug flag files in a release.

Warnings require human review: pack over the 8 MB target, remote bundle over 5 MB, large/uncompressed images, large WAV files, metadata, hard-coded CDN hosts, direct `assetManager.loadBundle` / `loadRemote` in game scripts (use `tc.content`), and a missing `tc.ready()`.

## Serve and simulator

```bash
npx tapcraft serve
```

The server exposes a dev URL and `dev.json` shaped like the CDN. In the internal TapCraft app, set Dev content server to the printed URL. Rebuild and restart the server after content changes.

`GET /simulator` runs the Cocos **Web Mobile** build (`build/web-mobile`, from Creator: Project → Build → Web Mobile; without Creator, with the CLI, see [cloud-linux.md](cloud-linux.md)) in iPhone, Android phone, and iPad frames on the preview mock host: safe-area overlay, home/back/return buttons, lifecycle status, an initial-orientation selector (reloads the game), and a **rotate** button that rotates the running game live. `tc.screen.setOrientation` rotates the simulated frame too. Add `?tapcraftDebug=1` to a preview URL (or set `tc.debug = true`) for kit logs.

## Tests without the app

`tapcraft/testing` binds `tc` to a fake host so game logic runs in a unit test:

```ts
import { tc, Orientation } from 'tapcraft';
import { createTestHost } from 'tapcraft/testing';

const host = createTestHost({
  orientation: Orientation.Portrait,
  adFill: { level_end: false },              // or true / false for every placement
  storage: { progress: '{"best":3}' },
  capabilities: { haptics: 1 },
});
host.press('home');                          // onPause with PauseReason.AppMenu; 'return' resumes, 'back' asks to leave
host.rotate(Orientation.Landscape);          // screen.change: orientation and safe area Signals update
host.background(); host.foreground(); host.memoryWarning();
host.setAdFill('revive', false);
host.sent;                                   // messages the game sent, e.g. { method: 'lifecycle.gameReady', args }
host.dispose();                              // unbind tc
```

Other options: `platform`, `locale`, `country`, `deviceTier`, `safeArea`. `setOrientation` rotates at once on the test host.

## Device checklist

- [ ] Airplane mode reaches menu and first gameplay.
- [ ] Platform loading hides only after the local loading UI draws.
- [ ] `tc.ready()` fires once, when menu input works.
- [ ] Remote failure shows placeholder/retry without blocking local play.
- [ ] Gameplay sustains target frame time without decode hitches.
- [ ] Memory returns near baseline after leaving content.
- [ ] Twenty exit/relaunch cycles preserve storage and do not grow memory.
- [ ] Background/resume and ads pause gameplay and every audio path.
- [ ] With more than one orientation: rotating (device and `setOrientation`) keeps layout and safe area right and never pauses play.
- [ ] Release logs have no hot-loop spam or uncaught errors.
- [ ] iOS and Android both load the same logical remote bundles.

Preview, simulator, and unit tests are useful but do not replace this native loop.
