fx_version 'cerulean'
game 'gta5'
use_experimental_fxv2_oal 'yes'
lua54 'yes'

author 'xT Development'
description 'Zone banner with in-game display settings'
version '2.0.0'

ui_page 'ui/index.html'

shared_scripts {
    '@ox_lib/init.lua',
    'xtlib/to/shared.lua',
}

client_scripts {
    'client/main.lua',
}

server_scripts {
    'server/main.lua',
}

files {
    'bridge/*.lua',
    'bridge/**/client.lua',
    'configs/shared.lua',
    'configs/client.lua',
    'shared/*.lua',
    'client/modules/*.lua',
    'data/zones.json',
    'locales/*.json',
    'ui/index.html',
    'ui/assets/*',
}

dependencies {
    'ox_lib',
}

ox_libs {
    'locale',
}
