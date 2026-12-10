# Platform services (`tc`)

Game code calls `tc` from the `tapcraft` package; only the kit talks to the app. Keep platform calls behind small game-owned adapters, and test them with `createTestHost` ([dev-loop.md](dev-loop.md#tests-without-the-app)).

```ts
import { tc, AdFormat, HapticImpact, HapticNotify, LifecycleState, Orientation, RewardedStatus } from 'tapcraft';

tc.lifecycle.hidePlatformLoading();                              // optional, once your loading UI shows
tc.ready();                                                      // once, when the menu accepts input

const offState = tc.lifecycle.state.watch((s) => hud.setPaused(s === LifecycleState.Paused));
const offPause = tc.lifecycle.onPause((e) => app.pause(e.reason)); // PauseReason: AppMenu | Background | Ad | Exit | System
const offResume = tc.lifecycle.onResume(() => app.resume());       // call every unsubscribe in onDestroy
tc.lifecycle.onBeforeUnload(() => tc.storage.setJson('run', run)); // sync and short; written after the callbacks
tc.lifecycle.onMemoryWarning(() => pools.clear());               // the kit then drops idle bundles
tc.lifecycle.gameplayStart();
tc.lifecycle.gameplayStop();

const r = await tc.ads.showRewarded('revive');                   // Result<RewardedStatus>; settles when the ad closes
tc.ads.readyState(AdFormat.Rewarded, 'revive').watch((ready) => (badge.active = ready));

tc.haptics.impact(HapticImpact.Light);                           // Light | Medium | Heavy | Rigid | Soft; no-op when unavailable
tc.haptics.notify(HapticNotify.Success);                         // Success | Warning | Error
tc.haptics.selection();
tc.haptics.pattern([{ time: 0, intensity: 1 }]);                 // ≤ 2 s, ≤ 16 events

const { platform, locale, country, deviceTier } = tc.system;     // Platform, DeviceTier
tc.system.safeArea.watch((insets) => layout(insets));            // points (iOS) / dp (Android); safeAreaPx in pixels
tc.launch.source;                                                // LaunchSource: Explore | Search | Continue | Push | Staging | Dev
await tc.screen.setOrientation(Orientation.Landscape);           // must be in game.json orientations
tc.lifecycle.exit();                                             // writes storage, then leaves the game
```

Also on `tc`: `version` (kit), `protocol` (2), `debug` (kit logs; `?tapcraftDebug=1` in preview URLs), `game` (`id`, `version`, `build`, `buildId`, `channel`), `session` (`id`, `generation`).

## Results and enums

- Every async call returns `Result<T>` and never rejects: `{ ok: true, value, error: null }` or `{ ok: false, value: null, error: { code, message } }`. `code` is an `ErrorCode` (`UNAVAILABLE`, `INVALID_ARGS`, `BUSY`, `TIMEOUT`, `CANCELLED`, `INTERNAL`, `NOT_FOUND`, `NETWORK`, `UNKNOWN_BUNDLE`, `DEPENDENCY`, `PARSE`); `message` is for logs only.
- Enums are const objects (`RewardedStatus.Granted`) whose values are the wire strings; import them with `tc`. Members can be added in any 2.x: always handle a `default`.
- `Signal<T>`: `.value` is the current state; `.watch(cb)` calls `cb` now and on every change. `onX(cb)` events do not fire on subscribe. Both return an unsubscribe function.

## Supported baseline

| Surface | Kit 2.1 / app 0.0.3 |
|---|---|
| `tc.lifecycle`: ready, loading screen, pause/resume, gameplay, exit, before unload, memory warning | supported |
| `tc.ads` rewarded/interstitial | supported; handle every result. During development every app build serves a test ad (full-screen "Mock Ad", 3 s countdown, always ready) |
| `tc.storage` | supported; written to disk by the kit |
| `tc.system`: platform, locale, country, device tier, safe area | supported; device tier from device RAM, safe area in points (iOS) / dp (Android) |
| `tc.system.audioEnabled` | always `true` (the app has no sound setting yet) |
| `tc.launch`, `tc.game`, `tc.session` | supported |
| `tc.screen` | supported on app 0.0.3+; an older app answers `setOrientation` with `UNAVAILABLE` |
| `tc.haptics` (version 1) | supported on devices with a haptic engine or vibrator; no-op elsewhere |
| `tc.analytics`, `tc.iap`, `tc.profile`, `tc.remoteConfig` | typed, version 0: `available` is `false`, calls do nothing or return `UNAVAILABLE` |
| Banner, low-latency audio, sharing, external URLs, cloud saves | not offered |

Types do not prove a capability is enabled: check `.available` (and `.version` for a feature added later) before showing UI that depends on it, e.g. a shop button only when `tc.iap.available`. Platform calls must not crash gameplay when unavailable.

## Ads

- Placements are logical names such as `revive` and `level_end`.
- Rewarded is opt-in. Show the reward before the ad and grant only when `r.ok && r.value === RewardedStatus.Granted`.
- Interstitials occur only at natural breaks, never before first gameplay or while gameplay is active.
- Make at most one ad request at a time. Ad calls have no timeout: they settle when the ad closes. If a flow must not wait, race the call against your own timer and keep the UI consistent when the late result arrives.
- Pause all gameplay and audio while the platform reports pause reason `PauseReason.Ad`.
- Do not add a second pacing/capping policy; the platform owns it.

Results: `showRewarded` → `Result<RewardedStatus>` (`Granted | Cancelled | NoFill`); `showInterstitial` → `Result<InterstitialStatus>` (`Shown | Skipped | NoFill`); failures such as `UNAVAILABLE` or `INTERNAL` arrive as `error.code`. `tc.ads.readyState(format, placement)` is a Signal for the UI, not a guarantee; it is always `false` for an unsupported format. `tc.ads.available` is `false` when no format is supported.

### Rewarded (RW): revive offer

```ts
import { _decorator, Component, Node, Button } from 'cc';
import { tc, AdFormat, RewardedStatus, Unsubscribe } from 'tapcraft';
const { ccclass, property } = _decorator;

@ccclass('ReviveOffer')
export class ReviveOffer extends Component {
    @property(Node) adIcon: Node | null = null;     // "watch ad" badge on the button
    @property(Button) reviveButton: Button | null = null;
    onRevive: () => void = () => {};                // set by the gameplay controller
    onMessage: (text: string) => void = () => {};
    private busy = false;                           // one ad request at a time
    private offReady: Unsubscribe | null = null;

    show(): void {
        // The player is already out of the run: gameplayStop() was called on death.
        this.node.active = true;
        if (!this.offReady) {
            this.offReady = tc.ads.readyState(AdFormat.Rewarded, 'revive')
                .watch((ready) => { if (this.adIcon) this.adIcon.active = ready; });
        }
    }

    onDestroy(): void {
        if (this.offReady) this.offReady();
    }

    async onReviveTap(): Promise<void> {
        if (this.busy) return;
        this.busy = true;
        if (this.reviveButton) this.reviveButton.interactable = false;
        const result = await tc.ads.showRewarded('revive');      // settles when the ad closes
        this.busy = false;
        if (!this.node.isValid) return;                          // scene changed meanwhile
        if (this.reviveButton) this.reviveButton.interactable = true;

        if (!result.ok) {                                        // UNAVAILABLE, INTERNAL, …
            this.onMessage('No video available right now');      // offer stays; player may skip
            return;
        }
        switch (result.value) {
            case RewardedStatus.Granted:                         // grant only here
                this.node.active = false;
                this.onRevive();
                tc.lifecycle.gameplayStart();                    // reopen the run
                break;
            case RewardedStatus.NoFill:
                this.onMessage('No video available right now');
                break;
            default:                                             // Cancelled, or a status added later:
                break;                                           // no reward, keep the offer on screen
        }
    }
}
```

### Interstitial (IS): natural break after a level

```ts
async function onLevelComplete(level: number): Promise<void> {
    tc.lifecycle.gameplayStop();                     // interstitials are skipped while gameplay is open
    await showResultScreen(level);                   // player sees the result first
    await tc.ads.showInterstitial('level_end');      // continue for every result: Shown | Skipped | NoFill | error
    goToNextLevelOrMenu();
}
```

- Never show an interstitial before the first gameplay, on boot, or in the middle of a run.
- Do not check `readyState` or count levels before an interstitial; the platform paces and caps (`Skipped`).
- Audio and timers stop through `onPause` (reason `Ad`) and restart in `onResume`, not around the `await`.

### When a flow must not wait

```ts
const timeout = new Promise<'timeout'>((ok) => setTimeout(() => ok('timeout'), 8000));
const result = await Promise.race([tc.ads.showRewarded('double_coins'), timeout]);
// On 'timeout' continue without the reward; if the late result is Granted, grant it then
// (or document why not) so the UI never shows a reward the player did not get.
```

## Screen and safe area

- Allowed orientations come from `game.json` `orientations`; `setOrientation` to anything else returns `INVALID_ARGS` without asking the app.
- `await tc.screen.setOrientation(o)` settles after the engine resized; rotation does not pause the game. It returns `BUSY` while a full-screen ad shows and `TIMEOUT` when no resize came. Games are not expected to branch on these errors: keep the layout bound to the Signals instead.
- `tc.screen.orientation` and `tc.system.safeArea` / `safeAreaPx` update on every rotation or safe-area change, requested or not. `tc.screen.onOrientationChange(cb)` fires on changes only.

```ts
const offOrientation = tc.screen.orientation.watch((o) => this.layoutFor(o));   // now, then on every change
const offSafe = tc.system.safeArea.watch((insets) => this.applyInsets(insets));

async openReplay(): Promise<void> {
    await tc.screen.setOrientation(Orientation.Landscape);   // layout already follows the new size
    this.startReplay();
}
```

## Capabilities not offered

Create adapters with no-op/unavailable behavior rather than calling native APIs:

- low-latency or sample-accurate audio;
- in-app purchases, analytics, profile, and remote config until their `available` turns `true`;
- sharing and external URLs.

When a newer kit or app advertises one of these, read its changelog and platform contract before using it. Do not infer behavior from generic SDK documentation.
