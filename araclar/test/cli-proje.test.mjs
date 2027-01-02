import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { bolumleriOku, bolumleriCoz, secimAyristir, secimiCoz, projeCalistir, projePlanla, projeKur, projeKaldir, projeTemizle, projeRaporMetni } from '../cli-proje.mjs';
import { katalogOku } from '../proje-kur.mjs';
import { manifestOku } from '../skills-yukle.mjs';

const CLI = fileURLToPath(new URL('../cli.mjs', import.meta.url));
const SURUM_KOMUTU = [process.execPath, '--version'];

function gecici(t, onek) {
  const dizin = fs.mkdtempSync(path.join(os.tmpdir(), onek + '-'));
  t.after(() => fs.rmSync(dizin, { recursive: true, force: true }));
  return dizin;
}

// Fixture JSON'u <dizin>/<ad>.json olarak yazar ve yolunu döner.
function sablon(dizin, ad, veri) {
  fs.mkdirSync(dizin, { recursive: true });
  const yol = path.join(dizin, ad + '.json');
  fs.writeFileSync(yol, JSON.stringify(veri, null, 2) + '\n', 'utf8');
  return yol;
}

function beceriOlustur(kok, ad) {
  fs.mkdirSync(path.join(kok, ad), { recursive: true });
  fs.writeFileSync(path.join(kok, ad, 'SKILL.md'), '---\nname: ' + ad + '\n---\n', 'utf8');
}

// Çevrimdışı fixture: iki bölüm, komut adımlı katalog kayıtları ve yerel dizin paketi (ağ gerektirmez).
function ortam(t) {
  const dizin = gecici(t, 'cli-proje-');
  const proje = path.join(dizin, 'proje');
  fs.mkdirSync(proje);
  const paketKoku = path.join(dizin, 'paketler');
  beceriOlustur(path.join(paketKoku, 'dene'), 'beceri-a');
  beceriOlustur(path.join(paketKoku, 'dene'), 'beceri-b');
  beceriOlustur(path.join(paketKoku, 'dene-ek'), 'beceri-c');
  const bolumlerYolu = sablon(dizin, 'bolumler', { surum: 1, bolumler: [
    { no: '90', dizin: '90-dene', ad: 'Dene', paket: 'dene', ekPaketler: ['dene-ek'], sonAdimlar: ['Deneme son adımı'] },
    { no: '91', dizin: '91-tek', ad: 'Tek', paket: '', sonAdimlar: [] }
  ] });
  const kayit = (ad, bolum, takmaAdlar) => ({ ad, bolum, takmaAdlar, adimlar: [{ tip: 'komut', komut: SURUM_KOMUTU }], dogrula: [{ tip: 'komut', komut: SURUM_KOMUTU }] });
  const katalogYolu = sablon(dizin, 'katalog', { surum: 1, kayitlar: [kayit('ornek-komut', '90', ['ornek']), kayit('tek-kayit', '91')], dislananlar: [{ ad: 'dislanan-dene', bolum: '90', repo: 'https://ornek/y', neden: 'test dışlanan' }] });
  return { proje, paketKoku, bolumlerYolu, katalogYolu, secenek: { proje, platform: 'zcode', bolumlerYolu, katalogYolu, paketKoku } };
}

test('bolumleriOku: kayıt defterini doğrular; yinelenen numara ve dizin uyumsuzluğu reddedilir', (t) => {
  const gecerli = ortam(t).bolumlerYolu;
  assert.equal(bolumleriOku(gecerli).bolumler.length, 2);
  const bozukDizini = gecici(t, 'bolumler-');
  const bozuk = sablon(bozukDizini, 'b', { surum: 1, bolumler: [{ no: '05', dizin: '05-a', ad: 'A' }, { no: '05', dizin: '05-b', ad: 'B' }] });
  assert.throws(() => bolumleriOku(bozuk), /yinelenen no/);
  sablon(bozukDizini, 'b', { surum: 1, bolumler: [{ no: '05', dizin: 'yanlis-a', ad: 'A' }] });
  assert.throws(() => bolumleriOku(bozuk), /numarayla başlamalı/);
  sablon(bozukDizini, 'b', { surum: 2, bolumler: [] });
  assert.throws(() => bolumleriOku(bozuk), /sürüm 1/);
});

test('bolumleriCoz ve secimAyristir: virgüllü bölüm listesi ve üç seçim biçimi', () => {
  const bolumler = bolumleriOku().bolumler;
  assert.deepEqual(bolumleriCoz(bolumler, '08,09,08').map((b) => b.no), ['08', '09']);
  assert.throws(() => bolumleriCoz(bolumler, ''), /--bolum gerekli/);
  assert.throws(() => bolumleriCoz(bolumler, '99'), /bölüm tanımsız/);
  assert.deepEqual(secimAyristir(''), { tip: 'hepsi', adlar: [] });
  assert.deepEqual(secimAyristir('HEPSI'), { tip: 'hepsi', adlar: [] });
  assert.deepEqual(secimAyristir('hic'), { tip: 'hic', adlar: [] });
  assert.deepEqual(secimAyristir(' sculta, humanoit-body '), { tip: 'adlar', adlar: ['sculta', 'humanoit-body'] });
  assert.throws(() => secimAyristir(' , '), /--secim geçersiz/);
});

test('secimiCoz: hepsi, hic ve ad seçimi katalog ile paket becerilerine çözülür; başka bölümün adı reddedilir', (t) => {
  const o = ortam(t);
  const katalog = katalogOku(o.katalogYolu);
  const bolumler = bolumleriOku(o.bolumlerYolu).bolumler.filter((b) => b.no === '90');
  const coz = (secim) => secimiCoz({ katalog, bolumler, secim, proje: o.proje, paketKoku: o.paketKoku });
  const hepsi = coz({ tip: 'hepsi', adlar: [] });
  assert.deepEqual(hepsi.kayitlar.map((k) => k.ad), ['ornek-komut']);
  assert.deepEqual(hepsi.paketler, [{ paket: 'dene', beceriler: null }]);
  assert.deepEqual(coz({ tip: 'hic', adlar: [] }), { kayitlar: [], paketler: [] });
  const adlar = coz({ tip: 'adlar', adlar: ['ornek', 'beceri-b', 'beceri-b'] });
  assert.deepEqual(adlar.kayitlar.map((k) => k.ad), ['ornek-komut']);
  assert.deepEqual(adlar.paketler, [{ paket: 'dene', beceriler: ['beceri-b'] }]);
  assert.deepEqual(coz({ tip: 'adlar', adlar: ['dene'] }).paketler, [{ paket: 'dene', beceriler: null }]);
  // Yalnız katalog adı içeren seçim paket kökünü hiç okumaz: klon (ağ) gerektirmez.
  const yalnizKatalog = secimiCoz({ katalog, bolumler, secim: { tip: 'adlar', adlar: ['ornek'] }, proje: o.proje, paketKoku: path.join(o.proje, 'paket-yok') });
  assert.deepEqual(yalnizKatalog, { kayitlar: [katalog.kayitlar[0]], paketler: [] });
  assert.throws(() => coz({ tip: 'adlar', adlar: ['tek-kayit'] }), /seçilen bölümde değil: tek-kayit \(bölüm 91/);
  assert.throws(() => coz({ tip: 'adlar', adlar: ['yok-boyle-ad'] }), /seçim bulunamadı: yok-boyle-ad/);
});

test('ekPaketler: bölümün ek paketi hepsi dışında kalır; ad seçimi ek paketi ve becerisini çözer', (t) => {
  const o = ortam(t);
  const katalog = katalogOku(o.katalogYolu);
  const bolumler = bolumleriOku(o.bolumlerYolu).bolumler.filter((b) => b.no === '90');
  const coz = (secim) => secimiCoz({ katalog, bolumler, secim, proje: o.proje, paketKoku: o.paketKoku });
  assert.deepEqual(coz({ tip: 'hepsi', adlar: [] }).paketler, [{ paket: 'dene', beceriler: null }]);
  assert.deepEqual(coz({ tip: 'adlar', adlar: ['dene-ek'] }).paketler, [{ paket: 'dene-ek', beceriler: null }]);
  assert.deepEqual(coz({ tip: 'adlar', adlar: ['dene', 'dene-ek'] }).paketler, [
    { paket: 'dene', beceriler: null },
    { paket: 'dene-ek', beceriler: null }
  ]);
  assert.deepEqual(coz({ tip: 'adlar', adlar: ['beceri-c'] }).paketler, [{ paket: 'dene-ek', beceriler: ['beceri-c'] }]);
});

test('ekPaketler: yinelenen paket adı ve bozuk dizi kayıt defterinde reddedilir; 06 oyun bölümü ek paketleri listeler', (t) => {
  const bolumler = bolumleriOku().bolumler;
  const oyun = bolumler.find((b) => b.no === '06');
  assert.deepEqual(oyun.ekPaketler, ['oyun-godot', 'oyun-unity', 'oyun-unreal', 'oyun-web', 'oyun-diger', 'oyun-ekstra']);
  const liste = spawnSync(process.execPath, [CLI, 'proje', 'liste', '--bolum', '06'], { encoding: 'utf8' });
  assert.equal(liste.status, 0, liste.stderr);
  assert.match(liste.stdout, /Ek paketler: oyun-godot/);
  const yinelenen = sablon(gecici(t, 'bolumler-ek-'), 'b', { surum: 1, bolumler: [{ no: '90', dizin: '90-dene', ad: 'Dene', paket: 'dene', ekPaketler: ['dene'], sonAdimlar: [] }] });
  assert.throws(() => bolumleriOku(yinelenen), /yinelenen paket: dene/);
  const bozukDizi = sablon(gecici(t, 'bolumler-ek-'), 'b', { surum: 1, bolumler: [{ no: '90', dizin: '90-dene', ad: 'Dene', paket: 'dene', ekPaketler: [' '], sonAdimlar: [] }] });
  assert.throws(() => bolumleriOku(bozukDizi), /ekPaketler dizisi/);
});

test('birlikteOlmaz: aynı seçimde yasaklı paket çifti reddedilir; kayıt defteri bilinmeyen paketi reddeder', (t) => {
  const o = ortam(t);
  const kayit = JSON.parse(fs.readFileSync(o.bolumlerYolu, 'utf8'));
  kayit.bolumler[0].birlikteOlmaz = [['dene', 'dene-ek']];
  const yol = sablon(gecici(t, 'bolumler-cakisma-'), 'b', kayit);
  const bolumler = bolumleriOku(yol).bolumler;
  const katalog = katalogOku(o.katalogYolu);
  const coz = (adlar) => secimiCoz({ katalog, bolumler, secim: { tip: 'adlar', adlar }, proje: o.proje, paketKoku: o.paketKoku });
  assert.throws(() => coz(['dene', 'dene-ek']), /birlikte seçilemez/);
  assert.deepEqual(coz(['dene-ek']).paketler, [{ paket: 'dene-ek', beceriler: null }]);
  assert.deepEqual(bolumleriOku().bolumler.find((b) => b.no === '13').birlikteOlmaz, [['mobil-uygulama', 'mobil-uygulama-argent']]);
  const bozuk = sablon(gecici(t, 'bolumler-cakisma-'), 'b', { surum: 1, bolumler: [{ no: '90', dizin: '90-dene', ad: 'Dene', paket: 'dene', ekPaketler: ['dene-ek'], birlikteOlmaz: [['dene', 'yok']], sonAdimlar: [] }] });
  assert.throws(() => bolumleriOku(bozuk), /birlikteOlmaz paketleri/);
});

test('lisans onayı: lisanslı paket planda görünür, kur onaysız reddeder, onayla kurar', async (t) => {
  const o = ortam(t);
  sablon(o.paketKoku, 'dene', { paket: 'dene', kaynaklar: [{ repo: 'https://ornek/dene', hepsi: true }], lisans: 'Deneme ORA 1.0' });
  const bolumler = bolumleriOku(o.bolumlerYolu).bolumler.filter((b) => b.no === '90');
  const katalog = katalogOku(o.katalogYolu);
  const ortak = { bolumler, katalog, secim: { tip: 'adlar', adlar: ['dene'] }, proje: o.proje, platform: 'zcode', paketKoku: o.paketKoku };
  const plan = projePlanla(ortak);
  assert.deepEqual(plan.lisanslar, [{ paket: 'dene', lisans: 'Deneme ORA 1.0' }]);
  await assert.rejects(() => projeKur(ortak), /lisans onayı gerekli/);
  const r = await projeKur({ ...ortak, lisansOnayi: true });
  assert.equal(r.hata, '');
  assert.ok(r.paket.some((p) => p.paket === 'dene'));
});

test('agents-tr proje kur: katalog kaydını ve seçilen paket becerisini kurar, yinelenebilir, durum tam', async (t) => {
  const o = ortam(t);
  const ilk = await projeCalistir({ ...o.secenek, altKomut: 'kur', bolum: '90', secim: 'hepsi' });
  assert.equal(ilk.kod, 0, ilk.hata);
  assert.deepEqual(ilk.katalog.map((k) => [k.ad, k.durum]), [['ornek-komut', 'kuruldu']]);
  assert.deepEqual(ilk.paket[0].kuruldu, ['beceri-a', 'beceri-b']);
  assert.ok(fs.existsSync(path.join(o.proje, '.agents', 'skills', 'beceri-a', 'SKILL.md')));
  assert.equal(ilk.durum.find((k) => k.ad === 'ornek-komut').durum, 'ok');
  const ikinci = await projeCalistir({ ...o.secenek, altKomut: 'kur', bolum: '90', secim: 'ornek-komut,beceri-a' });
  assert.deepEqual(ikinci.katalog.map((k) => k.durum), ['zaten-yuklu']);
  assert.deepEqual(ikinci.paket[0].atlanan.map((a) => a.neden), ['ayni-ad']);
  const plan = await projeCalistir({ ...o.secenek, altKomut: 'plan', bolum: '90' });
  assert.equal(plan.katalog[0].mevcut, true);
  assert.deepEqual(plan.dislananlar.map((d) => d.ad), ['dislanan-dene']);
  assert.deepEqual(plan.sonAdimlar, ['Deneme son adımı']);
  assert.match(projeRaporMetni(plan), /seçim: hepsi/);
  assert.equal((await projeCalistir({ ...o.secenek, altKomut: 'durum' })).kod, 0);
});

test('agents-tr proje: --guncelle yüklü kaydı yeniler; --json, çok adlı kaldir ve temizle --kuru-calisma komut satırından çalışır', async (t) => {
  const o = ortam(t);
  const paketler = () => Object.keys(manifestOku(path.join(o.proje, '.agents')).paketler);
  await projeCalistir({ ...o.secenek, altKomut: 'kur', bolum: '90', secim: 'hepsi' });
  const yenilenen = await projeCalistir({ ...o.secenek, altKomut: 'kur', bolum: '90', secim: 'ornek-komut', guncelle: true });
  assert.deepEqual(yenilenen.katalog.map((k) => [k.ad, k.durum]), [['ornek-komut', 'kuruldu']]);
  const calistir = (args) => spawnSync(process.execPath, [CLI, 'proje', ...args, '--proje', o.proje, '--platform', 'zcode'], { encoding: 'utf8' });
  const json = calistir(['durum', '--json']);
  assert.equal(json.status, 0, json.stderr);
  assert.deepEqual(JSON.parse(json.stdout).durum.map((k) => [k.ad, k.durum]).sort(), [['dene', 'ok'], ['ornek-komut', 'ok']]);
  // Yüklü olmayan ad listedeyse hiçbir kayda dokunulmaz.
  const eksik = calistir(['kaldir', 'ornek-komut', 'yuklu-degil']);
  assert.equal(eksik.status, 1);
  assert.match(eksik.stderr, /yüklü değil: yuklu-degil/);
  assert.deepEqual(paketler().sort(), ['dene', 'ornek-komut']);
  const kaldir = calistir(['kaldir', 'ornek-komut', 'dene']);
  assert.equal(kaldir.status, 0, kaldir.stderr);
  assert.match(kaldir.stdout, /ornek-komut \(katalog\) — silinen/);
  assert.match(kaldir.stdout, /dene \(paket\) — silinen: beceri-[ab], beceri-[ab]/);
  assert.deepEqual(paketler(), []);
  const temiz = calistir(['temizle', '--kuru-calisma']);
  assert.equal(temiz.status, 0, temiz.stderr);
  assert.match(temiz.stdout, /proje temizle .* \(kuru çalışma\)/);
});

test('agents-tr proje kur: --secim verilmeden ve bilinmeyen alt komutta hata verir; doğrulama hatası kısa raporla döner', async (t) => {
  const o = ortam(t);
  await assert.rejects(projeCalistir({ ...o.secenek, altKomut: 'kur', bolum: '90' }), /kur için --secim verin/);
  await assert.rejects(projeCalistir({ ...o.secenek, altKomut: 'yok' }), /bilinmeyen alt komut: yok/);
  await assert.rejects(projeCalistir({ ...o.secenek, altKomut: 'plan', secim: 'hepsi' }), /--bolum gerekli/);
  await assert.rejects(projeCalistir({ ...o.secenek, altKomut: 'kur', bolum: '90', secim: 'tek-kayit' }), /seçilen bölümde değil/);
  const bozuk = sablon(o.paketKoku, 'bozuk', { surum: 1, kayitlar: [{ ad: 'bozuk-kayit', bolum: '90', adimlar: [{ tip: 'komut', komut: SURUM_KOMUTU }], dogrula: [{ tip: 'komut', komut: [process.execPath, '-e', 'process.exit(3)'] }] }] });
  const sonuc = await projeCalistir({ ...o.secenek, altKomut: 'kur', bolum: '90', secim: 'hepsi', katalogYolu: bozuk });
  assert.equal(sonuc.kod, 1);
  assert.match(sonuc.hata, /doğrulama başarısız/);
  assert.equal(sonuc.durum[0].durum, 'dogrulama-hatasi');
  assert.match(projeRaporMetni(sonuc), /HATA \(kurulum durdu\)/);
  assert.equal((await projeCalistir({ ...o.secenek, altKomut: 'durum' })).kod, 1);
});

test('agents-tr proje kaldir ve temizle: yalnız kayıtlı kayıtları geri alır, paket becerisini siler', async (t) => {
  const o = ortam(t);
  await projeCalistir({ ...o.secenek, altKomut: 'kur', bolum: '90', secim: 'hepsi' });
  const kuru = projeTemizle({ proje: o.proje, platform: 'zcode', kuruCalisma: true });
  assert.equal(kuru.kaldirilan, 0);
  assert.equal(kuru.kalan, 2);
  assert.ok(fs.existsSync(path.join(o.proje, '.agents', 'skills', 'beceri-a', 'SKILL.md')));
  const kaldirilan = projeKaldir({ adlar: ['dene'], proje: o.proje, platform: 'zcode' });
  assert.deepEqual(kaldirilan[0].silinen.sort(), ['beceri-a', 'beceri-b']);
  assert.ok(!fs.existsSync(path.join(o.proje, '.agents', 'skills', 'beceri-b')));
  assert.throws(() => projeKaldir({ adlar: ['yuklu-degil'], proje: o.proje, platform: 'zcode' }), /yüklü değil/);
  const temiz = await projeCalistir({ ...o.secenek, altKomut: 'temizle' });
  assert.equal(temiz.temizlik.kaldirilan, 1);
  assert.deepEqual(manifestOku(path.join(o.proje, '.agents')).paketler, {});
});

test('cli proje: liste gerçek kayıt defterini listeler; plan ve kur komut satırından çalışır', (t) => {
  const liste = spawnSync(process.execPath, [CLI, 'proje', 'liste', '--bolum', '08'], { encoding: 'utf8' });
  assert.equal(liste.status, 0, liste.stderr);
  assert.match(liste.stdout, /Bölüm 08 — Arayüz tasarımı — dizin: 08-arayuz-tasarimi — paket: \(yok\)/);
  assert.match(liste.stdout, /impeccable \[kopyala/);
  const proje = gecici(t, 'cli-proje-cli-');
  const plan = spawnSync(process.execPath, [CLI, 'proje', 'plan', '--bolum', '08', '--proje', proje, '--platform', 'zcode'], { encoding: 'utf8' });
  assert.equal(plan.status, 0, plan.stderr);
  assert.match(plan.stdout, /agents-tr proje plan — bölüm 08/);
  assert.match(plan.stdout, /Dışlanan \(kurulmaz\): awesome-design-md/);
  const secimsiz = spawnSync(process.execPath, [CLI, 'proje', 'kur', '--bolum', '08', '--proje', proje, '--platform', 'zcode'], { encoding: 'utf8' });
  assert.equal(secimsiz.status, 1);
  assert.match(secimsiz.stderr, /kur için --secim verin/);
});

test('cli proje liste: taban ve ek paketlerin kaynak repolarını gösterir; 13/14 satır eşlemesi görünür', () => {
  const liste = spawnSync(process.execPath, [CLI, 'proje', 'liste', '--bolum', '13,14'], { encoding: 'utf8' });
  assert.equal(liste.status, 0, liste.stderr);
  assert.match(liste.stdout, /paket: mobil-uygulama \(1 kaynak: https:\/\/github\.com\/callstack\/agent-device\)/);
  assert.match(liste.stdout, /Ek paketler: mobil-uygulama-android \(1 kaynak: https:\/\/github\.com\/new-silvermoon\/awesome-android-agent-skills\), mobil-uygulama-argent \(1 kaynak: https:\/\/github\.com\/software-mansion\/argent\)/);
  assert.match(liste.stdout, /paket: mobil-magaza \(1 kaynak: https:\/\/github\.com\/mjmirza\/app-store-compliance\)/);
  assert.match(liste.stdout, /mobile-mcp.*\(https:\/\/github\.com\/mobile-next\/mobile-mcp\)/);
  assert.match(liste.stdout, /mobsf.*\(https:\/\/github\.com\/MobSF\/Mobile-Security-Framework-MobSF\)/);
});

test('agents-tr proje temizle: kalan kayıt çıkış koduna taşınır, kaldir geri alınamaz kaydı gösterir', async (t) => {
  const o = ortam(t);
  await projeCalistir({ ...o.secenek, altKomut: 'kur', bolum: '90', secim: 'hepsi' });
  const kalan = await projeCalistir({ ...o.secenek, altKomut: 'temizle', kuruCalisma: true });
  assert.equal(kalan.kod, 1);
  assert.equal(kalan.temizlik.kalan, 2);
  const temiz = await projeCalistir({ ...o.secenek, altKomut: 'temizle' });
  assert.equal(temiz.kod, 0);
  assert.equal(temiz.temizlik.kalan, 0);
});

test('global beceri ön kontrolü: eksikse plan/kur/durum uyarır ve kurulumu sürdürür, tamamsa sessiz geçer', async (t) => {
  const dizin = gecici(t, 'cli-proje-global-');
  const proje = path.join(dizin, 'proje');
  const ev = path.join(dizin, 'ev');
  fs.mkdirSync(proje);
  fs.mkdirSync(ev);
  const bolumlerYolu = sablon(dizin, 'bolumler', { surum: 1, bolumler: [
    { no: '03', dizin: '03-obsidian', ad: 'Obsidian', paket: '', globalOpsiyonel: 'obsidian-skills', globalBeceriler: ['obsidian-cli', 'obsidian-markdown'], sonAdimlar: [] }
  ] });
  const katalogYolu = sablon(dizin, 'katalog', { surum: 1, kayitlar: [
    { ad: 'obsidian-hafiza', bolum: '03', adimlar: [{ tip: 'komut', komut: SURUM_KOMUTU }], dogrula: [{ tip: 'komut', komut: SURUM_KOMUTU }] }
  ], dislananlar: [] });
  const ortak = { proje, platform: 'zcode', ev, bolumlerYolu, katalogYolu, paketKoku: path.join(dizin, 'paketler') };
  const planEksik = await projeCalistir({ ...ortak, altKomut: 'plan', bolum: '03' });
  assert.deepEqual(planEksik.globalKontrol[0].eksik, ['obsidian-cli', 'obsidian-markdown']);
  assert.match(projeRaporMetni(planEksik), /--opsiyoneller-ekle obsidian-skills/);
  const kurEksik = await projeCalistir({ ...ortak, altKomut: 'kur', bolum: '03', secim: 'hepsi' });
  assert.equal(kurEksik.kod, 0);
  assert.match(projeRaporMetni(kurEksik), /Global obsidian-skills eksik/);
  const durumEksik = await projeCalistir({ ...ortak, altKomut: 'durum' });
  assert.equal(durumEksik.kod, 0);
  assert.match(projeRaporMetni(durumEksik), /Global obsidian-skills eksik/);
  beceriOlustur(path.join(ev, '.agents', 'skills'), 'obsidian-cli');
  beceriOlustur(path.join(ev, '.agents', 'skills'), 'obsidian-markdown');
  const planTam = await projeCalistir({ ...ortak, altKomut: 'plan', bolum: '03' });
  assert.deepEqual(planTam.globalKontrol[0].eksik, []);
  assert.doesNotMatch(projeRaporMetni(planTam), /Global obsidian-skills eksik/);
  const durumTam = await projeCalistir({ ...ortak, altKomut: 'durum' });
  assert.doesNotMatch(projeRaporMetni(durumTam), /Global obsidian-skills eksik/);
});

test('proje durum: kaydı yarım ama dosyaları tam olan kayıt için tazeleme notu yazar', () => {
  const durumlar = [{ ad: 'demo', durum: 'ok', kayit: 'yarim', eksik: [], degisen: [] }, { ad: 'diger', durum: 'ok', kayit: 'ok', eksik: [], degisen: [] }];
  const metin = projeRaporMetni({ komut: 'durum', proje: 'p', durum: durumlar, globalKontrol: [] });
  assert.match(metin, /demo — ok — tam \(kayıt: yarim; kur --guncelle tazeler\)/);
  assert.match(metin, /diger — ok — tam$/);
});
