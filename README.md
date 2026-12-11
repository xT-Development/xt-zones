<p align="center">
  <img src=".github/assets/readme-header.png" alt="xT Zones: a zone banner every player can style in game. Runs on QBX, ESX, Ox and ND." width="100%">
</p>

<p align="center">
  <a href="https://github.com/xT-Development/xt-zones/releases/latest/download/xt-zones.zip"><img src=".github/assets/download.png" alt="Download xt-zones" width="280"></a>
</p>

# xt-zones

Shows a banner with the area's name whenever a player drives or walks into a new part of the map, and lets everyone restyle it in game.

Docs: https://docs.xthrasherrr.dev/free-resources/zones
Discord: https://discord.xthrasherrr.dev

## Features
- Four banner styles: Minimal, Banner, Sign and Ticker
- Shows the area, street and crossing, compass heading and in-game time; each line can be turned off
- `/zonesettings` opens a side panel where the banner previews live while you change it: style, position, nudge, size, colours, background, time on screen, animation, clock and sound
- Admins set the look for the whole server from the same panel and can lock any setting so players keep it
- Players' own choices stay saved between sessions
- Custom zones drawn as polygons, each with its own name and an optional colour
- Other resources can add and remove zones at runtime
- `/zone` shows the banner for where you are

## Dependencies
ox_lib

Start order: ox_lib, your framework, then xt-zones.

The server defaults tab in `/zonesettings` needs the `admin` ace.

## Configuration
| File | Holds | Seen by |
|---|---|---|
| `configs/shared.lua` | the banner's starting look and which settings players can't change | server and players |
| `configs/client.lua` | command names, custom zones, zone outlines for testing | players |
| `configs/server.lua` | the ace that may change server defaults | server |

`data/zones.json` holds the names shown for the game's own areas.

Settings changed in game override the config. Reset to config from the server defaults tab to go back to the file.

## Exports
```lua
exports['xt-zones']:showZone(zone)          -- zone is optional: a custom zone id or a key from data/zones.json
exports['xt-zones']:getCurrentZone()        -- the zone the player was last seen in
exports['xt-zones']:getZonePlayerIsIn()     -- checks the zone the player is in right now
exports['xt-zones']:addZone(id, data)       -- data = { name, points, thickness?, color? }
exports['xt-zones']:removeZone(id)
exports['xt-zones']:openSettings()
```
→ Full details on the docs page.

## Support
Questions and bug reports: https://discord.xthrasherrr.dev
