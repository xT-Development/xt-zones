# Contributing

## Layout
- `client/`: `main.lua` (the only client script; it `require`s the rest) wires commands, exports and the player lifecycle; `modules/` holds zones, the banner, display settings and the NUI seam. Modules are `local` and `return` a table.
- `server/`: `main.lua` registers the callbacks; `modules/defaults.lua` stores the server defaults.
- `shared/settings.lua`: the display settings schema both sides validate against.
- `configs/`: owner settings. `configs/server.lua` stays on the server.
- `data/zones.json`: names for the game's own areas.
- `bridge/`, `xtlib/`: vendored from xt-lib. Don't edit them.
- `web/`: NUI source (Svelte 5), built into `ui/`.

## Building the NUI
```
cd web
pnpm install
pnpm build
```
`pnpm dev` runs it in a browser with mock data.

## Lint
Lua is checked with lua-language-server in strict mode, the NUI with ESLint, svelte-check and knip. Run `lefthook install` once per clone so the checks run on commit and push; CI runs the same checks.
```
node .lint/luacheck.mjs . --strict --baseline .lint/lua-baseline.json
cd web && pnpm lint && pnpm check
```
Commit subjects follow `type(scope): description`.
