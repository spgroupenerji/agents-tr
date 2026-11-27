import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { homedir } from 'node:os';

const CONFIG_YOLU = join(homedir(), '.agents', 'tarayici.json');
const VARSAYILAN_PORT = 9222;
const VARSAYILAN_PROFIL_KOK = join(homedir(), '.agents', 'tarayici-profiller');

function hata(mesaj) {
    console.error('Sarmalayici: ' + mesaj);
    process.exit(1);
}

function configOku() {
    let ham;
    try {
        ham = readFileSync(CONFIG_YOLU, 'utf8');
    } catch (e) {
        hata('config okunamadi (' + CONFIG_YOLU + '): ' + e.message);
    }
    try {
        return JSON.parse(ham.replace(/^\uFEFF/, ''));
    } catch (e) {
        hata('config JSON cozulemedi (' + CONFIG_YOLU + '): ' + e.message);
    }
}

function argumanlariKur(config, ekArgumanlar) {
    const mod = config.mod || 'mevcut';
    const port = Number(config.port || 0) || VARSAYILAN_PORT;
    const mcpArgs = ['-y', 'chrome-devtools-mcp@latest'];

    if (mod === 'mevcut') {
        mcpArgs.push('--browserUrl', 'http://127.0.0.1:' + port);
    } else if (mod === 'izole' || mod === 'harici') {
        const uygulama = config.uygulama;
        if (typeof uygulama !== 'string' || !uygulama.trim() || !existsSync(uygulama)) {
            hata('uygulama bulunamadi: ' + String(uygulama));
        }
        mcpArgs.push('--executablePath', uygulama);
        if (mod === 'izole') {
            mcpArgs.push('--isolated');
        } else {
            const profilKok = typeof config.profilKok === 'string' && config.profilKok.trim()
                ? config.profilKok
                : VARSAYILAN_PROFIL_KOK;
            const profilYolu = typeof config.profil === 'string' && config.profil.trim()
                ? config.profil
                : join(profilKok, 'varsayilan');
            mkdirSync(profilYolu, { recursive: true });
            mcpArgs.push('--userDataDir', profilYolu);
        }
    } else {
        hata('gecersiz mod (' + String(mod) + '): mevcut | izole | harici olmali');
    }

    if (config.slim === true && !ekArgumanlar.includes('--slim')) {
        mcpArgs.push('--slim');
    }
    if (config.headless === true && !ekArgumanlar.includes('--headless')) {
        mcpArgs.push('--headless');
    }
    if (Array.isArray(config.ekArgumanlar)) {
        for (const arg of config.ekArgumanlar) {
            if (typeof arg === 'string' && arg.trim()) mcpArgs.push(arg);
        }
    }
    for (const arg of ekArgumanlar) {
        mcpArgs.push(arg);
    }
    return mcpArgs;
}

const config = configOku();
const mcpArgs = argumanlariKur(config, process.argv.slice(2));
const komut = process.platform === 'win32' ? 'cmd' : 'npx';
const args = process.platform === 'win32' ? ['/c', 'npx', ...mcpArgs] : mcpArgs;

const cocuk = spawn(komut, args, { stdio: 'inherit' });
for (const sinyal of ['SIGINT', 'SIGTERM']) {
    process.on(sinyal, () => {
        if (!cocuk.killed) cocuk.kill(sinyal);
    });
}
cocuk.on('error', (e) => hata('MCP baslatilamadi: ' + e.message));
cocuk.on('exit', (kod) => process.exit(kod === null ? 1 : kod));
