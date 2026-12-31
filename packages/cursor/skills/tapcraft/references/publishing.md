# Publishing through the TapCraft MCP

The MCP is authoritative for tool schemas and workflows. Authenticate in the client's MCP UI, then start with `whoami`. Prompts: `first_release`, `new_build`, `update_store_page`, `rollback`. Resources: `tapcraft://guide/workflows`, `tapcraft://guide/store-media`.

Model: a **game** is a permanent slug (= `game.json.id`); a **build** is an immutable per-platform pack zip with an increasing number; **game files** are `remote/`, `data/`, `assets/`; a **version** is a version string, both build numbers and the store listing.

## Release order

1. First release: confirm the permanent `game.json.id`, then `first_release` and `create_game`. More than one orientation: see [game-contract](game-contract.md#orientation).
2. `npx tapcraft build all` ([machine setup](build-machine.md)), then `npx tapcraft check`.
3. Test both platforms through `npx tapcraft serve`.
4. `upload_files { game, prefix: "remote/" }`; run the returned `uploadFolder` command with `LOCAL_FOLDER=build/ios-hub/data/remote`, then `build/android-hub/data/remote`.
5. When present, upload `files/data` with prefix `data/` and `files/assets` with prefix `assets/` (`tc.content.url` needs it).
6. `npx tapcraft pack all`: every remote file must exist with the right hash.
7. Per platform `create_build`, then run its returned `upload.curl` with `build/tapcraft-<platform>.zip`.
8. Wait until both builds are `ready`; replace a failed one with a new build.
9. Create or update a version, request media uploads, run each `upload.curl`, assign both builds.
10. Show the final version state. `publish_version` is refused when a remote bundle manifest is missing.
11. Ask for explicit confirmation, then `publish_version`.

## Safety

- Only the MCP writes platform storage. Use its upload commands and prefixes, never a bucket path; signed URLs expire, and are never typed or saved.
- Remote files are create-only and immutable; data is replaceable (short cache). Do not delete remote files used by a published version or rollback target.
- Ask before publish, unpublish, delete, move, or membership/role changes.
- Roll back by publishing an older valid version.
