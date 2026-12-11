#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { homedir, platform, tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const USAGE = `usage: node ~/.claude/skills/fivem/tools/luacheck.mjs <resource-dir> [--strict] [--baseline <file>] [--json]
       node ~/.claude/skills/fivem/tools/luacheck.mjs --self-test

Runs lua-language-server --check on one resource with the CfxLua runtime and natives, plus every
@dependency the manifest loads (ox_lib whole, others by file), found by walking up from the resource.
--strict: every LuaLS diagnostic group on at warning level, strict nil and union checks, and the
  house bans (print, table.insert, SetTimeout) reported as deprecated. The lint kit
  (xt-toolkit lint/) runs this mode.
--baseline: the first run saves today's problems to <file>; later runs print only problems not in it.
Exit 0 clean, 1 problems found, 2 setup error.`;

const WHOLE_LIBS = new Set(['ox_lib', 'ecrp-lib']);

// Groups whose diagnostics are noise on CfxLua code: `no-unknown` fires on every value read from
// a native or an untyped table, `codestyle` and `spell` are formatting, not correctness.
const STRICT_GROUPS = ['ambiguity', 'await', 'conventions', 'duplicate', 'global', 'luadoc', 'redefined', 'strict', 'type-check', 'unbalanced', 'unused'];
const STRICT_ON = ['unused-local', 'unused-function', 'unused-vararg', 'unused-label', 'redefined-local', 'deprecated', 'global-element', 'not-yieldable', 'missing-return', 'missing-return-value'];

// House bans, injected as @deprecated into patched copies of the definitions that declare them.
// LuaLS reports `deprecated` only when every definition of a name is deprecated, so the builtin
// meta these live in is switched off and replaced by the patched copy. string.format can't be
// banned this way: ('fmt'):format(...), the form the house uses, resolves to the same definition.
const HOUSE_BANS = [
    { lib: 'basic', match: /^function print\(/m, why: "use lib.print.info / lib.print.error" },
    { lib: 'table', match: /^function table\.insert\(/m, why: 'use t[#t + 1] = value' },
];
const ADDON_BANS = [
    { file: 'citizen.lua', match: /^function Citizen\.SetTimeout\(/m, why: 'use CreateThread + Wait, guarded by a session token' },
    { file: 'citizen.lua', match: /^SetTimeout = /m, why: 'use CreateThread + Wait, guarded by a session token' },
];

const deprecate = (text, match, why) => text.replace(match, (line) => `---@deprecated ${why}\n${line}`);

function luaLsMeta(luaLs) {
    let root = dirname(dirname(luaLs));
    for (let up = 0; up < 3 && !existsSync(join(root, 'meta')); up++) root = dirname(root);
    return join(root, 'meta', 'Lua 5.4 en-us utf8');
}

// LuaLS writes its processed meta on its first run; a fresh install (CI) has none yet.
function ensureMeta(luaLs, work) {
    const meta = luaLsMeta(luaLs);
    if (existsSync(join(meta, 'basic.lua'))) return meta;
    const empty = join(work, 'warmup');
    mkdirSync(empty);
    writeFileSync(join(empty, 'init.lua'), 'return 1\n');
    spawnSync(luaLs, ['--check=.', `--logpath=${work}`], { cwd: empty, encoding: 'utf8' });
    return existsSync(join(meta, 'basic.lua')) ? meta : null;
}

function houseLibrary(luaLs, addon, work) {
    const meta = ensureMeta(luaLs, work);
    if (!meta) return null;
    const out = join(work, 'house');
    mkdirSync(out);
    for (const lib of new Set(HOUSE_BANS.map((b) => b.lib))) {
        let text = readFileSync(join(meta, `${lib}.lua`), 'utf8');
        for (const ban of HOUSE_BANS.filter((b) => b.lib === lib)) text = deprecate(text, ban.match, ban.why);
        writeFileSync(join(out, `${lib}.lua`), text);
    }
    const runtime = join(work, 'runtime');
    cpSync(join(addon, 'library', 'runtime'), runtime, { recursive: true });
    for (const ban of ADDON_BANS) {
        const file = join(runtime, ban.file);
        if (existsSync(file)) writeFileSync(file, deprecate(readFileSync(file, 'utf8'), ban.match, ban.why));
    }
    return { house: out, runtime, builtins: [...new Set(HOUSE_BANS.map((b) => b.lib))] };
}
const SKIP_DIRS = new Set(['node_modules', '.git', 'web', 'ui', 'html', 'stream', 'tests']);

export function manifestDeps(manifest) {
    const deps = new Map();
    for (const [, name, path] of manifest.matchAll(/['"]@([\w.-]+)\/([^'"]+)['"]/g)) {
        if (!deps.has(name)) deps.set(name, new Set());
        deps.get(name).add(path);
    }
    return deps;
}

const keyOf = (d) => `${d.file}\t${d.code}\t${d.message}`;

export function newSince(baselineKeys, diagnostics) {
    const left = new Map();
    for (const k of baselineKeys) left.set(k, (left.get(k) ?? 0) + 1);
    return diagnostics.filter((d) => {
        const n = left.get(keyOf(d)) ?? 0;
        if (n) left.set(keyOf(d), n - 1);
        return n === 0;
    });
}

function selfTest() {
    const deps = manifestDeps(`shared_scripts { '@ox_lib/init.lua', "@Renewed-Lib/init.lua" }
server_scripts { '@oxmysql/lib/MySQL.lua', 'server/main.lua' }
client_scripts { '@qbx_core/modules/playerdata.lua', '@ox_lib/init.lua' }`);
    const a = { file: 'a.lua', code: 'undefined-global', message: 'Undefined global `x`.' };
    const b = { file: 'b.lua', code: 'redundant-parameter', message: 'max 1' };
    const fresh = newSince([keyOf(a)], [a, a, b]);
    const ok = deps.size === 4
        && [...deps.get('ox_lib')].join() === 'init.lua'
        && deps.get('oxmysql').has('lib/MySQL.lua')
        && deps.has('Renewed-Lib')
        && deps.get('qbx_core').has('modules/playerdata.lua')
        && fresh.length === 2 && fresh[0] === a && fresh[1] === b;
    console.log(ok ? 'self-test ok' : 'self-test FAILED');
    process.exit(ok ? 0 : 1);
}

function newestDir(parent, prefix) {
    if (!existsSync(parent)) return null;
    const hits = readdirSync(parent).filter((d) => d.startsWith(prefix)).sort();
    return hits.length ? join(parent, hits[hits.length - 1]) : null;
}

function findLuaLs() {
    const exe = platform() === 'win32' ? 'lua-language-server.exe' : 'lua-language-server';
    const onPath = spawnSync(platform() === 'win32' ? 'where' : 'which', ['lua-language-server'], { encoding: 'utf8' });
    if (onPath.status === 0) return onPath.stdout.split(/\r?\n/)[0].trim();
    const ext = newestDir(join(homedir(), '.vscode', 'extensions'), 'sumneko.lua-');
    const bin = ext && join(ext, 'server', 'bin', exe);
    return bin && existsSync(bin) ? bin : null;
}

function findAddon() {
    for (const dir of [process.env.CFX_LUALS_ADDON, join(homedir(), 'cfx-luals-addon')]) {
        if (dir && existsSync(join(dir, 'plugin.lua'))) return dir;
    }
    const userDir = platform() === 'win32'
        ? join(process.env.APPDATA ?? '', 'Code', 'User')
        : platform() === 'darwin'
            ? join(homedir(), 'Library', 'Application Support', 'Code', 'User')
            : join(homedir(), '.config', 'Code', 'User');
    for (const id of ['overextended.cfxlua-vscode', 'communityox.cfxlua-vscode-cox']) {
        const dir = join(userDir, 'globalStorage', id);
        if (existsSync(join(dir, 'plugin.lua'))) return dir;
    }
    return null;
}

function findResource(name, from, depth = 3) {
    if (depth < 0 || !existsSync(from)) return null;
    let entries;
    try {
        entries = readdirSync(from, { withFileTypes: true });
    } catch {
        return null;
    }
    for (const e of entries) {
        if (e.isDirectory() && e.name === name && existsSync(join(from, e.name, 'fxmanifest.lua'))) return join(from, e.name);
    }
    for (const e of entries) {
        if (!e.isDirectory() || SKIP_DIRS.has(e.name) || e.name.startsWith('.')) continue;
        const hit = findResource(name, join(from, e.name), depth - 1);
        if (hit) return hit;
    }
    return null;
}

function locateDep(name, resourceDir) {
    let dir = dirname(resourceDir);
    for (let up = 0; up < 5; up++) {
        const hit = findResource(name, dir);
        if (hit) return hit;
        const parent = dirname(dir);
        if (parent === dir) break;
        dir = parent;
    }
    return null;
}

const args = process.argv.slice(2);
if (args.includes('--self-test')) selfTest();
const strict = args.includes('--strict');
const baselineAt = args.indexOf('--baseline');
const baselinePath = baselineAt >= 0 ? resolve(args[baselineAt + 1] ?? '') : null;
const target = args.find((a, i) => !a.startsWith('--') && (baselineAt < 0 || i !== baselineAt + 1));
if (!target || (baselineAt >= 0 && !args[baselineAt + 1])) {
    console.error(USAGE);
    process.exit(2);
}

const resourceDir = existsSync(target) ? realpathSync.native(resolve(target)) : resolve(target);
const manifestPath = join(resourceDir, 'fxmanifest.lua');
if (!existsSync(manifestPath)) {
    console.error(`no fxmanifest.lua in ${resourceDir}`);
    process.exit(2);
}

const luaLs = findLuaLs();
const addon = findAddon();
if (!luaLs || !addon) {
    console.error([
        !luaLs && 'lua-language-server not found: put it on PATH (winget install LuaLS.lua-language-server).',
        !addon && 'CfxLua addon not found: git clone https://github.com/overextended/fivem-lls-addon ~/cfx-luals-addon and set CFX_LUALS_ADDON to it.',
    ].filter(Boolean).join('\n'));
    process.exit(2);
}

const manifest = readFileSync(manifestPath, 'utf8');
const game = /games?\s*[{(]?\s*['"]rdr3['"]/.test(manifest) && !/['"]gta5['"]/.test(manifest) ? 'RDR3' : 'GTAV';
const work = mkdtempSync(join(tmpdir(), 'fivem-luacheck-'));
const house = strict ? houseLibrary(luaLs, addon, work) : null;
if (strict && !house) {
    rmSync(work, { recursive: true, force: true });
    console.error(`--strict needs LuaLS's processed meta at ${luaLsMeta(luaLs)}; run lua-language-server once and retry.`);
    process.exit(2);
}
const library = [house ? house.runtime : join(addon, 'library', 'runtime'), join(addon, 'library', 'natives', 'CFX-NATIVE'), join(addon, 'library', 'natives', game)];
if (house) library.push(house.house);
const missing = [];

for (const [name, paths] of manifestDeps(manifest)) {
    const dir = locateDep(name, resourceDir);
    if (!dir) {
        missing.push(name);
        continue;
    }
    if (WHOLE_LIBS.has(name)) library.push(dir);
    else for (const p of paths) library.push(join(dir, p));
}

const config = join(work, 'luarc.json');
const strictConfig = strict ? {
    'runtime.builtin': Object.fromEntries(house.builtins.map((lib) => [lib, 'disable'])),
    'diagnostics.groupFileStatus': Object.fromEntries(STRICT_GROUPS.map((g) => [g, 'Any'])),
    'diagnostics.groupSeverity': Object.fromEntries(STRICT_GROUPS.map((g) => [g, 'Warning'])),
    'diagnostics.neededFileStatus': Object.fromEntries(STRICT_ON.map((d) => [d, 'Any!'])),
    'diagnostics.severity': Object.fromEntries(STRICT_ON.map((d) => [d, 'Warning!'])),
    'type.weakNilCheck': false,
    'type.weakUnionCheck': false,
} : {};
writeFileSync(config, JSON.stringify({
    ...strictConfig,
    'runtime.version': 'Lua 5.4',
    'runtime.nonstandardSymbol': ['/**/', '`', '+=', '-=', '*=', '/=', '<<=', '>>=', '&=', '|=', '^=', '?.', '?['],
    'runtime.special': { 'lib.load': 'require' },
    'runtime.plugin': join(addon, 'plugin.lua'),
    'workspace.checkThirdParty': false,
    'workspace.ignoreDir': [...SKIP_DIRS],
    'workspace.library': library,
}, null, 2));

// --check must be relative: lua-language-server mangles an absolute path containing "--"
const report = join(work, 'check.json');
const run = spawnSync(luaLs, [
    '--check=.',
    '--checklevel=Warning',
    '--check_format=json',
    `--check_out_path=${report}`,
    `--configpath=${config}`,
    `--logpath=${work}`,
], { cwd: resourceDir, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
const output = `${run.stdout ?? ''}${run.stderr ?? ''}`;

if (!existsSync(report) && !/Diagnosis complete/i.test(output)) {
    rmSync(work, { recursive: true, force: true });
    console.error(output.replace(/\x1b\[[0-9;]*m/g, '').trim() || `lua-language-server exited ${run.status}`);
    process.exit(2);
}

const diagnostics = [];
if (existsSync(report)) {
    for (const [uri, list] of Object.entries(JSON.parse(readFileSync(report, 'utf8')))) {
        const file = relative(resourceDir, fileURLToPath(uri)).replaceAll('\\', '/');
        for (const d of list) {
            diagnostics.push({ file, line: d.range.start.line + 1, col: d.range.start.character + 1, code: d.code, message: d.message });
        }
    }
}
rmSync(work, { recursive: true, force: true });
diagnostics.sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line);

let shown = diagnostics;
let note = '';
if (baselinePath && existsSync(baselinePath)) {
    shown = newSince(JSON.parse(readFileSync(baselinePath, 'utf8')), diagnostics);
    note = ` new (${diagnostics.length - shown.length} already in the baseline)`;
} else if (baselinePath) {
    // One key per line so a committed baseline diffs cleanly as problems are fixed.
    writeFileSync(baselinePath, `${JSON.stringify(diagnostics.map(keyOf).sort(), null, 1)}\n`);
    console.log(`baseline saved to ${baselinePath}: ${diagnostics.length} existing problem(s)`);
    process.exit(0);
}

if (args.includes('--json')) {
    console.log(JSON.stringify({ resource: resourceDir, missingDeps: missing, diagnostics: shown }, null, 2));
} else {
    if (missing.length) console.log(`deps not found (their globals may read as undefined): ${missing.join(', ')}`);
    for (const d of shown) console.log(`${d.file}:${d.line}:${d.col}  ${d.code}  ${d.message.replace(/\s+/g, ' ')}`);
    console.log(shown.length ? `${shown.length} problem(s)${note}` : `clean${note}`);
}
process.exit(shown.length ? 1 : 0);
