# Platform services (`tc`)

Rules for results, enums, Signals, lifecycle, storage and orientation: [game-contract.md](game-contract.md). Keep platform calls behind small game-owned adapters and test them with [`createTestHost`](dev-loop.md#tests-without-the-app).

```ts
import { tc, AdFormat, HapticImpact, HapticNotify, LifecycleState, Orientation, RewardedStatus } from 'tapcraft';

tc.lifecycle.hidePlatformLoading();                              // optional
tc.ready();                                                      // once

tc.lifecycle.state.watch((s) => hud.setPaused(s === LifecycleState.Paused));
tc.lifecycle.onPause((e) => app.pause(e.reason));                // every onX/watch returns an unsubscribe
tc.lifecycle.onResume(() => app.resume());
tc.lifecycle.onBeforeUnload(() => tc.storage.setJson('run', run));
tc.lifecycle.onMemoryWarning(() => pools.clear());               // the kit then drops idle bundles
tc.lifecycle.gameplayStart();
tc.lifecycle.gameplayStop();

await tc.ads.showRewarded('revive');                             // Result<RewardedStatus>
tc.ads.readyState(AdFormat.Rewarded, 'revive').watch((ready) => (badge.active = ready));

tc.haptics.impact(HapticImpact.Light);                           // Light | Medium | Heavy | Rigid | Soft
tc.haptics.notify(HapticNotify.Success);                         // Success | Warning | Error
tc.haptics.selection();
tc.haptics.pattern([{ time: 0, intensity: 1 }]);                 // ≤ 2 s, ≤ 16 events

const { platform, locale, country, deviceTier } = tc.system;
tc.system.safeArea.watch((insets) => layout(insets));            // points (iOS) / dp (Android); safeAreaPx in pixels
tc.launch.source;                                                // Explore | Search | Continue | Push | Staging | Dev
await tc.screen.setOrientation(Orientation.Landscape);
tc.lifecycle.exit();                                             // writes storage, then leaves
```

Also: `tc.version`, `protocol`, `debug`, `game` (`id`, `version`, `build`, `buildId`, `channel`), `session` (`id`, `generation`).

## What is supported

| Surface | Status |
|---|---|
| `tc.lifecycle`, `tc.storage`, `tc.launch`, `tc.game`, `tc.session` | supported |
| `tc.ads` rewarded/interstitial | supported. During development every app build serves a test ad ("Mock Ad", 3 s countdown, always ready) |
| `tc.system` | supported; device tier from device RAM; `audioEnabled` is always `true` |
| `tc.screen` | app 0.0.3+; older apps answer `setOrientation` with `UNAVAILABLE` |
| `tc.haptics` | devices with a haptic engine or vibrator; no-op elsewhere |
| `tc.audio` (clips, streams, instruments) | kit 2.2.0+; `available` is false without the app's audio core. Read `node_modules/tapcraft/docs/guides/audio.md` |
| `tc.analytics`, `tc.iap`, `tc.profile`, `tc.remoteConfig` | typed, version 0: `available` false, calls do nothing or return `UNAVAILABLE` |
| Banner, sharing, external URLs, cloud saves | not offered |

Types do not prove a capability is enabled: check `.available` (and `.version` for a later feature) before showing UI that depends on it. Unavailable calls must not crash gameplay. Do not call native APIs to fill a gap; when a newer kit or app adds a capability, read its changelog before using it.

## Ads

- Placements are logical names (`revive`, `level_end`).
- Rewarded is opt-in: show the reward first, grant only when `r.ok && r.value === RewardedStatus.Granted`.
- Interstitials only at natural breaks: never on boot, before first gameplay or during a run.
- One ad request at a time.
- No own pacing or capping, no level counting or `readyState` gate before an interstitial: the platform paces (`Skipped`).
- Ads pause the game (`PauseReason.Ad`): stop and restart audio and timers in `onPause`/`onResume`, not around the `await`.
- Ad calls have no timeout (they settle when the ad closes). If a flow must not wait, race your own timer, and grant a late `Granted` (or document why not).

Results: `showRewarded` → `Granted | Cancelled | NoFill`; `showInterstitial` → `Shown | Skipped | NoFill`; `UNAVAILABLE`, `INTERNAL` and others arrive as `error.code`. `readyState(format, placement)` is a UI hint, always `false` for an unsupported format; `tc.ads.available` is `false` when no format is supported.

```ts
async onReviveTap(): Promise<void> {                 // the run already called gameplayStop()
    if (this.busy) return;
    this.busy = true;
    const result = await tc.ads.showRewarded('revive');
    this.busy = false;
    if (!this.node.isValid) return;                  // scene changed meanwhile
    if (!result.ok) return this.onMessage('No video available right now');
    switch (result.value) {
        case RewardedStatus.Granted:                 // grant only here
            this.onRevive();
            tc.lifecycle.gameplayStart();
            break;
        case RewardedStatus.NoFill:
            this.onMessage('No video available right now');
            break;
        default:                                     // Cancelled or a later status: no reward
            break;
    }
}

async function onLevelComplete(level: number): Promise<void> {
    tc.lifecycle.gameplayStop();                     // interstitials are skipped while gameplay is open
    await showResultScreen(level);
    await tc.ads.showInterstitial('level_end');      // continue for every result
    goToNextLevelOrMenu();
}
```
