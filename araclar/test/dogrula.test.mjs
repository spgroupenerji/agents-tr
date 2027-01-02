import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { kuralBlokMetni } from '../mcp-tarifleri.mjs';
import { antigravityKuralBol } from '../kural-sozlesme.mjs';

const KOK = fileURLToPath(new URL('../..', import.meta.url));
const EV_ANAHTARI = process.platform === 'win32' ? 'USERPROFILE' : 'HOME';
// Yollar çalışılan işletim sisteminin köküne göre kurulur: dogrula mutlak yol denetimini platformun kendi path kurallarıyla yapar (CI Linux/macOS/Windows).
const DISK_KOKU = path.parse(process.execPath).root;
const kalici = (...parcalar) => path.join(DISK_KOKU, 'kalici', ...parcalar);
const NODE_YOLU = path.join(DISK_KOKU, 'node.exe');
const desen = (metin) => new RegExp(metin.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));

// Hermetik yayın klonu: çalışma ağacı geçici dizine kopyalanır, commit + belge başına etiket + surum.txt ile yayın durumu simgelenir; gerçek deponun .git'ine yazılmaz.
const klonOnbellegi = new Map();
function yayinKlonuKur(secenekler = {}) {
  const anahtar = JSON.stringify(secenekler);
  if (klonOnbellegi.has(anahtar)) return klonOnbellegi.get(anahtar);
  const klon = fs.mkdtempSync(path.join(os.tmpdir(), 'agents-tr-yayin-'));
  const liste = spawnSync('git', ['ls-files', '-c', '-o', '--exclude-standard', '-z'], { cwd: KOK, encoding: 'buffer' });
  if (liste.status !== 0) throw new Error('yayın klonu listesi alınamadı: ' + liste.stderr);
  const dosyalar = liste.stdout.toString().split('\0').filter(Boolean);
  const izlenen = new Set(spawnSync('git', ['ls-files', '-c', '-z'], { cwd: KOK, encoding: 'buffer' }).stdout.toString().split('\0').filter(Boolean));
  for (const g of dosyalar) {
    if (!fs.existsSync(path.join(KOK, g))) continue;
    fs.mkdirSync(path.dirname(path.join(klon, g)), { recursive: true });
    fs.copyFileSync(path.join(KOK, g), path.join(klon, g));
  }
  const ortam = { ...process.env, GIT_CONFIG_GLOBAL: path.join(klon, 'olmayan-kişisel-config'), GIT_CONFIG_NOSYSTEM: '1' };
  const git = (args) => {
    const s = spawnSync('git', args, { cwd: klon, env: ortam, encoding: 'utf8' });
    if (s.status !== 0) throw new Error('yayın klonu git adımı başarısız (git ' + args.join(' ') + '): ' + (s.stderr || s.stdout));
  };
  git(['init']);
  git(['config', 'core.autocrlf', 'false']);
  git(['add', '--', ...izlenen]);
  git(['-c', 'user.name=dogrula-test', '-c', 'user.email=dogrula-test@ornek.yerel', 'commit', '-m', 'yayin klonu']);
  // Doğrulayıcı her belge damgasının etiketini ister: klonda bulunan her damga için bir etiket açılır.
  const damgalar = new Set();
  for (const g of dosyalar) {
    if (!g.endsWith('.md') || !fs.existsSync(path.join(klon, g))) continue;
    const m = fs.readFileSync(path.join(klon, g), 'utf8').match(/^version:\s*"?(v\d{12})"?/m);
    if (m) damgalar.add(m[1]);
  }
  for (const d of damgalar) git(['tag', d]);
  const enYeni = [...damgalar].sort().pop();
  if (secenekler.surum !== null) fs.writeFileSync(path.join(klon, 'surum.txt'), (secenekler.surum || enYeni) + '\n');
  // llms çıktıları klonda yayın anındaki kaynaklardan üretilir: eşzamanlı belge düzenlemeleri düzeneği etkilemesin.
  const llms = spawnSync(process.execPath, [path.join(klon, 'araclar', 'llms-uret.mjs')], { cwd: klon, encoding: 'utf8' });
  if (llms.status !== 0) throw new Error('yayın klonu llms üretimi başarısız: ' + (llms.stderr || llms.stdout));
  klonOnbellegi.set(anahtar, klon);
  return klon;
}

after(() => {
  for (const klon of klonOnbellegi.values()) fs.rmSync(klon, { recursive: true, force: true });
});

// Geçici bir ev dizinine verilen yapılandırma dosyaları yazılır ve ortam denetimi yayın klonundan çalıştırılır; sonucu çıkış kodu ve ham çıktıdır.
function cevreDenetimi(t, dosyalar, bayraklar = ['--cevre'], ekEnv = {}) {
  const klon = yayinKlonuKur();
  const ev = fs.mkdtempSync(path.join(os.tmpdir(), 'dogrula-test-'));
  t.after(() => fs.rmSync(ev, { recursive: true, force: true }));
  for (const [yol, metin] of Object.entries(dosyalar)) {
    if (metin === null) {
      fs.mkdirSync(path.join(ev, yol), { recursive: true });
      continue;
    }
    fs.mkdirSync(path.dirname(path.join(ev, yol)), { recursive: true });
    fs.writeFileSync(path.join(ev, yol), metin);
  }
  // İki anahtar birlikte: Windows'ta USERPROFILE boş/yoksa libuv HOME'u yok sayar (102/9 sınıfı).
  const env = { ...process.env, ...ekEnv, [EV_ANAHTARI]: ev, USERPROFILE: ev, HOME: ev };
  delete env.HOMEDRIVE;
  delete env.HOMEPATH;
  const sonuc = spawnSync(process.execPath, [path.join(klon, 'araclar', 'dogrula.mjs'), ...bayraklar], { cwd: klon, env, encoding: 'utf8' });
  return { kod: sonuc.status, cikti: (sonuc.stdout + sonuc.stderr).replace(/\r/g, '') };
}

// Tek bir `@deepseek-ai/dsh-mcp-client` bloğu üretir; yorumlu blok platformdaki "kapalı" biçimidir, liste biçimli `args` ayrı satırlardan okunur; `ekler` [metin, girinti] çiftleridir.
function blok({ id, ad, komut, args, argsListesi = [], ekler = [], yorumlu = false }) {
  const govde = ['- id: ' + id, "name: '@deepseek-ai/dsh-mcp-client'", 'config:', 'serverName: ' + ad, 'transport: stdio', 'command: ' + komut, 'args: ' + args, ...argsListesi.map((oge) => "- '" + oge + "'"), ...ekler.map(([metin]) => metin), 'cwd: !!js process.cwd()'];
  const girinti = [0, 2, 4, 6, 6, 6, 6, ...argsListesi.map(() => 6), ...ekler.map(([, deger]) => deger), 6];
  return govde.map((satir, i) => (yorumlu ? '    # ' : '    ') + ' '.repeat(girinti[i]) + satir).join('\n');
}

const TARAYICI_CONFIG = { uygulama: process.execPath, chromePortlari: { alt: 9222, ust: 9228 } };
const TALIMAT_KANCASI = { enabled: true, events: { SessionStart: [{ matcher: 'startup|resume|fork|clear|compact', hooks: [{ type: 'process', command: NODE_YOLU, args: [kalici('yerel', 'yerel-araclar.mjs'), '--talimat'], timeoutMs: 5000 }] }] } };
const CONTEXT_MODE_KANCASI = { type: 'command', command: '"' + process.execPath + '" "' + kalici('context-mode', 'hook.mjs') + '" --agent zcode', timeoutMs: 5000 };
const zcodeConfig = (env = {}, hooks = TALIMAT_KANCASI) => JSON.stringify({ mcp: { servers: { 'yerel-araclar': { type: 'stdio', command: 'node', args: [kalici('yerel', 'yerel-araclar.mjs')], timeoutMs: 240000 } } }, hooks });
const yerelAraclarBlok = () => blok({ id: 'mcp-yerel-araclar', ad: 'yerel-araclar', komut: "'" + NODE_YOLU + "'", args: "['" + kalici('yerel', 'yerel-araclar.mjs') + "']", ekler: [['toolCallTimeoutMs: 240000', 6]] });

test('ortam denetimi canary: çocuk süreç geçici evi kullanır', (t) => {
  const sonuc = cevreDenetimi(t, {});
  assert.equal(sonuc.kod, 0, sonuc.cikti);
});

test('ortam denetimi: DSH yamasında sürümsüz paket hatadır', (t) => {
  const yama = ['- insert:', blok({ id: 'mcp-context7', ad: 'context7', komut: 'npx', args: "['-y', '@upstash/context7-mcp']" }), blok({ id: 'mcp-ornek', ad: 'ornek', komut: 'uvx', args: "['--from', 'ornek-paket', 'ornek']" })].join('\n') + '\n';
  const sonuc = cevreDenetimi(t, { '.dsh/cordis.patch.yml': yama });
  assert.equal(sonuc.kod, 1);
  assert.match(sonuc.cikti, /DeepSeek Harness: 2 etkin \(context7, ornek\), 0 kapalı/);
  assert.match(sonuc.cikti, /DeepSeek Harness: sürümsüz paket: context7 -> @upstash\/context7-mcp/);
  assert.match(sonuc.cikti, /DeepSeek Harness: sürümsüz paket: ornek -> ornek-paket/);
});

test('ortam denetimi: sabit sürümlü DSH girdisi ve yorum satırı blok geçer', (t) => {
  const yama = ['- insert:', blok({ id: 'mcp-context7', ad: 'context7', komut: 'npx', args: "['-y', '@upstash/context7-mcp@4.9.1']" }), blok({ id: 'mcp-ornek', ad: 'ornek', komut: "'" + NODE_YOLU + "'", args: '', argsListesi: [path.join(DISK_KOKU, 'paket', 'cli.mjs'), 'server'] }), blok({ id: 'mcp-kapali', ad: 'kapali', komut: 'cmd', args: "['/c', 'ornek']", yorumlu: true }), yerelAraclarBlok()].join('\n') + '\n';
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

test('ortam denetimi: tarayici.json varsa geçerli olmalı ve ayrılan Chrome bulunmalıdır', (t) => {
  const girdi = { '.zcode/cli/config.json': zcodeConfig()};
  const bozuk = cevreDenetimi(t, { ...girdi, '.agents/tarayici.json': '{' });
  assert.equal(bozuk.kod, 1);
  assert.match(bozuk.cikti, /Tarayıcı: tarayici\.json geçersiz/);
  const chromeYok = cevreDenetimi(t, { ...girdi, '.agents/tarayici.json': JSON.stringify({ uygulama: path.join(os.tmpdir(), 'yok-chrome.exe') }) });
  assert.equal(chromeYok.kod, 1);
  assert.match(chromeYok.cikti, /Tarayıcı: ayrılan Chrome bulunamadı/);
  const tam = cevreDenetimi(t, { ...girdi, '.agents/tarayici.json': JSON.stringify(TARAYICI_CONFIG), ...zcodeKurali() });
  assert.equal(tam.kod, 0, tam.cikti);
  assert.match(tam.cikti, /Tarayıcı: ayrılan Chrome .*; Chrome portları 9222-9228/);
});

test('ortam denetimi: yerel-araclar girdisi kalıcı kopyayı göstermeli', (t) => {
  const girdi = (yol) => JSON.stringify({ mcp: { servers: { 'yerel-araclar': { type: 'stdio', command: 'node', args: [yol], timeoutMs: 240000 } } }, hooks: TALIMAT_KANCASI });
  const tam = cevreDenetimi(t, { '.zcode/cli/config.json': girdi(kalici('yerel', 'yerel-araclar.mjs')), ...zcodeKurali() });
  assert.equal(tam.kod, 0, tam.cikti);
  assert.doesNotMatch(tam.cikti, /yerel-araclar girdisi/);
  assert.match(tam.cikti, desen('Yerel araç köprüsü: ' + kalici('yerel', 'yerel-araclar.mjs')));
  const goreli = cevreDenetimi(t, { '.zcode/cli/config.json': girdi('yerel/yerel-araclar.mjs') });
  assert.equal(goreli.kod, 1);
  assert.match(goreli.cikti, /yerel-araclar girdisi/);
  const yanlis = cevreDenetimi(t, { '.zcode/cli/config.json': girdi(kalici('yerel', 'baska.mjs')) });
  assert.equal(yanlis.kod, 1);
  assert.match(yanlis.cikti, /yerel-araclar girdisi/);
});

test('ortam denetimi: ZCode talimat kancası zorunludur; betik MCP girdisiyle aynı kalıcı kopya ve mutlak komut ister', (t) => {
  const girdi = (hooks) => JSON.stringify({ mcp: { servers: { 'yerel-araclar': { type: 'stdio', command: NODE_YOLU, args: [kalici('yerel', 'yerel-araclar.mjs')], timeoutMs: 240000 } } }, hooks });
  const kancaIle = (kanca) => ({ ...TALIMAT_KANCASI, events: { SessionStart: [{ hooks: [kanca] }] } });
  const tam = cevreDenetimi(t, { '.zcode/cli/config.json': girdi(TALIMAT_KANCASI), ...zcodeKurali() });
  assert.equal(tam.kod, 0, tam.cikti);
  assert.match(tam.cikti, desen('Yerel araç köprüsü talimat kancası: ' + kalici('yerel', 'yerel-araclar.mjs') + ' --talimat'));
  assert.doesNotMatch(tam.cikti, /yasak hook/);
  const yok = cevreDenetimi(t, { '.zcode/cli/config.json': girdi(undefined) });
  assert.equal(yok.kod, 1);
  assert.match(yok.cikti, /ZCode: yerel araç köprüsü talimat kancası yok/);
  const kapali = cevreDenetimi(t, { '.zcode/cli/config.json': girdi({ events: TALIMAT_KANCASI.events }) });
  assert.match(kapali.cikti, /ZCode: hooks\.enabled true olmalı/);
  const bagil = cevreDenetimi(t, { '.zcode/cli/config.json': girdi(kancaIle({ type: 'process', command: 'node', args: [kalici('yerel', 'yerel-araclar.mjs'), '--talimat'] })) });
  assert.match(bagil.cikti, /ZCode: talimat kancası command mutlak yol olmalı: node/);
  const baska = cevreDenetimi(t, { '.zcode/cli/config.json': girdi(kancaIle({ type: 'process', command: NODE_YOLU, args: [kalici('baska', 'yerel-araclar.mjs'), '--talimat'] })) });
  assert.match(baska.cikti, /ZCode: talimat kancası MCP girdisiyle aynı kalıcı kopyayı göstermeli/);
  const kabuklu = cevreDenetimi(t, { '.zcode/cli/config.json': girdi(kancaIle({ type: 'command', command: 'node ' + kalici('yerel', 'yerel-araclar.mjs') + ' --talimat' })) });
  assert.match(kabuklu.cikti, /ZCode: yerel araç köprüsü talimat kancası yok/);
});

test('ortam denetimi: runtime arac-talimati.md kopyası repo kaynağıyla aynı olmalı', (t) => {
  const yanlis = cevreDenetimi(t, { '.agents/agents-tr/yerel/arac-talimati.md': '# eski talimat\n' });
  assert.equal(yanlis.kod, 1);
  assert.match(yanlis.cikti, /Köprü talimatı kopyası repoyla aynı değil/);
});

test('ortam denetimi: tüm platformlarda köprü/Serena zaman aşımı ve Serena tools zorunlu', (t) => {
  const serenaBayraklari = (arayuz, baglam = 'ide') => ['start-mcp-server', '--context', baglam, '--project-from-cwd', ...(arayuz ? ['--agent-interface', 'tools'] : [])];
  const kopruYolu = kalici('yerel', 'yerel-araclar.mjs');
  const zcode = (tam) => JSON.stringify({
    mcp: { servers: {
      'yerel-araclar': { type: 'stdio', command: 'node', args: [kopruYolu], ...(tam ? { timeoutMs: 240000 } : {}) },
      serena: { type: 'stdio', command: NODE_YOLU, args: serenaBayraklari(tam, 'zcode'), ...(tam ? { timeoutMs: 240000 } : {}) }
    } },
    hooks: TALIMAT_KANCASI
  });
  const antigravity = (tam) => JSON.stringify({ mcpServers: {
    'yerel-araclar': { command: 'node', args: [kopruYolu], ...(tam ? { timeoutSeconds: 300 } : {}) },
    serena: { command: NODE_YOLU, args: serenaBayraklari(tam, 'antigravity'), ...(tam ? { timeoutSeconds: 300 } : {}) }
  } });
  const opencode = (tam) => JSON.stringify({ websearch: false, mcp: {
    'yerel-araclar': { type: 'local', command: ['node', kopruYolu], ...(tam ? { timeout: { startup: 240000, catalog: 240000 }, protocol: 'legacy' } : {}) },
    serena: { type: 'local', command: [NODE_YOLU, ...serenaBayraklari(tam)], ...(tam ? { timeout: { startup: 240000, catalog: 240000 }, protocol: 'legacy' } : {}) }
  } });
  const dsh = (tam) => {
    const kopru = ['- id: mcp-yerel-araclar', "  name: '@deepseek-ai/dsh-mcp-client'", '  config:', '    serverName: yerel-araclar', '    transport: stdio', "    command: 'node'", `    args: ['${kopruYolu}']`];
    if (tam) kopru.push('    toolCallTimeoutMs: 240000');
    const serena = ['- id: mcp-serena', "  name: '@deepseek-ai/dsh-mcp-client'", '  config:', '    serverName: serena', '    transport: stdio', `    command: '${NODE_YOLU}'`, `    args: [${serenaBayraklari(tam).map((a) => "'" + a + "'").join(', ')}]`];
    if (tam) serena.push('    toolCallTimeoutMs: 240000');
    return [...kopru, ...serena].join('\n') + '\n';
  };
  const ornekler = [
    ['ZCode', '.zcode/cli/config.json', zcode, zcodeKurali()],
    ['Antigravity', '.gemini/config/mcp_config.json', antigravity, agKurali()],
    ['OpenCode', '.config/opencode/opencode.jsonc', opencode, ocKurali()],
    ['DeepSeek Harness', '.dsh/cordis.patch.yml', dsh, null]
  ];
  for (const [ad, dosya, uret, kural] of ornekler) {
    const tam = cevreDenetimi(t, { [dosya]: uret(true), ...kural });
    assert.equal(tam.kod, 0, ad + ': ' + tam.cikti);
    const eksik = cevreDenetimi(t, { [dosya]: uret(false) });
    assert.equal(eksik.kod, 1, ad + ' eksik yapılandırma geçmemeli');
    assert.match(eksik.cikti, /timeout|timeoutMs|timeoutSeconds|toolCallTimeoutMs/);
    assert.match(eksik.cikti, /--agent-interface tools/);
  }
  const yarim = cevreDenetimi(t, { '.config/opencode/opencode.json': JSON.stringify({ websearch: false, mcp: {
    'yerel-araclar': { type: 'local', command: ['node', kopruYolu], timeout: { startup: 240000, catalog: 1000 }, protocol: 'legacy' },
    serena: { type: 'local', command: [NODE_YOLU, ...serenaBayraklari(true, 'ide')], timeout: { startup: 240000, catalog: 240000 }, protocol: 'legacy' }
  } }), ...ocKurali() });
  assert.equal(yarim.kod, 1);
  assert.match(yarim.cikti, /OpenCode: yerel-araclar timeout en az 240000 olmalı \(startup ve catalog\)/);
});

test('ortam denetimi: OpenCode yerel MCP girdileri açık protocol ister', (t) => {
  const config = (protokol) => JSON.stringify({ websearch: false, mcp: {
    'yerel-araclar': { type: 'local', command: ['node', kalici('yerel', 'yerel-araclar.mjs')], timeout: 240000, ...(protokol ? { protocol: protokol } : {}) },
    context7: { type: 'remote', url: 'https://mcp.context7.com/mcp' }
  } });
  const eksik = cevreDenetimi(t, { '.config/opencode/opencode.json': config(undefined) });
  assert.equal(eksik.kod, 1);
  assert.match(eksik.cikti, /OpenCode: yerel-araclar için protocol açık olmalı/);
  const auto = cevreDenetimi(t, { '.config/opencode/opencode.json': config('auto') });
  assert.equal(auto.kod, 1);
  const legacy = cevreDenetimi(t, { '.config/opencode/opencode.json': config('legacy'), ...ocKurali() });
  assert.equal(legacy.kod, 0, legacy.cikti);
  const yeni = cevreDenetimi(t, { '.config/opencode/opencode.json': config('2026-07-28'), ...ocKurali() });
  assert.equal(yeni.kod, 0, yeni.cikti);
});

test('ortam denetimi: envanter dışı MCP aday, eklenti kaynaklı korunan olarak raporlanır', (t) => {
  const config = minimalZcode({
    'eski-mcp': { type: 'stdio', command: 'node', args: ['C:\\x\\eski.mjs'] },
    'eklenti-mcp': { type: 'stdio', command: 'node', args: ['C:\\x\\plugins\\p\\server.mjs'] }
  });
  const sonuc = cevreDenetimi(t, { '.zcode/cli/config.json': config, ...zcodeKurali() });
  assert.equal(sonuc.kod, 0, sonuc.cikti);
  assert.match(sonuc.cikti, /Temizlik: 1 aday \(karar bekliyor\), 1 korunan/);
  assert.match(sonuc.cikti, /Temizlik adayı: ZCode eski-mcp — envanter dışı/);
  assert.match(sonuc.cikti, /Temizlik korunan: ZCode eklenti-mcp — eklenti\/platform kaynaklı/);
  const json = cevreDenetimi(t, { '.zcode/cli/config.json': config, ...zcodeKurali() }, ['--cevre', '--json']);
  const rapor = JSON.parse(json.cikti);
  assert.equal(rapor.temizlik.adaylar.length, 1);
  assert.equal(rapor.temizlik.adaylar[0].ad, 'eski-mcp');
  assert.equal(rapor.temizlik.korunanlar.length, 1);
  assert.equal(rapor.temizlik.korunanlar[0].ad, 'eklenti-mcp');
});

test('ortam denetimi: altı yeni platformda köprü/Serena zaman aşımı kuralları', (t) => {
  const kopruYolu = kalici('yerel', 'yerel-araclar.mjs');
  const sunucular = (alan, deger, ek = {}) => ({
    'yerel-araclar': { command: 'node', args: [kopruYolu], ...(deger === undefined ? {} : { [alan]: deger }) },
    serena: { command: NODE_YOLU, args: ['start-mcp-server', '--context', 'ide', '--agent-interface', 'tools'], ...(deger === undefined ? {} : { [alan]: deger }) },
    ...ek
  });
  // Qoder: timeout ms zorunlu; chrome-devtools ajan kimliği qoder olmalı
  const qoderTam = cevreDenetimi(t, { '.qoder/settings.json': JSON.stringify({ mcpServers: sunucular('timeout', 240000) }) });
  assert.equal(qoderTam.kod, 0, 'Qoder: ' + qoderTam.cikti);
  const qoderEksik = cevreDenetimi(t, { '.qoder/settings.json': JSON.stringify({ mcpServers: sunucular('timeout', undefined) }) });
  assert.equal(qoderEksik.kod, 1);
  assert.match(qoderEksik.cikti, /Qoder: serena timeout en az 240000/);
  // Cline: timeout saniye
  const clineTam = cevreDenetimi(t, { '.cline/data/settings/cline_mcp_settings.json': JSON.stringify({ mcpServers: sunucular('timeout', 240) }) });
  assert.equal(clineTam.kod, 0, 'Cline: ' + clineTam.cikti);
  const clineEksik = cevreDenetimi(t, { '.cline/data/settings/cline_mcp_settings.json': JSON.stringify({ mcpServers: sunucular('timeout', 60) }) });
  assert.equal(clineEksik.kod, 1);
  assert.match(clineEksik.cikti, /Cline: serena timeout en az 240 olmalı/);
  // Gemini CLI: timeout ms
  const geminiTam = cevreDenetimi(t, { '.gemini/settings.json': JSON.stringify({ mcpServers: sunucular('timeout', 240000) }) });
  assert.equal(geminiTam.kod, 0, 'Gemini CLI: ' + geminiTam.cikti);
  // VS Code: native timeout alanı varsa denetlenir, editör yüzeyinde alan yok
  const vscodeNativeEksik = cevreDenetimi(t, { '.copilot/mcp-config.json': JSON.stringify({ mcpServers: sunucular('timeout', 30000) }) });
  assert.equal(vscodeNativeEksik.kod, 1);
  assert.match(vscodeNativeEksik.cikti, /VS Code \(Copilot\): serena timeout en az 240000/);
  const vscodeEditorTam = cevreDenetimi(t, { 'AppData/Roaming/Code/User/mcp.json': JSON.stringify({ servers: sunucular('timeout', undefined) }) });
  assert.equal(vscodeEditorTam.kod, 0, 'VS Code editör: ' + vscodeEditorTam.cikti);
  const vscodeEditorLinux = cevreDenetimi(t, { '.config/Code/User/mcp.json': JSON.stringify({ servers: sunucular('timeout', undefined) }) });
  assert.equal(vscodeEditorLinux.kod, 0, 'VS Code editör Linux: ' + vscodeEditorLinux.cikti);
  // WorkBuddy (CodeBuddy CLI): timeout alanı yok, kurallı denetim uygulanmaz
  const workbuddyTam = cevreDenetimi(t, { '.codebuddy/.mcp.json': JSON.stringify({ mcpServers: sunucular('timeout', undefined) }) });
  assert.equal(workbuddyTam.kod, 0, 'WorkBuddy: ' + workbuddyTam.cikti);
  // Codex: TOML tool_timeout_sec saniye
  const codexToml = (sn) => [
    '[mcp_servers.yerel-araclar]',
    "command = 'node'",
    `args = ['${kopruYolu}']`,
    'enabled = true',
    `tool_timeout_sec = ${sn}`,
    '[mcp_servers.serena]',
    `command = '${NODE_YOLU}'`,
    "args = ['start-mcp-server', '--context', 'codex', '--agent-interface', 'tools']",
    `tool_timeout_sec = ${sn}`
  ].join('\n') + '\n';
  const codexTam = cevreDenetimi(t, { '.codex/config.toml': codexToml(300) });
  assert.equal(codexTam.kod, 0, 'Codex: ' + codexTam.cikti);
  const codexEksik = cevreDenetimi(t, { '.codex/config.toml': codexToml(60) });
  assert.equal(codexEksik.kod, 1);
  assert.match(codexEksik.cikti, /ChatGPT\/Codex: yerel-araclar tool_timeout_sec en az 240 olmalı/);
});

test('ortam denetimi: yerel-araclar girdisi yoksa hata verilir', (t) => {
  const config = { mcp: { servers: { context7: { type: 'stdio', command: 'node', args: ['C:\\x\\cli.mjs'] } } } };
  const sonuc = cevreDenetimi(t, { '.zcode/cli/config.json': JSON.stringify(config) });
  assert.equal(sonuc.kod, 1);
  assert.match(sonuc.cikti, /ZCode: yerel-araclar girdisi yok/);
  const dsh = cevreDenetimi(t, { '.dsh/cordis.patch.yml': ['- insert:', blok({ id: 'mcp-ornek', ad: 'ornek', komut: 'uvx', args: "['--from', 'ornek-paket', 'ornek']" })].join('\n') + '\n' });
  assert.match(dsh.cikti, /DeepSeek Harness: yerel-araclar girdisi yok/);
});

const minimalZcode = (ekSunucular = {}) => JSON.stringify({
  mcp: { servers: { 'yerel-araclar': { type: 'stdio', command: 'node', args: [kalici('yerel', 'yerel-araclar.mjs')], timeoutMs: 240000 }, ...ekSunucular } },
  hooks: TALIMAT_KANCASI
});

const antigravityContextMode = (ajan) => JSON.stringify({
  mcpServers: {
    'yerel-araclar': { command: 'node', args: [kalici('yerel', 'yerel-araclar.mjs')], timeoutSeconds: 300 },
    'context-mode': { command: NODE_YOLU, args: [kalici('cli.mjs'), 'server', '--agent', ajan] }
  }
});

// Sahte MCP sunucusu: initialize, tools/list ve ctx_execute çağrısına yanıt verir; `basarili=false` hata döndürür.
function sahteMcp(basarili) {
  const cagri = basarili
    ? "y({jsonrpc:'2.0',id:3,result:{content:[{type:'text',text:'ok'}]}});"
    : "y({jsonrpc:'2.0',id:3,result:{isError:true,content:[{type:'text',text:'patladi'}]}});";
  return [
    "let b='';",
    "const y=(o)=>process.stdout.write(JSON.stringify(o)+'\\n');",
    "process.stdin.on('data',(d)=>{b+=d;let i;while((i=b.indexOf('\\n'))>=0){const s=b.slice(0,i);b=b.slice(i+1);if(!s.trim())continue;const m=JSON.parse(s);",
    "if(m.id===1)y({jsonrpc:'2.0',id:1,result:{protocolVersion:'2025-06-18',capabilities:{tools:{}},serverInfo:{name:'sahte',version:'0'}}});",
    "else if(m.id===2)y({jsonrpc:'2.0',id:2,result:{tools:[{name:'ctx_execute',inputSchema:{type:'object'}}]}});",
    "else if(m.id===3)" + cagri + "}});"
  ].join('');
}

test('ortam denetimi: context-mode için desteklenmeyen --agent hatadır', (t) => {
  const kotu = cevreDenetimi(t, { '.gemini/config/mcp_config.json': antigravityContextMode('antigravity') });
  assert.equal(kotu.kod, 1);
  assert.match(kotu.cikti, /Antigravity: context-mode için --agent antigravity desteklenmiyor \(context-mode 2\.2\.4 UNSUPPORTED_HOSTS\)/);
  const iyi = cevreDenetimi(t, { '.gemini/config/mcp_config.json': antigravityContextMode('zcode'), ...agKurali() });
  assert.equal(iyi.kod, 0, iyi.cikti);
});

test('ortam denetimi: --json makine okunur rapor verir ve beceri sayısını taşır', (t) => {
  const sonuc = cevreDenetimi(t, {
    '.zcode/cli/config.json': minimalZcode(),
    '.agents/skills/aaa/SKILL.md': '',
    '.agents/skills/bbb/SKILL.md': '',
    ...zcodeKurali()
  }, ['--cevre', '--json']);
  assert.equal(sonuc.kod, 0, sonuc.cikti);
  const rapor = JSON.parse(sonuc.cikti);
  assert.ok(Array.isArray(rapor.platformlar));
  assert.equal(rapor.platformlar[0].platform, 'ZCode');
  assert.equal(rapor.beceri.find((b) => b.kok === '.agents/skills').sayi, 2);
  assert.equal(rapor.hatalar.length, 0);
});

test('ortam denetimi: --json MCP args değerlerini rapora yazmaz', (t) => {
  const gizli = 'GIZLI_TOKEN_12345';
  const sonuc = cevreDenetimi(t, {
    '.zcode/cli/config.json': minimalZcode({
      context7: { type: 'stdio', command: 'node', args: ['--token', gizli], timeoutMs: 240000 }
    }),
    ...zcodeKurali()
  }, ['--cevre', '--json']);
  assert.equal(sonuc.kod, 0, sonuc.cikti);
  assert.ok(!sonuc.cikti.includes(gizli));
  const rapor = JSON.parse(sonuc.cikti);
  const sunucu = rapor.platformlar[0].sunucular.find((s) => s.ad === 'context7');
  assert.equal(sunucu.argSayisi, 2);
  assert.equal(sunucu.args, undefined);
});

test('ortam denetimi: --canli MCP el sıkışmasını dener ve hatayı yakalar', (t) => {
  const config = (script) => JSON.stringify({
    mcp: { servers: {
      'context-mode': { type: 'stdio', command: process.execPath, args: ['-e', script] },
      'yerel-araclar': { type: 'stdio', command: 'node', args: [kalici('yerel', 'yerel-araclar.mjs')], timeoutMs: 240000 }
    } },
    hooks: { enabled: true, events: { ...TALIMAT_KANCASI.events, PreToolUse: [{ hooks: [CONTEXT_MODE_KANCASI] }] } }
  });
  const basarili = cevreDenetimi(t, { '.zcode/cli/config.json': config(sahteMcp(true)), ...zcodeKurali() }, ['--canli', '--json']);
  assert.equal(basarili.kod, 0, basarili.cikti);
  const basariliRapor = JSON.parse(basarili.cikti);
  assert.equal(basariliRapor.canli.find((c) => c.ad === 'context-mode').durum, 'ok');
  const bozuk = cevreDenetimi(t, { '.zcode/cli/config.json': config(sahteMcp(false)) }, ['--canli', '--json']);
  assert.equal(bozuk.kod, 1, bozuk.cikti);
  const bozukRapor = JSON.parse(bozuk.cikti);
  assert.ok(bozukRapor.hatalar.some((h) => h.includes('context-mode')));
});

test('ortam denetimi: ZCode context-mode kancası yalnız resmî hook.mjs ile serbesttir', (t) => {
  const yerel = { type: 'stdio', command: 'node', args: [kalici('yerel', 'yerel-araclar.mjs')], timeoutMs: 240000 };
  const contextSunucu = { type: 'stdio', command: 'node', args: [kalici('cli.mjs'), 'server', '--agent', 'zcode'], timeoutMs: 120000 };
  const yaz = (kancalar) => JSON.stringify({
    mcp: { servers: { 'yerel-araclar': yerel, 'context-mode': contextSunucu } },
    hooks: { enabled: true, events: { ...TALIMAT_KANCASI.events, ...kancalar } }
  });
  const gecerli = cevreDenetimi(t, { '.zcode/cli/config.json': yaz({ PreToolUse: [{ hooks: [CONTEXT_MODE_KANCASI] }] }), ...zcodeKurali() });
  assert.equal(gecerli.kod, 0, gecerli.cikti);
  const bozukKanca = { type: 'command', command: 'node "C:\\x\\context-mode\\hook.mjs" --agent zcode', timeoutMs: 5000 };
  const bozuk = cevreDenetimi(t, { '.zcode/cli/config.json': yaz({ PreToolUse: [{ hooks: [bozukKanca] }] }) });
  assert.equal(bozuk.kod, 1);
  assert.match(bozuk.cikti, /context-mode kancası doğrulanamadı/);
  const eksik = cevreDenetimi(t, { '.zcode/cli/config.json': yaz({}) });
  assert.equal(eksik.kod, 1);
  assert.match(eksik.cikti, /ZCode: context-mode kancası yok/);
});

// Sahte MCP sunucusu: tools/list yanıtında verilen araçları döndürür; --sema ölçümü için tools/call yapılmaz.
function sahteSema(araclar) {
  return [
    "const tools=" + JSON.stringify(araclar) + ";",
    "let b='';",
    "const y=(o)=>process.stdout.write(JSON.stringify(o)+'\\n');",
    "process.stdin.on('data',(d)=>{b+=d;let i;while((i=b.indexOf('\\n'))>=0){const s=b.slice(0,i);b=b.slice(i+1);if(!s.trim())continue;const m=JSON.parse(s);",
    "if(m.id===1)y({jsonrpc:'2.0',id:1,result:{protocolVersion:'2025-06-18',capabilities:{tools:{}},serverInfo:{name:'sahte',version:'0'}}});",
    "else if(m.id===2)y({jsonrpc:'2.0',id:2,result:{tools}});}});"
  ].join('');
}

test('ortam denetimi: Antigravity ağır sunucuda eager araç uyarı verir', (t) => {
  const config = JSON.stringify({
    mcpServers: {
      'yerel-araclar': { command: NODE_YOLU, args: [kalici('yerel', 'yerel-araclar.mjs')], timeoutSeconds: 300 },
      docling: { command: NODE_YOLU, args: ['docling-mcp-server'], tools: { convert_document: { eager: true } } }
    }
  });
  const sonuc = cevreDenetimi(t, { '.gemini/config/mcp_config.json': config, ...agKurali() });
  assert.equal(sonuc.kod, 0, sonuc.cikti);
  assert.match(sonuc.cikti, /UYARI Antigravity: docling içinde eager araç var/);
});

test('ortam denetimi: OpenCode yerleşik web araması kapalı olmalı (websearch: false)', (t) => {
  const temel = {
    mcp: { servers: { 'yerel-araclar': { type: 'local', command: ['node', kalici('yerel', 'yerel-araclar.mjs')], protocol: 'legacy', timeout: 240000 } } }
  };
  const acik = cevreDenetimi(t, { '.config/opencode/opencode.json': JSON.stringify(temel), ...ocKurali() });
  assert.equal(acik.kod, 1);
  assert.match(acik.cikti, /OpenCode: websearch kapalı değil \(websearch: false olmalı/);
  const kapali = cevreDenetimi(t, { '.config/opencode/opencode.json': JSON.stringify({ ...temel, websearch: false }), ...ocKurali() });
  assert.equal(kapali.kod, 0, kapali.cikti);
});

test('ortam denetimi: OpenCode ağır sunucuda codemode kapatılırsa uyarı verir', (t) => {
  const config = JSON.stringify({
    websearch: false,
    mcp: { servers: {
      'yerel-araclar': { type: 'local', command: [NODE_YOLU, kalici('yerel', 'yerel-araclar.mjs')], protocol: 'legacy', timeout: 240000 },
      docling: { type: 'local', command: [NODE_YOLU, 'docling-mcp-server'], protocol: 'legacy', codemode: false }
    } }
  });
  const sonuc = cevreDenetimi(t, { '.config/opencode/opencode.json': config, ...ocKurali() });
  assert.equal(sonuc.kod, 0, sonuc.cikti);
  assert.match(sonuc.cikti, /UYARI OpenCode: docling codemode: false/);
});

test('ortam denetimi: DSH ağır sunucuda toolLoading on-demand değilse uyarı verir', (t) => {
  const yama = (toolLoading) => ['- insert:', blok({ id: 'mcp-docling', ad: 'docling', komut: "'" + NODE_YOLU + "'", args: "['--transport', 'stdio']", ekler: toolLoading ? [['toolLoading: on-demand', 6]] : [] }), yerelAraclarBlok()].join('\n') + '\n';
  const eksik = cevreDenetimi(t, { '.dsh/cordis.patch.yml': yama(false) });
  assert.equal(eksik.kod, 0, eksik.cikti);
  assert.match(eksik.cikti, /UYARI DeepSeek Harness: docling toolLoading on-demand değil/);
  const tam = cevreDenetimi(t, { '.dsh/cordis.patch.yml': yama(true) });
  assert.equal(tam.kod, 0, tam.cikti);
  assert.doesNotMatch(tam.cikti, /toolLoading on-demand değil/);
});

test('ortam denetimi: --sema stdio MCP araç şemalarını ölçer', (t) => {
  const araclar = [{ name: 'officecli', description: 'x'.repeat(120), inputSchema: { type: 'object', properties: { a: { type: 'string' } } } }];
  const config = JSON.stringify({
    mcp: { servers: {
      'yerel-araclar': { type: 'stdio', command: 'node', args: [kalici('yerel', 'yerel-araclar.mjs')], timeoutMs: 240000 },
      officecli: { type: 'stdio', command: process.execPath, args: ['-e', sahteSema(araclar)] }
    } },
    hooks: TALIMAT_KANCASI
  });
  const sonuc = cevreDenetimi(t, { '.zcode/cli/config.json': config, ...zcodeKurali() }, ['--sema', '--json']);
  assert.equal(sonuc.kod, 0, sonuc.cikti);
  const rapor = JSON.parse(sonuc.cikti);
  const satir = rapor.sema.find((s) => s.ad === 'officecli');
  assert.ok(satir, sonuc.cikti);
  assert.equal(satir.araclar, 1);
  assert.equal(satir.bayt, Buffer.byteLength(JSON.stringify(araclar)));
});

// C1 yardımcıları: kanca izin tablosu girdileri ve kural dosyası sözleşme içerikleri.
const CM_ESLESME_DESENI = '^(Bash|Read|Grep|WebFetch|Write|Edit|NotebookEdit|mcp__context-mode__ctx_.*)$';
const FASTSH_ZCODE_KANCASI = { type: 'process', command: kalici('fastsh.exe'), args: ['hook', 'zcode'], timeoutMs: 5000 };
const serenaZcodeKancasi = (eylem) => ({ type: 'process', command: kalici('serena-hooks.exe'), args: [eylem, '--client', 'zcode'], timeoutMs: 5000 });
const kapanisZcodeKancasi = () => ({ type: 'process', command: NODE_YOLU, args: [kalici('kapanis-denetle.mjs')], timeoutMs: 5000 });
const AG_FASTSH_KANCASI = { type: 'command', command: '"' + kalici('fastsh.exe') + '" hook antigravity', timeout: 5 };
const AG_CWD_KANCASI = { type: 'command', command: '"' + NODE_YOLU + '" "' + kalici('yerel', 'ag-kancasi.mjs') + '"', timeout: 5 };
const AG_KAPANIS_KANCASI = { type: 'command', command: '"' + NODE_YOLU + '" "' + kalici('kapanis-denetle.mjs') + '"' };
const duzenZcodeKancasi = () => ({ type: 'process', command: NODE_YOLU, args: [kalici('yerel', 'yerel-araclar.mjs'), '--duzen-kapisi'], timeoutMs: 5000 });
const tamZcodeOlaylari = () => ({
  SessionStart: [
    { matcher: 'startup|resume|fork|clear|compact', hooks: [TALIMAT_KANCASI.events.SessionStart[0].hooks[0]] },
    { hooks: [CONTEXT_MODE_KANCASI] },
    { hooks: [serenaZcodeKancasi('activate')] }
  ],
  UserPromptSubmit: [{ hooks: [CONTEXT_MODE_KANCASI] }],
  PreToolUse: [
    { matcher: 'Bash', hooks: [FASTSH_ZCODE_KANCASI] },
    { matcher: CM_ESLESME_DESENI, hooks: [CONTEXT_MODE_KANCASI] },
    { matcher: '^(Edit|Write|mcp__serena__.*|mcp__fastsh__.*|mcp__yerel-araclar__ripwire)$', hooks: [duzenZcodeKancasi()] },
    { matcher: 'Read|Bash', hooks: [serenaZcodeKancasi('remind')] }
  ],
  PostToolUse: [
    { matcher: CM_ESLESME_DESENI, hooks: [CONTEXT_MODE_KANCASI] },
    { matcher: '^mcp__serena__.*$', hooks: [serenaZcodeKancasi('reset')] }
  ],
  Stop: [{ hooks: [serenaZcodeKancasi('cleanup')] }, { hooks: [kapanisZcodeKancasi()] }]
});
const zcodeKancaConfig = (hooks, ekSunucular = {}) => JSON.stringify({
  mcp: { servers: { 'yerel-araclar': { type: 'stdio', command: 'node', args: [kalici('yerel', 'yerel-araclar.mjs')], timeoutMs: 240000 }, ...ekSunucular } },
  hooks
});
const ANAYASA_EN = fs.readFileSync(path.join(KOK, 'AGENTS-en.md'), 'utf8');
const TOOLS_BLOKU = kuralBlokMetni(path.join(KOK, '01-yuklenecekler', 'arac-talimati.md'));
const FASTSH_BLOKU = '<!-- fastsh:start -->\n# fastsh Usage (Windows)\n- Use fastsh MCP run for shell work.\n<!-- fastsh:end -->';
const kuralDosyasiIcerigi = ({ fastsh = true, crlf = false, serbest = '', blokBozuk = false, onekBozuk = false, toolsYok = false } = {}) => {
  const tools = toolsYok ? '' : blokBozuk ? TOOLS_BLOKU.replace('harita', 'bozuk_eylem') : TOOLS_BLOKU;
  const onek = onekBozuk ? ANAYASA_EN.replace('# Identity', '# Identityx') : ANAYASA_EN;
  let metin = onek + '\n' + (fastsh ? FASTSH_BLOKU + '\n' : '') + tools + '\n' + serbest;
  if (crlf) metin = metin.replace(/\n/g, '\r\n');
  return metin;
};
const ZCODE_KURAL_YOLU = '.zcode/AGENTS.md';
const AG_KURAL_YOLU = '.gemini/AGENTS.md';
const AG_EK_KURAL_YOLU = '.gemini/config/rules/agents-tr-ek.md';
const OC_KURAL_YOLU = '.config/opencode/AGENTS.md';
const zcodeKurali = (secenekler) => ({ [ZCODE_KURAL_YOLU]: kuralDosyasiIcerigi(secenekler) });
const agKurali = (secenekler) => {
  const tam = kuralDosyasiIcerigi({ fastsh: false, ...secenekler });
  const bol = antigravityKuralBol(tam);
  return bol.ek ? { [AG_KURAL_YOLU]: bol.ana, [AG_EK_KURAL_YOLU]: bol.ek } : { [AG_KURAL_YOLU]: bol.ana };
};
const ocKurali = (secenekler) => ({ [OC_KURAL_YOLU]: kuralDosyasiIcerigi(secenekler) });

test('kanca izin tablosu: ZCode tam matris hatasız', (t) => {
  const sonuc = cevreDenetimi(t, { '.zcode/cli/config.json': zcodeKancaConfig({ enabled: true, events: tamZcodeOlaylari() }), ...zcodeKurali() });
  assert.equal(sonuc.kod, 0, sonuc.cikti);
  assert.doesNotMatch(sonuc.cikti, /yasak hook|tablo dışı|doğrulanamadı/);
});

test('kanca izin tablosu: process kancada bilinmeyen alan hatadır (onError)', (t) => {
  const olaylar = tamZcodeOlaylari();
  olaylar.PreToolUse[0].hooks[0] = { ...FASTSH_ZCODE_KANCASI, onError: 'allow' };
  const sonuc = cevreDenetimi(t, { '.zcode/cli/config.json': zcodeKancaConfig({ enabled: true, events: olaylar }), ...zcodeKurali() });
  assert.equal(sonuc.kod, 1);
  assert.match(sonuc.cikti, /ZCode: process kanca bilinmeyen alan: onError/);
});

test('kanca izin tablosu: command kancada bilinmeyen alan, geçersiz matcher, bilinmeyen olay ve hooks üst alanı hatadır', (t) => {
  const fazlaAlan = tamZcodeOlaylari();
  fazlaAlan.PreToolUse[1].hooks[0] = { ...CONTEXT_MODE_KANCASI, extra: 1 };
  const s1 = cevreDenetimi(t, { '.zcode/cli/config.json': zcodeKancaConfig({ enabled: true, events: fazlaAlan }), ...zcodeKurali() });
  assert.equal(s1.kod, 1);
  assert.match(s1.cikti, /ZCode: command kanca bilinmeyen alan: extra/);

  const kotuMatcher = tamZcodeOlaylari();
  kotuMatcher.PreToolUse[3].matcher = '[';
  const s2 = cevreDenetimi(t, { '.zcode/cli/config.json': zcodeKancaConfig({ enabled: true, events: kotuMatcher }), ...zcodeKurali() });
  assert.equal(s2.kod, 1);
  assert.match(s2.cikti, /matcher geçersiz regex/);

  const kotuOlay = tamZcodeOlaylari();
  kotuOlay.Notification = [];
  const s3 = cevreDenetimi(t, { '.zcode/cli/config.json': zcodeKancaConfig({ enabled: true, events: kotuOlay }), ...zcodeKurali() });
  assert.equal(s3.kod, 1);
  assert.match(s3.cikti, /desteklenmeyen kanca olayı: Notification/);

  const s4 = cevreDenetimi(t, { '.zcode/cli/config.json': zcodeKancaConfig({ enabled: true, events: tamZcodeOlaylari(), beklenmeyen: true }), ...zcodeKurali() });
  assert.equal(s4.kod, 1);
  assert.match(s4.cikti, /hooks üst alanları bilinmeyen: beklenmeyen/);
});

test('kanca izin tablosu: PreToolUse dizisinde fastsh girdisi ilk sırada değilse uyarı', (t) => {
  const olaylar = tamZcodeOlaylari();
  olaylar.PreToolUse = [olaylar.PreToolUse[1], olaylar.PreToolUse[0], olaylar.PreToolUse[2]];
  const sonuc = cevreDenetimi(t, { '.zcode/cli/config.json': zcodeKancaConfig({ enabled: true, events: olaylar }), ...zcodeKurali() });
  assert.equal(sonuc.kod, 0, sonuc.cikti);
  assert.match(sonuc.cikti, /UYARI ZCode: PreToolUse sırası: fastsh girdisi context-mode'dan önce yazılmalı/);
});

test('kanca izin tablosu: serena remind eşleşmesi Read|Bash değilse hata', (t) => {
  const olaylar = tamZcodeOlaylari();
  olaylar.PreToolUse[3].matcher = 'Read';
  const sonuc = cevreDenetimi(t, { '.zcode/cli/config.json': zcodeKancaConfig({ enabled: true, events: olaylar }), ...zcodeKurali() });
  assert.equal(sonuc.kod, 1);
  assert.match(sonuc.cikti, /ZCode: serena kancası doğrulanamadı/);
});

test('kanca izin tablosu: köprü talimat eşleyicisi beş oturum kaynağını kapsamalı; düzen kapısı eşleyicisi Edit/Write/Serena olmalı', (t) => {
  const eksikTalimat = tamZcodeOlaylari();
  eksikTalimat.SessionStart[0].matcher = 'resume|fork|clear|compact';
  const s1 = cevreDenetimi(t, { '.zcode/cli/config.json': zcodeKancaConfig({ enabled: true, events: eksikTalimat }), ...zcodeKurali() });
  assert.equal(s1.kod, 1);
  assert.match(s1.cikti, /ZCode: köprü kancası doğrulanamadı/);
  const eksikDuzen = tamZcodeOlaylari();
  eksikDuzen.PreToolUse[2].matcher = '^(Edit|mcp__serena__.*)$';
  const s2 = cevreDenetimi(t, { '.zcode/cli/config.json': zcodeKancaConfig({ enabled: true, events: eksikDuzen }), ...zcodeKurali() });
  assert.equal(s2.kod, 1);
  assert.match(s2.cikti, /ZCode: köprü kancası doğrulanamadı/);
});

test('kanca izin tablosu: serena-hooks komutu mutlak yol olmalı', (t) => {
  const olaylar = tamZcodeOlaylari();
  olaylar.PreToolUse[3].hooks[0] = { type: 'process', command: 'serena-hooks', args: ['remind', '--client', 'zcode'], timeoutMs: 5000 };
  const sonuc = cevreDenetimi(t, { '.zcode/cli/config.json': zcodeKancaConfig({ enabled: true, events: olaylar }), ...zcodeKurali() });
  assert.equal(sonuc.kod, 1);
  assert.match(sonuc.cikti, /ZCode: serena kancası doğrulanamadı/);
});

test('kanca izin tablosu: ZCode fastsh girdisi hook zcode olmalı', (t) => {
  const olaylar = tamZcodeOlaylari();
  olaylar.PreToolUse[0].hooks[0] = { ...FASTSH_ZCODE_KANCASI, args: ['hook', 'antigravity'] };
  const sonuc = cevreDenetimi(t, { '.zcode/cli/config.json': zcodeKancaConfig({ enabled: true, events: olaylar }), ...zcodeKurali() });
  assert.equal(sonuc.kod, 1);
  assert.match(sonuc.cikti, /ZCode: fastsh kancası doğrulanamadı/);
});

test('kanca izin tablosu: yönetilen araç adı geçmeyen kullanıcı kancası bilgi satırıdır', (t) => {
  const olaylar = tamZcodeOlaylari();
  olaylar.PreToolUse.push({ matcher: 'Bash', hooks: [{ type: 'process', command: kalici('kullanici-betigi.exe'), args: ['--x'], timeoutMs: 3000 }] });
  const sonuc = cevreDenetimi(t, { '.zcode/cli/config.json': zcodeKancaConfig({ enabled: true, events: olaylar }), ...zcodeKurali() });
  assert.equal(sonuc.kod, 0, sonuc.cikti);
  assert.match(sonuc.cikti, /ZCode: kullanıcı kancası/);
});

test('kanca izin tablosu: Antigravity hooks.json fastsh-enforce, agents-tr-cwd, agents-tr-talimat ve agents-tr-kapanis taşır', (t) => {
  const agTalimatKancasi = { type: 'command', command: '"' + NODE_YOLU + '" "' + kalici('yerel', 'yerel-araclar.mjs') + '" --talimat', timeout: 5 };
  const agConfig = (ekAnahtarlar = {}, cwdKancasi = AG_CWD_KANCASI, cwdEslesme = 'call_mcp_tool|mcp_.*') => ({
    '.gemini/antigravity': null,
    '.agents/agents-tr/kapanis-denetle.mjs': '',
    '.gemini/config/mcp_config.json': JSON.stringify({ mcpServers: { 'yerel-araclar': { command: 'node', args: [kalici('yerel', 'yerel-araclar.mjs')], timeoutSeconds: 300 } } }),
    '.gemini/config/hooks.json': JSON.stringify({
      'fastsh-enforce': { PreToolUse: [{ matcher: 'run_command', hooks: [AG_FASTSH_KANCASI] }] },
      'agents-tr-cwd': { PreToolUse: [{ matcher: cwdEslesme, hooks: [cwdKancasi] }] },
      'agents-tr-talimat': { SessionStart: [agTalimatKancasi] },
      'agents-tr-kapanis': { Stop: [{ type: 'command', command: AG_KAPANIS_KANCASI.command }] },
      ...ekAnahtarlar
    }),
    ...agKurali()
  });
  const tam = cevreDenetimi(t, agConfig());
  assert.equal(tam.kod, 0, tam.cikti);
  const ekli = cevreDenetimi(t, agConfig({ 'serena-ek': { PreToolUse: [{ hooks: [serenaZcodeKancasi('remind')], matcher: 'Read|Bash' }] } }));
  assert.equal(ekli.kod, 1);
  assert.match(ekli.cikti, /Antigravity: tablo dışı yönetilen kanca/);
  const yanlisEslesme = cevreDenetimi(t, agConfig({}, AG_CWD_KANCASI, 'run_command'));
  assert.equal(yanlisEslesme.kod, 1);
  assert.match(yanlisEslesme.cikti, /Antigravity: cwd kancası doğrulanamadı/);
  const kapanissiz = cevreDenetimi(t, {
    '.gemini/antigravity': null,
    '.agents/agents-tr/kapanis-denetle.mjs': '',
    '.gemini/config/mcp_config.json': agConfig()['.gemini/config/mcp_config.json'],
    '.gemini/config/hooks.json': JSON.stringify({ 'fastsh-enforce': { PreToolUse: [{ matcher: 'run_command', hooks: [AG_FASTSH_KANCASI] }] } }),
    ...agKurali()
  });
  assert.equal(kapanissiz.kod, 1);
  assert.match(kapanissiz.cikti, /Antigravity kapanış kancası yok/);
  assert.match(kapanissiz.cikti, /Antigravity cwd kancası yok/);
  assert.match(kapanissiz.cikti, /Antigravity talimat kancası yok/);
});

test('kural dosyası sözleşmesi: önek + izinli bloklar hatasız ve bloklar rapora yazılır', (t) => {
  const sonuc = cevreDenetimi(t, { '.zcode/cli/config.json': zcodeKancaConfig({ enabled: true, events: TALIMAT_KANCASI.events }), ...zcodeKurali() }, ['--cevre', '--json']);
  assert.equal(sonuc.kod, 0, sonuc.cikti);
  const rapor = JSON.parse(sonuc.cikti);
  const kayit = rapor.kuralDosyalari.find((k) => k.platform === 'zcode');
  assert.ok(kayit, sonuc.cikti);
  assert.deepEqual(kayit.bloklar, ['fastsh', 'agents-tr:tools']);
  assert.equal(kayit.hataSayisi, 0);
});

test('kural dosyası sözleşmesi: agents-tr:tools bloğu iki Code Mode notunu İngilizce alt başlıkla taşır', () => {
  assert.ok(TOOLS_BLOKU.includes('### ZCode bridge note — Code Mode'), 'ZCode köprüsü Code Mode notu eksik');
  assert.ok(TOOLS_BLOKU.includes('### OpenCode Code Mode note'), 'OpenCode Code Mode notu eksik');
});

test('kural dosyası sözleşmesi: önek tek karakter farklıysa hata', (t) => {
  const sonuc = cevreDenetimi(t, { '.zcode/cli/config.json': zcodeKancaConfig({ enabled: true, events: TALIMAT_KANCASI.events }), ...zcodeKurali({ onekBozuk: true }) });
  assert.equal(sonuc.kod, 1);
  assert.match(sonuc.cikti, /kural dosyası öneki AGENTS-en\.md ile eşit değil/);
});

test('kural dosyası sözleşmesi: bloklar dışında kullanıcı metni uyarıyla korunur', (t) => {
  const sonuc = cevreDenetimi(t, { '.zcode/cli/config.json': zcodeKancaConfig({ enabled: true, events: TALIMAT_KANCASI.events }), ...zcodeKurali({ serbest: '\nkullanici serbest notu\n' }) });
  assert.equal(sonuc.kod, 0, sonuc.cikti);
  assert.match(sonuc.cikti, /serbest kullanıcı metni/);
});

test('MCP girdisi null olsa da dogrula çökmeden hata raporlar', (t) => {
  const config = { mcp: { servers: { bozuk: null } }, hooks: { enabled: true, events: TALIMAT_KANCASI.events } };
  const sonuc = cevreDenetimi(t, { '.zcode/cli/config.json': JSON.stringify(config), ...zcodeKurali() });
  assert.equal(sonuc.kod, 1);
  assert.match(sonuc.cikti, /MCP girdisi nesne değil: bozuk/);
  assert.doesNotMatch(sonuc.cikti, /TypeError/);
});

test('kural dosyası sözleşmesi: CRLF satır sonları normalizasyonla geçer', (t) => {
  const sonuc = cevreDenetimi(t, { '.zcode/cli/config.json': zcodeKancaConfig({ enabled: true, events: TALIMAT_KANCASI.events }), ...zcodeKurali({ crlf: true }) });
  assert.equal(sonuc.kod, 0, sonuc.cikti);
});

test('kural dosyası sözleşmesi: dosya yok kapsamdaki platformda hatadır, kapsam dışında bilgi', (t) => {
  const girdi = { '.zcode/cli/config.json': zcodeKancaConfig({ enabled: true, events: TALIMAT_KANCASI.events }) };
  const kapsamDisi = cevreDenetimi(t, girdi, ['--cevre', '--platform', 'opencode']);
  assert.equal(kapsamDisi.kod, 0, kapsamDisi.cikti);
  assert.match(kapsamDisi.cikti, /ZCode: kapsam dışı/);
  assert.doesNotMatch(kapsamDisi.cikti, /kural dosyası yok/);
  const kapsamda = cevreDenetimi(t, girdi);
  assert.equal(kapsamda.kod, 1);
  assert.match(kapsamda.cikti, /kural dosyası yok/);
});

test('kural dosyası sözleşmesi: bayat agents-tr:tools bloğu hatadır', (t) => {
  const sonuc = cevreDenetimi(t, { '.zcode/cli/config.json': zcodeKancaConfig({ enabled: true, events: TALIMAT_KANCASI.events }), ...zcodeKurali({ blokBozuk: true }) });
  assert.equal(sonuc.kod, 1);
  assert.match(sonuc.cikti, /eski blok/);
});

test('kural dosyası sözleşmesi: agents-tr:tools bloğu yoksa hata', (t) => {
  const sonuc = cevreDenetimi(t, { '.zcode/cli/config.json': zcodeKancaConfig({ enabled: true, events: TALIMAT_KANCASI.events }), ...zcodeKurali({ toolsYok: true }) });
  assert.equal(sonuc.kod, 1);
  assert.match(sonuc.cikti, /agents-tr:tools bloğu yok/);
});

test('kural dosyası sözleşmesi: Antigravity kural dosyasında fastsh bloğu beklenmeyen blok olarak uyarır', (t) => {
  const sonuc = cevreDenetimi(t, { '.gemini/config/mcp_config.json': JSON.stringify({ mcpServers: { 'yerel-araclar': { command: 'node', args: [kalici('yerel', 'yerel-araclar.mjs')], timeoutSeconds: 300 } } }), ...agKurali({ fastsh: true }) });
  assert.equal(sonuc.kod, 0, sonuc.cikti);
  assert.match(sonuc.cikti, /UYARI Antigravity kural dosyası: beklenmeyen blok: fastsh/);
});

test('kural dosyası sözleşmesi: bölünmemiş 24 KB üstü Antigravity kural dosyası hatadır', (t) => {
  const sonuc = cevreDenetimi(t, {
    '.gemini/config/mcp_config.json': JSON.stringify({ mcpServers: { 'yerel-araclar': { command: 'node', args: [kalici('yerel', 'yerel-araclar.mjs')], timeoutSeconds: 300 } } }),
    [AG_KURAL_YOLU]: kuralDosyasiIcerigi({ fastsh: false })
  });
  assert.equal(sonuc.kod, 1);
  assert.match(sonuc.cikti, /24000 bayt sınırını aşıyor/);
});

test('platform süzgeci: --platform kapsam dışı platformları bilgiye çevirir', (t) => {
  const kotuAg = JSON.stringify({ mcpServers: { 'yerel-araclar': { command: 'node', args: [kalici('yerel', 'yerel-araclar.mjs')] } } });
  const girdiler = { '.zcode/cli/config.json': minimalZcode(), ...zcodeKurali(), '.gemini/config/mcp_config.json': kotuAg, ...agKurali() };
  const suzulen = cevreDenetimi(t, girdiler, ['--cevre', '--platform', 'zcode', '--json']);
  assert.equal(suzulen.kod, 0, suzulen.cikti);
  const rapor = JSON.parse(suzulen.cikti);
  assert.equal(rapor.hatalar.length, 0);
  assert.ok(rapor.kapsamDisi.some((k) => k.platform === 'Antigravity'));
  assert.ok(suzulen.cikti.includes('Antigravity: kapsam dışı'));
  const bayraksiz = cevreDenetimi(t, girdiler);
  assert.equal(bayraksiz.kod, 1);
  assert.match(bayraksiz.cikti, /Antigravity: yerel-araclar timeoutSeconds en az 240 olmalı/);
  const yalnizAg = cevreDenetimi(t, girdiler, ['--cevre', '--platform', 'antigravity']);
  assert.equal(yalnizAg.kod, 1);
  const bilinmeyen = cevreDenetimi(t, girdiler, ['--cevre', '--platform', 'yok-ajan']);
  assert.equal(bilinmeyen.kod, 1);
  assert.match(bilinmeyen.cikti, /Bilinmeyen platform: yok-ajan/);
});

test('platform tespiti: --ajanlar kurulu ajan tablosunu basar ve cikis 0 verir', (t) => {
  const sonuc = cevreDenetimi(t, { '.zcode/cli/config.json': minimalZcode() }, ['--ajanlar'], { LOCALAPPDATA: path.join(os.tmpdir(), 'ajanlar-yerel-olmayan') });
  assert.equal(sonuc.kod, 0, sonuc.cikti);
  assert.match(sonuc.cikti, /zcode\s+evet\s+\.zcode\/cli\/config\.json/);
  assert.match(sonuc.cikti, /antigravity\s+hayır/);
  assert.match(sonuc.cikti, /opencode\s+hayır/);
  assert.match(sonuc.cikti, /vscode\s+hayır/);
});

test('boş JSON: 0 baytlık yapılandırma bilgi, bozuk JSON hatadır', (t) => {
  const bos = cevreDenetimi(t, { '.gemini/config/mcp_config.json': '' });
  assert.equal(bos.kod, 0, bos.cikti);
  assert.match(bos.cikti, /Antigravity: yapılandırma yok \(dosya boş\)/);
  assert.doesNotMatch(bos.cikti, /yerel-araclar girdisi yok/);
  const bozuk = cevreDenetimi(t, { '.gemini/config/mcp_config.json': '{' });
  assert.equal(bozuk.kod, 1);
  assert.match(bozuk.cikti, /Antigravity: yapılandırma çözülemedi/);
});

test('linkler kuralı: dış bağlantısı olmayan bölümde dosya gerekmez, dış bağlantılı bölümde zorunludur', () => {
  const klon = yayinKlonuKur({ linklerKurali: 1 });
  const calistir = () => {
    const sonuc = spawnSync(process.execPath, [path.join(klon, 'araclar', 'dogrula.mjs')], { cwd: klon, encoding: 'utf8' });
    return { kod: sonuc.status, cikti: (sonuc.stdout + sonuc.stderr).replace(/\r/g, '') };
  };
  const temel = calistir();
  assert.equal(temel.kod, 0, temel.cikti.slice(0, 1500));
  const gereksiz = path.join(klon, '04-cli-alt-ajanlar', 'linkler.md');
  fs.writeFileSync(gereksiz, '- https://github.com/spgroupenerji/agents-tr\n', 'utf8');
  const fazla = calistir();
  assert.equal(fazla.kod, 1);
  assert.match(fazla.cikti, /Dizinde gereksiz linkler\.md/);
  fs.rmSync(gereksiz);
  const linkler = path.join(klon, '03-obsidian', 'linkler.md');
  fs.writeFileSync(linkler, fs.readFileSync(linkler, 'utf8').replace(/https?:\/\/\S+/g, ''), 'utf8');
  const eslesmez = calistir();
  assert.equal(eslesmez.kod, 1);
  assert.match(eslesmez.cikti, /Bağlantı listesi README ile eşleşmiyor: 03-obsidian/);
  const sil = spawnSync('git', ['rm', '-q', '-f', '--', '03-obsidian/linkler.md'], { cwd: klon, encoding: 'utf8' });
  assert.equal(sil.status, 0, sil.stderr);
  const eksik = calistir();
  assert.equal(eksik.kod, 1);
  assert.match(eksik.cikti, /Dizinde linkler\.md eksik: 03-obsidian/);
  const refSil = spawnSync('git', ['rm', '-q', '-f', '--', 'denenecekler/linkler.md'], { cwd: klon, encoding: 'utf8' });
  assert.equal(refSil.status, 0, refSil.stderr);
  const refEksik = calistir();
  assert.equal(refEksik.kod, 1);
  assert.match(refEksik.cikti, /Dizinde linkler\.md eksik: denenecekler/);
});

// Tek açık gerçek-depo testi: yayın etiketi depo sahibi commit + tag yapınca yeşil olur.
test('depo yayın bütünlüğü: damga, katalog ve etiket eşleşir', () => {
  const sonuc = spawnSync(process.execPath, [path.join(KOK, 'araclar', 'dogrula.mjs')], { cwd: KOK, encoding: 'utf8' });
  const cikti = (sonuc.stdout + sonuc.stderr).replace(/\r/g, '');
  assert.equal(sonuc.status, 0, 'Gerçek depo doğrulaması geçmedi (yayın etiketi oluşturulunca yeşil olur):\n' + cikti.slice(0, 2000));
});

test('gizli tarama: izlenen dosyadaki yüksek güvenli token hatadır', () => {
  const klon = yayinKlonuKur({ gizliTarama: 1 });
  const goreli = 'araclar/gizli-ornek.txt';
  fs.writeFileSync(path.join(klon, goreli), 'x=' + ['gh', 'p_'].join('') + 'a'.repeat(30) + '\n');
  const eklendi = spawnSync('git', ['add', '--', goreli], { cwd: klon, encoding: 'utf8' });
  assert.equal(eklendi.status, 0, eklendi.stderr);
  const sonuc = spawnSync(process.execPath, [path.join(klon, 'araclar', 'dogrula.mjs')], { cwd: klon, encoding: 'utf8' });
  const cikti = (sonuc.stdout + sonuc.stderr).replace(/\r/g, '');
  assert.equal(sonuc.status, 1);
  assert.match(cikti, /Olası gizli sızıntı: araclar\/gizli-ornek\.txt \(GitHub token\)/);
});

test('proje istemi: seçim sorusu bölümdeki her repoyu seçenek olarak sunar', () => {
  const klon = yayinKlonuKur({ secimSorusu: 1 });
  const readmeYolu = path.join(klon, 'README.md');
  const asil = fs.readFileSync(readmeYolu, 'utf8');
  const kural = 'kaç repo varsa o kadar seçenek';
  assert.ok(asil.includes(kural));
  fs.writeFileSync(readmeYolu, asil.replaceAll(kural, 'seçenek listesi'), 'utf8');
  const sonuc = spawnSync(process.execPath, [path.join(klon, 'araclar', 'dogrula.mjs')], { cwd: klon, encoding: 'utf8' });
  const cikti = (sonuc.stdout + sonuc.stderr).replace(/\r/g, '');
  assert.equal(sonuc.status, 1);
  assert.match(cikti, /istemi eksik parça: kaç repo varsa o kadar seçenek/);
});
