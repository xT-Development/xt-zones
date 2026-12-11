-- Resolves the Banner's display settings from the config, server and player layers and keeps the player layer in KVP.
local schema = require 'shared.settings'
local sharedConfig = require 'configs.shared'

---@class XtZonesState
---@field base table<string, any>
---@field server table<string, any>
---@field locks table<string, true>
---@field player table<string, any>
---@field resolved table<string, any>

local base = schema.defaults(sharedConfig.defaults)
local server = {}
local locks = schema.sanitizeLocks(sharedConfig.locks)
local player = {}
local resolved = schema.resolve(base, server, player, locks)
local listeners = {}
local started = false

local settings = {}

local function refresh()
    resolved = schema.resolve(base, server, player, locks)

    for i = 1, #listeners do
        listeners[i](resolved)
    end
end

---@param value any
local function readServer(value)
    if type(value) ~= 'table' then
        server, locks = {}, schema.sanitizeLocks(sharedConfig.locks)
        return
    end

    server = schema.sanitize(value.settings) or {}
    locks = schema.sanitizeLocks(value.locks)
end

function settings.init()
    if started then return end

    started = true

    local raw = GetResourceKvpString('settings')
    local stored = nil

    if raw then
        local ok, decoded = pcall(json.decode, raw)

        if ok then
            stored = decoded
        else
            lib.print.warn('saved player settings were corrupt and have been reset')
            DeleteResourceKvp('settings')
        end
    end

    player = schema.sanitize(stored) or {}
    readServer(GlobalState['xt-zones:defaults'])

    AddStateBagChangeHandler('xt-zones:defaults', 'global', function(_, _, value)
        readServer(value)
        refresh()
    end)

    resolved = schema.resolve(base, server, player, locks)
end

---@param cb fun(resolved: table<string, any>)
function settings.onChange(cb)
    listeners[#listeners + 1] = cb
end

---@return table<string, any>
function settings.get()
    return resolved
end

---@return XtZonesState
function settings.getState()
    return { base = base, server = server, locks = locks, player = player, resolved = resolved }
end

---@param newServer any
---@param newLocks any
function settings.applyServer(newServer, newLocks)
    readServer({ settings = newServer, locks = newLocks })
    refresh()
end

---@param input any
---@return boolean
function settings.savePlayer(input)
    local clean = schema.sanitize(input)

    if not clean then return false end

    for key in pairs(locks) do
        clean[key] = nil
    end

    player = clean
    SetResourceKvp('settings', json.encode(clean))
    refresh()

    return true
end

function settings.resetPlayer()
    DeleteResourceKvp('settings')
    player = {}
    refresh()
end

return settings
