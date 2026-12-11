-- The only file that talks to the NUI: messages, focus and every callback the Settings drawer makes.
local settings = require 'client.modules.settings'

local isOpen = false
local registered = false
local pageReady = false

local nui = {}

---@param error string
---@return { success: false, error: string }
local function fail(error)
    return { success = false, error = error }
end

---@param event string
---@param ... any
---@return table
local function callServer(event, ...)
    local ok, reply = pcall(lib.callback.await, event, false, ...)

    if not ok or type(reply) ~= 'table' then return fail('error.invalid_request') end
    if not reply.success then return fail(reply.error or 'error.invalid_request') end

    settings.applyServer(reply.server, reply.locks)

    return { success = true, state = settings.getState() }
end

---@param action string
---@param data? table
function nui.send(action, data)
    SendNUIMessage({ action = action, data = data })
end

---@return boolean
function nui.isOpen()
    return isOpen
end

---@param data { isAdmin: boolean, state: XtZonesState, sample: XtZonesBannerData }
function nui.open(data)
    if isOpen or not pageReady then return end

    isOpen = true
    SetNuiFocus(true, true)
    SendNUIMessage({ action = 'open', data = data })
end

function nui.close()
    if not isOpen then return end

    isOpen = false
    SetNuiFocus(false, false)
    SendNUIMessage({ action = 'close', data = {} })
end

function nui.init()
    if registered then return end

    registered = true

    settings.onChange(function(resolved)
        nui.send('settings', { settings = resolved, state = settings.getState() })
    end)

    RegisterNUICallback('ready', function(_, cb)
        pageReady = true
        cb({ success = true, locales = lib.getLocales(), settings = settings.get() })
    end)

    RegisterNUICallback('savePlayer', function(data, cb)
        if not isOpen then return cb(fail('error.invalid_request')) end

        if type(data) ~= 'table' or not settings.savePlayer(data.settings) then
            return cb(fail('error.invalid_request'))
        end

        cb({ success = true, state = settings.getState() })
    end)

    RegisterNUICallback('resetPlayer', function(_, cb)
        if not isOpen then return cb(fail('error.invalid_request')) end

        settings.resetPlayer()
        cb({ success = true, state = settings.getState() })
    end)

    RegisterNUICallback('saveServer', function(data, cb)
        if not isOpen then return cb(fail('error.invalid_request')) end

        if type(data) ~= 'table' or type(data.settings) ~= 'table' then
            return cb(fail('error.invalid_request'))
        end

        cb(callServer('xt-zones:server:saveDefaults', { settings = data.settings, locks = data.locks }))
    end)

    RegisterNUICallback('resetServer', function(_, cb)
        if not isOpen then return cb(fail('error.invalid_request')) end

        cb(callServer('xt-zones:server:resetDefaults'))
    end)

    RegisterNUICallback('close', function(_, cb)
        cb({ success = true })
        nui.close()
    end)
end

return nui
