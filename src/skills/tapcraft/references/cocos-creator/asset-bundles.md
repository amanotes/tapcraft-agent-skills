# Asset bundles (Cocos Creator 4.0)

Engine behaviour behind `tc.content`. Loading, caching and TapCraft rules: [content-assets.md](../content-assets.md).

## Model

- A bundle = a folder with **Is Bundle** ticked. Built: `cc.config[.<md5>].json` (manifest; web: `config…json`) + `index.js` (bundle scripts) + `import/` + `native/`.
- Built-ins `internal` (priority 21), `start-scene` (20), `resources` (8), `main` (7): never use these names.
- Put only entry assets (scenes, prefabs, things loaded by path) in the folder; dependencies outside are pulled in. Only paths inside the folder are loadable.
- Scripts in a bundle folder are built into its `index.js`; scripts of different bundles should not import each other.
- Bundle folders do not nest. An asset referenced by nothing and in no bundle is not built (404 at runtime).

## Settings

Inspector: Bundle Name (stable, lowercase: it is the runtime cache key), Priority 1–20, Compression Type, Is Remote (builds into `remote/<name>/`), Bundle Filter Config.

**[4.0 src]** Stored in the folder `.meta` (`userData: { isBundle, bundleName, priority, bundleConfigID }`; edit `userData` only, never `uuid`) and in `settings/cocos.config.json` → `builder.bundleConfig.custom.<id>` (`isRemote`, `compressionType`). An unknown `bundleConfigID` falls back to local `merge_dep` with a warning.

Compression on native/web: `merge_dep` (default, best for remote), `merge_all_json` (small bundles always loaded whole), `none` (debugging). No zip on native.

## Priority and shared assets

- Used by bundles of **different** priority: stored once in the higher one; the lower records `deps` and the higher must load first (`tc.content.load` does this).
- **Same** priority: copied into each bundle (bigger download).
- So put shared atlases and audio in a higher-priority shared bundle or keep them local. Custom priorities ≤ 7.
- An Auto Atlas (`.pac`) inside a bundle folder also exports the loose textures: tick "Remove unused texture…", or keep the `.pac` outside and let bundle entries reference it.

## Releasing memory

- References set in the editor are counted automatically. Assets you assign in code are **not**:
  ```ts
  sf.addRef(); sprite.spriteFrame = sf;                              // hold
  sprite.spriteFrame = null; sf.decRef(); this.sf = null;            // release, e.g. in onDestroy
  ```
- Turn on scene **Auto Release Assets**, except for a scene you return to often. Persist nodes keep their references.
- Explicit release (`assetManager.releaseAsset(a)`, `bundle.release(path, Type)`, `bundle.releaseAll()`) always releases that asset; `releaseAll` also reaches shared dependencies outside the bundle. Never release what a live node uses. Releasing a prefab does not destroy its instances.
- `removeBundle` releases no assets. **[4.0 src]** `decRef` releases run next tick; forced ones immediately.
- `CLEANUP_IMAGE_CACHE` (default on native) drops the CPU copy of images after upload: you cannot read pixels back.
