-- Wires the player lifecycle, commands and exports to the zone, banner and settings modules.
local bridge = require 'bridge'
local clientConfig = require 'configs.client'
local banner = require 'client.modules.banner'
local nui = require 'client.modules.nui'
local settings = require 'client.modules.settings'
local zones = require 'client.modules.zones'

local loaded = false
local opening = false

---@param zone? string
local function showZone(zone)
    banner.show(type(zone) == 'string' and zone or zones.getZonePlayerIsIn())
end

local function openSettings()
    if not loaded or opening or nui.isOpen() then return end

    opening = true

    local ok, admin = pcall(lib.callback.await, 'xt-zones:server:getAdmin', false)
    local isAdmin = ok and type(admin) == 'table' and admin.success == true

    opening = false

    if not loaded or nui.isOpen() then return end

    if isAdmin then
        settings.applyServer(admin.server, admin.locks)
    end

    nui.open({
        isAdmin = isAdmin,
        state = settings.getState(),
        sample = banner.payload(zones.getZonePlayerIsIn()),
    })
end

settings.init()
nui.init()
zones.addConfigured()
zones.onChange(banner.show)

bridge.onPlayerLoaded(function()
    loaded = true
    zones.start()
end)

if bridge.framework == 'custom' then
    loaded = true
    zones.start()
end

bridge.onPlayerUnloaded(function()
    loaded = false
    zones.stop()
    nui.close()
end)

if type(clientConfig.showCommand) == 'string' and clientConfig.showCommand ~= '' then
    RegisterCommand(clientConfig.showCommand, function()
        if loaded then showZone() end
    end, false)
else
    lib.print.warn('showCommand in configs/client.lua is empty, so the show command is off')
end

if type(clientConfig.settingsCommand) == 'string' and clientConfig.settingsCommand ~= '' then
    RegisterCommand(clientConfig.settingsCommand, function()
        openSettings()
    end, false)
else
    lib.print.warn('settingsCommand in configs/client.lua is empty, so the settings command is off')
end

AddEventHandler('onResourceStop', function(resource)
    if resource == GetCurrentResourceName() then
        nui.close()
        zones.clear()

        return
    end

    zones.removeOwner(resource)
end)

exports('showZone', showZone)

---@return string
exports('getCurrentZone', function()
    return zones.getCurrent()
end)

---@return string
exports('getZonePlayerIsIn', function()
    return zones.getZonePlayerIsIn()
end)

---@param id string
---@param data { name: string, points: vector3[], thickness?: number, color?: string }
---@return boolean
exports('addZone', function(id, data)
    return zones.add(id, data, GetInvokingResource())
end)

---@param id string
---@return boolean
exports('removeZone', function(id)
    return zones.remove(id)
end)

exports('openSettings', openSettings)
