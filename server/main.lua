-- Server wiring: the admin gate, the save/reset rate limit and the callbacks the Settings drawer uses for Server defaults.
local serverConfig = require 'configs.server'
local defaults = require 'server.modules.defaults'

local adminAce = type(serverConfig.adminAce) == 'string' and serverConfig.adminAce ~= '' and serverConfig.adminAce or nil

if not adminAce then
    lib.print.error('configs/server.lua adminAce must be a non-empty string; Server defaults can not be changed until it is set')
end

---@type table<number, number>
local lastChange = {}

---@type table<number, number>
local lastRefusalLog = {}

---@param source number
---@return boolean
local function isAdmin(source)
    if not adminAce then return false end

    local allowed = IsPlayerAceAllowed(tostring(source), adminAce)

    return allowed == true or allowed == 1
end

---@param source number
---@return boolean
local function allowChange(source)
    local now = GetGameTimer()
    local last = lastChange[source]

    if last and now - last < 1000 then return false end

    lastChange[source] = now

    return true
end

---@param source number
---@param callback string
---@param reason string
---@return table
local function refuse(source, callback, reason)
    local now = GetGameTimer()
    local last = lastRefusalLog[source]

    if not last or now - last >= 10000 then
        lastRefusalLog[source] = now
        lib.print.warn(('player %s refused %s: %s'):format(source, callback, reason))
    end

    return { success = false, error = reason }
end

---@param state XtZonesServerDefaults
---@return table
local function reply(state)
    return { success = true, server = state.settings, locks = state.locks }
end

lib.callback.register('xt-zones:server:getAdmin', function(source)
    if not isAdmin(source) then return { success = false, error = 'error.no_permission' } end

    return reply(defaults.get())
end)

lib.callback.register('xt-zones:server:saveDefaults', function(source, data)
    if not isAdmin(source) then return refuse(source, 'saveDefaults', 'error.no_permission') end

    if type(data) ~= 'table' or type(data.settings) ~= 'table' then
        return { success = false, error = 'error.invalid_request' }
    end

    if not allowChange(source) then return refuse(source, 'saveDefaults', 'error.too_fast') end

    local state = defaults.save(data.settings, data.locks)

    lib.print.info(('player %s saved Server defaults'):format(source))

    return reply(state)
end)

lib.callback.register('xt-zones:server:resetDefaults', function(source)
    if not isAdmin(source) then return refuse(source, 'resetDefaults', 'error.no_permission') end
    if not allowChange(source) then return refuse(source, 'resetDefaults', 'error.too_fast') end

    local state = defaults.reset()

    lib.print.info(('player %s reset Server defaults'):format(source))

    return reply(state)
end)

AddEventHandler('playerDropped', function()
    local src = source

    lastChange[src] = nil
    lastRefusalLog[src] = nil
end)

defaults.publish()
