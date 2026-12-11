-- Display settings schema shared by both sides: validates settings and locks, and resolves the config, server and player layers.

---@alias XtZonesSettingKind 'enum'|'int'|'number'|'color'|'bool'

---@class XtZonesSettingRule
---@field kind XtZonesSettingKind
---@field default any
---@field values? string[]
---@field min? number
---@field max? number

---@type table<string, XtZonesSettingRule>
local rules = {
    preset = { kind = 'enum', default = 'banner', values = { 'minimal', 'banner', 'sign', 'ticker' } },
    position = { kind = 'enum', default = 'top-right', values = { 'top-left', 'top-center', 'top-right', 'bottom-left', 'bottom-center', 'bottom-right' } },
    offsetX = { kind = 'int', default = 0, min = -600, max = 600 },
    offsetY = { kind = 'int', default = 0, min = -400, max = 400 },
    scale = { kind = 'number', default = 1.0, min = 0.5, max = 2.0 },
    accentColor = { kind = 'color', default = '#4BD9B7' },
    textColor = { kind = 'color', default = '#EFE7DA' },
    backgroundOpacity = { kind = 'int', default = 90, min = 0, max = 100 },
    duration = { kind = 'int', default = 6, min = 2, max = 30 },
    animation = { kind = 'enum', default = 'fade', values = { 'fade', 'slide', 'none' } },
    clock = { kind = 'enum', default = '12h', values = { '12h', '24h' } },
    uppercase = { kind = 'bool', default = true },
    sound = { kind = 'bool', default = true },
    showStreet = { kind = 'bool', default = true },
    showTime = { kind = 'bool', default = true },
    showHeading = { kind = 'bool', default = true },
}

local keys = {}

for key in pairs(rules) do
    keys[#keys + 1] = key
end

table.sort(keys)

---@param rule XtZonesSettingRule
---@param value any
---@return any
local function check(rule, value)
    local kind = rule.kind

    if kind == 'bool' then
        if type(value) == 'boolean' then return value end

        return nil
    end

    if kind == 'enum' then
        if type(value) ~= 'string' then return nil end

        for i = 1, #rule.values do
            if rule.values[i] == value then return value end
        end

        return nil
    end

    if kind == 'int' then
        return xtlib.to.int(value, rule.min, rule.max)
    end

    if kind == 'number' then
        local n = xtlib.to.number(value, rule.min, rule.max)

        return n and n + 0.0 or nil
    end

    if type(value) == 'string' and value:find('^#%x%x%x%x%x%x$') then
        return value:upper()
    end

    return nil
end

local settings = {}

settings.keys = keys

---@param input any
---@return table<string, any>?
function settings.sanitize(input)
    if type(input) ~= 'table' then return nil end

    local clean = {}

    for key, rule in pairs(rules) do
        local value = check(rule, input[key])

        if value ~= nil then
            clean[key] = value
        end
    end

    return clean
end

---@param input any
---@return table<string, true>
function settings.sanitizeLocks(input)
    local clean = {}

    if type(input) ~= 'table' then return clean end

    for key in pairs(rules) do
        if input[key] == true then
            clean[key] = true
        end
    end

    return clean
end

---@param configured any
---@return table<string, any>
function settings.defaults(configured)
    local clean = settings.sanitize(configured) or {}
    local full = {}

    for key, rule in pairs(rules) do
        local value = clean[key]

        if value == nil then
            if type(configured) == 'table' and configured[key] ~= nil then
                lib.print.warn(('configs/shared.lua defaults.%s is not valid; using %s'):format(key, tostring(rule.default)))
            end

            value = rule.default
        end

        full[key] = value
    end

    return full
end

---@param base table<string, any>
---@param server table<string, any>?
---@param player table<string, any>?
---@param locks table<string, true>?
---@return table<string, any>
function settings.resolve(base, server, player, locks)
    server = server or {}
    player = player or {}
    locks = locks or {}

    local resolved = {}

    for i = 1, #keys do
        local key = keys[i]
        local value = base[key]

        if server[key] ~= nil then
            value = server[key]
        end

        if not locks[key] and player[key] ~= nil then
            value = player[key]
        end

        resolved[key] = value
    end

    return resolved
end

return settings
