-- Server defaults storage: keeps the admin-set display settings and locks in server KVP and replicates them through GlobalState.
local settings = require 'shared.settings'
local sharedConfig = require 'configs.shared'

---@class XtZonesServerDefaults
---@field settings table<string, any>
---@field locks table<string, true>

---@return XtZonesServerDefaults
local function fromConfig()
    return { settings = {}, locks = settings.sanitizeLocks(sharedConfig.locks) }
end

---@return XtZonesServerDefaults
local function load()
    local raw = GetResourceKvpString('defaults')

    if not raw or raw == '' then return fromConfig() end

    local ok, decoded = pcall(json.decode, raw)

    if not ok or type(decoded) ~= 'table' then
        lib.print.warn('Stored server defaults (KVP "defaults") are unreadable; using the config instead')
        return fromConfig()
    end

    return {
        settings = settings.sanitize(decoded.settings) or {},
        locks = settings.sanitizeLocks(decoded.locks),
    }
end

---@type XtZonesServerDefaults
local current = load()

local defaults = {}

function defaults.publish()
    GlobalState:set('xt-zones:defaults', { settings = current.settings, locks = current.locks }, true)
end

---@return XtZonesServerDefaults
function defaults.get()
    return current
end

---@param input table
---@param locks any
---@return XtZonesServerDefaults
function defaults.save(input, locks)
    current = {
        settings = settings.sanitize(input) or {},
        locks = settings.sanitizeLocks(locks),
    }

    SetResourceKvp('defaults', json.encode(current))
    defaults.publish()

    return current
end

---@return XtZonesServerDefaults
function defaults.reset()
    DeleteResourceKvp('defaults')
    current = fromConfig()
    defaults.publish()

    return current
end

return defaults
