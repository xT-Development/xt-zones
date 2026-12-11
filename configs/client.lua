-- Client settings: the commands, the zone debug outline and the custom zones players can enter.
return {
    -- Command that shows the banner for the zone you're in
    showCommand = 'zone',

    -- Command that opens the display settings
    settingsCommand = 'zonesettings',

    -- Draw custom zone outlines in the world
    debug = false,

    -- Custom zones drawn as polygons; they take priority over the game's own areas
    customZones = {
        vagos = {
            -- Name shown on the banner
            name = 'Vagos Territory',
            -- Optional hex colour for this zone's banner, replaces the accent colour
            color = '#E8B23A',
            -- Height of the zone
            thickness = 20.0,
            points = {
                vec3(241.78, -2072.16, 20.0),
                vec3(318.71, -2143.60, 20.0),
                vec3(342.89, -2158.99, 20.0),
                vec3(372.56, -2154.59, 20.0),
                vec3(460.48, -2060.08, 20.0),
                vec3(351.68, -1944.68, 20.0),
            },
        },
    },
}
