-- Builds the Banner's data for a Zone and sends it to the NUI.
local nui = require 'client.modules.nui'
local settings = require 'client.modules.settings'
local zones = require 'client.modules.zones'

---@class XtZonesBannerData
---@field zone string
---@field color? string
---@field street string
---@field heading 'N'|'NE'|'E'|'SE'|'S'|'SW'|'W'|'NW'
---@field hours integer
---@field minutes integer

local banner = {}

---@return string
local function getStreet()
    local coords = GetEntityCoords(cache.ped, true)
    local street, crossing = GetStreetNameAtCoord(coords.x, coords.y, coords.z)
    local name = street and street ~= 0 and GetStreetNameFromHashKey(street) or ''
    local cross = crossing and crossing ~= 0 and GetStreetNameFromHashKey(crossing) or ''

    if name ~= '' and cross ~= '' then
        return ('%s / %s'):format(name, cross)
    end

    return name
end

---@return 'N'|'NE'|'E'|'SE'|'S'|'SW'|'W'|'NW'
local function getHeading()
    local compass = (360.0 - GetEntityHeading(cache.ped)) % 360.0
    local points = { 'N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW' }

    return points[math.floor((compass + 22.5) / 45.0) % 8 + 1]
end

---@param id string
---@return XtZonesBannerData
function banner.payload(id)
    return {
        zone = zones.customName(id) or zones.label(id) or locale('zone.unknown'),
        color = zones.customColor(id),
        street = getStreet(),
        heading = getHeading(),
        hours = GetClockHours(),
        minutes = GetClockMinutes(),
    }
end

---@param id string
function banner.show(id)
    if settings.get().sound then
        PlaySoundFrontend(-1, 'FocusOut', 'HintCamSounds', true)
    end

    nui.send('show', banner.payload(id))
end

return banner
