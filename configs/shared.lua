-- Settings the server and every client both read: the banner's shipped look and which parts of it players may not change.
return {
    -- The banner's look before an admin or player changes anything; every key can also be changed in game from the settings command.
    defaults = {
        -- 'minimal', 'banner', 'sign' or 'ticker'
        preset = 'banner',
        -- 'top-left', 'top-center', 'top-right', 'bottom-left', 'bottom-center' or 'bottom-right'
        position = 'top-right',
        -- Pixels to nudge the banner sideways from its anchor, -600 to 600
        offsetX = 0,
        -- Pixels to nudge the banner down (positive) or up (negative) from its anchor, -400 to 400
        offsetY = 0,
        -- Banner size, 0.5 to 2.0
        scale = 1.0,
        -- Hex colour of the header bar, sign block and highlights
        accentColor = '#4BD9B7',
        -- Hex colour of the zone name and text
        textColor = '#EFE7DA',
        -- Background opacity in percent, 0 to 100
        backgroundOpacity = 90,
        -- Seconds the banner stays on screen, 2 to 30
        duration = 6,
        -- 'fade', 'slide' or 'none'
        animation = 'fade',
        -- '12h' or '24h'
        clock = '12h',
        -- Show the zone name in capitals
        uppercase = true,
        -- Play a sound when the banner shows
        sound = true,
        -- Show the street and crossing
        showStreet = true,
        -- Show the in-game time
        showTime = true,
        -- Show the compass heading
        showHeading = true,
    },

    -- Settings players can't change for themselves, e.g. { position = true }; admins can change locks in game too
    locks = {},
}
