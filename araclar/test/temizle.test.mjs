import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { temizlikPlani, temizlikUygula, kaldirmaPlani } from '../temizle.mjs';

const BETIK = fileURLToPath(new URL('../temizle.mjs', import.meta.url));
const PLATFORM_SIRASI = ['zcode', 'antigravity', 'opencode'];

function kokAl(t) {
  const kok = fs.mkdtempSync(path.join(os.tmpdir(), 'temizle-'));
  t.after(() => fs.rmSync(kok, { recursive: true, force: true }));
  return kok;
}

function dosyaYaz(yol, icerik) {
  fs.mkdirSync(path.dirname(yol), { recursive: true });
  fs.writeFileSync(yol, icerik, 'utf8');
  return Buffer.byteLength(icerik, 'utf8');
}

function dizinOzeti(kok) {
  const sonuc = {};
  const gez = (dizin, on) => {
    for (const ad of fs.readdirSync(dizin).sort()) {
      const tam = path.join(dizin, ad);
      const goreli = on ? on + '/' + ad : ad;
      const ist = fs.statSync(tam);
      if (ist.isDirectory()) gez(tam, goreli);
      else sonuc[goreli] = ist.size;
    }
  };
  gez(kok, '');
  return sonuc;
}

// Düzenek: sahte tmp, sahte ev ve sahte kok gerçek tmp kökünün altında kardeş dizinlerdir;
// geçici kurulum dizinleri yalnız sahte tmp altında aranır, gerçek tmp/ev hiç dokunulmaz.
function duzenekKur(t) {
  const cevre = fs.realpathSync(kokAl(t));
  const tmp = path.join(cevre, 'tmp');
  const ev = path.join(cevre, 'ev');
  const kok = path.join(cevre, 'kok');
  fs.mkdirSync(tmp, { recursive: true });
  fs.mkdirSync(ev, { recursive: true });
  fs.mkdirSync(kok, { recursive: true });
  const gecici = path.join(tmp, 'kurulum-gecici');
  fs.mkdirSync(gecici, { recursive: true });
  dosyaYaz(path.join(gecici, 'klon.txt'), 'klon');
  return { cevre, tmp, ev, kok, gecici };
}

function evAtigiKur(ev) {
  const b1 = dosyaYaz(path.join(ev, '.zcode', 'AGENTS.md.fastsh.bak'), 'bakyedibuyuk');
  dosyaYaz(path.join(ev, '.zcode', 'AGENTS.md'), 'mevcut kural dosyasi');
  const b2 = dosyaYaz(path.join(ev, '.zcode', 'cli', 'config.json.fastsh.bak'), '{"a":1}');
  dosyaYaz(path.join(ev, '.zcode', 'cli', 'config.json'), '{}');
  const b3 = dosyaYaz(path.join(ev, '.gemini', 'config', 'mcp_config.json.fastsh.bak'), '{"b":22}');
  dosyaYaz(path.join(ev, '.gemini', 'config', 'mcp_config.json'), '{}');
  fs.mkdirSync(path.join(ev, '.context-mode', 'backups', '20261219-100000'), { recursive: true });
  const d1 = dosyaYaz(path.join(ev, '.context-mode', 'backups', '20261219-100000', 'config.json'), '{"eski":true}');
  fs.mkdirSync(path.join(ev, '.context-mode', 'backups', '20261219-110000'), { recursive: true });
  const d2 = dosyaYaz(path.join(ev, '.context-mode', 'backups', '20261219-110000', 'config.json'), '{"eski2":true}');
  const lnk = dosyaYaz(path.join(ev, 'AppData', 'Roaming', 'Microsoft', 'Windows', 'Start Menu', 'Programs', 'fastsh.lnk'), 'lnk');
  return { b1, b2, b3, d1, d2, lnk };
}

function kokAtigiKur(kok) {
  dosyaYaz(path.join(kok, 'kullanim', 'kapanis-denetle.jsonl'), '{"oturum":1}\n');
  dosyaYaz(path.join(kok, 'kullanim', 'yerel.jsonl'), '{"oturum":22}\n');
  dosyaYaz(path.join(kok, 'yedek', '20261219-181500', 'zcode__AGENTS.md'), 'yedek icerik');
}

function manifestYaz(kok) {
  const manifest = {
    surum: 'v202612191815',
    olusturma: '2026-12-19T10:00:00.000Z',
    guncelleme: '2026-12-19T10:00:00.000Z',
    platformlar: ['zcode', 'antigravity', 'opencode'],
    sunucular: {
      zcode: ['context7', 'serena', 'fastsh'],
      antigravity: ['context7', 'serena'],
      opencode: ['context7', 'serena']
    },
    dosyalar: {
      zcode: ['.zcode/cli/config.json', '.zcode/AGENTS.md'],
      antigravity: ['.gemini/config/mcp_config.json', '.gemini/config/hooks.json', '.gemini/AGENTS.md'],
      opencode: ['.config/opencode/opencode.json', '.config/opencode/AGENTS.md']
    },
    kancalar: {
      zcode: ['SessionStart:talimat', 'PreToolUse:serena-remind'],
      antigravity: ['agents-tr-kapanis:stop']
    },
    araclar: [
      { ad: 'context-mode', yontem: 'npm-global', surum: '1.0.0' },
      { ad: 'serena', yontem: 'uv-tool', surum: '0.1.0' },
      { ad: 'docling-mcp', yontem: 'pipx', surum: '1.2.0' },
      { ad: 'ripwire', yontem: 'skill-kopya', surum: 'v0.7.2' },
      { ad: 'gizemli', yontem: 'kaynak' }
    ],
    pathEkleri: [{ platform: 'zcode', dizin: 'C:\\uv\\shims' }, 'C:\\araclar\\bin'],
    kisayolar: ['%USERPROFILE%\\AppData\\Roaming\\Microsoft\\Windows\\Start Menu\\Programs\\Test Chrome.lnk'],
    yedekler: [{ platform: 'zcode', dosya: '.zcode/AGENTS.md', yedek: path.join(kok, 'yedek', '20261219-181500', 'zcode__AGENTS.md') }],
    temizlenenler: []
  };
  dosyaYaz(path.join(kok, 'kurulum.json'), JSON.stringify(manifest, null, 2));
}

function cliKos(args, d) {
  const env = { ...process.env, USERPROFILE: d.ev, HOME: d.ev, TMPDIR: d.tmp, TMP: d.tmp, TEMP: d.tmp };
  return spawnSync(process.execPath, [BETIK, ...args], { encoding: 'utf8', env });
}

function beklenenKalan(ogeler, once, cevre) {
  const dosyalar = new Set(ogeler.map((o) => o.yol));
  const kokler = ogeler.map((o) => o.yol + path.sep);
  return Object.fromEntries(Object.entries(once).filter(([goreli]) => {
    const tam = path.join(cevre, ...goreli.split('/'));
    return !dosyalar.has(tam) && !kokler.some((k) => (tam + path.sep).startsWith(k));
  }));
}

test('temizlikPlani: atıkları tür ve bayt doğru listeler, kullanim/yedek/kısayol yalnız raporda kalır ve hiçbir şey silmez', (t) => {
  const d = duzenekKur(t);
  const boyut = evAtigiKur(d.ev);
  kokAtigiKur(d.kok);
  const once = dizinOzeti(d.cevre);
  const plan = temizlikPlani({ ev: d.ev, kok: d.kok, tmp: d.tmp, gecici: [d.gecici], onbellek: false });
  assert.deepEqual(plan.hatalar, []);
  assert.deepEqual(plan.notlar, []);
  for (const [parcalar, uzunluk] of [
    [['.zcode', 'AGENTS.md.fastsh.bak'], boyut.b1],
    [['.zcode', 'cli', 'config.json.fastsh.bak'], boyut.b2],
    [['.gemini', 'config', 'mcp_config.json.fastsh.bak'], boyut.b3]
  ]) {
    const oge = plan.ogeler.find((o) => o.yol === path.join(d.ev, ...parcalar));
    assert.ok(oge, 'oge yok: ' + parcalar.join('/'));
    assert.equal(oge.tur, 'dosya');
    assert.equal(oge.bayt, uzunluk);
    assert.ok(!('komut' in oge));
  }
  const cm = plan.ogeler.filter((o) => o.yol.startsWith(path.join(d.ev, '.context-mode', 'backups') + path.sep));
  assert.equal(cm.length, 2);
  assert.equal(cm.reduce((s, o) => s + o.bayt, 0), boyut.d1 + boyut.d2);
  assert.ok(cm.every((o) => o.tur === 'dizin'));
  const gec = plan.ogeler.find((o) => o.yol === d.gecici);
  assert.ok(gec, 'gecici oge yok');
  assert.equal(gec.tur, 'dizin');
  assert.equal(gec.bayt, Buffer.byteLength('klon', 'utf8'));
  assert.ok(!plan.ogeler.some((o) => o.tur === 'komut'));
  const raporYollari = plan.rapor.map((r) => r.yol);
  assert.ok(raporYollari.includes(path.join(d.kok, 'kullanim', 'kapanis-denetle.jsonl')));
  assert.ok(raporYollari.includes(path.join(d.kok, 'kullanim', 'yerel.jsonl')));
  assert.ok(raporYollari.includes(path.join(d.kok, 'yedek')));
  assert.ok(raporYollari.includes(path.join(d.ev, 'AppData', 'Roaming', 'Microsoft', 'Windows', 'Start Menu', 'Programs', 'fastsh.lnk')));
  assert.ok(!plan.ogeler.some((o) => o.yol.startsWith(path.join(d.kok, 'kullanim'))));
  assert.ok(!plan.ogeler.some((o) => o.yol === path.join(d.kok, 'yedek')));
  assert.ok(!plan.ogeler.some((o) => o.yol === path.join(d.ev, '.zcode', 'AGENTS.md')));
  assert.ok(!plan.ogeler.some((o) => o.yol.endsWith('fastsh.lnk')));
  assert.deepEqual(dizinOzeti(d.cevre), once);
});

test('temizlikPlani: --gecici güvenliği — tmp dışı, ev, ev altı, tmp kendisi, var olmayan yol ve repo reddedilir', (t) => {
  const d = duzenekKur(t);
  const evAlti = path.join(d.ev, 'kurulum-kalinti');
  fs.mkdirSync(evAlti, { recursive: true });
  dosyaYaz(path.join(evAlti, 'dosya.txt'), 'kalinti');
  const reddedilenler = [d.ev, evAlti, d.tmp, path.join(d.tmp, 'var-mayan'), d.kok];
  const plan = temizlikPlani({ ev: d.ev, kok: d.kok, tmp: d.tmp, gecici: [d.gecici, ...reddedilenler], onbellek: false });
  assert.equal(plan.hatalar.length, reddedilenler.length);
  for (const hata of plan.hatalar) assert.match(hata, /geçici dizin güvenli değil/);
  assert.ok(plan.hatalar.some((h) => h.includes('ev dizini olamaz')));
  assert.ok(plan.hatalar.some((h) => h.includes('tmp dizininin kendisi olamaz')));
  assert.ok(plan.hatalar.some((h) => h.includes('yol yok')));
  assert.ok(plan.hatalar.some((h) => h.includes('repo dizini olamaz')));
  assert.ok(plan.hatalar.some((h) => h.includes('tmp altında olmalı')));
  assert.ok(plan.ogeler.some((o) => o.yol === d.gecici), 'geçerli gecici korunmalı');
  assert.ok(!plan.ogeler.some((o) => reddedilenler.includes(o.yol)));
  assert.ok(!plan.ogeler.some((o) => o.yol.startsWith(evAlti + path.sep)));
});

test('temizlikPlani: önbellek komutları yalnız --onbellek ile listelenir; eksik araç için not düşer', (t) => {
  const d = duzenekKur(t);
  const kapali = temizlikPlani({ ev: d.ev, kok: d.kok, tmp: d.tmp, gecici: [], onbellek: false, komutBul: () => 'C:\\sahte\\uv.exe' });
  assert.ok(!kapali.ogeler.some((o) => o.tur === 'komut'));
  const acik = temizlikPlani({
    ev: d.ev, kok: d.kok, tmp: d.tmp, gecici: [], onbellek: true,
    komutBul: (ad) => (ad === 'uv' ? 'C:\\sahte\\uv.exe' : 'C:\\sahte\\npm-cli.js')
  });
  const komutlar = acik.ogeler.filter((o) => o.tur === 'komut');
  assert.deepEqual(komutlar.map((o) => o.komut), [['uv', 'cache', 'clean'], ['npm', 'cache', 'clean', '--force']]);
  assert.equal(komutlar.find((o) => o.komut[0] === 'uv').yol, 'C:\\sahte\\uv.exe');
  assert.ok(komutlar.every((o) => o.bayt === null));
  const eksik = temizlikPlani({ ev: d.ev, kok: d.kok, tmp: d.tmp, gecici: [], onbellek: true, komutBul: () => '' });
  assert.ok(!eksik.ogeler.some((o) => o.tur === 'komut'));
  assert.ok(eksik.notlar.some((n) => /uv bulunamadı/.test(n)));
  assert.ok(eksik.notlar.some((n) => /npm bulunamadı/.test(n)));
});

test('temizle --plan (CLI): hiçbir dosyayı silmez, hiçbir dosya yazmaz; JSON ogeler listelenir', (t) => {
  const d = duzenekKur(t);
  evAtigiKur(d.ev);
  kokAtigiKur(d.kok);
  const once = dizinOzeti(d.cevre);
  const k = cliKos(['temizle', '--plan', '--kok', d.kok, '--gecici', d.gecici, '--json', '--maskesiz'], d);
  assert.equal(k.status, 0, k.stderr);
  const cikti = JSON.parse(k.stdout);
  assert.deepEqual(cikti.hatalar, []);
  assert.equal(cikti.ogeler.length, 6);
  assert.ok(cikti.rapor.length >= 4);
  assert.deepEqual(dizinOzeti(d.cevre), once);
});

test('temizle (CLI): --gecici tmp dışıyken --plan ve --uygula çıkış 1 verir ve hiçbir şey silinmez', (t) => {
  const d = duzenekKur(t);
  evAtigiKur(d.ev);
  const evAlti = path.join(d.ev, 'kalinti');
  fs.mkdirSync(evAlti, { recursive: true });
  dosyaYaz(path.join(evAlti, 'x.txt'), 'x');
  const once = dizinOzeti(d.cevre);
  for (const kip of ['--plan', '--uygula']) {
    const k = cliKos(['temizle', kip, '--kok', d.kok, '--gecici', evAlti, '--maskesiz'], d);
    assert.equal(k.status, 1, k.stdout + k.stderr);
    assert.match(k.stderr, /geçici dizin güvenli değil/);
    assert.deepEqual(dizinOzeti(d.cevre), once);
  }
});

test('temizlikUygula: yalnız ogelerdeki yolları siler, manifeste temizlenenler yazar; korunanlar durur; ikinci koşu çoğaltmaz', (t) => {
  const d = duzenekKur(t);
  evAtigiKur(d.ev);
  kokAtigiKur(d.kok);
  const plan = temizlikPlani({ ev: d.ev, kok: d.kok, tmp: d.tmp, gecici: [d.gecici], onbellek: false });
  const cagrilar = [];
  const sonuc = temizlikUygula(plan, { ev: d.ev, kok: d.kok }, { kos: () => { cagrilar.push(1); return ''; } });
  assert.equal(cagrilar.length, 0);
  const ogeYollari = plan.ogeler.map((o) => o.yol).sort();
  assert.deepEqual(sonuc.silinen.map((s) => s.yol).sort(), ogeYollari);
  assert.equal(sonuc.basarisiz.length, 0);
  assert.equal(sonuc.toplamBayt, plan.ogeler.reduce((s, o) => s + (o.bayt || 0), 0));
  for (const oge of plan.ogeler) assert.ok(!fs.existsSync(oge.yol), 'silinmedi: ' + oge.yol);
  assert.ok(fs.existsSync(path.join(d.ev, '.zcode', 'AGENTS.md')));
  assert.ok(fs.existsSync(path.join(d.ev, '.zcode', 'cli', 'config.json')));
  assert.ok(fs.existsSync(path.join(d.ev, '.gemini', 'config', 'mcp_config.json')));
  assert.ok(fs.existsSync(path.join(d.kok, 'kullanim', 'kapanis-denetle.jsonl')));
  assert.ok(fs.existsSync(path.join(d.kok, 'yedek', '20261219-181500', 'zcode__AGENTS.md')));
  assert.ok(fs.existsSync(path.join(d.ev, 'AppData', 'Roaming', 'Microsoft', 'Windows', 'Start Menu', 'Programs', 'fastsh.lnk')));
  const manifest = JSON.parse(fs.readFileSync(path.join(d.kok, 'kurulum.json'), 'utf8'));
  assert.deepEqual(manifest.temizlenenler.map((k) => k.yol).sort(), ogeYollari);
  const ikinci = temizlikUygula(plan, { ev: d.ev, kok: d.kok }, { kos: () => { cagrilar.push(1); return ''; } });
  assert.equal(ikinci.silinen.length, 0);
  const manifest2 = JSON.parse(fs.readFileSync(path.join(d.kok, 'kurulum.json'), 'utf8'));
  assert.equal(manifest2.temizlenenler.length, manifest.temizlenenler.length);
});

test('temizlikUygula: önbellek komutları DO_NOT_TRACK=1 ile sahte koşucuya gider; npm execPath ile koşulur', (t) => {
  const d = duzenekKur(t);
  const uvYolu = path.join(d.cevre, 'uv.exe');
  const npmYolu = path.join(d.cevre, 'npm-cli.js');
  const plan = temizlikPlani({ ev: d.ev, kok: d.kok, tmp: d.tmp, gecici: [], onbellek: true, komutBul: (ad) => (ad === 'uv' ? uvYolu : npmYolu) });
  const cagrilar = [];
  const sonuc = temizlikUygula(plan, { ev: d.ev, kok: d.kok }, { kos: (dosya, args, secenekler = {}) => { cagrilar.push({ dosya, args, env: secenekler.env }); return ''; } });
  assert.equal(cagrilar.length, 2);
  assert.deepEqual(sonuc.kosulan.map((k) => k.komut), ['uv cache clean', 'npm cache clean --force']);
  const uv = cagrilar.find((c) => c.dosya === uvYolu);
  assert.deepEqual(uv.args, ['cache', 'clean']);
  assert.equal(uv.env.DO_NOT_TRACK, '1');
  const npm = cagrilar.find((c) => c.args[0] === npmYolu);
  assert.equal(npm.dosya, process.execPath);
  assert.deepEqual(npm.args, [npmYolu, 'cache', 'clean', '--force']);
  assert.equal(npm.env.DO_NOT_TRACK, '1');
});

test('temizlikUygula: ev, kok ve tmp kökleri korunan listedir; elle kurulmuş plan bile bunları silmez', (t) => {
  const d = duzenekKur(t);
  const plan = { ogeler: [{ tur: 'dizin', yol: d.ev, bayt: 0 }, { tur: 'dizin', yol: d.kok, bayt: 0 }, { tur: 'dizin', yol: d.gecici, bayt: 4 }] };
  const sonuc = temizlikUygula(plan, { ev: d.ev, kok: d.kok, tmp: d.tmp });
  assert.deepEqual(sonuc.silinen.map((s) => s.yol), [d.gecici]);
  assert.deepEqual(sonuc.basarisiz.map((b) => b.yol).sort(), [d.ev, d.kok].sort());
  assert.ok(fs.existsSync(d.ev) && fs.existsSync(d.kok));
});

test('temizle --uygula (CLI): özet satırı basar, ogeleri siler ve manifeste yazar', (t) => {
  const d = duzenekKur(t);
  evAtigiKur(d.ev);
  kokAtigiKur(d.kok);
  const k = cliKos(['temizle', '--uygula', '--kok', d.kok, '--gecici', d.gecici, '--maskesiz'], d);
  assert.equal(k.status, 0, k.stderr);
  assert.match(k.stdout, /temizlenen atık: 6 öge, \d+ bayt/);
  assert.ok(!fs.existsSync(path.join(d.ev, '.zcode', 'AGENTS.md.fastsh.bak')));
  assert.ok(!fs.existsSync(d.gecici));
  assert.ok(fs.existsSync(path.join(d.ev, '.zcode', 'AGENTS.md')));
  const manifest = JSON.parse(fs.readFileSync(path.join(d.kok, 'kurulum.json'), 'utf8'));
  assert.equal(manifest.temizlenenler.length, 6);
});

test('temizle --uygula (CLI): geçersiz manifest ile hiçbir şey silmez ve çıkış 1 verir', (t) => {
  const d = duzenekKur(t);
  evAtigiKur(d.ev);
  dosyaYaz(path.join(d.kok, 'kurulum.json'), '{ bozuk');
  const once = dizinOzeti(d.cevre);
  const k = cliKos(['temizle', '--uygula', '--kok', d.kok, '--gecici', d.gecici, '--maskesiz'], d);
  assert.equal(k.status, 1);
  assert.match(k.stderr, /kurulum\.json/);
  assert.deepEqual(dizinOzeti(d.cevre), once);
});

test('kaldirmaPlani: manifestten platform sıralı 22 adım üretir; araç kaldırma komutları yönteme göre; kapanış sabittir', (t) => {
  const d = duzenekKur(t);
  kokAtigiKur(d.kok);
  manifestYaz(d.kok);
  const p = kaldirmaPlani({ kok: d.kok, ev: d.ev });
  const adimlar = p.adimlar;
  assert.equal(adimlar.length, 22);
  const konum = (pl) => (pl === null ? 3 : PLATFORM_SIRASI.indexOf(pl));
  for (let i = 1; i < adimlar.length; i++) {
    assert.ok(konum(adimlar[i - 1].platform) <= konum(adimlar[i].platform), 'platform sıralaması bozuk: ' + i);
  }
  assert.deepEqual(adimlar.slice(0, 3).map((a) => [a.platform, a.tur, a.hedef]), [
    ['zcode', 'mcp', 'mcp.servers.context7'],
    ['zcode', 'mcp', 'mcp.servers.serena'],
    ['zcode', 'mcp', 'mcp.servers.fastsh']
  ]);
  assert.ok(adimlar[0].aciklama.includes('config.json'));
  assert.deepEqual(adimlar.slice(3, 5).map((a) => [a.tur, a.hedef]), [['kanca', 'SessionStart:talimat'], ['kanca', 'PreToolUse:serena-remind']]);
  assert.ok(adimlar[3].aciklama.includes('config.json'));
  assert.ok(adimlar[3].aciklama.includes('dokunmayın'));
  assert.equal(adimlar[5].tur, 'kural');
  assert.equal(adimlar[5].hedef, '.zcode/AGENTS.md');
  assert.ok(adimlar[5].aciklama.includes('yedekten geri yükleyin'));
  assert.ok(adimlar[5].aciklama.includes('zcode__AGENTS.md'));
  assert.equal(adimlar[6].tur, 'path');
  assert.equal(adimlar[6].hedef, 'C:\\uv\\shims');
  assert.equal(adimlar[6].platform, 'zcode');
  assert.deepEqual(adimlar.slice(7, 9).map((a) => [a.platform, a.tur, a.hedef]), [
    ['antigravity', 'mcp', 'mcpServers.context7'],
    ['antigravity', 'mcp', 'mcpServers.serena']
  ]);
  assert.ok(adimlar[7].aciklama.includes('mcp_config.json'));
  assert.equal(adimlar[9].hedef, 'agents-tr-kapanis:stop');
  assert.ok(adimlar[9].aciklama.includes('hooks.json'));
  assert.equal(adimlar[10].tur, 'kural');
  assert.match(adimlar[10].aciklama, /silin|çıkar/);
  assert.deepEqual(adimlar.slice(11, 13).map((a) => [a.platform, a.tur, a.hedef]), [
    ['opencode', 'mcp', 'mcp.servers.context7'],
    ['opencode', 'mcp', 'mcp.servers.serena']
  ]);
  assert.equal(adimlar[13].tur, 'kural');
  const aracAdimlari = adimlar.filter((a) => a.tur === 'arac');
  assert.deepEqual(aracAdimlari.map((a) => a.hedef), ['context-mode', 'serena', 'docling-mcp', 'ripwire', 'gizemli']);
  const aciklamalar = Object.fromEntries(aracAdimlari.map((a) => [a.hedef, a.aciklama]));
  assert.equal(aciklamalar['context-mode'], 'npm uninstall -g context-mode');
  assert.equal(aciklamalar['serena'], 'uv tool uninstall serena');
  assert.equal(aciklamalar['docling-mcp'], 'pipx uninstall docling-mcp');
  assert.equal(aciklamalar['ripwire'], path.join(d.ev, '.agents', 'skills', 'ripwire') + ' dizinini silin');
  assert.match(aciklamalar['gizemli'], /elle kaldır/);
  assert.deepEqual([adimlar[19].platform, adimlar[19].tur, adimlar[19].hedef], [null, 'path', 'C:\\araclar\\bin']);
  const ks = adimlar[20];
  assert.equal(ks.tur, 'kisayol');
  assert.equal(ks.platform, null);
  assert.ok(ks.hedef.includes('Test Chrome.lnk'));
  assert.deepEqual(adimlar[21], { platform: null, tur: 'kapanis', hedef: d.kok, aciklama: d.kok + ' dizinini sil — önce incele; ajanları yeniden başlat' });
  assert.ok(p.notlar.some((n) => /hiçbir dosya yazılmaz|silinmez/.test(n)));
  assert.ok(p.notlar.some((n) => /fastsh/.test(n)));
});

test('kaldir --plan (CLI): listeler, hiç yazmaz/silmez, ev yolunu %USERPROFILE% ile maskeler', (t) => {
  const d = duzenekKur(t);
  evAtigiKur(d.ev);
  kokAtigiKur(d.kok);
  manifestYaz(d.kok);
  const once = dizinOzeti(d.cevre);
  const k = cliKos(['kaldir', '--kok', d.kok], d);
  assert.equal(k.status, 0, k.stderr);
  assert.match(k.stdout, /kaldir planı/);
  assert.ok(k.stdout.includes('%USERPROFILE%'));
  assert.ok(!k.stdout.includes(d.ev));
  assert.deepEqual(dizinOzeti(d.cevre), once);
});

test('kaldir --uygula (CLI): çıkış 2 verir ve hiçbir dosyaya dokunmaz', (t) => {
  const d = duzenekKur(t);
  evAtigiKur(d.ev);
  kokAtigiKur(d.kok);
  manifestYaz(d.kok);
  const once = dizinOzeti(d.cevre);
  const k = cliKos(['kaldir', '--uygula', '--kok', d.kok], d);
  assert.equal(k.status, 2);
  assert.match(k.stderr, /yalnız/);
  assert.deepEqual(dizinOzeti(d.cevre), once);
});

test('kaldir (CLI): manifest yoksa çıkış 1 ve KURULUM.md §9 yönlendirmesi', (t) => {
  const d = duzenekKur(t);
  const k = cliKos(['kaldir', '--kok', d.kok], d);
  assert.equal(k.status, 1);
  assert.match(k.stderr, /KURULUM\.md §9/);
  assert.match(k.stderr, /manifest/i);
  assert.ok(!k.stderr.includes(os.homedir()), 'hata iletisi kullanıcı ev yolunu maskelemeli');
});

test('kaldir --plan --json --maskesiz (CLI): adımları JSON taşır ve kapanış son adımdır', (t) => {
  const d = duzenekKur(t);
  manifestYaz(d.kok);
  const k = cliKos(['kaldir', '--kok', d.kok, '--json', '--maskesiz'], d);
  assert.equal(k.status, 0, k.stderr);
  const cikti = JSON.parse(k.stdout);
  assert.ok(Array.isArray(cikti.adimlar) && cikti.adimlar.length === 22);
  assert.equal(cikti.adimlar[0].hedef, 'mcp.servers.context7');
  assert.equal(cikti.adimlar[cikti.adimlar.length - 1].tur, 'kapanis');
  assert.ok(Array.isArray(cikti.notlar) && cikti.notlar.length >= 2);
});

test('temizle --plan --json (CLI): ev yolları %USERPROFILE% ile maskeli', (t) => {
  const d = duzenekKur(t);
  evAtigiKur(d.ev);
  const k = cliKos(['temizle', '--plan', '--kok', d.kok, '--json'], d);
  assert.equal(k.status, 0, k.stderr);
  const cikti = JSON.parse(k.stdout);
  assert.ok(k.stdout.includes('%USERPROFILE%'));
  assert.ok(!k.stdout.includes(d.ev));
  assert.ok(cikti.ogeler.some((o) => o.yol.startsWith('%USERPROFILE%')));
});

test('bilinmeyen komut (CLI): çıkış 2 ve Türkçe ileti', (t) => {
  const d = duzenekKur(t);
  const k = cliKos(['bilmemne', '--kok', d.kok], d);
  assert.equal(k.status, 2);
  assert.match(k.stderr, /bilinmeyen komut/);
});
