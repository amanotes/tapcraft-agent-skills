import { _decorator, AudioSource, Component, director } from 'cc';
import { tc, Priority } from 'tapcraft';

const { ccclass } = _decorator;

// Game-lifetime pause handling: registered once, never removed, and it does not use the Boot
// node (Boot is destroyed when the menu scene runs).
const pausedAudio = new Set<AudioSource>();
let lifecycleWired = false;

function wireLifecycle(): void {
  if (lifecycleWired) return;
  lifecycleWired = true;
  tc.lifecycle.onPause(() => {
    pausedAudio.clear();
    const scene = director.getScene();
    for (const source of scene ? scene.getComponentsInChildren(AudioSource) : []) {
      if (!source.playing) continue;
      source.pause();
      pausedAudio.add(source);
    }
    director.pause();
  });
  tc.lifecycle.onResume(() => {
    director.resume();
    pausedAudio.forEach((source) => { if (source.isValid) source.play(); });
    pausedAudio.clear();
  });
}

@ccclass('Boot')
export class Boot extends Component {
  async start(): Promise<void> {
    // No init and no firstFrameReady: the kit does both once this scene has drawn.
    wireLifecycle();
    // Optional: hide the app's loading screen once this scene's own loading UI shows.
    this.scheduleOnce(() => tc.lifecycle.hidePlatformLoading(), 0);

    const core = await tc.content.load('core', { priority: Priority.Critical });
    if (!core.ok) {
      console.error('[boot] local core bundle failed', core.error.code, core.error.message);
      return;
    }

    core.value.loadScene('menu', (error, scene) => {
      if (error || !scene) {
        console.error('[boot] menu scene failed', error);
        return;
      }
      director.runScene(scene);
      tc.ready(); // once, when the menu accepts input
    });
  }
}
