# TapCraft Agent Plugin

Agent skill + MCP for building, porting, optimizing, and publishing Cocos
Creator games on TapCraft.

## Install

**Claude Code**

```bash
claude plugin marketplace add amanotes/tapcraft-agent-skills
claude plugin install tapcraft@amanotes
```

**Cursor**: Settings → Plugins → Add from GitHub Repository →
`https://github.com/amanotes/tapcraft-agent-skills`.

Then enable the `tapcraft` MCP, sign in, and ask the agent to run `whoami`.
On a new machine, ask the agent to set it up for TapCraft.

## Usage

Just ask the agent about your TapCraft game. To start a project:

```bash
npx com.amanotes.tapcraft-kit@2 create <slug>          # new game
npx com.amanotes.tapcraft-kit@2 init && npm install    # existing game
```

Developing and publishing a game needs no Xcode, Android SDK, NDK or Java
(`com.amanotes.tapcraft-kit` 2.3.0 or newer): the TapCraft app is the native
host.

Check for updates with `/tapcraft:check-updates`, then
`claude plugin update tapcraft@amanotes` or reinstall from Cursor Settings.

## Compatibility

Plugin 2.2.0 · `com.amanotes.tapcraft-kit` 2.3.0 (dependency alias `tapcraft`) · Cocos engine 4.0.0-beta.1
(engine profile `8ec328`)

## Development

Edit `src/` or `release-info.json`, never `packages/` (generated). Run
`npm test` to build and validate.

Apache-2.0 · [Privacy](PRIVACY.md)
