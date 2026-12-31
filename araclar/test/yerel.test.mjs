import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { SUPERPOWERS_BECERILERI, aracKomutu, hazirlikOlc, kisalt, ogrenmeleriOku, varsayilanCalistir, yerelAraclar } from '../yerel/yerel-cekirdek.mjs';
import { ARACLAR, duzenKapisi, kancaCiktisi, talimatMetni, talimatYinelemeHatasi } from '../yerel/yerel-araclar.mjs';
import { komutYoluBul } from '../tarayici/komut.mjs';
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

// Süreç stdin'e verilen girdiyle çalıştırılır; çıkış kodu, stdout ve stderr döner. `ortam` verilmezse sürecin ortamı kullanılır.
function surecCalistir(betik, argumanlar, girdi = '', ortam = process.env) {
  return new Promise((cozum, reddet) => {
    const cocuk = spawn(process.execPath, [betik, ...argumanlar], { stdio: ['pipe', 'pipe', 'pipe'], env: ortam });
    let cikti = '';
    let hataCiktisi = '';
    cocuk.stdout.setEncoding('utf8');
    cocuk.stderr.setEncoding('utf8');
    cocuk.stdout.on('data', (p) => (cikti += p));
    cocuk.stderr.on('data', (p) => (hataCiktisi += p));
    cocuk.on('error', reddet);
    cocuk.on('exit', (kod) => cozum({ kod, cikti, hataCiktisi }));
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

test('ripwire kapi: çıkış kodu 4 bulgu demektir, hata değil; dosyalar verilirse --test-gate=liste', async (t) => {
  const d = geciciDizin(t);
  fs.mkdirSync(path.join(d, '.git'));
  const s = sahte([{ kod: 4, cikti: 'kapsanmayan etki' }]);
  const araclar = yerelAraclar(s);
  const sonuc = await araclar.ripwire({ eylem: 'kapi', dizin: d });
  assert.equal(sonuc.kod, 4);
  assert.match(sonuc.cikti, /kapsanmayan etki/);
  const s2 = sahte([{ cikti: 'ok' }]);
  await yerelAraclar(s2).ripwire({ eylem: 'kapi', dosyalar: ['a.js'], dizin: d });
  assert.deepEqual(s2.komutlar[0], ['/sahte/ripwire', d, '--test-gate=a.js']);
  const s3 = sahte([{ cikti: 'çağrılmamalı' }]);
  const belge = await yerelAraclar(s3).ripwire({ eylem: 'kapi', dosyalar: ['README.md', 'docs/x.md'], dizin: d });
  assert.equal(belge.kod, 0);
  assert.equal(belge.durum, 'uygulanamaz');
  assert.match(belge.cikti, /uygulanamaz.*belge/);
  assert.equal(s3.komutlar.length, 0, 'yalnız belge değişikliğinde ripwire çağrılmamalı');
  await assert.rejects(
    yerelAraclar(sahte()).ripwire({ eylem: 'test_sec', dosyalar: Array.from({ length: 21 }, (_, i) => 'a' + i + '.js'), dizin: d }),
    /dosyasız `kapi`/
  );
});

test('ripwire duzen_kontrol/kalite_kapi/silme_kontrol: yetenek denetimi bir kez, argümanlar doğru', async (t) => {
  const sema = ARACLAR.find((a) => a.name === 'ripwire').inputSchema;
  assert.deepEqual(sema.properties.eylem.enum, ['kod_ara', 'etki', 'test_sec', 'kapi', 'duzen_kontrol', 'kalite_kapi', 'silme_kontrol', 'oneri']);
  assert.equal(typeof sema.properties.taban, 'object');
  const s = sahte([
    { cikti: '--for --impact --affected --test-gate --edit-check --quality-delta --safe-delete' },
    { cikti: 'duzen' },
    { cikti: 'kalite' },
    { cikti: 'kalite-taban' },
    { cikti: 'kalite-aralik' },
    { cikti: 'silme' }
  ]);
  const araclar = yerelAraclar(s);
  const d = geciciDizin(t);
  fs.mkdirSync(path.join(d, '.git'));
  const duzen = await araclar.ripwire({ eylem: 'duzen_kontrol', sembol: 'Sinif.metot', dizin: d });
  assert.equal(duzen.eylem, 'duzen_kontrol');
  assert.equal(duzen.cikti, 'duzen');
  const kalite = await araclar.ripwire({ eylem: 'kalite_kapi', dizin: d });
  assert.equal(kalite.cikti, 'kalite');
  const kaliteTaban = await araclar.ripwire({ eylem: 'kalite_kapi', taban: 'origin/main', dizin: d });
  assert.equal(kaliteTaban.cikti, 'kalite-taban');
  const kaliteAralik = await araclar.ripwire({ eylem: 'kalite_kapi', taban: 'HEAD~2..HEAD', dizin: d });
  assert.equal(kaliteAralik.cikti, 'kalite-aralik');
  const silme = await araclar.ripwire({ eylem: 'silme_kontrol', sembol: 'Sinif.metot', dizin: d });
  assert.equal(silme.cikti, 'silme');
  assert.deepEqual(s.komutlar, [
    ['/sahte/ripwire', '--help'],
    ['/sahte/ripwire', d, '--edit-check=Sinif.metot'],
    ['/sahte/ripwire', d, '--quality-delta'],
    ['/sahte/ripwire', d, '--quality-delta=origin/main..'],
    ['/sahte/ripwire', d, '--quality-delta=HEAD~2..HEAD'],
    ['/sahte/ripwire', d, '--safe-delete=Sinif.metot']
  ]);
  await assert.rejects(araclar.ripwire({ eylem: 'duzen_kontrol', sembol: '-x', dizin: d }), /sembol.*geçersiz/);
  await assert.rejects(araclar.ripwire({ eylem: 'silme_kontrol', dizin: d }), /sembol.*geçersiz/);
  await assert.rejects(araclar.ripwire({ eylem: 'kalite_kapi', taban: '--x', dizin: d }), /taban.*geçersiz/);
});

test('ripwire yeni eylem: desteklemeyen sürümde net Türkçe hata, ikinci komut koşmaz', async (t) => {
  const d = geciciDizin(t);
  fs.mkdirSync(path.join(d, '.git'));
  const s = sahte([{ cikti: '--for --impact --affected --test-gate' }]);
  await assert.rejects(yerelAraclar(s).ripwire({ eylem: 'kalite_kapi', dizin: d }), /desteklemiyor.*destekleyen bir sürüme/);
  assert.equal(s.komutlar.length, 1);
  const s2 = sahte([{ kod: 1, cikti: 'yardım okunamadı' }]);
  await assert.rejects(yerelAraclar(s2).ripwire({ eylem: 'silme_kontrol', sembol: 'Foo', dizin: os.tmpdir() }), /yetenek denetimi başarısız/);
});

test('trail seması: eylem kontrol, not, oku ve grafik eylemlerini taşır', () => {
  const arac = ARACLAR.find((a) => a.name === 'trail');
  assert.deepEqual(arac.inputSchema.properties.eylem.enum, ['kontrol', 'not', 'oku', 'harita', 'ara', 'hepsi', 'sembol', 'cagri']);
  for (const alan of ['sorgu', 'sembol', 'dosya', 'yol', 'yon', 'derinlik', 'limit', 'sabit']) {
    assert.equal(typeof arac.inputSchema.properties[alan], 'object', 'eksik alan: ' + alan);
  }
  assert.match(arac.description, /harita/);
  assert.match(arac.description, /oku/);
  assert.match(arac.description, /kontrol/);
  assert.match(arac.description, /not/);
});

test('ogrenmeleriOku ve trail oku: replaces zinciri, kapsam, Türkçe sorgu ve bayt sınırı', async (t) => {
  const ev = geciciDizin(t);
  const repo = path.join(ev, 'repo');
  const repoOgr = path.join(repo, '.trail', 'learnings');
  const kisiselOgr = path.join(ev, '.trail', 'learnings');
  fs.mkdirSync(repoOgr, { recursive: true });
  fs.mkdirSync(kisiselOgr, { recursive: true });
  fs.writeFileSync(path.join(repoOgr, '2026-12-20-eski.md'), '---\nid: l-eski\ntitle: "Eski karar"\nstatus: active\n---\nDecided: eski karar metni\n');
  fs.writeFileSync(path.join(repoOgr, '2026-12-19-kalici.md'), '---\nid: l-kalici\ntitle: "KALICI: Her zaman uygulanan kural"\nstatus: active\n---\nDecided: zorunlu tercih\n');
  fs.writeFileSync(path.join(repoOgr, '2026-12-21-orta.md'), '---\nid: l-orta\ntitle: "Orta karar"\nstatus: active\nreplaces: l-eski\n---\nDecided: orta karar metni\n');
  fs.writeFileSync(path.join(repoOgr, '2026-12-22-yeni.md'), '---\nid: l-yeni\ntitle: "Yayın sonrası push"\nstatus: active\nreplaces: 2026-12-21-orta.md\n---\nDecided: agents-tr release sonrası push her zaman yapılır\n');
  fs.writeFileSync(path.join(repoOgr, '2026-12-23-arsiv.md'), '---\nid: l-arsiv\ntitle: "Arşiv"\nstatus: superseded\n---\nDecided: görünmemeli\n');
  fs.writeFileSync(path.join(kisiselOgr, '2026-12-24-kisisel.md'), '---\nid: l-kis\ntitle: "Kişisel tercih"\nstatus: active\n---\nDecided: kısa Türkçe yanıt ' + 'x'.repeat(2400) + '\n');
  fs.writeFileSync(path.join(repoOgr, 'bozuk.md'), 'frontmatter yok düz metin');
  fs.writeFileSync(path.join(repoOgr, '2026-12-18-standing.md'), '---\nid: l-standing\ntitle: "Standing kural"\nstatus: active\nkind: guardrail\nstanding: true\ntouches:\n  - araclar/ornek.mjs\n  - README.md\n---\nDecided: yerel standing kural\n');
  fs.writeFileSync(path.join(repoOgr, '2026-12-17-a.md'), '---\nid: l-a\ntitle: "Zincir A"\nstatus: active\nreplaces: l-b\n---\nDecided: a\n');
  fs.writeFileSync(path.join(repoOgr, '2026-12-16-b.md'), '---\nid: l-b\ntitle: "Zincir B"\nstatus: superseded\nreplaces: l-c\n---\nDecided: b\n');
  fs.writeFileSync(path.join(repoOgr, '2026-12-15-c.md'), '---\nid: l-c\ntitle: "Zincir C"\nstatus: active\n---\nDecided: c\n');

  const ozet = ogrenmeleriOku(repo, { home: ev, maksBayt: 2000 });
  assert.equal(ozet.toplam, 5);
  assert.ok(Buffer.byteLength(ozet.metin, 'utf8') <= 2000);
  assert.match(ozet.metin.split('\n')[0], /KALICI:/);
  assert.match(ozet.metin, /\[always-follow\] Standing kural/);
  assert.ok(ozet.metin.indexOf('Standing kural') < ozet.metin.indexOf('Yayın sonrası push'));
  assert.match(ozet.metin, /Zincir A/);
  assert.doesNotMatch(ozet.metin, /Zincir B|Zincir C|Eski karar|Orta karar|Arşiv/);

  const aranan = ogrenmeleriOku(repo, { home: ev, sorgu: 'yayin release' });
  assert.equal(aranan.toplam, 1);
  assert.match(aranan.metin, /release sonrası push/);
  const kaliciAranan = ogrenmeleriOku(repo, { home: ev, sorgu: 'kalici zorunlu' });
  assert.equal(kaliciAranan.toplam, 1);
  const dokunan = ogrenmeleriOku(repo, { home: ev, sorgu: 'araclar/ornek.mjs' });
  assert.equal(dokunan.toplam, 1);
  assert.match(dokunan.metin, /Standing kural/);

  const araclar = yerelAraclar({ home: ev, bul: sahte().bul, calistir: sahte().calistir });
  const sonuc = await araclar.trail({ eylem: 'oku', dizin: repo, sorgu: 'yayin release' });
  assert.equal(sonuc.kod, 0);
  assert.equal(sonuc.eylem, 'oku');
  assert.match(sonuc.cikti, /Yayın sonrası push/);
});

test('trail oku: tam: true tüm listeyi döndürür, kesilme notu yol gösterir, eşleşmeyen sorgu ayrı mesaj verir', async (t) => {
  const ev = geciciDizin(t);
  const repo = path.join(ev, 'repo');
  const ogr = path.join(repo, '.trail', 'learnings');
  fs.mkdirSync(ogr, { recursive: true });
  for (let i = 0; i < 30; i++) {
    fs.writeFileSync(path.join(ogr, '2026-12-31-k' + i + '.md'), '---\nid: l-k' + i + '\ntitle: "Kayıt ' + i + ' ' + 'a'.repeat(200) + '"\nstatus: active\n---\nDecided: govde\n');
  }
  const araclar = yerelAraclar({ home: ev, bul: sahte().bul, calistir: sahte().calistir });
  const varsayilan = await araclar.trail({ eylem: 'oku', dizin: repo });
  assert.ok(Buffer.byteLength(varsayilan.cikti, 'utf8') <= 6000);
  assert.match(varsayilan.cikti, /trail eylem="oku" sorgu="\.\.\." ya da tam: true ile oku/);
  const tam = await araclar.trail({ eylem: 'oku', dizin: repo, tam: true });
  assert.match(tam.cikti, /Kayıt 0 /);
  assert.match(tam.cikti, /Kayıt 29 /);
  assert.doesNotMatch(tam.cikti, /diğer;/);
  const yok = await araclar.trail({ eylem: 'oku', dizin: repo, sorgu: 'olmayan-kelime' });
  assert.match(yok.cikti, /Sorguya uyan öğrenme kaydı yok/);
  assert.doesNotMatch(yok.cikti, /Aktif öğrenme kaydı yok/);
});

test('trail grafik eylemleri: sıcak callTool önbelleklenir, hata/eksikte CLI yedeğine düşer', async (t) => {
  const dizin = geciciDizin(t);
  let yukleme = 0;
  const cagrilar = [];
  const sicakAraclar = yerelAraclar({
    bul: sahte().bul,
    calistir: sahte().calistir,
    trailModulYukle: async () => {
      yukleme++;
      return {
        callTool: async (kok, ad, arg) => {
          cagrilar.push([kok, ad, arg]);
          return { text: 'sicak:' + ad, isError: ad === 'trail_trace_calls' };
        }
      };
    }
  });
  assert.equal((await sicakAraclar.trail({ eylem: 'harita', dizin })).cikti, 'sicak:trail_repo_map');
  assert.equal((await sicakAraclar.trail({ eylem: 'ara', sorgu: 'kurulum', yol: 'araclar', limit: 3, tam: true, dizin })).cikti, 'sicak:trail_find_code');
  assert.equal((await sicakAraclar.trail({ eylem: 'hepsi', sorgu: 'TRAIL_EYLEMLERI', sabit: true, yol: 'araclar', dizin })).cikti, 'sicak:trail_find_all');
  assert.equal((await sicakAraclar.trail({ eylem: 'sembol', dosya: 'araclar/cli.mjs', dizin })).cikti, 'sicak:trail_file_api');
  const cagriSonuc = await sicakAraclar.trail({ eylem: 'cagri', sembol: 'projeKur', yon: 'out', derinlik: 2, dizin });
  assert.equal(cagriSonuc.kod, 1);
  assert.equal(yukleme, 1);
  assert.deepEqual(cagrilar[1], [dizin, 'trail_find_code', { query: 'kurulum', in: 'araclar', limit: 3, full: true }]);
  assert.deepEqual(cagrilar[4], [dizin, 'trail_trace_calls', { symbol: 'projeKur', direction: 'out', depth: 2 }]);

  const yedek = sahte([{ cikti: 'cli' }]);
  const yedekAraclar = yerelAraclar({
    bul: yedek.bul,
    calistir: yedek.calistir,
    trailModulYukle: async () => { throw new Error('iç yol taşındı'); }
  });
  await yedekAraclar.trail({ eylem: 'harita', dizin });
  await yedekAraclar.trail({ eylem: 'ara', sorgu: 'foo', yol: 'src', limit: 4, tam: true, dizin });
  await yedekAraclar.trail({ eylem: 'hepsi', sorgu: 'bar', sabit: true, yol: 'src', dizin });
  await yedekAraclar.trail({ eylem: 'sembol', dosya: 'a.mjs', dizin });
  await yedekAraclar.trail({ eylem: 'cagri', sembol: 'Baz', yon: 'out', derinlik: 2, yol: 'src', dizin });
  assert.deepEqual(yedek.komutlar, [
    ['/sahte/trail', 'map', dizin],
    ['/sahte/trail', 'ask', '--source', '--limit', '4', '--full', '--in', 'src', 'foo', dizin],
    ['/sahte/trail', 'grep', '--fixed', '--in', 'src', 'bar', dizin],
    ['/sahte/trail', 'skeleton', 'a.mjs', dizin],
    ['/sahte/trail', 'callers', '--direction', 'out', '--depth', '2', '--in', 'src', 'Baz', dizin]
  ]);
  await assert.rejects(yedekAraclar.trail({ eylem: 'ara', dizin }), /sorgu.*gerekli/);
  await assert.rejects(yedekAraclar.trail({ eylem: 'sembol', dosya: '../x.mjs', dizin }), /dosya.*geçersiz/);
});

test('kancaCiktisi ve --talimat: aktif öğrenmeleri ekler, Antigravity injectSteps şeması döner', async (t) => {
  const ev = geciciDizin(t);
  const koku = path.join(ev, 'repo');
  const ogr = path.join(koku, '.trail', 'learnings');
  fs.mkdirSync(ogr, { recursive: true });
  fs.writeFileSync(path.join(ogr, '2026-12-26-push.md'), '---\nid: l-push\ntitle: "Push kuralı"\nstatus: active\n---\nDecided: release sonrası push her zaman yapılır\n');
  fs.writeFileSync(path.join(ogr, '2026-12-01-kalici.md'), '---\nid: l-kalici\ntitle: "KALICI: Kalıcı tercih"\nstatus: active\n---\nDecided: her zaman uygulanır\n');
  const agCikti = kancaCiktisi({ hookEventName: 'SessionStart', workspacePaths: [koku], conversationId: 'ag-1' }, { home: ev, bul: sahteAracBul(['trail']) });
  assert.equal(agCikti.platform, 'antigravity');
  assert.match(agCikti.additionalContext, /## Aktif kararlar \(\.trail\/learnings\)/);
  assert.match(agCikti.additionalContext, /Push kuralı/);
  assert.ok(agCikti.additionalContext.indexOf('KALICI: Kalıcı tercih') < agCikti.additionalContext.indexOf('Push kuralı'));
  assert.equal(talimatYinelemeHatasi(agCikti.additionalContext), '');

  const betik = path.join(KOK, 'araclar', 'yerel', 'yerel-araclar.mjs');
  const ortam = { ...process.env, USERPROFILE: ev, HOME: ev };
  delete ortam.HOMEDRIVE;
  delete ortam.HOMEPATH;
  const agSurec = await surecCalistir(betik, ['--talimat'], JSON.stringify({ hookEventName: 'SessionStart', cwd: koku, workspacePaths: [koku], conversationId: 'ag-1' }), ortam);
  assert.equal(agSurec.kod, 0, agSurec.hataCiktisi);
  const agJson = JSON.parse(agSurec.cikti);
  assert.ok(Array.isArray(agJson.injectSteps) && agJson.injectSteps.length === 1);
  assert.match(agJson.injectSteps[0].systemMessage.systemMessage, /Push kuralı/);
  assert.equal(agJson.hookSpecificOutput, undefined);
});

test('kancaCiktisi: ZCode girdisi (hookEventName ile hook_event_name birlikte) ZCode zarfı döndürür', async (t) => {
  const ev = geciciDizin(t);
  const koku = path.join(ev, 'repo');
  fs.mkdirSync(koku, { recursive: true });
  // ZCode girdisi hookEventName'i yayılımla, hook_event_name'i takma adla ikisi birden taşır; yalnız hookEventName Antigravity sayılır.
  const zcGirdi = { hookEventName: 'SessionStart', hook_event_name: 'SessionStart', cwd: koku, session_id: 'zc-1', source: 'startup' };
  const kancaBaglami = { home: ev, bul: sahteAracBul(['trail']) };
  assert.equal(kancaCiktisi(zcGirdi, kancaBaglami).platform, 'zcode');
  assert.equal(kancaCiktisi({ hookEventName: 'SessionStart', cwd: koku }, kancaBaglami).platform, 'antigravity');

  const betik = path.join(KOK, 'araclar', 'yerel', 'yerel-araclar.mjs');
  const ortam = { ...process.env, USERPROFILE: ev, HOME: ev };
  delete ortam.HOMEDRIVE;
  delete ortam.HOMEPATH;
  const zcSurec = await surecCalistir(betik, ['--talimat'], JSON.stringify(zcGirdi), ortam);
  assert.equal(zcSurec.kod, 0, zcSurec.hataCiktisi);
  const zcJson = JSON.parse(zcSurec.cikti);
  assert.equal(zcJson.injectSteps, undefined);
  assert.equal(zcJson.hookSpecificOutput.hookEventName, 'SessionStart');
  assert.match(zcJson.hookSpecificOutput.additionalContext, /## Bu oturum için hazırlık/);
});

test('trail: kontrol ve not doğru argümanlarla çalışır, bilinmeyen eylem reddedilir', async () => {
  const s = sahte([{ cikti: '[]' }]);
  const araclar = yerelAraclar(s);
  const kontrol = await araclar.trail({ eylem: 'kontrol', dizin: os.tmpdir() });
  assert.equal(kontrol.eylem, 'kontrol');
  assert.deepEqual(s.komutlar[0], ['/sahte/trail', 'check', '--json', os.tmpdir()]);
  const s2 = sahte([{ cikti: 'yazildi' }]);
  await yerelAraclar(s2).trail({ eylem: 'not', baslik: 'Karar', metin: 'Gövde', kisisel: true, dizin: os.tmpdir() });
  assert.deepEqual(s2.komutlar[0], ['/sahte/trail', 'note', '--title', 'Karar', '-m', 'Gövde', '--personal', os.tmpdir()]);
  const s3 = sahte([{ cikti: 'yazildi' }]);
  await yerelAraclar(s3).trail({ eylem: 'not', baslik: 'Kural', metin: 'Gövde', alwaysFollow: true, dizin: os.tmpdir() });
  assert.deepEqual(s3.komutlar[0], ['/sahte/trail', 'note', '--title', 'Kural', '-m', 'Gövde', '--always-follow', os.tmpdir()]);
  await assert.rejects(yerelAraclar(sahte()).trail({ eylem: 'yok_boyle', dizin: os.tmpdir() }), /eylemi geçersiz/);
});

test('trail: eylem verilmezse baslik/metin not çıkarılır; sembol artık eylem seçmez', async () => {
  const s = sahte([{ cikti: 'yazildi' }]);
  const araclar = yerelAraclar(s);
  await araclar.trail({ baslik: 'Karar', metin: 'Gövde', dizin: os.tmpdir() });
  assert.deepEqual(s.komutlar[0].slice(1), ['note', '--title', 'Karar', '-m', 'Gövde', os.tmpdir()]);
  await assert.rejects(araclar.trail({ sembol: 'Foo', dizin: os.tmpdir() }), /eylemi geçersiz/);
  await assert.rejects(araclar.trail({ dizin: os.tmpdir() }), /verilirse not/);
  const trailSemasi = ARACLAR.find((a) => a.name === 'trail').inputSchema;
  assert.equal(trailSemasi.required, undefined);
  assert.equal(typeof trailSemasi.properties.touches, 'object');
  assert.equal(typeof trailSemasi.properties.replaces, 'object');
});

test('trail not: touches ve replaces isteğe bağlı geçirilir, geçersizleri reddedilir', async () => {
  const s = sahte([{ cikti: 'yazildi' }]);
  const d = os.tmpdir();
  await yerelAraclar(s).trail({ eylem: 'not', baslik: 'Karar', metin: 'Gövde', touches: 'a.js,src/b.mjs#foo', replaces: '2026-12-19-eski.md', dizin: d });
  assert.deepEqual(s.komutlar[0], ['/sahte/trail', 'note', '--title', 'Karar', '-m', 'Gövde', '--touches', 'a.js,src/b.mjs#foo', '--replaces', '2026-12-19-eski.md', d]);
  await assert.rejects(yerelAraclar(sahte()).trail({ eylem: 'not', baslik: 'K', metin: 'M', touches: 'a\nb', dizin: d }), /touches.*geçersiz/);
  await assert.rejects(yerelAraclar(sahte()).trail({ eylem: 'not', baslik: 'K', metin: 'M', replaces: '../x.md', dizin: d }), /replaces.*dosya adı/);
  await assert.rejects(yerelAraclar(sahte()).trail({ eylem: 'not', baslik: 'K', metin: 'M', replaces: '-x.md', dizin: d }), /replaces.*dosya adı/);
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
  const bul = (ad) => ({ ad, komut: '/sahte/' + ad, on: [], yol: '/sahte/' + ad });
  const dolu = hazirlikOlc({ home, dizin, bul, env: {}, platform: 'win32' });
  const durum = (ad) => dolu.kanit.find((k) => k.ad === ad).durum;
  assert.equal(durum('ripwire'), 'var');
  assert.equal(durum('trail'), 'indeksiz');
  assert.equal(durum('serena'), 'yapilandirilmamis');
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
  // Proje bölümü altyapısı `agents-tr` komutundan hazır sayılır; kalıcı klon da aynı kanıtı verir.
  assert.equal(durum('proje-kur'), 'var');
  const klonArac = path.join(home, '.agents', 'agents-tr-repo', 'araclar');
  fs.mkdirSync(path.join(klonArac, 'proje-kur'), { recursive: true });
  fs.writeFileSync(path.join(klonArac, 'cli-proje.mjs'), '');
  fs.writeFileSync(path.join(klonArac, 'proje-kur', 'bolumler.json'), '{}');
  const klondan = hazirlikOlc({ home, dizin, bul: (ad) => (ad === 'agents-tr' ? null : bul(ad)), env: {}, platform: 'win32' });
  assert.match(klondan.kanit.find((k) => k.ad === 'proje-kur').not, /kalıcı klon/);
});

// Hazırlık ölçümünde ikililer hep bulunur; durumu yalnız dosya sistemi fixture'ı belirler.
const sahteAracBul = (yok = []) => (ad) => (yok.includes(ad) ? null : { ad, komut: '/sahte/' + ad, on: [], yol: '/sahte/' + ad });

test('hazirlikOlc: kod aracı durumu indeksi ölçer; .trail dizini tek başına hazırlık değildir', (t) => {
  const kok = geciciDizin(t);
  const home = path.join(kok, 'home');
  const olc = (dizin) => hazirlikOlc({ home, dizin, bul: sahteAracBul(), env: {}, platform: 'win32' }).kanit.find((k) => k.ad === 'trail');
  const sadeceTrail = path.join(kok, 'sadece-trail');
  fs.mkdirSync(path.join(sadeceTrail, '.trail'), { recursive: true });
  const indeksiz = olc(sadeceTrail);
  assert.equal(indeksiz.durum, 'indeksiz');
  assert.match(indeksiz.not, /proje var ama indeks yok; MCP 0 araç listeler, hata değildir; harita için `trail build` çalıştırılır$/);
  assert.match(indeksiz.kanit, /^ikili: \/sahte\/trail; /);
  const bosCache = path.join(kok, 'bos-cache');
  fs.mkdirSync(path.join(bosCache, '.trail', 'cache', '.graph'), { recursive: true });
  assert.equal(olc(bosCache).durum, 'indeksiz');
  const indeksli = path.join(kok, 'indeksli');
  fs.mkdirSync(path.join(indeksli, '.trail', 'cache', '.graph'), { recursive: true });
  fs.writeFileSync(path.join(indeksli, '.trail', 'cache', '.graph', 'wiring.json'), '{}');
  assert.equal(olc(indeksli).durum, 'indeksli');
  assert.match(olc(indeksli).not, /\.trail\/cache\/\.graph\/wiring\.json/);
  const eski = path.join(kok, 'eski');
  fs.mkdirSync(path.join(eski, '.trail'), { recursive: true });
  fs.mkdirSync(path.join(eski, 'graft', '.graph'), { recursive: true });
  fs.writeFileSync(path.join(eski, 'graft', '.graph', 'wiring.json'), '{}');
  assert.equal(olc(eski).durum, 'indeksli');
  const yalnizGraft = path.join(kok, 'yalniz-graft');
  fs.mkdirSync(path.join(yalnizGraft, 'graft', '.graph'), { recursive: true });
  fs.writeFileSync(path.join(yalnizGraft, 'graft', '.graph', 'wiring.json'), '{}');
  assert.equal(olc(yalnizGraft).durum, 'indeksli');
  const projesiz = path.join(kok, 'projesiz');
  fs.mkdirSync(projesiz);
  assert.equal(olc(projesiz).durum, 'proje-yok');
  // Kişisel ~/.trail yalnız öğrenme depolar; indeks değildir.
  fs.mkdirSync(path.join(home, '.trail'), { recursive: true });
  const projesizNot = olc(projesiz);
  assert.equal(projesizNot.durum, 'proje-yok');
  assert.match(projesizNot.kanit, /^ikili: \/sahte\/trail; proje \.trail\/graft yok; harita için `trail build` çalıştırılır$/);
  assert.equal(hazirlikOlc({ home, dizin: indeksli, bul: sahteAracBul(['trail']), env: {}, platform: 'win32' }).kanit.find((k) => k.ad === 'trail').durum, 'yok');
});

test('hazirlikOlc: dil sunucusu durumu proje yapılandırmasını ölçer (project.yml ve dil listesi)', (t) => {
  const kok = geciciDizin(t);
  const home = path.join(kok, 'home');
  let sira = 0;
  const olc = (icerik) => {
    const dizin = path.join(kok, 'proje-' + (++sira));
    if (icerik === 'dizin') fs.mkdirSync(path.join(dizin, '.serena', 'project.yml'), { recursive: true });
    else if (icerik !== null) {
      fs.mkdirSync(path.join(dizin, '.serena'), { recursive: true });
      fs.writeFileSync(path.join(dizin, '.serena', 'project.yml'), icerik);
    }
    return hazirlikOlc({ home, dizin, bul: sahteAracBul(), env: {}, platform: 'win32' }).kanit.find((k) => k.ad === 'serena');
  };
  assert.equal(olc(null).durum, 'yapilandirilmamis');
  assert.match(olc(null).not, /project\.yml yok/);
  assert.equal(olc('name: p\nlanguage_servers: []\n').durum, 'yapilandirilmamis');
  assert.equal(olc('name: p\n').durum, 'yapilandirilmamis');
  assert.equal(olc('language_servers:\n').durum, 'yapilandirilmamis');
  assert.equal(olc('name: p\n# language_servers: [typescript]\n').durum, 'yapilandirilmamis');
  const bosNot = olc('language_servers: []\n').not;
  assert.match(bosNot, /`language_servers: \[typescript\]` yazılır; sonra yeni oturum$/);
  assert.equal(olc('language_servers:\n- typescript\n').durum, 'yapilandirilmis');
  const satirIci = olc('language_servers: [typescript]\r\n');
  assert.equal(satirIci.durum, 'yapilandirilmis');
  assert.match(satirIci.kanit, /^ikili: \/sahte\/serena; dil sunucuları: typescript; /);
  const tirnakli = olc('language_servers:\n  - "typescript" # not\n\n# açıklama\nencoding: utf-8\n');
  assert.equal(tirnakli.durum, 'yapilandirilmis');
  assert.match(tirnakli.not, /dil sunucuları: typescript; oturumda `initial_instructions` yeterli \(proje etkin\); proje dışı yüzeyde `activate_project` varsa kullanılır; işlev `serena project health-check` ile kanıtlanır — canli-dogrulanmadi$/);
  assert.match(olc('language_servers: [typescript]\nexcluded_tools: [onboarding, search_for_pattern, read_memory, write_memory, edit_memory, delete_memory, rename_memory, list_memories]\n').kanit, /excluded_tools: onboarding, search_for_pattern, read_memory, write_memory, edit_memory, delete_memory, rename_memory, list_memories$/);
  assert.match(olc('language_servers: [typescript]\nexcluded_tools: [onboarding]\n').kanit, /excluded_tools: onboarding; eksik: search_for_pattern, read_memory, write_memory, edit_memory, delete_memory, rename_memory, list_memories$/);
  assert.match(olc('language_servers: [typescript]\n').kanit, /excluded_tools yok; proje yüzeyi daraltılmamış/);
  const okunamayan = olc('dizin');
  assert.equal(okunamayan.durum, 'yapilandirilmamis');
  assert.match(okunamayan.not, /project\.yml okunamadı/);
});

test('hazirlikOlc: dil sunucusu kapsamı proje dosyalarıyla karşılaştırılır, eksik dil uyarıya yazılır', (t) => {
  const kok = geciciDizin(t);
  const home = path.join(kok, 'home');
  const dizin = path.join(kok, 'proje');
  fs.mkdirSync(path.join(dizin, '.serena'), { recursive: true });
  fs.mkdirSync(path.join(dizin, 'core'), { recursive: true });
  fs.writeFileSync(path.join(dizin, 'core', 'a.mjs'), 'export const x = 1;\n');
  fs.writeFileSync(path.join(dizin, '.serena', 'project.yml'), 'language_servers:\n- python\n');
  const eksik = hazirlikOlc({ home, dizin, bul: sahteAracBul(), env: {}, platform: 'win32' });
  assert.equal(eksik.kanit.find((k) => k.ad === 'serena').durum, 'yapilandirilmis');
  assert.ok(eksik.uyarilar.some((u) => /^serena: eksik dil sunucusu: typescript \(proje dosyalarında var; language_servers: python\)/.test(u)), eksik.uyarilar.join('\n'));
  fs.writeFileSync(path.join(dizin, '.serena', 'project.yml'), 'language_servers:\n- python\n- typescript\n');
  const tam = hazirlikOlc({ home, dizin, bul: sahteAracBul(), env: {}, platform: 'win32' });
  assert.equal(tam.uyarilar.some((u) => /eksik dil sunucusu/.test(u)), false);
  const atlanan = path.join(kok, 'atlanan');
  fs.mkdirSync(path.join(atlanan, '.serena'), { recursive: true });
  fs.mkdirSync(path.join(atlanan, 'node_modules', 'x'), { recursive: true });
  fs.writeFileSync(path.join(atlanan, 'node_modules', 'x', 'b.js'), '');
  fs.writeFileSync(path.join(atlanan, '.serena', 'project.yml'), 'language_servers:\n- python\n');
  assert.equal(hazirlikOlc({ home, dizin: atlanan, bul: sahteAracBul(), env: {}, platform: 'win32' }).uyarilar.some((u) => /eksik dil sunucusu/.test(u)), false);
});

test('hazirlikOlc: kapsam uyarısı ortak dil tablosunu kullanır; betik dosyası ve tanınmayan uzantı uyarı vermez', (t) => {
  const kok = geciciDizin(t);
  const home = path.join(kok, 'home');
  const dizin = path.join(kok, 'proje');
  fs.mkdirSync(path.join(dizin, 'pkg'), { recursive: true });
  fs.mkdirSync(path.join(dizin, '.serena'), { recursive: true });
  fs.writeFileSync(path.join(dizin, '.serena', 'project.yml'), 'language_servers:\n- typescript\n');
  const kapsamUyarilari = (...dosyalar) => {
    fs.rmSync(path.join(dizin, 'pkg'), { recursive: true, force: true });
    for (const ad of dosyalar) {
      const yol = path.join(dizin, 'pkg', ad);
      fs.mkdirSync(path.dirname(yol), { recursive: true });
      fs.writeFileSync(yol, '');
    }
    return hazirlikOlc({ home, dizin, bul: sahteAracBul(), env: {}, platform: 'win32' }).uyarilar.filter((u) => u.startsWith('serena: '));
  };
  assert.deepEqual(kapsamUyarilari('pkg/main.go'), [
    'serena: eksik dil sunucusu: go (proje dosyalarında var; language_servers: typescript); serena-proje.mjs --proje <dizin> çalıştır ve yeni oturum aç (activate_project project.yml\'i yeniden okumaz; ölçüm 2026-12-27)'
  ]);
  assert.deepEqual(kapsamUyarilari('pkg/a.ts', 'pkg/b.sh', 'pkg/c.ps1', 'pkg/d.xyzabc'), []);
  assert.deepEqual(kapsamUyarilari('pkg/a.m', 'pkg/b.vue'), []);
});

test('yonlendirme: çalışan ilk basamağı ve ilk çağrıyı adlandırır; çalışmayan basamak atlanır', (t) => {
  const kok = geciciDizin(t);
  const home = path.join(kok, 'home');
  const dizin = path.join(kok, 'proje');
  const projeYml = path.join(dizin, '.serena', 'project.yml');
  const trailIndeks = path.join(dizin, '.trail', 'cache', '.graph', 'wiring.json');
  fs.mkdirSync(path.dirname(trailIndeks), { recursive: true });
  fs.writeFileSync(trailIndeks, '{}');
  fs.mkdirSync(path.join(dizin, '.serena'));
  fs.writeFileSync(projeYml, 'language_servers:\n- typescript\n');
  const yon = (yok) => hazirlikOlc({ home, dizin, bul: sahteAracBul(yok), env: {}, platform: 'win32' }).yonlendirme;
  assert.match(yon([]), /^1\. basamak: kod aracı \(köprü `trail`\)/);
  assert.equal(yon(['trail']), '2. basamak: dil sunucusu sembol araçları — `initial_instructions` (proje etkinse yeterli); proje dışı yüzeyde `activate_project` varsa kullanılır');
  assert.match(yon(['trail', 'serena']), /^3\. basamak: kapsam aracı `kod_ara`\/`etki`/);
  assert.equal(yon(['ripwire', 'trail', 'serena']), '4. basamak: metin arama ve okuma; düşüşü bildir');
  // İndekssiz kod aracı birinci basamak sayılmaz.
  fs.rmSync(trailIndeks);
  assert.match(yon([]), /^2\. basamak: dil sunucusu/);
  // Dil listesi boşsa dil sunucusu ikinci basamak sayılmaz.
  fs.writeFileSync(projeYml, 'language_servers: []\n');
  assert.match(yon([]), /^3\. basamak: kapsam aracı/);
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

test('code-mode modülü: öğrenme ve grafik işlevleri dışa aktarılır', () => {
  for (const ad of ['durum', 'kodAra', 'etki', 'testSec', 'kapi', 'oneri', 'duzenKontrol', 'kaliteKapi', 'silmeKontrol', 'kontrol', 'notYaz', 'oku', 'harita', 'ara', 'hepsi', 'sembol', 'cagri']) {
    assert.equal(typeof modul[ad], 'function', 'modülde eksik: ' + ad);
  }
});

test('code-mode sarmalayıcıları doğru köprü eylemini çağırır', async (t) => {
  const dizin = geciciDizin(t);
  // kapi/kaliteKapi HEAD tabanlı kapılardır: hedef dizin git deposu olmalı (git dışında uygulanamaz sonucu döner).
  fs.mkdirSync(path.join(dizin, '.git'));
  const sahteArac = path.join(dizin, 'sahte-arac.mjs');
  fs.writeFileSync(sahteArac, "const a=process.argv.slice(2); if(a.includes('--help')) console.log('--for --impact --affected --test-gate --edit-check --quality-delta --safe-delete'); else console.log(JSON.stringify({ args: a }));\n");
  const eskiRipwire = process.env.RIPWIRE_BIN;
  const eskiTrail = process.env.TRAIL_BIN;
  process.env.RIPWIRE_BIN = sahteArac;
  process.env.TRAIL_BIN = sahteArac;
  t.after(() => {
    if (eskiRipwire === undefined) delete process.env.RIPWIRE_BIN; else process.env.RIPWIRE_BIN = eskiRipwire;
    if (eskiTrail === undefined) delete process.env.TRAIL_BIN; else process.env.TRAIL_BIN = eskiTrail;
  });
  const hedefler = [
    ['kodAra', { gorev: 'x' }, '--for=x'],
    ['etki', { sembol: 'Foo' }, '--impact=Foo'],
    ['testSec', { dosyalar: ['a.js'] }, '--affected=a.js'],
    ['kapi', {}, '--test-gate'],
    ['duzenKontrol', { sembol: 'Foo' }, '--edit-check=Foo'],
    ['kaliteKapi', {}, '--quality-delta'],
    ['silmeKontrol', { sembol: 'Foo' }, '--safe-delete=Foo'],
    ['oneri', { gorev: 'x' }, '--help-task=x']
  ];
  for (const [ad, secenek, beklenen] of hedefler) {
    const sonuc = await modul[ad]({ ...secenek, dizin });
    assert.equal(sonuc.kod, 0, ad);
    assert.deepEqual(JSON.parse(sonuc.cikti).args, [dizin, beklenen], ad);
  }
  const not = await modul.notYaz({ baslik: 'K', metin: 'M', dizin });
  assert.deepEqual(JSON.parse(not.cikti).args, ['note', '--title', 'K', '-m', 'M', dizin]);
  const kontrol = await modul.kontrol({ dizin });
  assert.deepEqual(JSON.parse(kontrol.cikti).args, ['check', '--json', dizin]);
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
  assert.match(satirlar[0].result.instructions, /yerel_durum/);
  assert.match(satirlar[0].result.instructions, /canli-dogrulanmadi/);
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
  gonder({ jsonrpc: '2.0', id: 4, method: 'tools/call', params: { name: 'trail', arguments: { eylem: 'kontrol', dizin: dizin } } });
  await bekle(() => satirlar.some((s) => s.id === 4), 'hata yanıtı');
  const hata = satirlar.find((s) => s.id === 4).result;
  assert.equal(hata.isError, true);
  assert.match(hata.content[0].text, /trail bulunamadı/);
  const gitdisi = fs.mkdtempSync(path.join(os.tmpdir(), 'yerel-gitdisi-'));
  t.after(() => fs.rmSync(gitdisi, { recursive: true, force: true }));
  gonder({ jsonrpc: '2.0', id: 5, method: 'tools/call', params: { name: 'ripwire', arguments: { eylem: 'kalite_kapi', dizin: gitdisi } } });
  await bekle(() => satirlar.some((s) => s.id === 5), 'uygulanamaz yanıtı');
  assert.match(satirlar.find((s) => s.id === 5).result.content[0].text, /kod: 0\ndurum: uygulanamaz\n---\n\[uygulanamaz\] git deposu değil/);
  const kayitlar = fs.readFileSync(kullanimYolu, 'utf8').trim().split('\n').map((s) => JSON.parse(s));
  assert.equal(kayitlar.length, 3);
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

test('talimatMetni: Türkçe bölümü önce betik dizininden, yoksa depo yolundan okur', (t) => {
  const kok = geciciDizin(t);
  const bolum = 'İlk satır `yerel_durum`.\n\nİkinci paragraf.';
  const md = '# Araç Talimatı\n\nGiriş.\n\n## Türkçe — köprü talimatı\n\n' + bolum + '\n\n## English — rule block\n\nRule body.\n';
  fs.writeFileSync(path.join(kok, 'arac-talimati.md'), md);
  assert.equal(talimatMetni({ betikDizini: kok }), bolum);
  const icIce = geciciDizin(t);
  const betikDizini = path.join(icIce, 'derin', 'yerel');
  fs.mkdirSync(betikDizini, { recursive: true });
  fs.mkdirSync(path.join(icIce, '01-yuklenecekler'), { recursive: true });
  fs.writeFileSync(path.join(icIce, '01-yuklenecekler', 'arac-talimati.md'), md);
  assert.equal(talimatMetni({ betikDizini }), bolum);
});

test('talimatMetni: dosya ya da Türkçe bölüm yoksa Türkçe hata fırlatır', (t) => {
  const kok = geciciDizin(t);
  assert.throws(() => talimatMetni({ betikDizini: kok }), /Talimat dosyası/);
  const bolumsuz = geciciDizin(t);
  fs.writeFileSync(path.join(bolumsuz, 'arac-talimati.md'), '# yalnız giriş\n');
  assert.throws(() => talimatMetni({ betikDizini: bolumsuz }), /Talimat dosyası bulunamadı/);
});

test('talimatMetni: betik dizinindeki dosya boşsa ya da bölüm taşımıyorsa ikinci çözüm yolunu dener', (t) => {
  const kok = geciciDizin(t);
  const betikDizini = path.join(kok, 'araclar', 'yerel');
  fs.mkdirSync(betikDizini, { recursive: true });
  fs.mkdirSync(path.join(kok, '01-yuklenecekler'), { recursive: true });
  fs.writeFileSync(path.join(kok, '01-yuklenecekler', 'arac-talimati.md'), '## Türkçe — köprü talimatı\n\nİkinci yoldan gelen metin.\n');
  fs.writeFileSync(path.join(betikDizini, 'arac-talimati.md'), '');
  assert.equal(talimatMetni({ betikDizini }), 'İkinci yoldan gelen metin.');
  fs.writeFileSync(path.join(betikDizini, 'arac-talimati.md'), '# yalnız giriş\n');
  assert.equal(talimatMetni({ betikDizini }), 'İkinci yoldan gelen metin.');
});

test('talimatMetni: depo dosyasının Türkçe bölümüyle bayt eşittir, English bölümünü taşımaz', () => {
  const metin = talimatMetni();
  const ham = fs.readFileSync(path.join(KOK, '01-yuklenecekler', 'arac-talimati.md'), 'utf8');
  const baslangic = ham.indexOf('## Türkçe — köprü talimatı') + '## Türkçe — köprü talimatı'.length;
  const kesit = ham.slice(baslangic, ham.indexOf('\n## ', baslangic)).trim();
  assert.equal(metin, kesit);
  assert.ok(metin.includes('yerel_durum'), 'hazırlık sözleşmesi eksik');
  assert.ok(metin.includes('canli-dogrulanmadi'), 'hazırlık sözleşmesi eksik');
  assert.ok(!metin.includes('## English'));
  assert.ok(!metin.includes('ToolSearch'));
});

test('talimatMetni: Türkçe bölüm araç sırasını yinelemez ve 600 baytın altında kalır', () => {
  const metin = talimatMetni();
  assert.ok(!metin.includes('Araç sırası'), 'yineleme: Araç sırası');
  assert.ok(!metin.includes('Yapısal erişim basamakları'), 'yineleme: basamaklar');
  const bayt = Buffer.byteLength(metin);
  assert.ok(bayt < 600, 'Türkçe bölüm ' + bayt + ' baytla 600 sınırını aşıyor');
});

test('talimatYinelemeHatasi: sıra başlığı ve basamak ifadesi yineleme sayılır, kısa yönlendirme sayılmaz', () => {
  assert.match(talimatYinelemeHatasi('giriş\n## Araç sırası\n1. Trail'), /yineleyemez/);
  assert.match(talimatYinelemeHatasi('**Araç sırası** — aynı soruya ikinci araç çağrılmaz'), /yineleyemez/);
  assert.match(talimatYinelemeHatasi('**Yapısal erişim basamakları** listesi:'), /yineleyemez/);
  assert.equal(talimatYinelemeHatasi('Araç kullanım sırası, erişim basamakları ve düşüş ilkesi bloğundadır.'), '');
});

test('kancaCiktisi: tam çıktı dinamik satırlar + talimatla hazırlık kanıtı sözleşmesini taşır', () => {
  const baglam = kancaCiktisi({ hook_event_name: 'SessionStart', source: 'startup' }).additionalContext;
  assert.ok(baglam.startsWith('## Bu oturum için hazırlık\n'), baglam.slice(0, 120));
  assert.ok(baglam.endsWith('\n\n' + talimatMetni()));
  assert.ok(baglam.includes('yerel_durum'), 'hazırlık sözleşmesi: yerel_durum');
  assert.ok(baglam.includes('canli-dogrulanmadi'), 'hazırlık sözleşmesi: canli-dogrulanmadi');
});

// --talimat'ı kopya ağaçta koşturur: çözüm yolları betiğin kendi dizinine göredir, depoyu kirletmemek için yerel/ + tarayici/ kopyalanır.
function kokKopyala(t) {
  const kok = geciciDizin(t);
  for (const ad of ['yerel', 'tarayici']) fs.cpSync(path.join(KOK, 'araclar', ad), path.join(kok, ad), { recursive: true });
  return kok;
}

test('--talimat: betik dizinindeki arac-talimati.md okunur, additionalContext bölümle bayt eşittir', async (t) => {
  const kok = kokKopyala(t);
  const bolum = 'Birinci satır `yerel_durum`.\nİkinci satır.';
  fs.writeFileSync(path.join(kok, 'yerel', 'arac-talimati.md'), '# Başlık\n\nGiriş.\n\n## Türkçe — köprü talimatı\n\n' + bolum + '\n\n## English — rule block\n\nEnglish body.\n');
  const sonuc = await surecCalistir(path.join(kok, 'yerel', 'yerel-araclar.mjs'), ['--talimat'], JSON.stringify({ hook_event_name: 'SessionStart', source: 'startup' }));
  assert.equal(sonuc.kod, 0, sonuc.cikti + sonuc.hataCiktisi);
  const veri = JSON.parse(sonuc.cikti);
  assert.deepEqual(Object.keys(veri), ['hookSpecificOutput']);
  assert.equal(veri.hookSpecificOutput.hookEventName, 'SessionStart');
  // Canlı hazırlık bloğu talimatın önüne gelir; talimat bölümü bayt eşit korunur.
  const baglam = veri.hookSpecificOutput.additionalContext;
  assert.ok(baglam.startsWith('## Bu oturum için hazırlık\n'), baglam.slice(0, 200));
  assert.ok(baglam.endsWith('\n\n' + bolum));
  assert.ok(!baglam.includes('## English'));
});

test('--talimat: talimat dosyası hiçbir çözüm yolunda yoksa sıfır olmayan çıkışla Türkçe hata yazar', async (t) => {
  const kok = kokKopyala(t);
  const sonuc = await surecCalistir(path.join(kok, 'yerel', 'yerel-araclar.mjs'), ['--talimat'], '');
  assert.notEqual(sonuc.kod, 0);
  assert.match(sonuc.hataCiktisi, /Talimat dosyası/);
});

test('--talimat: depo kopyasında ikinci çözüm yoluyla SessionStart additionalContext üretir', async () => {
  const sonuc = await surecCalistir(path.join(KOK, 'araclar', 'yerel', 'yerel-araclar.mjs'), ['--talimat'], JSON.stringify({ hook_event_name: 'SessionStart', source: 'startup' }));
  assert.equal(sonuc.kod, 0, sonuc.cikti);
  const veri = JSON.parse(sonuc.cikti);
  assert.deepEqual(Object.keys(veri), ['hookSpecificOutput']);
  assert.equal(veri.hookSpecificOutput.hookEventName, 'SessionStart');
  assert.ok(veri.hookSpecificOutput.additionalContext.endsWith('\n\n' + talimatMetni()));
  assert.match(veri.hookSpecificOutput.additionalContext, /yerel_durum/);
});

test('--talimat: bozuk ya da boş girdi kancayı düşürmez, varsayılan olay kullanılır', async () => {
  const betik = path.join(KOK, 'araclar', 'yerel', 'yerel-araclar.mjs');
  for (const girdi of ['{bozuk', '']) {
    const sonuc = await surecCalistir(betik, ['--talimat'], girdi);
    assert.equal(sonuc.kod, 0, sonuc.cikti);
    const cikti = JSON.parse(sonuc.cikti).hookSpecificOutput;
    assert.equal(cikti.hookEventName, 'SessionStart');
    assert.match(cikti.additionalContext, /yerel_durum/);
  }
});

// --talimat'ı sahte ev diziniyle koşturur: oturum kaydı ve ZCode yapılandırması geçici dizinde kalır, gerçek kullanıcı dizinine yazılmaz.
function talimatKos(girdi, ev) {
  const ortam = { ...process.env, USERPROFILE: ev, HOME: ev };
  delete ortam.HOMEDRIVE;
  delete ortam.HOMEPATH;
  const betik = path.join(KOK, 'araclar', 'yerel', 'yerel-araclar.mjs');
  return surecCalistir(betik, ['--talimat'], typeof girdi === 'string' ? girdi : JSON.stringify(girdi), ortam);
}

// additionalContext'i döner; canlı blok satırları (başlık dâhil, boş satıra kadar) tek başına.
const baglamCoz = (sonuc) => {
  const baglam = JSON.parse(sonuc.cikti).hookSpecificOutput.additionalContext;
  const canli = baglam.slice(0, baglam.length - talimatMetni().length - 2).split('\n');
  return { baglam, canli };
};

const KANCA_UYARISI = "- Kancalar bu oturum başladıktan sonra değişti: ZCode'u yeniden başlatmadan etkin olmaz.";
const OTURUM_DIZINI_PARCALARI = ['.agents', 'agents-tr', 'kullanim', 'oturum'];

test('--talimat: çalışma dizini bir repoda değilse canlı blok uyarır; olmayan dizin de repo dışı sayılır', async (t) => {
  const ev = geciciDizin(t);
  const disari = path.join(ev, 'calisma');
  fs.mkdirSync(disari);
  const kokDisi = [disari, path.join(ev, 'boyle-bir-dizin-yok')];
  for (const cwd of kokDisi) {
    const bas = Date.now();
    const sonuc = await talimatKos({ session_id: 'dene-1', cwd, hook_event_name: 'SessionStart', source: 'startup' }, ev);
    assert.equal(sonuc.kod, 0, sonuc.cikti + sonuc.hataCiktisi);
    assert.ok(Date.now() - bas < 5000, 'kanca bütçesi aşıldı: ' + (Date.now() - bas) + ' ms');
    const { baglam, canli } = baglamCoz(sonuc);
    assert.ok(baglam.endsWith('\n\n' + talimatMetni()));
    assert.ok(canli.length <= 7, 'canlı blok 1 başlık + en çok 6 satır olmalı: ' + canli.length);
    assert.equal(canli[0], '## Bu oturum için hazırlık');
    assert.ok(canli.includes('- Çalışma dizini `' + cwd + '` bir repo değil: yapısal araçlar repoyu göremez; oturumu repo kökünde aç.'), canli.join('\n'));
    assert.ok(canli.some((s) => s.startsWith('- Hazır olanlar (' + cwd + ') — yapısal: ')), canli.join('\n'));
    assert.ok(canli.some((s) => /^- Yönlendirme: [1-4]\. basamak: /.test(s)), canli.join('\n'));
  }
});

test('--talimat: çalışma dizini repodaysa (kök, alt dizin, .git dosyalı iş ağacı) uyarı yok, hazırlık kökten ölçülür', async (t) => {
  const ev = geciciDizin(t);
  const koku = path.join(ev, 'repo');
  fs.mkdirSync(path.join(koku, '.git'), { recursive: true });
  fs.mkdirSync(path.join(koku, 'alt', 'daha-derin'), { recursive: true });
  const isAgaci = path.join(ev, 'is-agaci');
  fs.mkdirSync(isAgaci);
  fs.writeFileSync(path.join(isAgaci, '.git'), 'gitdir: ../repo/.git/worktrees/is-agaci\n');
  for (const [cwd, beklenenKok] of [[koku, koku], [path.join(koku, 'alt', 'daha-derin'), koku], [isAgaci, isAgaci]]) {
    const sonuc = await talimatKos({ session_id: 'dene-2', cwd, hook_event_name: 'SessionStart', source: 'startup' }, ev);
    assert.equal(sonuc.kod, 0, sonuc.cikti + sonuc.hataCiktisi);
    const canli = baglamCoz(sonuc).canli;
    assert.ok(!canli.some((s) => s.includes('bir repo değil')), cwd + ': ' + canli.join('\n'));
    assert.ok(canli.some((s) => s.startsWith('- Hazır olanlar (' + beklenenKok + ') — yapısal: ')), canli.join('\n'));
  }
});

test('--talimat: kancalar oturum başladıktan sonra değişmişse yeniden başlatma satırı yazılır', async (t) => {
  const ev = geciciDizin(t);
  const koku = path.join(ev, 'repo');
  fs.mkdirSync(koku);
  const oturumDosyasi = path.join(ev, ...OTURUM_DIZINI_PARCALARI, 'dene-3.json');
  fs.mkdirSync(path.dirname(oturumDosyasi), { recursive: true });
  const ilkGorulme = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  fs.writeFileSync(oturumDosyasi, JSON.stringify({ ilkGorulme }) + '\n');
  const yapilandirma = path.join(ev, '.zcode', 'cli', 'config.json');
  fs.mkdirSync(path.dirname(yapilandirma), { recursive: true });
  fs.writeFileSync(yapilandirma, '{}');
  const kos = async (kaynak) => {
    const sonuc = await talimatKos({ session_id: 'dene-3', cwd: koku, hook_event_name: 'SessionStart', ...kaynak }, ev);
    assert.equal(sonuc.kod, 0, sonuc.cikti + sonuc.hataCiktisi);
    return baglamCoz(sonuc).canli;
  };
  // Yapılandırma ilk görülmeden sonra değişti: açılış dışı her olayda satır yazılır (olay `source` ya da `phase` alanında).
  assert.ok((await kos({ source: 'compact' })).includes(KANCA_UYARISI));
  assert.ok((await kos({ phase: 'compact' })).includes(KANCA_UYARISI));
  assert.ok((await kos({ source: 'clear' })).includes(KANCA_UYARISI));
  assert.ok(!(await kos({ source: 'startup' })).includes(KANCA_UYARISI));
  // Yapılandırma ilk görülmeden önce değişti: oturum içinde değişiklik yok.
  const eski = new Date(Date.now() - 2 * 60 * 60 * 1000);
  fs.utimesSync(yapilandirma, eski, eski);
  assert.ok(!(await kos({ source: 'compact' })).includes(KANCA_UYARISI));
  // Yapılandırma yoksa karşılaştırma yapılmaz; ilk görülme zamanı hiçbir koşuda ezilmez.
  fs.rmSync(yapilandirma);
  assert.ok(!(await kos({ source: 'compact' })).includes(KANCA_UYARISI));
  assert.deepEqual(JSON.parse(fs.readFileSync(oturumDosyasi, 'utf8')), { ilkGorulme });
});

test('--talimat: ilk görülen oturumun zamanı kayda yazılır; oturum kimliği dosya adına uygun değilse kayıt yazılmaz', async (t) => {
  const ev = geciciDizin(t);
  const koku = path.join(ev, 'repo');
  fs.mkdirSync(koku);
  const oturumDizini = path.join(ev, ...OTURUM_DIZINI_PARCALARI);
  const once = Date.now();
  let sonuc = await talimatKos({ session_id: 'dene-4', cwd: koku, hook_event_name: 'SessionStart', source: 'startup' }, ev);
  assert.equal(sonuc.kod, 0, sonuc.hataCiktisi);
  const kayit = JSON.parse(fs.readFileSync(path.join(oturumDizini, 'dene-4.json'), 'utf8'));
  assert.ok(Date.parse(kayit.ilkGorulme) >= once && Date.parse(kayit.ilkGorulme) <= Date.now(), kayit.ilkGorulme);
  for (const kimlik of ['../disari', 'a/b', '..', 'x'.repeat(200), 'boş luk', '']) {
    sonuc = await talimatKos({ session_id: kimlik, cwd: koku, hook_event_name: 'SessionStart', source: 'compact' }, ev);
    assert.equal(sonuc.kod, 0, JSON.stringify(kimlik) + ': ' + sonuc.hataCiktisi);
    assert.ok(sonuc.cikti.includes('hookSpecificOutput'), JSON.stringify(kimlik));
  }
  assert.deepEqual(fs.readdirSync(oturumDizini), ['dene-4.json']);
  assert.ok(!fs.existsSync(path.join(ev, 'disari.json')) && !fs.existsSync(path.join(ev, '.agents', 'agents-tr', 'kullanim', 'a')));
});

test('--talimat: oturum kaydı yazılamazsa talimat yine basılır, uyarı stderr\'e gider', async (t) => {
  const ev = geciciDizin(t);
  const koku = path.join(ev, 'repo');
  fs.mkdirSync(koku);
  fs.mkdirSync(path.join(ev, '.agents', 'agents-tr', 'kullanim'), { recursive: true });
  fs.writeFileSync(path.join(ev, '.agents', 'agents-tr', 'kullanim', 'oturum'), 'dizin yerine dosya');
  const sonuc = await talimatKos({ session_id: 'dene-5', cwd: koku, hook_event_name: 'SessionStart', source: 'compact' }, ev);
  assert.equal(sonuc.kod, 0, sonuc.cikti + sonuc.hataCiktisi);
  assert.match(sonuc.hataCiktisi, /^\[yerel-araclar\] .*oturum.*$/m);
  const { baglam, canli } = baglamCoz(sonuc);
  assert.equal(canli[0], '## Bu oturum için hazırlık');
  assert.ok(canli.some((s) => s.startsWith('- Hazır olanlar (' + koku + ') — yapısal: ')), canli.join('\n'));
  assert.ok(!canli.some((s) => s.includes('Kancalar bu oturum')), canli.join('\n'));
  assert.ok(baglam.endsWith('\n\n' + talimatMetni()));
});

test('kancaCiktisi: hazır olanlar satırları her aracın durumunu ve kısa notunu taşır, bozuk girdi kancayı düşürmez', (t) => {
  const ev = geciciDizin(t);
  const koku = path.join(ev, 'repo');
  fs.mkdirSync(path.join(koku, '.trail'), { recursive: true });
  fs.mkdirSync(path.join(koku, '.serena'));
  fs.writeFileSync(path.join(koku, '.serena', 'project.yml'), 'language_servers:\n- typescript\n');
  const secenek = { home: ev, bul: sahteAracBul(['trail']), simdi: new Date('2026-12-19T20:00:00.000Z') };
  const cikti = kancaCiktisi({ session_id: 'dene-6', cwd: koku, hook_event_name: 'SessionStart', source: 'startup' }, secenek);
  assert.equal(cikti.hookEventName, 'SessionStart');
  const canli = cikti.additionalContext.split('\n\n')[0].split('\n');
  assert.deepEqual(canli, [
    '## Bu oturum için hazırlık',
    '- Hazır olanlar (' + koku + ') — yapısal: kod aracı `yok` — ikili bulunamadı; dil sunucusu `yapilandirilmis` — dil sunucuları: typescript; oturumda `initial_instructions` yeterli (proje etkin); proje dışı yüzeyde `activate_project` varsa kullanılır; işlev `serena project health-check` ile kanıtlanır — canli-dogrulanmadi; kapsam aracı `var` — ikili: /sahte/ripwire.',
    '- Destek: superpowers `yok` — superpowers becerileri yok; proje-kur `var` — agents-tr komutu: /sahte/agents-tr.',
    '- Yönlendirme: 2. basamak: dil sunucusu sembol araçları — `initial_instructions` (proje etkinse yeterli); proje dışı yüzeyde `activate_project` varsa kullanılır.'
  ]);
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(ev, ...OTURUM_DIZINI_PARCALARI, 'dene-6.json'), 'utf8')), { ilkGorulme: '2026-12-19T20:00:00.000Z' });
  for (const girdi of [null, 'dizgi', 42, []]) {
    const bozuk = kancaCiktisi(girdi, secenek);
    assert.equal(bozuk.hookEventName, 'SessionStart');
    assert.ok(bozuk.additionalContext.startsWith('## Bu oturum için hazırlık\n- Hazır olanlar (' + process.cwd() + ')'), JSON.stringify(girdi));
    assert.ok(bozuk.additionalContext.endsWith('\n\n' + talimatMetni()));
  }
});

test('komutYoluBul: .local/bin ve UV_TOOL_BIN_DIR altında arar, hiçbirinde yoksa boş döner', (t) => {
  const kok = geciciDizin(t);
  const yerelBin = path.join(kok, '.local', 'bin');
  fs.mkdirSync(yerelBin, { recursive: true });
  const serena = path.join(yerelBin, 'serena.exe');
  fs.writeFileSync(serena, '');
  assert.equal(komutYoluBul('serena', { env: { PATH: '' }, kok, platform: 'win32' }), serena);
  const uvDizini = path.join(kok, 'uv-bin');
  fs.mkdirSync(uvDizini);
  const trail = path.join(uvDizini, 'trail.exe');
  fs.writeFileSync(trail, '');
  assert.equal(komutYoluBul('trail', { env: { PATH: '', UV_TOOL_BIN_DIR: uvDizini }, kok, platform: 'win32' }), trail);
  const bos = geciciDizin(t);
  assert.equal(komutYoluBul('yok-boyle-arac', { env: { PATH: '' }, kok: bos, platform: 'win32' }), '');
});

test('varsayilanCalistir: alt süreç ortamında DO_NOT_TRACK=1 olur, kullanıcı değeri ezilir', async (t) => {
  const onceki = process.env.DO_NOT_TRACK;
  process.env.DO_NOT_TRACK = '0';
  t.after(() => {
    if (onceki === undefined) delete process.env.DO_NOT_TRACK;
    else process.env.DO_NOT_TRACK = onceki;
  });
  const sonuc = await varsayilanCalistir(process.execPath, ['-e', 'console.log("N=" + process.env.DO_NOT_TRACK)'], { cwd: os.tmpdir() });
  assert.equal(sonuc.kod, 0);
  assert.match(sonuc.cikti, /N=1/);
});

test('--talimat canlı bloğu: çalışma dizini repo değilse alttaki git reposunu ölçer ve Serena etkinleştirmesini yönlendirir', (t) => {
  const ev = geciciDizin(t);
  const alt = path.join(ev, 'agents-tr');
  fs.mkdirSync(path.join(alt, '.git'), { recursive: true });
  fs.mkdirSync(path.join(alt, '.serena'), { recursive: true });
  fs.writeFileSync(path.join(alt, '.serena', 'project.yml'), 'language_servers:\n- typescript\n');
  const cikti = kancaCiktisi({ session_id: 'dene-7', cwd: ev, hook_event_name: 'SessionStart', source: 'startup' }, { home: ev, bul: sahteAracBul(['trail', 'ripwire']), simdi: new Date('2026-12-19T20:00:00.000Z') });
  const canli = cikti.additionalContext.split('\n\n')[0].split('\n');
  assert.ok(canli.some((s) => s.startsWith('- Çalışma dizini `' + ev + '` bir repo değil; alttaki repo `' + alt + '` için ölçüldü')), canli.join('\n'));
  assert.ok(canli.includes('- Hazır olanlar (' + alt + ') — yapısal: kod aracı `yok` — ikili bulunamadı; dil sunucusu `yapilandirilmis` — dil sunucuları: typescript; oturumda `initial_instructions` yeterli (proje etkin); proje dışı yüzeyde `activate_project` varsa kullanılır; işlev `serena project health-check` ile kanıtlanır — canli-dogrulanmadi; kapsam aracı `yok` — ikili bulunamadı.'), canli.join('\n'));
  assert.ok(canli.includes('- Yönlendirme: 2. basamak: dil sunucusu sembol araçları — `initial_instructions` (proje etkinse yeterli); proje dışı yüzeyde `activate_project` varsa kullanılır.'), canli.join('\n'));
});

test('duzenKapisi: mevcut kod dosyasında Serena incelemesi ve ripwire hazırlığı yoksa her denemede reddeder; hazırlık sonrası geçirir', (t) => {
  const ev = geciciDizin(t);
  const repo = path.join(ev, 'repo');
  fs.mkdirSync(path.join(repo, '.git'), { recursive: true });
  fs.mkdirSync(path.join(repo, '.serena'), { recursive: true });
  fs.writeFileSync(path.join(repo, '.serena', 'project.yml'), 'language_servers:\n- typescript\n');
  const dosya = path.join(repo, 'araclar', 'ornek.mjs');
  fs.mkdirSync(path.dirname(dosya), { recursive: true });
  fs.writeFileSync(dosya, 'export const x = 1;\n');
  const serenaOrtami = { home: ev, bul: (ad) => (ad === 'ripwire' ? { ad } : null) };
  const duzen = (oturum, d = dosya, arac = 'Edit') => duzenKapisi({ session_id: oturum, tool_name: arac, tool_input: { file_path: d } }, serenaOrtami);
  const ilk = duzen('o-1');
  assert.ok(ilk, 'ilk düzenleme reddedilmeli');
  const cozulen = JSON.parse(ilk);
  assert.equal(cozulen.hookSpecificOutput.hookEventName, 'PreToolUse');
  assert.equal(cozulen.hookSpecificOutput.permissionDecision, 'deny');
  assert.match(cozulen.hookSpecificOutput.permissionDecisionReason, /Serena/);
  assert.match(cozulen.hookSpecificOutput.permissionDecisionReason, /ripwire/);
  assert.ok(duzen('o-1'), 'ikinci deneme de reddedilmeli');
  assert.equal(duzenKapisi({ session_id: 'o-1', tool_name: 'mcp__serena__initial_instructions', tool_input: {} }, { home: ev }), null);
  assert.ok(duzen('o-1'), 'initial_instructions Serena incelemesi sayılmamalı');
  assert.equal(duzenKapisi({ session_id: 'o-1', tool_name: 'mcp__serena__get_symbols_overview', tool_input: { relative_path: 'araclar/ornek.mjs' } }, { home: ev, cwd: repo }), null);
  assert.ok(duzen('o-1'), 'ripwire hazırlığı yokken reddedilmeli');
  assert.equal(duzenKapisi({ session_id: 'o-1', tool_name: 'mcp__yerel-araclar__ripwire', tool_input: { eylem: 'oneri', gorev: 'x' } }, { home: ev }), null);
  assert.ok(duzen('o-1'), 'oneri ripwire hazırlığı sayılmamalı');
  assert.equal(duzenKapisi({ session_id: 'o-1', tool_name: 'mcp__yerel-araclar__ripwire', tool_input: { eylem: 'etki', sembol: 'x' } }, { home: ev }), null);
  assert.equal(duzen('o-1'), null, 'Serena incelemesi ve ripwire hazırlığı sonrası serbest');
  const belge = path.join(repo, 'README.md');
  fs.writeFileSync(belge, 'x');
  assert.equal(duzen('o-3', belge), null);
  const yeni = path.join(repo, 'yeni.mjs');
  const yeniIlk = duzen('o-4', yeni);
  assert.ok(yeniIlk, 'yeni kod dosyası ripwire hazırlığı istemeli');
  const yeniNeden = JSON.parse(yeniIlk).hookSpecificOutput.permissionDecisionReason;
  assert.match(yeniNeden, /ripwire/);
  assert.doesNotMatch(yeniNeden, /Serena/);
  assert.equal(duzenKapisi({ session_id: 'o-4', tool_name: 'mcp__yerel-araclar__ripwire', tool_input: { eylem: 'kod_ara', gorev: 'yeni dosya' } }, { home: ev }), null);
  assert.equal(duzen('o-4', yeni), null);
  const dues = path.join(ev, 'basit');
  fs.mkdirSync(path.join(dues, '.git'), { recursive: true });
  const basitDosya = path.join(dues, 'a.mjs');
  fs.writeFileSync(basitDosya, 'x');
  const basitOrtami = { home: ev, bul: () => null };
  assert.equal(duzenKapisi({ session_id: 'o-5', tool_name: 'Edit', tool_input: { file_path: basitDosya } }, basitOrtami), null);
  assert.equal(duzenKapisi({ tool_name: 'Edit', tool_input: { file_path: dosya } }, { home: ev }), null);
  assert.equal(duzenKapisi(null, { home: ev }), null);
});

test('duzenKapisi: get_diagnostics_for_file tek başına Serena incelemesi sayılmaz', (t) => {
  const ev = geciciDizin(t);
  const repo = path.join(ev, 'repo');
  fs.mkdirSync(path.join(repo, '.git'), { recursive: true });
  fs.mkdirSync(path.join(repo, '.serena'), { recursive: true });
  fs.writeFileSync(path.join(repo, '.serena', 'project.yml'), 'language_servers:\n- typescript\n');
  const dosya = path.join(repo, 'araclar', 'ornek.mjs');
  fs.mkdirSync(path.dirname(dosya), { recursive: true });
  fs.writeFileSync(dosya, 'export const x = 1;\n');
  const ortam = { home: ev, bul: (ad) => (ad === 'ripwire' ? { ad } : null) };
  assert.equal(duzenKapisi({ session_id: 'd-1', tool_name: 'mcp__serena__get_diagnostics_for_file', tool_input: { relative_path: 'araclar/ornek.mjs' } }, { home: ev, cwd: repo }), null);
  const ret = duzenKapisi({ session_id: 'd-1', tool_name: 'Edit', tool_input: { file_path: dosya } }, ortam);
  assert.ok(ret);
  assert.match(JSON.parse(ret).hookSpecificOutput.permissionDecisionReason, /Serena/);
  assert.equal(duzenKapisi({ session_id: 'd-1', tool_name: 'mcp__serena__get_symbols_overview', tool_input: { relative_path: 'araclar/ornek.mjs' } }, { home: ev, cwd: repo }), null);
  assert.equal(duzenKapisi({ session_id: 'd-1', tool_name: 'mcp__yerel-araclar__ripwire', tool_input: { eylem: 'etki', sembol: 'x' } }, { home: ev }), null);
  assert.equal(duzenKapisi({ session_id: 'd-1', tool_name: 'Edit', tool_input: { file_path: dosya } }, ortam), null);
});

test('duzenKapisi: ripwire eylem bazlı işaretler; fastsh run_batch cmds/jobs yazımları kapıya girer', (t) => {
  const ev = geciciDizin(t);
  const repo = path.join(ev, 'repo');
  fs.mkdirSync(path.join(repo, '.git'), { recursive: true });
  const dosya = path.join(repo, 'a.mjs');
  fs.writeFileSync(dosya, 'x');
  const ortam = { home: ev, bul: (ad) => (ad === 'ripwire' ? { ad } : null) };
  const duzen = (oturum) => duzenKapisi({ session_id: oturum, tool_name: 'Edit', tool_input: { file_path: dosya } }, ortam);
  assert.ok(duzen('r-1'));
  assert.ok(duzen('r-1'), 'onay bayrağı olmadan ikinci deneme de reddedilmeli');
  assert.equal(duzenKapisi({ session_id: 'r-1', tool_name: 'mcp__yerel-araclar__ripwire', tool_input: { eylem: 'oneri' } }, ortam), null);
  assert.ok(duzen('r-1'), 'oneri ripwire hazırlığı sayılmamalı');
  assert.equal(duzenKapisi({ session_id: 'r-1', tool_name: 'mcp__yerel-araclar__ripwire', tool_input: { eylem: 'etki', sembol: 'x' } }, ortam), null);
  assert.equal(duzen('r-1'), null);
  const jobs = duzenKapisi({ session_id: 'r-2', tool_name: 'mcp__fastsh__run_batch', tool_input: { cmds: ['npm test'], jobs: [{ cmd: 'printf x > a.mjs' }], cwd: repo } }, ortam);
  assert.ok(jobs, 'run_batch jobs yazımı kapıya girmeli');
  assert.match(JSON.parse(jobs).hookSpecificOutput.permissionDecisionReason, /fastsh yazma komutu.*ripwire/);
  const cmds = duzenKapisi({ session_id: 'r-3', tool_name: 'mcp__fastsh__run_batch', tool_input: { cmds: ['printf x > yeni.mjs'], cwd: repo } }, ortam);
  assert.ok(cmds, 'run_batch cmds yazımı kapıya girmeli');
  assert.equal(duzenKapisi({ session_id: 'r-3', tool_name: 'mcp__fastsh__run', tool_input: { cmd: 'printf x > log.txt', cwd: repo } }, ortam), null);
});

test('duzenKapisi: Serena sembolik düzenlemesi ve fastsh yazma komutu ripwire hazırlığı olmadan reddedilir', (t) => {
  const ev = geciciDizin(t);
  const repo = path.join(ev, 'repo');
  fs.mkdirSync(path.join(repo, '.git'), { recursive: true });
  const dosya = path.join(repo, 'a.mjs');
  fs.writeFileSync(dosya, 'x');
  const ortam = { home: ev, bul: (ad) => (ad === 'ripwire' ? { ad } : null) };
  const serena = duzenKapisi({ session_id: 's-1', tool_name: 'mcp__serena__replace_symbol_body', tool_input: { relative_path: 'a.mjs' }, cwd: repo }, ortam);
  assert.ok(serena, 'Serena düzenlemesi ripwire hazırlığı olmadan reddedilmeli');
  assert.match(JSON.parse(serena).hookSpecificOutput.permissionDecisionReason, /Serena düzenlemesi.*ripwire.*kod_ara/);
  assert.ok(duzenKapisi({ session_id: 's-1', tool_name: 'mcp__serena__replace_symbol_body', tool_input: { relative_path: 'a.mjs' }, cwd: repo }, ortam), 'onay bayrağı olmadan ikinci deneme de reddedilmeli');
  assert.equal(duzenKapisi({ session_id: 's-1', tool_name: 'mcp__yerel-araclar__ripwire', tool_input: { eylem: 'etki', sembol: 'x' } }, ortam), null);
  assert.equal(duzenKapisi({ session_id: 's-1', tool_name: 'mcp__serena__replace_symbol_body', tool_input: { relative_path: 'a.mjs' }, cwd: repo }, ortam), null);

  const fastsh = duzenKapisi({ session_id: 'f-1', tool_name: 'mcp__fastsh__run', tool_input: { cmd: 'printf x > a.mjs', cwd: repo } }, ortam);
  assert.ok(fastsh, 'fastsh yazma komutu ripwire hazırlığı olmadan reddedilmeli');
  assert.match(JSON.parse(fastsh).hookSpecificOutput.permissionDecisionReason, /fastsh yazma komutu.*ripwire.*kod_ara/);
  assert.ok(duzenKapisi({ session_id: 'f-1', tool_name: 'mcp__fastsh__run', tool_input: { cmd: 'printf x > a.mjs', cwd: repo } }, ortam), 'onay bayrağı olmadan ikinci deneme de reddedilmeli');
  assert.equal(duzenKapisi({ session_id: 'f-2', tool_name: 'mcp__fastsh__run', tool_input: { cmd: 'npm test', cwd: repo } }, ortam), null);
  assert.equal(duzenKapisi({ session_id: 'f-2', tool_name: 'mcp__fastsh__run', tool_input: { cmd: 'printf x > log.txt', cwd: repo } }, ortam), null);
});

test('--duzen-kapisi: stdin girdisiyle red/geç JSON çıktısı verir, bozuk girdide sessiz geçer', async (t) => {
  const ev = geciciDizin(t);
  const repo = path.join(ev, 'repo');
  fs.mkdirSync(path.join(repo, '.git'), { recursive: true });
  fs.mkdirSync(path.join(repo, '.serena'), { recursive: true });
  fs.writeFileSync(path.join(repo, '.serena', 'project.yml'), 'language_servers:\n- typescript\n');
  const dosya = path.join(repo, 'a.mjs');
  fs.writeFileSync(dosya, 'x');
  const betik = path.join(KOK, 'araclar', 'yerel', 'yerel-araclar.mjs');
  const ortam = { ...process.env, USERPROFILE: ev, HOME: ev };
  delete ortam.HOMEDRIVE;
  delete ortam.HOMEPATH;
  const girdi = JSON.stringify({ session_id: 'k-1', tool_name: 'Edit', tool_input: { file_path: dosya } });
  const s1 = await surecCalistir(betik, ['--duzen-kapisi'], girdi, ortam);
  assert.equal(s1.kod, 0, s1.hataCiktisi);
  assert.equal(JSON.parse(s1.cikti).hookSpecificOutput.permissionDecision, 'deny');
  const s2 = await surecCalistir(betik, ['--duzen-kapisi'], girdi, ortam);
  assert.equal(s2.kod, 0);
  assert.equal(JSON.parse(s2.cikti).hookSpecificOutput.permissionDecision, 'deny');
  const s3 = await surecCalistir(betik, ['--duzen-kapisi'], '{bozuk', ortam);
  assert.equal(s3.kod, 0);
  assert.equal(s3.cikti.trim(), '');
});
