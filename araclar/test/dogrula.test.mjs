import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const KOK = fileURLToPath(new URL('../..', import.meta.url));
const EV_ANAHTARI = process.platform === 'win32' ? 'USERPROFILE' : 'HOME';

// Geçici bir ev dizinine verilen yapılandırma dosyaları yazılır ve ortam denetimi çalıştırılır; sonucu çıkış kodu ve ham çıktıdır.
function cevreDenetimi(t, dosyalar) {
  const ev = fs.mkdtempSync(path.join(os.tmpdir(), 'dogrula-test-'));
  t.after(() => fs.rmSync(ev, { recursive: true, force: true }));
  for (const [yol, metin] of Object.entries(dosyalar)) {
    fs.mkdirSync(path.dirname(path.join(ev, yol)), { recursive: true });
    fs.writeFileSync(path.join(ev, yol), metin);
  }
  const sonuc = spawnSync(process.execPath, [path.join(KOK, 'araclar', 'dogrula.mjs'), '--cevre'], { cwd: KOK, env: { ...process.env, [EV_ANAHTARI]: ev }, encoding: 'utf8' });
  return { kod: sonuc.status, cikti: (sonuc.stdout + sonuc.stderr).replace(/\r/g, '') };
}

// Tek bir `@deepseek-ai/dsh-mcp-client` bloğu üretir; yorumlu blok platformdaki "kapalı" biçimidir, liste biçimli `args` ayrı satırlardan okunur; `ekler` [metin, girinti] çiftleridir.
function blok({ id, ad, komut, args, argsListesi = [], ekler = [], yorumlu = false }) {
  const govde = ['- id: ' + id, "name: '@deepseek-ai/dsh-mcp-client'", 'config:', 'serverName: ' + ad, 'transport: stdio', 'command: ' + komut, 'args: ' + args, ...argsListesi.map((oge) => "- '" + oge + "'"), ...ekler.map(([metin]) => metin), 'cwd: !!js process.cwd()'];
  const girinti = [0, 2, 4, 6, 6, 6, 6, ...argsListesi.map(() => 6), ...ekler.map(([, deger]) => deger), 6];
  return govde.map((satir, i) => (yorumlu ? '    # ' : '    ') + ' '.repeat(girinti[i]) + satir).join('\n');
}

const TARAYICI_CONFIG = { uygulama: process.execPath, chromePortlari: { alt: 9222, ust: 9228 } };
const dshBlok = (ekler, yorumlu = false) => blok({ id: 'mcp-chrome-devtools', ad: 'chrome-devtools', komut: "'C:\\\\node.exe'", args: "['C:\\\\kalici\\\\sarmala.mjs']", ekler, yorumlu });
const zcodeConfig = (env) => JSON.stringify({ mcp: { servers: { 'chrome-devtools': { type: 'stdio', command: 'node', args: ['C:\\\\kalici\\\\sarmala.mjs'], env }, 'yerel-araclar': { type: 'stdio', command: 'node', args: ['C:\\\\kalici\\\\yerel-araclar.mjs'] } } } });
const yerelAraclarBlok = () => blok({ id: 'mcp-yerel-araclar', ad: 'yerel-araclar', komut: "'C:\\\\node.exe'", args: "['C:\\\\kalici\\\\yerel-araclar.mjs']" });

test('ortam denetimi: DSH yamasında sürümsüz paket hatadır', (t) => {
  const yama = ['- insert:', blok({ id: 'mcp-context7', ad: 'context7', komut: 'npx', args: "['-y', '@upstash/context7-mcp']" }), blok({ id: 'mcp-ornek', ad: 'ornek', komut: 'uvx', args: "['--from', 'ornek-paket', 'ornek']" })].join('\n') + '\n';
  const sonuc = cevreDenetimi(t, { '.dsh/cordis.patch.yml': yama });
  assert.equal(sonuc.kod, 1);
  assert.match(sonuc.cikti, /DeepSeek Harness: 2 etkin \(context7, ornek\), 0 kapalı/);
  assert.match(sonuc.cikti, /DeepSeek Harness: sürümsüz paket: context7 -> @upstash\/context7-mcp/);
  assert.match(sonuc.cikti, /DeepSeek Harness: sürümsüz paket: ornek -> ornek-paket/);
});

test('ortam denetimi: sabit sürümlü DSH girdisi ve yorum satırı blok geçer', (t) => {
  const yama = ['- insert:', blok({ id: 'mcp-context7', ad: 'context7', komut: 'npx', args: "['-y', '@upstash/context7-mcp@4.9.1']" }), blok({ id: 'mcp-ornek', ad: 'ornek', komut: "'C:\\Users\\ornek\\node.exe'", args: '', argsListesi: ['C:\\paket\\cli.mjs', 'server'] }), blok({ id: 'mcp-kapali', ad: 'kapali', komut: 'cmd', args: "['/c', 'ornek']", yorumlu: true }), yerelAraclarBlok()].join('\n') + '\n';
  const sonuc = cevreDenetimi(t, { '.dsh/cordis.patch.yml': yama });
  assert.equal(sonuc.kod, 0, sonuc.cikti);
  assert.match(sonuc.cikti, /DeepSeek Harness: 3 etkin \(context7, ornek, yerel-araclar\), 1 kapalı \(kapali\)/);
});

test('ortam denetimi: ZCode girdisinde tanınmayan alan sunucuyu düşürür, hatadır', (t) => {
  const config = { mcp: { servers: { ornek: { type: 'stdio', command: 'ornek-komut', args: [], ekle: { enabled: false } } } } };
  const sonuc = cevreDenetimi(t, { '.zcode/cli/config.json': JSON.stringify(config) });
  assert.equal(sonuc.kod, 1);
  assert.match(sonuc.cikti, /ZCode: tanınmayan alan, sunucu yüklenmez \(ornek\): ekle/);
});

test('ortam denetimi: chrome-devtools girdisinde ajan kimliği platforma göre zorunludur', (t) => {
  const config = JSON.stringify({ mcp: { servers: { 'chrome-devtools': { type: 'local', command: ['node', 'C:\\\\kalici\\\\sarmala.mjs'] } } } });
  const sonuc = cevreDenetimi(t, {
    '.agents/tarayici.json': JSON.stringify(TARAYICI_CONFIG),
    '.zcode/cli/config.json': zcodeConfig({ TARAYICI_AJAN: 'zcode' }),
    '.gemini/config/mcp_config.json': JSON.stringify({ mcpServers: { 'chrome-devtools': { command: 'node', args: ['C:\\\\kalici\\\\sarmala.mjs'], env: { TARAYICI_AJAN: 'dsh' } } } }),
    '.config/opencode/opencode.json': config
  });
  assert.equal(sonuc.kod, 1);
  assert.doesNotMatch(sonuc.cikti, /ZCode: chrome-devtools girdisinde/);
  assert.match(sonuc.cikti, /Antigravity: chrome-devtools girdisinde TARAYICI_AJAN=dsh; beklenen: antigravity/);
  assert.match(sonuc.cikti, /OpenCode: chrome-devtools girdisinde TARAYICI_AJAN=\(yok\); beklenen: opencode/);
});

test('ortam denetimi: DSH yamasındaki TARAYICI_AJAN okunur, eksikse hata verilir; yorumlu girdi denetlenmez', (t) => {
  const dosyalar = { '.agents/tarayici.json': JSON.stringify(TARAYICI_CONFIG) };
  const tam = cevreDenetimi(t, { ...dosyalar, '.dsh/cordis.patch.yml': ['- insert:', dshBlok([['env:', 8], ['TARAYICI_AJAN: dsh', 10]]), yerelAraclarBlok()].join('\n') + '\n' });
  assert.equal(tam.kod, 0, tam.cikti);
  assert.doesNotMatch(tam.cikti, /DeepSeek Harness: chrome-devtools girdisinde/);
  const eksik = cevreDenetimi(t, { ...dosyalar, '.dsh/cordis.patch.yml': ['- insert:', dshBlok([]), yerelAraclarBlok()].join('\n') + '\n' });
  assert.equal(eksik.kod, 1);
  assert.match(eksik.cikti, /DeepSeek Harness: chrome-devtools girdisinde TARAYICI_AJAN=\(yok\); beklenen: dsh/);
  const kapali = cevreDenetimi(t, { ...dosyalar, '.dsh/cordis.patch.yml': ['- insert:', dshBlok([], true), yerelAraclarBlok()].join('\n') + '\n' });
  assert.equal(kapali.kod, 0, kapali.cikti);
});

test('ortam denetimi: tarayıcı katmanı kuruluysa tarayici.json ve ayrılan Chrome zorunludur', (t) => {
  const girdi = { '.zcode/cli/config.json': zcodeConfig({ TARAYICI_AJAN: 'zcode' }) };
  const eksik = cevreDenetimi(t, girdi);
  assert.equal(eksik.kod, 1);
  assert.match(eksik.cikti, /Tarayıcı: tarayici\.json yok/);
  const bozuk = cevreDenetimi(t, { ...girdi, '.agents/tarayici.json': '{' });
  assert.equal(bozuk.kod, 1);
  assert.match(bozuk.cikti, /Tarayıcı: tarayici\.json geçersiz/);
  const chromeYok = cevreDenetimi(t, { ...girdi, '.agents/tarayici.json': JSON.stringify({ uygulama: path.join(os.tmpdir(), 'yok-chrome.exe') }) });
  assert.equal(chromeYok.kod, 1);
  assert.match(chromeYok.cikti, /Tarayıcı: ayrılan Chrome bulunamadı/);
  const tam = cevreDenetimi(t, { ...girdi, '.agents/tarayici.json': JSON.stringify(TARAYICI_CONFIG) });
  assert.equal(tam.kod, 0, tam.cikti);
  assert.match(tam.cikti, /Tarayıcı: ayrılan Chrome .*; Chrome portları 9222-9228; köprü başlangıçları dsh=9232, zcode=9236, antigravity=9240, opencode=9244; genel köprü 9248-9260/);
});

test('ortam denetimi: yerel-araclar girdisi kalıcı kopyayı göstermeli', (t) => {
  const girdi = (yol) => JSON.stringify({ mcp: { servers: { 'yerel-araclar': { type: 'stdio', command: 'node', args: [yol] } } } });
  const tam = cevreDenetimi(t, { '.zcode/cli/config.json': girdi('C:\\kalici\\yerel\\yerel-araclar.mjs') });
  assert.doesNotMatch(tam.cikti, /yerel-araclar girdisi/);
  assert.match(tam.cikti, /Yerel araç köprüsü: C:\\kalici\\yerel\\yerel-araclar\.mjs/);
  const goreli = cevreDenetimi(t, { '.zcode/cli/config.json': girdi('yerel/yerel-araclar.mjs') });
  assert.equal(goreli.kod, 1);
  assert.match(goreli.cikti, /yerel-araclar girdisi/);
  const yanlis = cevreDenetimi(t, { '.zcode/cli/config.json': girdi('C:\\kalici\\yerel\\baska.mjs') });
  assert.equal(yanlis.kod, 1);
  assert.match(yanlis.cikti, /yerel-araclar girdisi/);
});

test('ortam denetimi: yerel-araclar girdisi yoksa hata verilir', (t) => {
  const config = { mcp: { servers: { context7: { type: 'stdio', command: 'node', args: ['C:\\x\\cli.mjs'] } } } };
  const sonuc = cevreDenetimi(t, { '.zcode/cli/config.json': JSON.stringify(config) });
  assert.equal(sonuc.kod, 1);
  assert.match(sonuc.cikti, /ZCode: yerel-araclar girdisi yok/);
  const dsh = cevreDenetimi(t, { '.dsh/cordis.patch.yml': ['- insert:', blok({ id: 'mcp-ornek', ad: 'ornek', komut: 'uvx', args: "['--from', 'ornek-paket', 'ornek']" })].join('\n') + '\n' });
  assert.match(dsh.cikti, /DeepSeek Harness: yerel-araclar girdisi yok/);
});
