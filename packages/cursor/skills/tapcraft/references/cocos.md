# Cocos 4 pitfalls on TapCraft

- Anything loaded by path must be in a bundle folder. Load a SpriteFrame as `path/spriteFrame`, no extension.
- Cocos caches bundles by name and does not load dependency bundles; `tc.content` handles both.
- Dynamically loaded assets need references; `removeBundle` alone releases nothing.
- Node transform properties are read-only views: use `setPosition` and friends.
- Unregister events and stop tweens in `onDestroy`.
- Native dynamic atlas differs from Preview: build real atlases.
- Reading `renderer.material` instantiates a material; use `sharedMaterial` unless mutating.
- Remote prefabs may use components whose scripts are local; remote bundles hold no scripts.
- No `const enum`, CommonJS `require`, `.ts` import extensions or duplicate `@ccclass` names.
- The Cocos CLI type check checks nothing: run `tsc -p tsconfig.json --noEmit` while iterating (`tapcraft build` runs it first).

References marked **[4.0 src]** were checked in the 4.0.0-beta.1 engine; the online manual (<https://docs.cocos.com/creator/4.0/manual/en/>) is mostly 3.8 text. A real build's `data/src/settings.json` and `data/remote/<bundle>/cc.config.*.json` settle questions. When Cocos docs conflict with the kit, `tapcraft build`/`check` or the MCP, follow TapCraft.
