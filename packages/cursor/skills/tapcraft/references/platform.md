# The Tapcraft SDK

Game code imports `Tapcraft` from `./hub/tapcraft` and nothing from `./hub/vendor/`. Results are values, never rejections: every call settles. Keep SDK calls behind small game-owned ports (`AdsPort`, `HapticsPort`) so tests can use fakes. Types and rules: `docs/sdk.md` and `docs/api.md` in the kit package.

```ts
import { Tapcraft } from './hub/tapcraft';

await Tapcraft.init();                                   // first; resolves { ok, provider, reason }, opens saves
Tapcraft.lifecycle.firstFrameReady();
Tapcraft.lifecycle.hidePlatformLoadingScreen();
Tapcraft.lifecycle.gameReady();                          // the menu accepts input

const offPause = Tapcraft.lifecycle.onPause((e) => app.pause(e.reason)); // hubMenu | background | ad | exit | system
const offResume = Tapcraft.lifecycle.onResume(() => app.resume());       // call both in onDestroy
Tapcraft.lifecycle.gameplayStart();
Tapcraft.lifecycle.gameplayStop();
Tapcraft.lifecycle.requestExit();
const outcome = (await Tapcraft.ads.showRewarded('revive')).outcome; // grant only on 'granted'
Tapcraft.caps.get('haptics')?.impact('light');           // null without a haptic engine
const { platform, locale, country, deviceTier, safeArea } = Tapcraft.system;
Tapcraft.launch.source;                                  // explore | search | continue | deeplink | push | staging | dev
```

Boot steps run once each, in order; a later step sends the skipped earlier ones. A game that skips `hidePlatformLoadingScreen()` keeps the app's loading screen until `gameReady()`; after 20 s the app hides it and reports a timeout.

## Surfaces

| Surface | Kit 2.0.0 |
|---|---|
| `Tapcraft.lifecycle` | boot steps, `gameplayStart/Stop`, `requestExit`, `onPause`/`onResume` (`paused` says whether you are between them), `onBeforeUnload`, `onMemoryWarning`. Saves are flushed before your pause handler runs |
| `Tapcraft.ads` | `showRewarded`, `showInterstitial`, `isReady`, `isSupported`, `onReadyChange`. In development every app build serves a test ad (full-screen "Mock Ad", 3 s countdown, always ready) |
| `Tapcraft.storage` | synchronous key-value, value ≤ 1 MiB, game ≤ 5 MiB; games usually use `saves`, its buffered layer |
| `Tapcraft.system` | `platform`, `locale`, `country`, `deviceTier`, `safeArea` (points on iOS, dp on Android), `safeAreaPx`, `audioEnabled`. Defaults before `init()` |
| `Tapcraft.caps.get('haptics')` | `impact(light\|medium\|heavy\|rigid\|soft)`, `notify(success\|warning\|error)`, `selection()`, `pattern(events)` (≤ 2 s, ≤ 16 events); the app's haptics setting can mute it |
| `analytics`, `iap`, `profile`, `remoteConfig` | typed, `caps.get` is `null` until an app ships them: use no-op adapters |
| Banners, low-latency audio, sharing, cloud saves | not in 2.0 |

Use `Tapcraft.caps.has(id, minVersion)` before relying on a capability, and handle every outcome (`unavailable`, `cancelled`, `skipped`, `noFill`, `error`) as normal: platform calls never crash gameplay. Handle an outcome you do not know like `error`.

Place UI inside `Tapcraft.system.safeArea`.

## Ads

- Placements are logical names such as `revive` and `level_end`.
- Rewarded is opt-in. Show the reward before the ad and grant only on `'granted'`.
- Interstitials occur only at natural breaks, never before first gameplay or while gameplay is open.
- One ad request at a time. Ad calls have no timeout: they settle when the ad closes. If a flow must not wait, race the call against your own timer and keep the UI consistent when the late result arrives.
- Pause all gameplay and audio while the pause reason is `ad`.
- The platform owns pacing and capping; add no second policy.

Outcomes: `showRewarded` → `granted | cancelled | noFill | unavailable | error`; `showInterstitial` → `shown | skipped | noFill | unavailable | error`. `isReady` is a hint for the UI, not a guarantee.

### Rewarded (RW): revive offer

```ts
import { _decorator, Component, Node, Button } from 'cc';
import { Tapcraft } from './hub/tapcraft';         // assets/scripts/hub is kit-owned
const { ccclass, property } = _decorator;

@ccclass('ReviveOffer')
export class ReviveOffer extends Component {
    @property(Node) adIcon: Node | null = null;     // "watch ad" badge on the button
    @property(Button) reviveButton: Button | null = null;
    onRevive: () => void = () => {};                // set by the gameplay controller
    onMessage: (text: string) => void = () => {};
    private busy = false;                           // one ad request at a time

    show(): void {
        // The player is already out of the run: gameplayStop() was called on death.
        this.node.active = true;
        if (this.adIcon) this.adIcon.active = Tapcraft.ads.isReady('rewarded', 'revive');
    }

    async onReviveTap(): Promise<void> {
        if (this.busy) return;
        this.busy = true;
        if (this.reviveButton) this.reviveButton.interactable = false;
        const { outcome } = await Tapcraft.ads.showRewarded('revive');   // settles when the ad closes
        this.busy = false;
        if (!this.node.isValid) return;                                   // scene changed meanwhile
        if (this.reviveButton) this.reviveButton.interactable = true;

        if (outcome === 'granted') {
            this.node.active = false;
            this.onRevive();                                              // grant only on 'granted'
            Tapcraft.lifecycle.gameplayStart();                           // reopen the run
        } else if (outcome === 'noFill' || outcome === 'unavailable' || outcome === 'error') {
            this.onMessage('No video available right now');               // offer stays; player may skip
        }
        // 'cancelled': player closed the ad early, no reward, keep the offer on screen
    }
}
```

### Interstitial (IS): natural break after a level

```ts
async function onLevelComplete(level: number): Promise<void> {
    Tapcraft.lifecycle.gameplayStop();                       // interstitials are skipped while gameplay is open
    await showResultScreen(level);                           // player sees the result first
    await Tapcraft.ads.showInterstitial('level_end');        // every outcome continues: shown | skipped | noFill | unavailable | error
    goToNextLevelOrMenu();
}
```

- Skip the `isReady` check and level counting before an interstitial; the platform paces and caps (`skipped`).
- Audio and timers stop through `onPause` with reason `ad` and restart in `onResume`, not around the `await`.

### When a flow must not wait

```ts
const timeout = new Promise<'timeout'>((ok) => setTimeout(() => ok('timeout'), 8000));
const result = await Promise.race([Tapcraft.ads.showRewarded('double_coins'), timeout]);
// On 'timeout' continue without the reward; if the late result is 'granted', grant it then
// (or document why not) so the UI never shows a reward the player did not get.
```

## Deprecated `./hub/platform`

The kit 1 API, kept as a shim over `Tapcraft` until kit 3.0 and never used in new code. Migration: [migration.md](migration.md).
