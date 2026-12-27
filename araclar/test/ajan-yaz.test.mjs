import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  antigravityKancalariBirlestir,
  atomicYaz,
  kuralDosyasiHesapla,
  mcpBirlestir,
  mcpGirdisiKoru,
  yapilandirmaOku,
  zcodeKancalariBirlestir
} from '../ajan-yaz.mjs';
import {
  KURUCU_SUNUCULARI,
  SUNUCULAR,
  TALIMAT_ESLESME,
  ZAMAN_ASIMI_SN,
  antigravityGirdisi,
  antigravityKancalari,
  kuralBlokMetni,
  opencodeGirdisi,
  tarifleriCoz,
  zcodeGirdisi,
  zcodeKancalari
} from '../mcp-tarifleri.mjs';
import { antigravityKuralBirlestir, kuralDosyasiAyrist, kuralDosyasiKur } from '../kural-sozlesme.mjs';

const DEPO_GERCEK = fileURLToPath(new URL('../..', import.meta.url));
const BETIK = path.join(DEPO_GERCEK, 'araclar', 'ajan-yaz.mjs');

const NPM_PAKETLERI = [
  ['@upstash/context7-mcp', 'dist/index.js'],
  ['context-mode', 'server.mjs'],
  ['@officecli/officecli', 'officecli.js'],
  ['@trailhq/trail-code', 'dist/bin/trail.js']
];
const WIN32 = process.platform === 'win32';
const BIN_SONEKI = WIN32 ? '.exe' : '';
const BIN_ADLARI = ['serena', 'serena-hooks', 'docling-mcp-server', 'fastsh'];

const ANAYASA_METNI = [
  '---',
  'description: "Deneme anayasası"',
  'version: "v202612190000"',
  '---',
  '',
  '# Identity',
  '',
  '## 1. Principles',
  '',
  '1.1. Doğruluk önce gelir.',
  '',
  '## 11. Versioning and Release',
  '',
  '11.1. Damga zorunludur.',
  ''
].join('\n');

const TALIMAT_METNI = [
  '---',
  'description: "Talimat"',
  '---',
  '',
  '## Türkçe — köprü talimatı',
  '',
  'Köprü talimatı Türkçe.',
  '',
  '## English — rule block',
  '',
  '## Tool order (agents-tr)',
  '',
  '1. Trail-Code first.',
  '2. ripwire scoping.',
  '3. Serena symbols.',
  '',
  '## Türkçe — kapanış',
  '',
  'Bitti.',
  ''
].join('\n');

function geciciDizin(t, onek) {
  const dizin = fs.mkdtempSync(path.join(os.tmpdir(), onek + '-'));
  t.after(() => fs.rmSync(dizin, { recursive: true, force: true }));
  return dizin;
}

function kokOrtami(t) {
  const kok = geciciDizin(t, 'yaz-kok');
  fs.mkdirSync(path.join(kok, 'yerel'), { recursive: true });
  fs.mkdirSync(path.join(kok, 'tarayici'), { recursive: true });
  fs.writeFileSync(path.join(kok, 'yerel', 'yerel-araclar.mjs'), '// fixture');
  fs.writeFileSync(path.join(kok, 'yerel', 'ag-kancasi.mjs'), '// fixture');
  for (const ad of ['tarayici.mjs', 'cekirdek.mjs', 'komut.mjs', 'disarida.mjs']) fs.writeFileSync(path.join(kok, 'tarayici', ad), '// fixture');
  fs.writeFileSync(path.join(kok, 'kapanis-denetle.mjs'), '// fixture');
  const appdata = geciciDizin(t, 'yaz-npm');
  for (const [paket, girdi] of NPM_PAKETLERI) {
    const yol = path.join(appdata, 'npm', 'node_modules', ...paket.split('/'), ...girdi.split('/'));
    fs.mkdirSync(path.dirname(yol), { recursive: true });
    fs.writeFileSync(yol, '// fixture');
  }
  const bin = geciciDizin(t, 'yaz-bin');
  for (const ad of BIN_ADLARI) fs.writeFileSync(path.join(bin, ad + BIN_SONEKI), '');
  return { kok, appdata, bin, env: { PATH: bin, APPDATA: appdata, NPM_PREFIX: path.join(appdata, 'npm') } };
}

function depoOrtami(t) {
  const depo = geciciDizin(t, 'yaz-depo');
  fs.mkdirSync(path.join(depo, '01-yuklenecekler'), { recursive: true });
  fs.writeFileSync(path.join(depo, 'AGENTS-en.md'), ANAYASA_METNI);
  fs.writeFileSync(path.join(depo, '01-yuklenecekler', 'arac-talimati.md'), TALIMAT_METNI);
  return depo;
}

function beceriOrtami(t) {
  const dizin = geciciDizin(t, 'yaz-beceri');
  for (const ad of ['beceri-a', 'beceri-b']) {
    fs.mkdirSync(path.join(dizin, ad), { recursive: true });
    fs.writeFileSync(path.join(dizin, ad, 'SKILL.md'), '# ' + ad);
  }
  fs.mkdirSync(path.join(dizin, 'becerisiz'), { recursive: true });
  return dizin;
}

function hedefSunucular(ortam, platform) {
  const tarifler = tarifleriCoz({ env: ortam.env, kok: ortam.kok, platform });
  const hedef = {};
  const bicim = { zcode: zcodeGirdisi, antigravity: antigravityGirdisi, opencode: opencodeGirdisi }[platform];
  for (const ad of SUNUCULAR) {
    if (KURUCU_SUNUCULARI.includes(ad)) continue;
    hedef[ad] = bicim(tarifler[ad]);
  }
  return hedef;
}

function dizinOzeti(kok) {
  const satirlar = [];
  const gez = (dizin) => {
    for (const ad of fs.readdirSync(dizin).sort()) {
      const yol = path.join(dizin, ad);
      const bilgiler = fs.statSync(yol);
      satirlar.push(path.relative(kok, yol) + (bilgiler.isDirectory() ? '/' : ':' + bilgiler.size));
      if (bilgiler.isDirectory()) gez(yol);
    }
  };
  if (fs.existsSync(kok)) gez(kok);
  return satirlar;
}

function cli(args, ortam) {
  const childEnv = {
    PATH: ortam.bin,
    APPDATA: ortam.appdata,
    NPM_PREFIX: path.join(ortam.appdata, 'npm'),
    SystemRoot: process.env.SystemRoot,
    COMSPEC: process.env.COMSPEC,
    TEMP: process.env.TEMP,
    TMP: process.env.TMP
  };
  return spawnSync(process.execPath, [BETIK, ...args], { env: childEnv, encoding: 'utf8' });
}

function ortamArgulari(ev, kok, depo) {
  return ['--ev', ev, '--kok', kok, '--depo', depo];
}

const PLATFORM_TUMU = ['plan', '--platform', 'zcode,antigravity,opencode'];

// Birim testlerde eski/yeni blok farkını bağımsız taşımak için el yapımı blok; depo bloğu yalnız kaynak eşitliğinde kullanılır.
function denemeBlok() {
  return ['<!-- agents-tr:tools:start -->', '## Tool order (agents-tr)', '', '1. Trail-Code first.', '2. ripwire scoping.', '<!-- agents-tr:tools:end -->'].join('\n');
}

function denemeBlokEski() {
  return denemeBlok().replace('1. Trail-Code first.', '1. Eski sıra.');
}

test('mcpGirdisiKoru: mevcut kullanıcı env anahtarları korunur, hedef anahtarları kazanır, girdi değiştirilmez', () => {
  const mevcut = { type: 'local', environment: { CONTEXT7_API_KEY: '{env:CONTEXT7_API_KEY}', ESKI: '1' }, timeout: { startup: 1 } };
  const hedef = { type: 'local', environment: { YENI: '2' }, disabled: false };
  const sonuc = mcpGirdisiKoru(mevcut, hedef);
  assert.deepEqual(sonuc.environment, { CONTEXT7_API_KEY: '{env:CONTEXT7_API_KEY}', ESKI: '1', YENI: '2' });
  assert.equal(sonuc.disabled, false);
  assert.deepEqual(hedef.environment, { YENI: '2' });
  assert.deepEqual(mevcut.environment, { CONTEXT7_API_KEY: '{env:CONTEXT7_API_KEY}', ESKI: '1' });
  assert.deepEqual(mcpGirdisiKoru(null, hedef), hedef);
});

test('mcpBirlestir: boş mevcuda 6 hedef eklenir; aynı girdi ayni; zaman aşımı farkı guncellenen; fastsh ve envanter dışı aynen kalır', (t) => {
  const ortam = kokOrtami(t);
  const hedefler = hedefSunucular(ortam, 'zcode');
  assert.equal(Object.keys(hedefler).length, 6);
  assert.equal(Object.hasOwn(hedefler, 'fastsh'), false);

  const bos = mcpBirlestir({}, hedefler);
  assert.equal(bos.eklenen.length, 6);
  assert.deepEqual([...bos.eklenen].sort(), Object.keys(hedefler).sort());
  assert.equal(bos.guncellenen.length, 0);
  assert.equal(bos.ayni.length, 0);
  assert.deepEqual(bos.sunucular, hedefler);

  const ayniSonuc = mcpBirlestir(hedefler, hedefler);
  assert.equal(ayniSonuc.ayni.length, 6);
  assert.equal(ayniSonuc.eklenen.length, 0);
  assert.equal(ayniSonuc.guncellenen.length, 0);
  assert.deepEqual(ayniSonuc.sunucular, hedefler);

  const mevcut = JSON.parse(JSON.stringify(hedefler));
  mevcut.serena.timeoutMs = 999999;
  const guncel = mcpBirlestir(mevcut, hedefler);
  assert.deepEqual(guncel.guncellenen, ['serena']);
  assert.equal(guncel.eklenen.length, 0);
  assert.equal(guncel.ayni.length, 5);
  assert.equal(guncel.sunucular.serena.timeoutMs, ZAMAN_ASIMI_SN.serena * 1000);

  const kurucuVeDis = {
    fastsh: { type: 'stdio', command: 'C:\\araclar\\fastsh.exe', args: ['mcp'], env: {}, enabled: true, timeoutMs: 240000 },
    'baska-arac': { type: 'stdio', command: 'C:\\araclar\\baska.exe', args: [], env: {}, enabled: false, timeoutMs: 1000 }
  };
  const karisikMevcut = { ...kurucuVeDis, context7: JSON.parse(JSON.stringify(hedefler.context7)) };
  const karisik = mcpBirlestir(karisikMevcut, hedefler);
  assert.deepEqual(karisik.sunucular.fastsh, kurucuVeDis.fastsh);
  assert.deepEqual(karisik.sunucular['baska-arac'], kurucuVeDis['baska-arac']);
  assert.equal(karisik.eklenen.length, 5);
  assert.deepEqual(karisik.ayni, ['context7']);
  assert.ok(!karisik.guncellenen.includes('fastsh') && !karisik.guncellenen.includes('baska-arac'));
});

test('mcpBirlestir: kaldirilacaklar listesindeki eski MCP girdisini siler ve raporlar', () => {
  const context7 = { type: 'stdio', command: 'node', args: [] };
  const mevcut = { 'chrome-devtools': { type: 'stdio', command: 'node', args: ['eski.mjs'] }, context7 };
  const sonuc = mcpBirlestir(mevcut, { context7 }, ['chrome-devtools']);
  assert.deepEqual(sonuc.kaldirilan, ['chrome-devtools']);
  assert.equal(Object.hasOwn(sonuc.sunucular, 'chrome-devtools'), false);
  assert.deepEqual(sonuc.sunucular.context7, context7);
});

test('zcodeKancalariBirlestir: boş events altı yedi grupla kurulur; hedefe eşitken hiçbir değişiklik yok', (t) => {
  const ortam = kokOrtami(t);
  const yonetilen = zcodeKancalari({ env: ortam.env, kok: ortam.kok, platform: 'zcode' });

  const bos = zcodeKancalariBirlestir({}, yonetilen);
  const grupSayisi = Object.values(bos.events).reduce((n, liste) => n + liste.length, 0);
  assert.equal(grupSayisi, 7);
  assert.deepEqual([...bos.eklenen].sort(), [
    'PostToolUse:serena-reset',
    'PreToolUse:duzen-kapisi',
    'PreToolUse:serena-remind',
    'SessionStart:serena-activate',
    'SessionStart:talimat',
    'Stop:kapanis',
    'Stop:serena-cleanup'
  ]);
  assert.equal(bos.guncellenen.length, 0);
  assert.equal(bos.kaldirilan.length, 0);
  assert.deepEqual(bos.events, yonetilen);

  const esit = zcodeKancalariBirlestir(yonetilen, yonetilen);
  assert.equal(esit.eklenen.length, 0);
  assert.equal(esit.guncellenen.length, 0);
  assert.equal(esit.kaldirilan.length, 0);
  assert.deepEqual(esit.events, yonetilen);
});

test('zcodeKancalariBirlestir: eski talimat matcherı yerinde yenilenir; bozuk serena grubu kaldırılıp yenisi yazılır', (t) => {
  const ortam = kokOrtami(t);
  const yonetilen = zcodeKancalari({ env: ortam.env, kok: ortam.kok, platform: 'zcode' });
  const eskiTalimat = {
    matcher: 'startup|clear|compact',
    hooks: [{ type: 'process', command: process.execPath, args: [path.join(ortam.kok, 'yerel', 'eski-yerel.mjs'), '--talimat'], timeoutMs: 4000 }]
  };
  const bozukSerena = { hooks: [{ type: 'process', command: 'serena-hooks', args: ['activate', '--client', 'zcode'], timeoutMs: 5000 }] };
  const events = { SessionStart: [eskiTalimat, bozukSerena] };
  const sonuc = zcodeKancalariBirlestir(events, yonetilen);

  assert.equal(sonuc.events.SessionStart.length, 2);
  assert.deepEqual(sonuc.events.SessionStart[0], yonetilen.SessionStart[0]);
  assert.equal(sonuc.events.SessionStart[0].matcher, TALIMAT_ESLESME);
  assert.deepEqual(sonuc.events.SessionStart[1], yonetilen.SessionStart[1]);
  assert.ok(sonuc.guncellenen.includes('SessionStart:talimat'));
  assert.ok(sonuc.kaldirilan.includes('SessionStart:serena-activate'));

  assert.equal(events.SessionStart[0].matcher, 'startup|clear|compact');
  assert.equal(events.SessionStart[1].hooks[0].command, 'serena-hooks');
});

test('zcodeKancalariBirlestir: context-mode grupları kanonik matcherıyla kalır, yönetilen gruplar ondan önce eklenir', (t) => {
  const ortam = kokOrtami(t);
  const yonetilen = zcodeKancalari({ env: ortam.env, kok: ortam.kok, platform: 'zcode' });
  const fastshGrup = { hooks: [{ type: 'process', command: path.join(ortam.bin, 'fastsh' + BIN_SONEKI), args: ['hook', 'zcode'], timeoutMs: 9000 }] };
  const cmBetigi = path.join(ortam.appdata, 'npm', 'node_modules', 'context-mode', 'server.mjs');
  const cmGrup = (olay) => ({ matcher: '^(Bash|Read|Grep|WebFetch|Write|Edit|NotebookEdit|mcp__context-mode__ctx_.*)$', hooks: [{ type: 'process', command: process.execPath, args: [cmBetigi, '--agent', 'zcode', '--olay', olay], timeoutMs: 12000 }] });
  const events = {
    SessionStart: [cmGrup('SessionStart')],
    PreToolUse: [fastshGrup, cmGrup('PreToolUse')],
    PostToolUse: [cmGrup('PostToolUse')],
    Stop: [cmGrup('Stop')]
  };
  const sonuc = zcodeKancalariBirlestir(events, yonetilen);

  assert.deepEqual(sonuc.events.PreToolUse[0], fastshGrup);
  assert.deepEqual(sonuc.events.PreToolUse[1], yonetilen.PreToolUse[0]);
  assert.deepEqual(sonuc.events.PreToolUse[2], yonetilen.PreToolUse[1]);
  assert.deepEqual(sonuc.events.PreToolUse[3], cmGrup('PreToolUse'));
  assert.deepEqual(sonuc.events.SessionStart[0], yonetilen.SessionStart[0]);
  assert.deepEqual(sonuc.events.SessionStart[1], yonetilen.SessionStart[1]);
  assert.deepEqual(sonuc.events.SessionStart[2], cmGrup('SessionStart'));
  assert.deepEqual(sonuc.events.PostToolUse[0], yonetilen.PostToolUse[0]);
  assert.deepEqual(sonuc.events.PostToolUse[1], cmGrup('PostToolUse'));
  assert.deepEqual(sonuc.events.Stop[0], yonetilen.Stop[0]);
  assert.deepEqual(sonuc.events.Stop[1], yonetilen.Stop[1]);
  assert.deepEqual(sonuc.events.Stop[2], cmGrup('Stop'));
  assert.equal(sonuc.events.PreToolUse[3].matcher, events.PreToolUse[1].matcher);
  assert.equal(sonuc.events.PreToolUse[3].matcher.includes('mcp__fastsh__'), false);
  assert.equal(sonuc.guncellenen.length, 0);
  assert.equal(sonuc.kaldirilan.length, 0);
  assert.equal(sonuc.eklenen.length, 7);
});

test('antigravityKancalariBirlestir: fastsh-enforce aynen kalır; agents-tr-kapanis eklenir ve güncellenir', (t) => {
  const ortam = kokOrtami(t);
  const hedef = antigravityKancalari({ env: ortam.env, kok: ortam.kok });
  const fastshEnforce = { PreToolUse: [{ type: 'command', command: '"C:\\araclar\\fastsh.exe" hook antigravity' }] };

  const bos = antigravityKancalariBirlestir({ 'fastsh-enforce': fastshEnforce }, hedef);
  assert.deepEqual(bos.kancalar['fastsh-enforce'], fastshEnforce);
  assert.deepEqual(bos.kancalar['agents-tr-kapanis'], hedef['agents-tr-kapanis']);
  assert.deepEqual(bos.eklenen, ['agents-tr-kapanis', 'agents-tr-cwd', 'agents-tr-talimat']);
  assert.equal(bos.guncellenen.length, 0);

  const eski = { 'agents-tr-kapanis': { Stop: [{ type: 'command', command: '"C:\\eski\\node.exe" "C:\\eski\\kapanis.mjs"' }] } };
  const guncel = antigravityKancalariBirlestir(eski, hedef);
  assert.deepEqual(guncel.kancalar['agents-tr-kapanis'], hedef['agents-tr-kapanis']);
  assert.deepEqual(guncel.guncellenen, ['agents-tr-kapanis']);

  const ayni = antigravityKancalariBirlestir(hedef, hedef);
  assert.equal(ayni.eklenen.length, 0);
  assert.equal(ayni.guncellenen.length, 0);
  assert.deepEqual(ayni.kancalar, hedef);
});

test('kuralDosyasiHesapla: dosya yok → tek blokla kurulum; eşit → ayni', () => {
  const blok = kuralBlokMetni(path.join(DEPO_GERCEK, '01-yuklenecekler', 'arac-talimati.md'));
  const bloklar = [{ ad: 'agents-tr:tools', metin: blok }];
  const onek = ANAYASA_METNI.trim();

  const sonuc = kuralDosyasiHesapla('', { onek, bloklar });
  assert.equal(sonuc.durum, 'yazilacak');
  assert.equal(sonuc.metin, kuralDosyasiKur(onek, [blok]));

  const esit = kuralDosyasiHesapla(kuralDosyasiKur(onek, [blok]), { onek, bloklar });
  assert.equal(esit.durum, 'ayni');
  assert.deepEqual(esit.notlar, []);
});

test('kuralDosyasiHesapla: anayasa satır sonuyla bitiyken bayt düzeni korunur — anayasa, boş satır, bloklar (ölçülen kural dosyası düzeni); eşit dosya ayni', () => {
  const onek = ANAYASA_METNI;
  const tools = { ad: 'agents-tr:tools', metin: denemeBlok() };
  const sonuc = kuralDosyasiHesapla(null, { onek, bloklar: [tools] });
  assert.equal(sonuc.metin, onek + '\n' + tools.metin + '\n');

  const fastsh = '<!-- fastsh:start -->\n# fastsh\n<!-- fastsh:end -->';
  const mevcut = onek + '\n' + fastsh + '\n\n' + tools.metin + '\n';
  const esit = kuralDosyasiHesapla(mevcut, { onek, bloklar: [tools] });
  assert.equal(esit.durum, 'ayni');
  assert.deepEqual(esit.notlar, []);
  assert.equal(esit.metin, mevcut);
});

test('kuralDosyasiHesapla: eski anayasa sessizce yenilenir ve not düşer', () => {
  const blok = denemeBlok();
  const eskiBlok = denemeBlokEski();
  const eskiAnayasa = ANAYASA_METNI.replace('1.1. Doğruluk önce gelir.', '1.1. Eski ilke.');
  const onek = ANAYASA_METNI.trim();
  const mevcut = eskiAnayasa.trimEnd() + '\n' + eskiBlok + '\n';

  const sonuc = kuralDosyasiHesapla(mevcut, { onek, bloklar: [{ ad: 'agents-tr:tools', metin: blok }] });
  assert.equal(sonuc.durum, 'yazilacak');
  assert.ok(sonuc.notlar.some((not) => not.includes('anayasa yenilendi')));
  assert.ok(sonuc.metin.startsWith(onek + '\n'));
  assert.ok(sonuc.metin.includes(blok));
  assert.ok(!sonuc.metin.includes(eskiBlok));
});

test('kuralDosyasiHesapla: kullanıcı metni onaysız atlanır; onaylı koruna uyarıyla yazılır', () => {
  const blok = denemeBlok();
  const bloklar = [{ ad: 'agents-tr:tools', metin: blok }];
  const onek = ANAYASA_METNI.trim();
  const eskiBlok = denemeBlokEski();

  const kullaniciMevcut = 'Benim kişisel notlarım\n\n' + eskiBlok + '\n';
  const atlanan = kuralDosyasiHesapla(kullaniciMevcut, { onek, bloklar });
  assert.equal(atlanan.durum, 'atlandi');
  assert.equal(atlanan.metin, kullaniciMevcut);
  assert.ok(atlanan.notlar.length > 0 && /kullanıcı/.test(atlanan.notlar[0]));

  const korunan = kuralDosyasiHesapla(kullaniciMevcut, { onek, bloklar, kullaniciOnayi: true });
  assert.equal(korunan.durum, 'yazilacak');
  assert.equal(korunan.metin, onek + '\n' + 'Benim kişisel notlarım' + '\n\n' + blok + '\n');
  assert.ok(korunan.notlar.length > 0);

  const artanliMevcut = kuralDosyasiKur(onek, [eskiBlok]) + 'Ek serbest not\n';
  const artanliAtlanan = kuralDosyasiHesapla(artanliMevcut, { onek, bloklar });
  assert.equal(artanliAtlanan.durum, 'atlandi');
  const artanliKorunan = kuralDosyasiHesapla(artanliMevcut, { onek, bloklar, kullaniciOnayi: true });
  assert.equal(artanliKorunan.metin, onek + '\n' + 'Ek serbest not' + '\n\n' + blok + '\n');
});

test('kuralDosyasiHesapla: fastsh bloğu aynen ve yerinde kalır (her iki blok sırasında)', () => {
  const blok = denemeBlok();
  const bloklar = [{ ad: 'agents-tr:tools', metin: blok }];
  const onek = ANAYASA_METNI.trim();
  const eskiBlok = denemeBlokEski();
  const fastshBlok = ['<!-- fastsh:start -->', '# fastsh Usage (Windows)', '- Use fastsh run/run_batch.', '<!-- fastsh:end -->'].join('\n');

  const zcodeMevcut = kuralDosyasiKur(onek, [fastshBlok, eskiBlok]);
  const zcodeSonuc = kuralDosyasiHesapla(zcodeMevcut, { onek, bloklar });
  assert.equal(zcodeSonuc.durum, 'yazilacak');
  const zcozum = kuralDosyasiAyrist(zcodeSonuc.metin);
  assert.deepEqual(zcozum.sira, ['fastsh', 'agents-tr:tools']);
  assert.equal(zcozum.bloklar.fastsh, fastshBlok);
  assert.equal(zcozum.bloklar['agents-tr:tools'], blok);

  const ocMevcut = kuralDosyasiKur(onek, [eskiBlok, fastshBlok]);
  const ocSonuc = kuralDosyasiHesapla(ocMevcut, { onek, bloklar });
  const occozum = kuralDosyasiAyrist(ocSonuc.metin);
  assert.deepEqual(occozum.sira, ['agents-tr:tools', 'fastsh']);
  assert.equal(occozum.bloklar.fastsh, fastshBlok);

  const sadeceFastsh = kuralDosyasiKur(onek, [fastshBlok]);
  const eklenen = kuralDosyasiHesapla(sadeceFastsh, { onek, bloklar });
  const ecozum = kuralDosyasiAyrist(eklenen.metin);
  assert.deepEqual(ecozum.sira, ['fastsh', 'agents-tr:tools']);
  assert.equal(ecozum.bloklar.fastsh, fastshBlok);

  const tam = kuralDosyasiKur(onek, [fastshBlok, blok]);
  const tamSonuc = kuralDosyasiHesapla(tam, { onek, bloklar });
  assert.equal(tamSonuc.durum, 'ayni');
  assert.deepEqual(tamSonuc.notlar, []);
});

test('atomicYaz: yazma hatasında .tmp kalmaz; hedefe atomik yazılır', (t) => {
  const dizin = geciciDizin(t, 'yaz-atomic');
  const hedef = path.join(dizin, 'config.json');
  fs.mkdirSync(hedef);
  assert.throws(() => atomicYaz(hedef, '{"a":1}\n'), /yazılamadı|Yazılamadı/);
  assert.deepEqual(fs.readdirSync(dizin).filter((ad) => ad.endsWith('.tmp')), []);

  const gecerli = path.join(dizin, 'cikti.json');
  atomicYaz(gecerli, '{"b":2}\n');
  assert.equal(fs.readFileSync(gecerli, 'utf8'), '{"b":2}\n');
  assert.equal(fs.existsSync(gecerli + '.tmp'), false);
});

test('yapilandirmaOku: yoksa ve boşsa boş nesne; geçersiz JSON Türkçe hata', (t) => {
  const dizin = geciciDizin(t, 'yaz-oku');
  assert.deepEqual(yapilandirmaOku(path.join(dizin, 'yok.json')), {});
  const bos = path.join(dizin, 'bos.json');
  fs.writeFileSync(bos, '   \n');
  assert.deepEqual(yapilandirmaOku(bos), {});

  const bozuk = path.join(dizin, 'bozuk.json');
  fs.writeFileSync(bozuk, '{ bozuk');
  assert.throws(() => yapilandirmaOku(bozuk), /JSON/);
  const dizi = path.join(dizin, 'dizi.json');
  fs.writeFileSync(dizi, '[]');
  assert.throws(() => yapilandirmaOku(dizi), /nesne olmalı/);
});

test('CLI plan: hiçbir dosya, yedek ve manifest yazmadan değişiklik sayısını basar', (t) => {
  const ortam = kokOrtami(t);
  const ev = geciciDizin(t, 'yaz-ev');
  const depo = depoOrtami(t);
  const evOnce = dizinOzeti(ev);
  const kokOnce = dizinOzeti(ortam.kok);

  const r = cli([...PLATFORM_TUMU, ...ortamArgulari(ev, ortam.kok, depo)], ortam);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /değişiklik: 7/);
  assert.deepEqual(dizinOzeti(ev), evOnce);
  assert.deepEqual(dizinOzeti(ortam.kok), kokOnce);
  assert.equal(fs.existsSync(path.join(ortam.kok, 'kurulum.json')), false);
  assert.equal(fs.existsSync(path.join(ortam.kok, 'yedek')), false);
});

test('CLI uygula: üç platform yazılır, manifest şeması tam, ikinci plan değişiklik yok der', (t) => {
  const ortam = kokOrtami(t);
  const ev = geciciDizin(t, 'yaz-ev');
  const depo = depoOrtami(t);
  const argular = [...PLATFORM_TUMU, ...ortamArgulari(ev, ortam.kok, depo)];

  let r = cli(['uygula', ...argular.slice(1)], ortam);
  assert.equal(r.status, 0, r.stderr);

  const zc = JSON.parse(fs.readFileSync(path.join(ev, '.zcode', 'cli', 'config.json'), 'utf8'));
  const zcHedef = hedefSunucular(ortam, 'zcode');
  for (const [ad, girdi] of Object.entries(zcHedef)) assert.deepEqual(zc.mcp.servers[ad], girdi, ad);
  assert.equal(Object.hasOwn(zc.mcp.servers, 'fastsh'), false);
  assert.equal(zc.hooks.enabled, true);
  assert.deepEqual(zc.hooks.events, zcodeKancalari({ env: ortam.env, kok: ortam.kok, platform: 'zcode' }));

  const ag = JSON.parse(fs.readFileSync(path.join(ev, '.gemini', 'config', 'mcp_config.json'), 'utf8'));
  const agHedef = hedefSunucular(ortam, 'antigravity');
  for (const [ad, girdi] of Object.entries(agHedef)) assert.deepEqual(ag.mcpServers[ad], girdi, ad);
  const ah = JSON.parse(fs.readFileSync(path.join(ev, '.gemini', 'config', 'hooks.json'), 'utf8'));
  assert.deepEqual(ah['agents-tr-kapanis'], antigravityKancalari({ env: ortam.env, kok: ortam.kok })['agents-tr-kapanis']);

  const oc = JSON.parse(fs.readFileSync(path.join(ev, '.config', 'opencode', 'opencode.json'), 'utf8'));
  const ocHedef = hedefSunucular(ortam, 'opencode');
  for (const [ad, girdi] of Object.entries(ocHedef)) assert.deepEqual(oc.mcp.servers[ad], girdi, ad);

  const blok = kuralBlokMetni(path.join(depo, '01-yuklenecekler', 'arac-talimati.md'));
  const onek = fs.readFileSync(path.join(depo, 'AGENTS-en.md'), 'utf8').replace(/\r\n?/g, '\n').trim();
  for (const kuralYolu of [path.join(ev, '.zcode', 'AGENTS.md'), path.join(ev, '.config', 'opencode', 'AGENTS.md')]) {
    assert.equal(fs.readFileSync(kuralYolu, 'utf8'), onek + '\n' + blok + '\n', kuralYolu);
  }
  const agAna = fs.readFileSync(path.join(ev, '.gemini', 'AGENTS.md'), 'utf8');
  const agEkYolu = path.join(ev, '.gemini', 'config', 'rules', 'agents-tr-ek.md');
  const agEk = fs.existsSync(agEkYolu) ? fs.readFileSync(agEkYolu, 'utf8') : '';
  assert.ok(Buffer.byteLength(agAna, 'utf8') <= 24000, 'Antigravity ana kural dosyası <= 24000 B');
  assert.ok(Buffer.byteLength(agEk, 'utf8') <= 24000, 'Antigravity ek kural dosyası <= 24000 B');
  assert.equal(antigravityKuralBirlestir(agAna, agEk), onek + '\n' + blok + '\n');

  const manifest = JSON.parse(fs.readFileSync(path.join(ortam.kok, 'kurulum.json'), 'utf8'));
  assert.deepEqual(Object.keys(manifest).sort(), [
    'araclar', 'dosyalar', 'guncelleme', 'kancalar', 'kisayolar', 'olusturma',
    'pathEkleri', 'platformlar', 'sunucular', 'surum', 'temizlenenler', 'yedekler'
  ]);
  assert.deepEqual([...manifest.platformlar].sort(), ['antigravity', 'opencode', 'zcode']);
  assert.equal(manifest.sunucular.length, 18);
  assert.equal(manifest.dosyalar.length, 8);
  assert.equal(manifest.kancalar.length, 8);
  assert.deepEqual(manifest.temizlenenler, []);

  r = cli(argular, ortam);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /değişiklik yok/);
});

test('CLI uygula: yedek yalnız değişen ve önceden var olan dosya için; hedef başına en yeni 2 yedek kalır', async (t) => {
  const ortam = kokOrtami(t);
  const ev = geciciDizin(t, 'yaz-ev');
  const depo = depoOrtami(t);
  const argular = ['uygula', ...PLATFORM_TUMU.slice(1), ...ortamArgulari(ev, ortam.kok, depo)];
  const configYolu = path.join(ev, '.zcode', 'cli', 'config.json');
  const ilkIcerik = '{"mcp":{"servers":{"eski":"kalinti"}}}';
  fs.mkdirSync(path.dirname(configYolu), { recursive: true });
  fs.writeFileSync(configYolu, ilkIcerik);

  const yedekListesi = () => {
    const kokYedek = path.join(ortam.kok, 'yedek');
    if (!fs.existsSync(kokYedek)) return [];
    const satirlar = [];
    for (const damga of fs.readdirSync(kokYedek).sort()) {
      const dosya = path.join(kokYedek, damga, 'zcode__config.json');
      if (fs.existsSync(dosya)) satirlar.push({ damga, dosya, icerik: fs.readFileSync(dosya, 'utf8') });
    }
    return satirlar;
  };

  const bekle = () => new Promise((coz) => setTimeout(coz, 1100));
  let r = cli(argular, ortam);
  assert.equal(r.status, 0, r.stderr);
  let yedekler = yedekListesi();
  assert.equal(yedekler.length, 1);
  assert.equal(yedekler[0].icerik, ilkIcerik);
  assert.equal(fs.existsSync(path.join(ortam.kok, 'yedek', yedekler[0].damga, 'opencode__AGENTS.md')), false);

  for (let tur = 2; tur <= 3; tur++) {
    await bekle();
    const zc = JSON.parse(fs.readFileSync(configYolu, 'utf8'));
    zc.mcp.servers.serena.timeoutMs = tur; // yönetilen girdi bozulur: birleştirme yeniden yazmak zorunda kalır
    fs.writeFileSync(configYolu, JSON.stringify(zc));
    r = cli(argular, ortam);
    assert.equal(r.status, 0, r.stderr);
  }
  yedekler = yedekListesi();
  assert.equal(yedekler.length, 2);
  assert.equal(yedekler[1].icerik.includes('"timeoutMs":3'), true);
  assert.equal(yedekler[0].icerik.includes('"timeoutMs":2'), true);

  const manifest = JSON.parse(fs.readFileSync(path.join(ortam.kok, 'kurulum.json'), 'utf8'));
  assert.equal(manifest.dosyalar.length, 8);
  assert.equal(manifest.yedekler.length, 3);
});

test('CLI: geçersiz platform çıkış 2; çözülemeyen komut çıkış 1; hiçbir şey yazılmaz', (t) => {
  const ortam = kokOrtami(t);
  const ev = geciciDizin(t, 'yaz-ev');
  const depo = depoOrtami(t);
  const kokOnce = dizinOzeti(ortam.kok);

  let r = cli(['plan', '--platform', 'yok-ajan', ...ortamArgulari(ev, ortam.kok, depo)], ortam);
  assert.equal(r.status, 2);
  assert.match(r.stderr, /yok-ajan/);
  assert.deepEqual(dizinOzeti(ev), []);
  assert.deepEqual(dizinOzeti(ortam.kok), kokOnce);

  const binsiz = geciciDizin(t, 'yaz-binsiz');
  for (const ad of BIN_ADLARI) if (ad !== 'serena') fs.writeFileSync(path.join(binsiz, ad + BIN_SONEKI), '');
  const ortamSiz = { kok: ortam.kok, appdata: ortam.appdata, bin: binsiz };
  r = cli(['plan', '--platform', 'zcode', ...ortamArgulari(ev, ortam.kok, depo)], ortamSiz);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /serena/);
  assert.deepEqual(dizinOzeti(ev), []);
  assert.deepEqual(dizinOzeti(ortam.kok), kokOnce);
});

test('CLI: fastsh girdisi, context-mode kancası ve fastsh-enforce yokken plan uyarır, uygula üretmez', (t) => {
  const ortam = kokOrtami(t);
  const ev = geciciDizin(t, 'yaz-ev');
  const depo = depoOrtami(t);
  fs.mkdirSync(path.join(ev, '.zcode', 'cli'), { recursive: true });
  fs.writeFileSync(path.join(ev, '.zcode', 'cli', 'config.json'), '{}');
  fs.mkdirSync(path.join(ev, '.gemini', 'config'), { recursive: true });
  fs.writeFileSync(path.join(ev, '.gemini', 'config', 'hooks.json'), '{}');

  let r = cli([...PLATFORM_TUMU, ...ortamArgulari(ev, ortam.kok, depo)], ortam);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /Uyarı: zcode.*fastsh/);
  assert.match(r.stdout, /Uyarı: zcode.*context-mode/);
  assert.match(r.stdout, /Uyarı: antigravity.*fastsh-enforce/);

  r = cli(['uygula', ...PLATFORM_TUMU.slice(1), ...ortamArgulari(ev, ortam.kok, depo)], ortam);
  assert.equal(r.status, 0, r.stderr);
  const zc = JSON.parse(fs.readFileSync(path.join(ev, '.zcode', 'cli', 'config.json'), 'utf8'));
  assert.equal(zc.mcp.servers.fastsh, undefined);
  assert.equal(JSON.stringify(zc.hooks.events).includes('hook.mjs'), false);
  const ah = JSON.parse(fs.readFileSync(path.join(ev, '.gemini', 'config', 'hooks.json'), 'utf8'));
  assert.equal(ah['fastsh-enforce'], undefined);
  assert.equal(ah['agents-tr-kapanis'] !== undefined, true);
  const zcKural = fs.readFileSync(path.join(ev, '.zcode', 'AGENTS.md'), 'utf8');
  assert.equal(zcKural.includes('<!-- fastsh:start -->'), false);
});

test('CLI plan: args taşımayan, komut dizgili context-mode kancası tanınır (ZCode biçimi); uyarı verilmez', (t) => {
  const ortam = kokOrtami(t);
  const ev = geciciDizin(t, 'yaz-ev');
  const depo = depoOrtami(t);
  fs.mkdirSync(path.join(ev, '.zcode', 'cli'), { recursive: true });
  const kanca = { type: 'command', command: '"node" "npm\\node_modules\\context-mode\\hook.mjs" --agent zcode', timeoutMs: 5000 };
  const config = { mcp: { servers: { fastsh: { type: 'stdio', command: 'fastsh', args: ['mcp'] } } }, hooks: { enabled: true, events: { PreToolUse: [{ matcher: 'Bash', hooks: [kanca] }] } } };
  fs.writeFileSync(path.join(ev, '.zcode', 'cli', 'config.json'), JSON.stringify(config));
  const r = cli(['plan', '--platform', 'zcode', ...ortamArgulari(ev, ortam.kok, depo)], ortam);
  assert.equal(r.status, 0, r.stderr);
  assert.doesNotMatch(r.stdout, /context-mode kancaları yok/);
});

test('CLI uygula: kullanıcı içeriğine dokunmaz (atlandı), diğer dosyaları yazar', (t) => {
  const ortam = kokOrtami(t);
  const ev = geciciDizin(t, 'yaz-ev');
  const depo = depoOrtami(t);
  fs.mkdirSync(path.join(ev, '.zcode'), { recursive: true });
  fs.writeFileSync(path.join(ev, '.zcode', 'AGENTS.md'), 'Benim notlarım\n');

  let r = cli([...PLATFORM_TUMU, ...ortamArgulari(ev, ortam.kok, depo)], ortam);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /atlandi/);

  r = cli(['uygula', ...PLATFORM_TUMU.slice(1), ...ortamArgulari(ev, ortam.kok, depo)], ortam);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(fs.readFileSync(path.join(ev, '.zcode', 'AGENTS.md'), 'utf8'), 'Benim notlarım\n');
  assert.equal(fs.existsSync(path.join(ev, '.zcode', 'cli', 'config.json')), true);
  assert.equal(fs.existsSync(path.join(ortam.kok, 'yedek')), false);
});

test('CLI kayit: araç, PATH eki, kısayol ve beceri manifeste birleşir; tekrar çoğaltmaz; --plan yazmaz', (t) => {
  const ortam = kokOrtami(t);
  const ev = geciciDizin(t, 'yaz-ev');
  const depo = depoOrtami(t);
  const beceriler = beceriOrtami(t);
  const manifestYolu = path.join(ortam.kok, 'kurulum.json');
  const temel = ['kayit', '--kok', ortam.kok, ...ortamArgulari(ev, ortam.kok, depo)];

  let r = cli([...temel, '--arac', 'serena:uv-tool:2.1.0', '--path-eki', 'D:/araclar', '--kisayol', 'C:/kisayol.lnk', '--beceri-kaynagi', beceriler, '--kaynak-surum', 'abc123'], ortam);
  assert.equal(r.status, 0, r.stderr);
  const m1 = JSON.parse(fs.readFileSync(manifestYolu, 'utf8'));
  assert.deepEqual(m1.araclar, [
    { ad: 'serena', yontem: 'uv-tool', surum: '2.1.0' },
    { ad: 'beceri-a', yontem: 'skill-kopya', surum: 'abc123' },
    { ad: 'beceri-b', yontem: 'skill-kopya', surum: 'abc123' }
  ]);
  assert.deepEqual(m1.pathEkleri, ['D:/araclar']);
  assert.deepEqual(m1.kisayolar, ['C:/kisayol.lnk']);
  assert.equal(m1.araclar.some((a) => a.ad === 'becerisiz'), false);

  r = cli([...temel, '--arac', 'serena:uv-tool:2.1.0', '--path-eki', 'D:/araclar', '--kisayol', 'C:/kisayol.lnk', '--beceri-kaynagi', beceriler, '--kaynak-surum', 'abc123'], ortam);
  assert.equal(r.status, 0, r.stderr);
  const m2 = JSON.parse(fs.readFileSync(manifestYolu, 'utf8'));
  const damgasiz = (m) => {
    const { olusturma, guncelleme, ...kalan } = m;
    return kalan;
  };
  assert.deepEqual(damgasiz(m2), damgasiz(m1));
  assert.equal(m2.olusturma, m1.olusturma);

  r = cli([...temel, '--beceri-kaynagi', beceriler, '--kaynak-surum', 'def456'], ortam);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /beceri-/);
  const m3 = JSON.parse(fs.readFileSync(manifestYolu, 'utf8'));
  assert.equal(m3.araclar.length, 3);
  assert.equal(m3.araclar.find((a) => a.ad === 'beceri-a').surum, 'def456');
  assert.equal(m3.araclar.find((a) => a.ad === 'serena').surum, '2.1.0');

  fs.rmSync(manifestYolu);
  r = cli([...temel, '--plan', '--arac', 'serena:uv-tool'], ortam);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(fs.existsSync(manifestYolu), false);
  assert.match(r.stdout, /serena/);
  r = cli(['kayit', '--kok', ortam.kok, '--arac', 'yanlis-bicim'], ortam);
  assert.equal(r.status, 2);
});

test('CLI çıktısı ev ve npm yollarını maskeler; --maskesiz kapatır', (t) => {
  const ortam = kokOrtami(t);
  const ev = geciciDizin(t, 'yaz-ev');
  const depo = depoOrtami(t);

  let r = cli([...PLATFORM_TUMU, ...ortamArgulari(ev, ortam.kok, depo)], ortam);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout.includes(ev), false);
  assert.match(r.stdout, /%USERPROFILE%/);

  r = cli([...PLATFORM_TUMU, '--maskesiz', ...ortamArgulari(ev, ortam.kok, depo)], ortam);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout.includes(ev), true);
});

test('CLI uygula: ZCode browser-use eklentisi devre dışı bırakılır, diğer eklentiler korunur', (t) => {
  const ortam = kokOrtami(t);
  const ev = geciciDizin(t, 'yaz-ev');
  const depo = depoOrtami(t);
  const configYolu = path.join(ev, '.zcode', 'cli', 'config.json');
  fs.mkdirSync(path.dirname(configYolu), { recursive: true });
  fs.writeFileSync(configYolu, JSON.stringify({
    plugins: {
      enabledPlugins: {
        'computer-use@zcode-plugins-official': true,
        'browser-use@zcode-plugins-official': true,
        'baska@market': false
      }
    }
  }));
  const argular = ['--platform', 'zcode', ...ortamArgulari(ev, ortam.kok, depo)];

  let r = cli(['uygula', ...argular], ortam);
  assert.equal(r.status, 0, r.stderr);
  const zc = JSON.parse(fs.readFileSync(configYolu, 'utf8'));
  assert.equal(zc.plugins.enabledPlugins['browser-use@zcode-plugins-official'], false);
  assert.equal(zc.plugins.enabledPlugins['computer-use@zcode-plugins-official'], true);
  assert.equal(zc.plugins.enabledPlugins['baska@market'], false);

  r = cli(['plan', ...argular], ortam);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /değişiklik yok/);
});

test('CLI opsiyonel MCP seçimi: hic seçilmeyen girişleri kaldırır, officecli seçileni yazar', (t) => {
  const ortam = kokOrtami(t);
  const ev = geciciDizin(t, 'yaz-ev');
  const depo = depoOrtami(t);
  const configYolu = path.join(ev, '.zcode', 'cli', 'config.json');
  const argular = ['uygula', '--platform', 'zcode', ...ortamArgulari(ev, ortam.kok, depo)];

  let r = cli(argular, ortam);
  assert.equal(r.status, 0, r.stderr);
  let cfg = JSON.parse(fs.readFileSync(configYolu, 'utf8'));
  const sunucular = cfg.mcp.servers;
  assert.equal(Object.hasOwn(sunucular, 'officecli'), true);
  assert.equal(Object.hasOwn(sunucular, 'docling'), true);
  for (const ad of ['context7', 'serena', 'yerel-araclar', 'context-mode']) assert.equal(Object.hasOwn(sunucular, ad), true);
  assert.equal(Object.hasOwn(sunucular, 'trail'), false);

  r = cli([...argular, '--opsiyoneller', 'hic'], ortam);
  assert.equal(r.status, 0, r.stderr);
  cfg = JSON.parse(fs.readFileSync(configYolu, 'utf8'));
  assert.equal(Object.hasOwn(cfg.mcp.servers, 'officecli'), false);
  assert.equal(Object.hasOwn(cfg.mcp.servers, 'docling'), false);
  assert.equal(Object.hasOwn(cfg.mcp.servers, 'context7'), true);

  r = cli([...argular, '--opsiyoneller', 'officecli'], ortam);
  assert.equal(r.status, 0, r.stderr);
  cfg = JSON.parse(fs.readFileSync(configYolu, 'utf8'));
  assert.equal(Object.hasOwn(cfg.mcp.servers, 'officecli'), true);
  assert.equal(Object.hasOwn(cfg.mcp.servers, 'docling'), false);

  r = cli(['plan', '--platform', 'zcode', ...ortamArgulari(ev, ortam.kok, depo), '--opsiyoneller', 'officecli'], ortam);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /değişiklik yok/);
});

test('CLI opsiyonel MCP: kurulu olmayan opsiyonel paket core yazımını engellemez', (t) => {
  const ortam = kokOrtami(t);
  fs.rmSync(path.join(ortam.appdata, 'npm', 'node_modules', '@officecli', 'officecli'), { recursive: true, force: true });
  fs.rmSync(path.join(ortam.bin, 'docling-mcp-server' + BIN_SONEKI), { force: true });
  const ev = geciciDizin(t, 'yaz-ev');
  const depo = depoOrtami(t);
  const configYolu = path.join(ev, '.zcode', 'cli', 'config.json');
  const r = cli(['uygula', '--platform', 'zcode', ...ortamArgulari(ev, ortam.kok, depo)], ortam);
  assert.equal(r.status, 0, r.stderr);
  const cfg = JSON.parse(fs.readFileSync(configYolu, 'utf8'));
  assert.equal(Object.hasOwn(cfg.mcp.servers, 'officecli'), false);
  assert.equal(Object.hasOwn(cfg.mcp.servers, 'docling'), false);
  assert.equal(Object.hasOwn(cfg.mcp.servers, 'context7'), true);
});
