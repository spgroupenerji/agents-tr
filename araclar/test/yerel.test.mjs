import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { SUPERPOWERS_BECERILERI, aracKomutu, hazirlikOlc, kisalt, yerelAraclar } from '../yerel/yerel-cekirdek.mjs';
import { ARACLAR, talimatMetni } from '../yerel/yerel-araclar.mjs';
import * as modul from '../yerel/araclar.mjs';

const KOK = fileURLToPath(new URL('../..', import.meta.url));

function geciciDizin(t) {
  const dizin = fs.mkdtempSync(path.join(os.tmpdir(), 'yerel-test-'));
  t.after(() => fs.rmSync(dizin, { recursive: true, force: true }));
  return dizin;
}

// Sahte çalıştırıcı: verilen yanıtları sırayla döndürür, çağrılan komutları kaydeder.
function sahte(yanitlar = [{}], { yol = '/sahte', yok = [] } = {}) {
  const komutlar = [];
  let sira = 0;
  return {
    komutlar,
    bul: (ad) => (yok.includes(ad) ? null : { ad, komut: yol + '/' + ad, on: [], yol: yol + '/' + ad }),
    calistir: async (komut, argumanlar) => {
      komutlar.push([komut, ...argumanlar]);
      const yanit = yanitlar[Math.min(sira, yanitlar.length - 1)];
      sira++;
      if (yanit.hata) throw yanit.hata;
      return { kod: yanit.kod || 0, cikti: yanit.cikti || '' };
    }
  };
}

// Süreç stdin'e verilen girdiyle çalıştırılır; çıkış kodu ve stdout döner.
function surecCalistir(betik, argumanlar, girdi = '') {
  return new Promise((cozum, reddet) => {
    const cocuk = spawn(process.execPath, [betik, ...argumanlar], { stdio: ['pipe', 'pipe', 'pipe'] });
    let cikti = '';
    cocuk.stdout.setEncoding('utf8');
    cocuk.stdout.on('data', (p) => (cikti += p));
    cocuk.on('error', reddet);
    cocuk.on('exit', (kod) => cozum({ kod, cikti }));
    cocuk.stdin.end(girdi);
  });
}

test('aracKomutu: .mjs dosyası Node ile, npm .cmd kısayolu işaret ettiği JS ile çalıştırılır', (t) => {
  const dizin = geciciDizin(t);
  const mjs = path.join(dizin, 'arac.mjs');
  fs.writeFileSync(mjs, 'console.log(1);');
  const sarmalayici = aracKomutu('trail', { env: { TRAIL_BIN: mjs }, platform: 'win32' });
  assert.equal(sarmalayici.komut, process.execPath);
  assert.deepEqual(sarmalayici.on, [mjs]);
  const shim = path.join(dizin, 'arac.cmd');
  fs.writeFileSync(shim, '@ECHO off\r\n"%_prog%"  "%dp0%\\node_modules\\arac\\build\\cli.js" %*\r\n');
  const kisa = aracKomutu('trail', { env: { TRAIL_BIN: shim }, platform: 'win32' });
  assert.equal(kisa.komut, process.execPath);
  assert.ok(kisa.on[0].endsWith(path.join('node_modules', 'arac', 'build', 'cli.js')));
  assert.equal(aracKomutu('ripwire', { env: {}, platform: 'linux', varMi: () => false }), null);
});

test('kisalt: sınırın altındaki çıktı aynen kalır, üstündeki ortadan kısaltılır', () => {
  assert.equal(kisalt('kısa'), 'kısa');
  const uzun = 'a'.repeat(30000);
  const sonuc = kisalt(uzun);
  assert.ok(sonuc.length < uzun.length);
  assert.match(sonuc, /kısaltıldı: 30000 karakter/);
  assert.ok(sonuc.startsWith('a'));
});

test('ripwire kod_ara: dizin ilk argüman, görev --for ile geçirilir, çıktı döner', async () => {
  const s = sahte([{ cikti: 'dosya.js:1' }]);
  const araclar = yerelAraclar(s);
  const sonuc = await araclar.ripwire({ eylem: 'kod_ara', gorev: 'oturum açma', dizin: os.tmpdir() });
  assert.deepEqual(s.komutlar, [['/sahte/ripwire', os.tmpdir(), '--for=oturum açma']]);
  assert.equal(sonuc.kod, 0);
  assert.equal(sonuc.cikti, 'dosya.js:1');
});

test('ripwire etki ve test_sec: sembol ve dosya listesi doğrulanır', async () => {
  const s = sahte([{ cikti: 'etki' }, { cikti: 'testler' }]);
  const araclar = yerelAraclar(s);
  await araclar.ripwire({ eylem: 'etki', sembol: 'Sinif.metot', dizin: os.tmpdir() });
  await araclar.ripwire({ eylem: 'test_sec', dosyalar: ['a.js', 'b/c.ts'], dizin: os.tmpdir() });
  assert.deepEqual(s.komutlar[0], ['/sahte/ripwire', os.tmpdir(), '--impact=Sinif.metot']);
  assert.deepEqual(s.komutlar[1], ['/sahte/ripwire', os.tmpdir(), '--affected=a.js,b/c.ts']);
  await assert.rejects(araclar.ripwire({ eylem: 'etki', sembol: '-x', dizin: os.tmpdir() }), /sembol.*geçersiz/);
  await assert.rejects(araclar.ripwire({ eylem: 'test_sec', dosyalar: [], dizin: os.tmpdir() }), /en az bir dosya/);
});

test('ripwire kapi: çıkış kodu 4 bulgu demektir, hata değil; dosyalar verilirse --test-gate=liste', async () => {
  const s = sahte([{ kod: 4, cikti: 'kapsanmayan etki' }]);
  const araclar = yerelAraclar(s);
  const sonuc = await araclar.ripwire({ eylem: 'kapi', dizin: os.tmpdir() });
  assert.equal(sonuc.kod, 4);
  assert.match(sonuc.cikti, /kapsanmayan etki/);
  const s2 = sahte([{ cikti: 'ok' }]);
  await yerelAraclar(s2).ripwire({ eylem: 'kapi', dosyalar: ['a.js'], dizin: os.tmpdir() });
  assert.deepEqual(s2.komutlar[0], ['/sahte/ripwire', os.tmpdir(), '--test-gate=a.js']);
});

test('trail: harita grafik yoksa bir kez inşa eder, cagri/kontrol/not doğru argümanlarla çalışır', async () => {
  const s = sahte([{ kod: 1, cikti: 'code map not built; run trail build' }, { cikti: 'insa' }, { cikti: '{"dirs":[]}' }]);
  const araclar = yerelAraclar(s);
  const harita = await araclar.trail({ eylem: 'harita', dizin: os.tmpdir() });
  assert.equal(harita.cikti, '{"dirs":[]}');
  assert.deepEqual(s.komutlar.map((k) => k.slice(1)), [['map', '--json', os.tmpdir()], ['build', os.tmpdir()], ['map', '--json', os.tmpdir()]]);
  const s2 = sahte([{ cikti: '[]' }]);
  await yerelAraclar(s2).trail({ eylem: 'cagri', sembol: 'Foo', yon: 'out', derinlik: 2, dizin: os.tmpdir() });
  assert.deepEqual(s2.komutlar[0], ['/sahte/trail', 'callers', 'Foo', '--json', '--direction', 'out', '--depth', '2', os.tmpdir()]);
  const s3 = sahte([{ cikti: '[]' }]);
  await yerelAraclar(s3).trail({ eylem: 'kontrol', dizin: os.tmpdir() });
  assert.deepEqual(s3.komutlar[0], ['/sahte/trail', 'check', '--json', os.tmpdir()]);
  const s4 = sahte([{ cikti: 'yazildi' }]);
  await yerelAraclar(s4).trail({ eylem: 'not', baslik: 'Karar', metin: 'Gövde', kisisel: true, dizin: os.tmpdir() });
  assert.deepEqual(s4.komutlar[0], ['/sahte/trail', 'note', '--title', 'Karar', '-m', 'Gövde', '--personal', os.tmpdir()]);
});

test('trail: eylem verilmezse baslik/metin not, sembol cagri olarak çıkarılır', async () => {
  const s = sahte([{ cikti: 'yazildi' }, { cikti: '[]' }]);
  const araclar = yerelAraclar(s);
  await araclar.trail({ baslik: 'Karar', metin: 'Gövde', dizin: os.tmpdir() });
  await araclar.trail({ sembol: 'Foo', dizin: os.tmpdir() });
  assert.deepEqual(s.komutlar[0].slice(1), ['note', '--title', 'Karar', '-m', 'Gövde', os.tmpdir()]);
  assert.deepEqual(s.komutlar[1].slice(1), ['callers', 'Foo', '--json', '--direction', 'in', '--depth', '1', os.tmpdir()]);
  await assert.rejects(araclar.trail({ dizin: os.tmpdir() }), /verilirse not.*sembol/);
  const trailSemasi = ARACLAR.find((a) => a.name === 'trail').inputSchema;
  assert.equal(trailSemasi.required, undefined);
});

test('yerelAraclar: araç yoksa açıklayıcı hata, geçersiz eylem ve dizin reddedilir', async () => {
  const yok = yerelAraclar({ bul: () => null, calistir: async () => ({ kod: 0, cikti: '' }) });
  await assert.rejects(yok.ripwire({ eylem: 'kod_ara', gorev: 'x', dizin: os.tmpdir() }), /ripwire bulunamadı/);
  const s = sahte();
  const araclar = yerelAraclar(s);
  await assert.rejects(araclar.ripwire({ eylem: 'yok', dizin: os.tmpdir() }), /eylemi geçersiz/);
  await assert.rejects(araclar.trail({ eylem: 'not', baslik: 'a', metin: 'b', dizin: 'gorel' }), /mutlak yol/);
  await assert.rejects(araclar.trail({ eylem: 'not', baslik: 'a', metin: 'b', dizin: path.join(os.tmpdir(), 'yok-boyle-dizin') }), /dizin olmalı/);
});

test('durum: araçların varlığını, yolunu ve ilk sürüm satırını bildirir', async (t) => {
  const s = sahte([{ cikti: 'ripwire 0.7.0 (Release)\nayrıntı' }, { cikti: '0.30.5' }]);
  const sonuc = await yerelAraclar(s).durum();
  assert.equal(sonuc.ripwire.bulundu, true);
  assert.equal(sonuc.ripwire.surum, 'ripwire 0.7.0 (Release)');
  assert.equal(sonuc.trail.surum, '0.30.5');
  const yok = await yerelAraclar({ bul: () => null }).durum();
  assert.equal(yok.ripwire.bulundu, false);
  assert.ok(sonuc.hazirlik);
  assert.ok(Array.isArray(sonuc.hazirlik.kanit));
  assert.ok(sonuc.hazirlik.canliDogrulanmadi.includes('serena-mcp'));
  const istenen = geciciDizin(t);
  const hedefli = await yerelAraclar(s).durum({ dizin: istenen });
  assert.equal(hedefli.calismaDizini, istenen);
  assert.equal(hedefli.hazirlik.dizin, istenen);
});

test('hazirlikOlc: varlık kanıtını ve canlı doğrulanmayanları ayırır', (t) => {
  const dizin = geciciDizin(t);
  const home = path.join(dizin, 'home');
  for (const ad of SUPERPOWERS_BECERILERI) {
    fs.mkdirSync(path.join(home, '.agents', 'skills', ad), { recursive: true });
    fs.writeFileSync(path.join(home, '.agents', 'skills', ad, 'SKILL.md'), '---\nname: ' + ad + '\n---\n');
  }
  fs.mkdirSync(path.join(dizin, '.trail'), { recursive: true });
  fs.mkdirSync(path.join(home, '.agents', 'agents-tr', 'proje-kur'), { recursive: true });
  fs.writeFileSync(path.join(home, '.agents', 'agents-tr', 'proje-kur.mjs'), '');
  fs.writeFileSync(path.join(home, '.agents', 'agents-tr', 'proje-kur', 'katalog.json'), '{}');
  const bul = (ad) => ({ ad, komut: '/sahte/' + ad, on: [], yol: '/sahte/' + ad });
  const dolu = hazirlikOlc({ home, dizin, bul, env: {}, platform: 'win32' });
  const durum = (ad) => dolu.kanit.find((k) => k.ad === ad).durum;
  assert.equal(durum('ripwire'), 'var');
  assert.equal(durum('trail'), 'var');
  assert.equal(durum('serena'), 'canli-dogrulanmadi');
  assert.equal(durum('superpowers'), 'var');
  assert.equal(durum('proje-kur'), 'var');
  assert.deepEqual(dolu.canliDogrulanmadi, ['serena-mcp', 'serena-lsp', 'trail-check', 'mcp-handshake']);
  const bos = hazirlikOlc({ home: path.join(dizin, 'bos'), dizin: path.join(dizin, 'bos'), bul: () => null, env: {}, platform: 'win32' });
  assert.ok(bos.kanit.every((k) => k.durum === 'yok'));
});

test('hazirlikOlc: proje-yok ve kismi dallarını ayırır', (t) => {
  const dizin = geciciDizin(t);
  const home = path.join(dizin, 'home');
  fs.mkdirSync(path.join(home, '.agents', 'skills', 'using-superpowers'), { recursive: true });
  fs.writeFileSync(path.join(home, '.agents', 'skills', 'using-superpowers', 'SKILL.md'), '---\nname: using-superpowers\n---\n');
  const bul = (ad) => ({ ad, komut: '/sahte/' + ad, on: [], yol: '/sahte/' + ad });
  const sonuc = hazirlikOlc({ home, dizin, bul, env: {}, platform: 'win32' });
  const durum = (ad) => sonuc.kanit.find((k) => k.ad === ad).durum;
  assert.equal(durum('trail'), 'proje-yok');
  assert.equal(durum('superpowers'), 'kismi');
  assert.equal(durum('proje-kur'), 'yok');
});

test('çıktı sınırı: tam verilmezse kısaltılır, tam:true ile tamamı döner', async () => {
  const uzun = 'x'.repeat(20000);
  const s = sahte([{ cikti: uzun }, { cikti: uzun }]);
  const araclar = yerelAraclar(s);
  const kisa = await araclar.ripwire({ eylem: 'kod_ara', gorev: 'x', dizin: os.tmpdir() });
  assert.ok(kisa.cikti.length < 14000);
  const tam = await araclar.ripwire({ eylem: 'kod_ara', gorev: 'x', dizin: os.tmpdir(), tam: true });
  assert.equal(tam.cikti, uzun);
});

test('code-mode modülü: aynı sekiz eylemi fonksiyon olarak sunar', () => {
  for (const ad of ['durum', 'kodAra', 'etki', 'testSec', 'kapi', 'oneri', 'harita', 'cagri', 'kontrol', 'notYaz']) {
    assert.equal(typeof modul[ad], 'function', 'modülde eksik: ' + ad);
  }
});

// MCP protokolü: süreç başlatılır, initialize ve tools/list el sıkışması yeni satır ayrımlı JSON ile doğrulanır; çağrılar sahte araçlarla yapılır.
test('MCP sunucusu: initialize, tools/list ve tools/call', async (t) => {
  const dizin = geciciDizin(t);
  const sahteRipwire = path.join(dizin, 'sahte-ripwire.mjs');
  fs.writeFileSync(sahteRipwire, 'console.log(JSON.stringify({ ok: true, args: process.argv.slice(2) }));\n');
  const kullanimYolu = path.join(dizin, 'kullanim.jsonl');
  const cocuk = spawn(process.execPath, [path.join(KOK, 'araclar', 'yerel', 'yerel-araclar.mjs')], {
    env: { ...process.env, RIPWIRE_BIN: sahteRipwire, TRAIL_BIN: path.join(dizin, 'yok.mjs'), YEREL_KULLANIM_YOLU: kullanimYolu, YEREL_PLATFORM: 'test' },
    stdio: ['pipe', 'pipe', 'pipe']
  });
  t.after(() => cocuk.kill());
  const satirlar = [];
  let tampon = '';
  cocuk.stdout.setEncoding('utf8');
  cocuk.stdout.on('data', (parca) => {
    tampon += parca;
    let i;
    while ((i = tampon.indexOf('\n')) >= 0) {
      satirlar.push(JSON.parse(tampon.slice(0, i)));
      tampon = tampon.slice(i + 1);
    }
  });
  const bekle = async (kosul, mesaj) => {
    for (let i = 0; i < 100; i++) {
      if (kosul()) return;
      await new Promise((r) => setTimeout(r, 20));
    }
    throw new Error('zaman aşımı: ' + mesaj);
  };
  const gonder = (mesaj) => cocuk.stdin.write(JSON.stringify(mesaj) + '\n');
  gonder({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'test', version: '0' } } });
  await bekle(() => satirlar.length >= 1, 'initialize yanıtı');
  assert.equal(satirlar[0].id, 1);
  assert.match(satirlar[0].result.instructions, /ripwire/);
  assert.match(satirlar[0].result.instructions, /araclar\.mjs/);
  assert.doesNotMatch(satirlar[0].result.instructions, /ToolSearch/);
  gonder({ jsonrpc: '2.0', method: 'notifications/initialized' });
  gonder({ jsonrpc: '2.0', id: 2, method: 'tools/list' });
  await bekle(() => satirlar.some((s) => s.id === 2), 'tools/list yanıtı');
  const liste = satirlar.find((s) => s.id === 2).result.tools.map((a) => a.name);
  assert.deepEqual(liste, ['yerel_durum', 'ripwire', 'trail']);
  gonder({ jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'ripwire', arguments: { eylem: 'kod_ara', gorev: 'x', dizin: dizin } } });
  await bekle(() => satirlar.some((s) => s.id === 3), 'tools/call yanıtı');
  const cagri = satirlar.find((s) => s.id === 3).result;
  assert.equal(cagri.isError, undefined);
  assert.match(cagri.content[0].text, /"ok":true/);
  gonder({ jsonrpc: '2.0', id: 4, method: 'tools/call', params: { name: 'trail', arguments: { eylem: 'harita', dizin: dizin } } });
  await bekle(() => satirlar.some((s) => s.id === 4), 'hata yanıtı');
  const hata = satirlar.find((s) => s.id === 4).result;
  assert.equal(hata.isError, true);
  assert.match(hata.content[0].text, /trail bulunamadı/);
  const kayitlar = fs.readFileSync(kullanimYolu, 'utf8').trim().split('\n').map((s) => JSON.parse(s));
  assert.equal(kayitlar.length, 2);
  assert.equal(kayitlar.find((k) => k.arac === 'ripwire').platform, 'test');
  assert.equal(kayitlar.find((k) => k.arac === 'ripwire').hata, false);
  assert.equal(kayitlar.find((k) => k.arac === 'trail').hata, true);
});

test('--kendini-dene: protokol el sıkışması olmadan araç listesini ve ikili durumunu yazar', async () => {
  const sonuc = await new Promise((cozum, reddet) => {
    const cocuk = spawn(process.execPath, [path.join(KOK, 'araclar', 'yerel', 'yerel-araclar.mjs'), '--kendini-dene'], { env: { ...process.env, RIPWIRE_BIN: '', TRAIL_BIN: '' } });
    let cikti = '';
    cocuk.stdout.setEncoding('utf8');
    cocuk.stdout.on('data', (p) => (cikti += p));
    cocuk.on('exit', (kod) => (kod === 0 ? cozum(cikti) : reddet(new Error('çıkış kodu: ' + kod + ' ' + cikti))));
  });
  const veri = JSON.parse(sonuc);
  assert.deepEqual(veri.araclar, ['yerel_durum', 'ripwire', 'trail']);
  assert.equal(typeof veri.ripwire, 'boolean');
  assert.ok(veri.hazirlik);
  assert.ok(Array.isArray(veri.hazirlik.kanit));
  assert.ok(veri.hazirlik.canliDogrulanmadi.includes('serena-mcp'));
});

test('talimatMetni: karar anlarını ve code-mode modül yolunu taşır; ZCode satırı yalnız kancada verilir', () => {
  const metin = talimatMetni();
  for (const an of ['kod_ara', 'etki', 'kapi', 'kontrol', 'not', 'harita', 'cagri']) assert.ok(metin.includes(an), 'eksik karar anı: ' + an);
  assert.ok(metin.includes(new URL('../yerel/araclar.mjs', import.meta.url).href), 'modül yolu yok');
  assert.match(metin, /Read ile oku/);
  assert.match(metin, /serena/);
  assert.match(metin, /`find_symbol`/);
  assert.match(metin, /`find_referencing_symbols`/);
  assert.match(metin, /yerel_durum/);
  assert.match(metin, /canli-dogrulanmadi/);
  assert.match(metin, /4\.8/);
  assert.doesNotMatch(metin, /kategori/);
  assert.match(metin, /100 model isteği/);
  assert.doesNotMatch(metin, /ToolSearch/);
  assert.match(talimatMetni({ kanca: true }), /`select:mcp__yerel-araclar__ripwire,mcp__yerel-araclar__trail,mcp__yerel-araclar__yerel_durum`/);
  assert.match(talimatMetni({ kanca: true }), /`select:mcp__serena__find_symbol,mcp__serena__get_symbols_overview,mcp__serena__find_referencing_symbols,mcp__serena__rename_symbol`/);
  assert.match(talimatMetni({ kanca: true }), /`serena_repl` yoktur/);
});

test('--talimat: SessionStart olayına additionalContext ile tek anahtarlı kancası çıktısı verir', async () => {
  const sonuc = await surecCalistir(path.join(KOK, 'araclar', 'yerel', 'yerel-araclar.mjs'), ['--talimat'], JSON.stringify({ hook_event_name: 'SessionStart', source: 'startup' }));
  assert.equal(sonuc.kod, 0, sonuc.cikti);
  const veri = JSON.parse(sonuc.cikti);
  assert.deepEqual(Object.keys(veri), ['hookSpecificOutput']);
  assert.equal(veri.hookSpecificOutput.hookEventName, 'SessionStart');
  assert.match(veri.hookSpecificOutput.additionalContext, /ToolSearch/);
  assert.match(veri.hookSpecificOutput.additionalContext, /`ripwire` \(kapi\)/);
});

test('--talimat: bozuk ya da boş girdi kancayı düşürmez, varsayılan olay kullanılır', async () => {
  const betik = path.join(KOK, 'araclar', 'yerel', 'yerel-araclar.mjs');
  for (const girdi of ['{bozuk', '']) {
    const sonuc = await surecCalistir(betik, ['--talimat'], girdi);
    assert.equal(sonuc.kod, 0, sonuc.cikti);
    assert.equal(JSON.parse(sonuc.cikti).hookSpecificOutput.hookEventName, 'SessionStart');
  }
});
