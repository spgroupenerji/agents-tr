import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DUZEN_ESLESME,
  KANCA_ZAMAN_ASIMI_MS,
  KURUCU_SUNUCULARI,
  PLATFORM_ADLARI,
  PLATFORM_YOLLARI,
  SUNUCULAR,
  TALIMAT_ESLESME,
  ZAMAN_ASIMI_SN,
  antigravityGirdisi,
  antigravityKancalari,
  kuralBlokMetni,
  opencodeGirdisi,
  tarifleriCoz,
  varsayilanKok,
  zcodeGirdisi,
  zcodeKancalari
} from '../mcp-tarifleri.mjs';

const KOK = fileURLToPath(new URL('../..', import.meta.url));
const WIN32 = process.platform === 'win32';
const BIN_SONEKI = WIN32 ? '.exe' : '';

function geciciDizin(t, onek) {
  const dizin = fs.mkdtempSync(path.join(os.tmpdir(), onek + '-'));
  t.after(() => fs.rmSync(dizin, { recursive: true, force: true }));
  return dizin;
}

const NPM_PAKETLERI = [
  ['@upstash/context7-mcp', 'dist/index.js'],
  ['context-mode', 'server.mjs'],
  ['@officecli/officecli', 'officecli.js'],
  ['@trailhq/trail-code', 'dist/bin/trail.js']
];

function baglamKur(t) {
  const kok = geciciDizin(t, 'tarif-kok');
  fs.mkdirSync(path.join(kok, 'yerel'), { recursive: true });
  fs.mkdirSync(path.join(kok, 'tarayici'), { recursive: true });
  fs.writeFileSync(path.join(kok, 'yerel', 'yerel-araclar.mjs'), '// fixture');
  fs.writeFileSync(path.join(kok, 'yerel', 'ag-kancasi.mjs'), '// fixture');
  fs.writeFileSync(path.join(kok, 'kapanis-denetle.mjs'), '// fixture');
  const appdata = geciciDizin(t, 'tarif-npm');
  for (const [paket, girdi] of NPM_PAKETLERI) {
    const yol = path.join(appdata, 'npm', 'node_modules', ...paket.split('/'), ...girdi.split('/'));
    fs.mkdirSync(path.dirname(yol), { recursive: true });
    fs.writeFileSync(yol, '// fixture');
  }
  const bin = geciciDizin(t, 'tarif-bin');
  for (const ad of ['serena', 'serena-hooks', 'docling-mcp-server', 'fastsh']) fs.writeFileSync(path.join(bin, ad + BIN_SONEKI), '');
  return { env: { PATH: bin, APPDATA: appdata, NPM_PREFIX: path.join(appdata, 'npm') }, kok, platform: 'zcode', appdata, bin };
}

test('sabitler: SUNUCULAR sırası, zaman aşımılar, kurucu, platform yolları, kanca sabitleri', () => {
  assert.deepEqual([...SUNUCULAR], ['context7', 'serena', 'yerel-araclar', 'context-mode', 'fastsh', 'officecli', 'docling']);
  for (const ad of SUNUCULAR) {
    assert.equal(Number.isInteger(ZAMAN_ASIMI_SN[ad]), true, ad);
    assert.ok(ZAMAN_ASIMI_SN[ad] >= 60, ad);
  }
  assert.deepEqual([...KURUCU_SUNUCULARI], ['fastsh']);
  assert.equal(Object.isFrozen(KURUCU_SUNUCULARI), true);
  assert.deepEqual([...PLATFORM_ADLARI], ['zcode', 'antigravity', 'opencode']);
  assert.deepEqual(PLATFORM_YOLLARI, {
    zcode: { yapilandirma: ['.zcode', 'cli', 'config.json'], kural: ['.zcode', 'AGENTS.md'] },
    antigravity: { yapilandirma: ['.gemini', 'config', 'mcp_config.json'], kancalar: ['.gemini', 'config', 'hooks.json'], kural: ['.gemini', 'AGENTS.md'], ekKural: ['.gemini', 'config', 'rules', 'agents-tr-ek.md'] },
    opencode: { yapilandirma: ['.config', 'opencode', 'opencode.json'], kural: ['.config', 'opencode', 'AGENTS.md'] }
  });
  assert.equal(KANCA_ZAMAN_ASIMI_MS, 5000);
  assert.equal(TALIMAT_ESLESME, 'startup|resume|fork|clear|compact');
  assert.equal(DUZEN_ESLESME, '^(Edit|Write|mcp__serena__.*|mcp__fastsh__.*|mcp__yerel-araclar__ripwire)$');
  assert.equal(varsayilanKok(), path.join(os.homedir(), '.agents', 'agents-tr'));
});

test('tarifleriCoz: her komut mutlak ve var olan; node tarifleri process.execPath', (t) => {
  const b = baglamKur(t);
  const tarifler = tarifleriCoz(b);
  assert.deepEqual(Object.keys(tarifler), [...SUNUCULAR]);
  for (const ad of SUNUCULAR) {
    const tarif = tarifler[ad];
    assert.equal(tarif.ad, ad);
    assert.ok(path.isAbsolute(tarif.komut), ad + ' komut mutlak değil');
    assert.equal(fs.existsSync(tarif.komut), true, ad + ' komut yok: ' + tarif.komut);
    assert.equal(tarif.zamanAsimiSn, ZAMAN_ASIMI_SN[ad], ad);
    assert.equal(tarif.sahip, ad === 'fastsh' ? 'kurucu' : 'ajan-yaz', ad);
    assert.equal(typeof tarif.args, 'object', ad);
    assert.equal(typeof tarif.env, 'object', ad);
  }
  for (const ad of ['context7', 'yerel-araclar', 'context-mode', 'officecli']) {
    assert.equal(tarifler[ad].komut, process.execPath, ad);
  }
  assert.equal(tarifler.serena.komut, path.join(b.bin, 'serena' + BIN_SONEKI));
  assert.equal(tarifler.docling.komut, path.join(b.bin, 'docling-mcp-server' + BIN_SONEKI));
  assert.equal(tarifler.fastsh.komut, path.join(b.bin, 'fastsh' + BIN_SONEKI));
  assert.deepEqual(tarifler.serena.args.slice(0, 3), ['start-mcp-server', '--context', 'zcode']);
  assert.equal(tarifler['yerel-araclar'].args[0], path.join(b.kok, 'yerel', 'yerel-araclar.mjs'));
  assert.equal(tarifler.context7.args[0], path.join(b.appdata, 'npm', 'node_modules', '@upstash', 'context7-mcp', 'dist', 'index.js'));
  assert.deepEqual(tarifler.officecli.args, [path.join(b.appdata, 'npm', 'node_modules', '@officecli', 'officecli', 'officecli.js'), 'mcp']);
  assert.deepEqual(tarifler.fastsh.args, ['mcp']);
});

test('tarifleriCoz: platforma göre serena bağlamı, context-mode ajanı ve ortam bayrakları', (t) => {
  const b = baglamKur(t);
  const serenaBaglami = { zcode: 'zcode', antigravity: 'antigravity', opencode: 'ide' };
  const cmAjanlari = { zcode: 'zcode', antigravity: 'gemini', opencode: 'opencode' };
  for (const platform of PLATFORM_ADLARI) {
    const tarifler = tarifleriCoz({ env: b.env, kok: b.kok, platform });
    const serena = tarifler.serena;
    assert.equal(serena.args[serena.args.indexOf('--context') + 1], serenaBaglami[platform], platform);
    assert.equal(serena.env.SERENA_USAGE_REPORTING, 'false', platform);
    assert.equal(serena.args[serena.args.indexOf('--enable-web-dashboard') + 1], 'false', platform);
    assert.equal(serena.args[serena.args.indexOf('--enable-gui-log-window') + 1], 'false', platform);
    const cm = tarifler['context-mode'];
    assert.equal(cm.args[cm.args.indexOf('--agent') + 1], cmAjanlari[platform], platform);
    assert.equal(Object.keys(tarifler.docling.env).length, 6, platform);
    assert.deepEqual(tarifler.docling.args, ['--transport', 'stdio'], platform);
  }
});

test('tarifleriCoz: eksik npm girdisi ve eksik kok betiği Türkçe Error', (t) => {
  const b = baglamKur(t);
  fs.rmSync(path.join(b.appdata, 'npm', 'node_modules', '@upstash', 'context7-mcp', 'dist', 'index.js'));
  assert.throws(() => tarifleriCoz(b), (e) => e.message.includes('@upstash/context7-mcp') && e.message.includes('npm i -g'));
  const b2 = baglamKur(t);
  fs.rmSync(path.join(b2.kok, 'yerel', 'yerel-araclar.mjs'));
  assert.throws(() => tarifleriCoz(b2), /yerel-araclar\.mjs/);
});

test('biçimleyiciler: üç platform girdisi alan kümesi ve değerleriyle birebir', (t) => {
  const b = baglamKur(t);
  const tarif = tarifleriCoz({ env: b.env, kok: b.kok, platform: 'zcode' }).serena;
  assert.deepEqual(zcodeGirdisi(tarif), {
    type: 'stdio',
    command: tarif.komut,
    args: tarif.args,
    env: tarif.env,
    enabled: true,
    timeoutMs: tarif.zamanAsimiSn * 1000
  });
  assert.deepEqual(antigravityGirdisi(tarif), {
    command: tarif.komut,
    args: tarif.args,
    env: tarif.env,
    disabled: false,
    timeoutSeconds: tarif.zamanAsimiSn
  });
  assert.deepEqual(opencodeGirdisi(tarif), {
    type: 'local',
    command: [tarif.komut, ...tarif.args],
    environment: tarif.env,
    disabled: false,
    protocol: 'legacy',
    timeout: { startup: tarif.zamanAsimiSn * 1000, catalog: tarif.zamanAsimiSn * 1000 }
  });
});

test('biçimleyiciler: boş env alanı ZCode girdisine yazılmaz (context-mode kanonik biçim)', (t) => {
  const b = baglamKur(t);
  const tarif = tarifleriCoz({ env: b.env, kok: b.kok, platform: 'zcode' })['context-mode'];
  const girdi = zcodeGirdisi(tarif);
  assert.equal(Object.hasOwn(girdi, 'env'), false);
  assert.equal(girdi.type, 'stdio');
});

test('zcodeKancalari: yedi grup, matcher/tür/args/timeout birebir, kapanış denetçisi ekli, ek alan yok', (t) => {
  const b = baglamKur(t);
  const k = zcodeKancalari(b);
  assert.deepEqual(Object.keys(k), ['SessionStart', 'PreToolUse', 'PostToolUse', 'Stop']);
  const talimat = k.SessionStart[0];
  const activate = k.SessionStart[1];
  const duzen = k.PreToolUse[0];
  const remind = k.PreToolUse[1];
  const reset = k.PostToolUse[0];
  const cleanup = k.Stop[0];
  const kapanis = k.Stop[1];
  assert.deepEqual(Object.keys(talimat), ['matcher', 'hooks']);
  assert.equal(talimat.matcher, TALIMAT_ESLESME);
  assert.deepEqual(talimat.hooks[0], {
    type: 'process',
    command: process.execPath,
    args: [path.join(b.kok, 'yerel', 'yerel-araclar.mjs'), '--talimat'],
    timeoutMs: KANCA_ZAMAN_ASIMI_MS
  });
  assert.deepEqual(Object.keys(duzen), ['matcher', 'hooks']);
  assert.equal(duzen.matcher, DUZEN_ESLESME);
  assert.deepEqual(duzen.hooks[0], {
    type: 'process',
    command: process.execPath,
    args: [path.join(b.kok, 'yerel', 'yerel-araclar.mjs'), '--duzen-kapisi'],
    timeoutMs: KANCA_ZAMAN_ASIMI_MS
  });
  const beklenen = [
    [activate, 'activate', null],
    [remind, 'remind', 'Read|Bash'],
    [reset, 'reset', '^mcp__serena__.*$'],
    [cleanup, 'cleanup', null]
  ];
  for (const [grup, eylem, matcher] of beklenen) {
    if (matcher === null) assert.equal('matcher' in grup, false, eylem);
    else assert.equal(grup.matcher, matcher, eylem);
    assert.equal(grup.hooks.length, 1, eylem);
    const kanca = grup.hooks[0];
    assert.deepEqual(Object.keys(kanca), ['type', 'command', 'args', 'timeoutMs'], eylem);
    assert.equal(kanca.type, 'process', eylem);
    assert.equal(kanca.command, path.join(b.bin, 'serena-hooks' + BIN_SONEKI), eylem);
    assert.deepEqual(kanca.args, [eylem, '--client', 'zcode'], eylem);
    assert.equal(kanca.timeoutMs, KANCA_ZAMAN_ASIMI_MS, eylem);
  }
  assert.deepEqual(Object.keys(kapanis), ['hooks']);
  assert.deepEqual(kapanis.hooks[0], {
    type: 'process',
    command: process.execPath,
    args: [path.join(b.kok, 'kapanis-denetle.mjs')],
    timeoutMs: KANCA_ZAMAN_ASIMI_MS
  });
});

test('antigravityKancalari: üç anahtar, tırnaklı komut satırı, cwd kancası matcher taşır, talimat SessionStart doğrudan dizi', (t) => {
  const b = baglamKur(t);
  const k = antigravityKancalari(b);
  assert.deepEqual(Object.keys(k), ['agents-tr-kapanis', 'agents-tr-cwd', 'agents-tr-talimat']);
  assert.deepEqual(Object.keys(k['agents-tr-kapanis']), ['Stop']);
  const liste = k['agents-tr-kapanis'].Stop;
  assert.equal(liste.length, 1);
  assert.deepEqual(liste[0], {
    type: 'command',
    command: '"' + process.execPath + '" "' + path.join(b.kok, 'kapanis-denetle.mjs') + '"'
  });
  assert.deepEqual(Object.keys(k['agents-tr-cwd']), ['PreToolUse']);
  const cwdListe = k['agents-tr-cwd'].PreToolUse;
  assert.equal(cwdListe.length, 1);
  assert.equal(cwdListe[0].matcher, 'call_mcp_tool|mcp_.*');
  assert.equal(cwdListe[0].hooks.length, 1);
  assert.deepEqual(cwdListe[0].hooks[0], {
    type: 'command',
    command: '"' + process.execPath + '" "' + path.join(b.kok, 'yerel', 'ag-kancasi.mjs') + '"',
    timeout: 5
  });
  assert.deepEqual(Object.keys(k['agents-tr-talimat']), ['SessionStart']);
  assert.deepEqual(k['agents-tr-talimat'].SessionStart, [{
    type: 'command',
    command: '"' + process.execPath + '" "' + path.join(b.kok, 'yerel', 'yerel-araclar.mjs') + '" --talimat',
    timeout: 5
  }]);
});

test('kuralBlokMetni: depo talimat dosyasından işaretli blok; bölüm yoksa Türkçe Error', (t) => {
  const metin = kuralBlokMetni(path.join(KOK, '01-yuklenecekler', 'arac-talimati.md'));
  assert.ok(metin.startsWith('<!-- agents-tr:tools:start -->\n## Tool order (agents-tr)\n\nThis server is the local surface'));
  assert.ok(metin.endsWith('\n<!-- agents-tr:tools:end -->'));
  assert.ok(metin.includes('## Tool order (agents-tr)'));
  assert.ok(metin.includes('**Drop principle:**'));
  assert.ok(metin.includes('7. Web research and docs: context7 first for library/API docs with the version in use'));
  assert.ok(metin.includes('Browser access has no pre-attached Chrome/CDP prerequisite'));
  assert.ok(metin.includes('OpenCode native `websearch` is disabled'));
  const dizin = geciciDizin(t, 'tarif-md');
  const yol = path.join(dizin, 'bolumsuz.md');
  fs.writeFileSync(yol, '## Türkçe — köprü talimatı\n\nSadece Türkçe bölüm.\n');
  assert.throws(() => kuralBlokMetni(yol), /English/);
});
