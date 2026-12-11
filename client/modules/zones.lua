-- Tracks which Zone the player is in: GTA zones from the game, Custom zones from polygons, and the ones other resources add.
local clientConfig = require 'configs.client'

---@class XtZonesCustom
---@field zone table
---@field name string
---@field color? string
---@field owner? string

---@type table<string, XtZonesCustom>
local customs = {}
---@type table<string, any>
local configured = {}
---@type string[]
local stack = {}
local labels
local current = 'None'
local session = 0
local active = false
local listener

local zones = {}

local function getLabels()
    if labels then return labels end

    local ok, loaded = pcall(lib.loadJson, 'data.zones')

    if ok and type(loaded) == 'table' then
        labels = loaded
    else
        lib.print.warn('data/zones.json is not valid JSON; GTA zone names are off')
        labels = {}
    end

    return labels
end

---@param id string
local function unstack(id)
    for i = #stack, 1, -1 do
        if stack[i] == id then
            table.remove(stack, i)
        end
    end
end

local function check()
    if not active then return end

    local id = zones.getZonePlayerIsIn()

    if id == current then return end

    current = id

    if listener then listener(id) end
end

---@return string
function zones.getZonePlayerIsIn()
    if #stack > 0 then return stack[#stack] end

    local coords = GetEntityCoords(cache.ped, true)
    local key = GetNameOfZone(coords.x, coords.y, coords.z)

    if key and getLabels()[key] then return key end

    return 'Unknown Area'
end

---@return string
function zones.getCurrent()
    return current
end

---@param cb fun(id: string)
function zones.onChange(cb)
    listener = cb
end

---@param id string
---@return string?
function zones.customName(id)
    local custom = customs[id]

    return custom and custom.name or nil
end

---@param id string
---@return string?
function zones.customColor(id)
    local custom = customs[id]

    return custom and custom.color or nil
end

---@param id string
---@return string?
function zones.label(id)
    return getLabels()[id]
end

---@param id string
---@return boolean
function zones.remove(id)
    local custom = customs[id]

    if not custom then return false end

    customs[id] = nil
    custom.zone:remove()
    unstack(id)
    check()

    return true
end

---@param id any
---@param data any
---@param owner? string
---@return boolean
function zones.add(id, data, owner)
    if type(id) ~= 'string' or #id < 1 or #id > 64 or type(data) ~= 'table' then return false end

    local name = xtlib.to.text(data.name, 64)
    local raw = data.points

    if not name or type(raw) ~= 'table' or #raw < 3 then return false end

    ---@type vector3[]
    local points = {}

    for i = 1, #raw do
        local point = xtlib.to.coords(raw[i])

        if not point then return false end

        ---@cast point vector3
        points[i] = point
    end

    local color = type(data.color) == 'string' and data.color:find('^#%x%x%x%x%x%x$') and data.color:upper() or nil

    zones.remove(id)

    customs[id] = {
        name = name,
        color = color,
        owner = owner,
        zone = lib.zones.poly({
            points = points,
            thickness = xtlib.to.number(data.thickness, 1, 1000) or 20.0,
            debug = clientConfig.debug,
            onEnter = function()
                unstack(id)
                stack[#stack + 1] = id
                check()
            end,
            onExit = function()
                unstack(id)
                check()
            end,
        }),
    }

    return true
end

function zones.addConfigured()
    if type(clientConfig.customZones) ~= 'table' then return end

    for id, data in pairs(clientConfig.customZones) do
        configured[id] = data

        if not zones.add(id, data) then
            lib.print.warn(('custom zone %s in configs/client.lua is invalid'):format(id))
        end
    end
end

---@param resource string
function zones.removeOwner(resource)
    local ids = {}

    for id, custom in pairs(customs) do
        if custom.owner == resource then
            ids[#ids + 1] = id
        end
    end

    for i = 1, #ids do
        zones.remove(ids[i])

        if configured[ids[i]] then
            zones.add(ids[i], configured[ids[i]])
        end
    end
end

function zones.start()
    session = session + 1
    active = true

    local token = session

    check()

    CreateThread(function()
        while active and token == session do
            Wait(1000)

            if active and token == session then
                check()
            end
        end
    end)
end

function zones.stop()
    session = session + 1
    active = false
    current = 'None'
end

function zones.clear()
    zones.stop()

    for id in pairs(customs) do
        zones.remove(id)
    end
end

return zones
