import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { manifestOku, manifestPaketOku, manifestKayitTuru, paketKaldir, paketleriTemizle, paketYukle, paketAdiGecerliMi } from '../skills-yukle.mjs';

function gecici(t) {
  const dizin = fs.mkdtempSync(path.join(os.tmpdir(), 'skills-yukle-'));
  t.after(() => fs.rmSync(dizin, { recursive: true, force: true }));
  return dizin;
}

function beceriOlustur(kok, ad) {
  const dizin = path.join(kok, ad);
  fs.mkdirSync(dizin, { recursive: true });
  fs.writeFileSync(path.join(dizin, 'SKILL.md'), '---\nname: ' + ad + '\n---\n', 'utf8');
}

function ortam(t) {
  const dizin = gecici(t);
  const paketKoku = path.join(dizin, 'packs');
  const hedefKok = path.join(dizin, 'repo', '.agents');
  beceriOlustur(path.join(paketKoku, 'oyun'), 'godot-2d');
  beceriOlustur(path.join(paketKoku, 'oyun'), 'unity-physics');
  beceriOlustur(path.join(paketKoku, 'video'), 'brag');
  return { dizin, paketKoku, hedefKok };
}

test('paketYukle: becerileri verilen proje dizinine yükler; secim yalnız adı verilen beceriyi kurar', (t) => {
  const { dizin, paketKoku } = ortam(t);
  const proje = path.join(dizin, 'seçili-proje');
  fs.mkdirSync(proje, { recursive: true });
  const hedefKok = path.join(proje, '.agents');
  paketYukle({ paket: 'video', paketKoku, hedefKok });
  assert.ok(fs.existsSync(path.join(hedefKok, 'skills', 'brag', 'SKILL.md')));
  assert.ok(fs.existsSync(path.join(hedefKok, 'tr-yukleme.json')));
  assert.ok(!fs.existsSync(path.join(dizin, 'repo', '.agents', 'skills', 'brag')));
  const secilmeyen = paketYukle({ paket: 'oyun', paketKoku, hedefKok, secim: ['yok-böyle-beceri'] });
  assert.deepEqual(secilmeyen.tasinan, []);
  assert.ok(!fs.existsSync(path.join(hedefKok, 'skills', 'godot-2d')));
  const secili = paketYukle({ paket: 'oyun', paketKoku, hedefKok, secim: ['godot-2d'] });
  assert.deepEqual(secili.tasinan, ['godot-2d']);
  assert.ok(fs.existsSync(path.join(hedefKok, 'skills', 'godot-2d', 'SKILL.md')));
  assert.ok(!fs.existsSync(path.join(hedefKok, 'skills', 'unity-physics')));
  assert.deepEqual(manifestOku(hedefKok).paketler.oyun.beceriler, ['godot-2d']);
});

test('paketYukle: sembolik bağlantı içeren beceriyi reddeder', (t) => {
  const { dizin, paketKoku, hedefKok } = ortam(t);
  const kaynak = path.join(paketKoku, 'oyun', 'godot-2d');
  const hedef = path.join(dizin, 'gizli.txt');
  fs.writeFileSync(hedef, 'gizli', 'utf8');
  try { fs.symlinkSync(hedef, path.join(kaynak, 'bag'), 'file'); } catch (e) { t.skip('sembolik bağlantı oluşturulamadı: ' + (e.code || e.message)); return; }
  assert.throws(() => paketYukle({ paket: 'oyun', paketKoku, hedefKok, secim: ['godot-2d'] }), /sembolik bağlantı reddedildi/);
});

test('paketAdiGecerliMi: yol ve tire ile başlayan adları reddeder', () => {
  assert.equal(paketAdiGecerliMi('oyun'), true);
  assert.equal(paketAdiGecerliMi('seo-geo'), true);
  assert.equal(paketAdiGecerliMi('../x'), false);
  assert.equal(paketAdiGecerliMi('-x'), false);
  assert.equal(paketAdiGecerliMi('.'), false);
});

test('paketYukle: becerileri hedefe kopyalar ve manifest yazar', (t) => {
  const { paketKoku, hedefKok } = ortam(t);
  const sonuc = paketYukle({ paket: 'oyun', paketKoku, hedefKok });
  assert.deepEqual(sonuc.tasinan, ['godot-2d', 'unity-physics']);
  assert.ok(fs.existsSync(path.join(hedefKok, 'skills', 'godot-2d', 'SKILL.md')));
  assert.ok(fs.existsSync(path.join(hedefKok, 'tr-yukleme.json')));
  assert.deepEqual(manifestOku(hedefKok).paketler.oyun.beceriler, ['godot-2d', 'unity-physics']);
});

test('paketYukle: güncelleme seçeneği aynı paketin becerisini yeniler', (t) => {
  const { paketKoku, hedefKok } = ortam(t);
  paketYukle({ paket: 'oyun', paketKoku, hedefKok });
  fs.writeFileSync(path.join(paketKoku, 'oyun', 'godot-2d', 'SKILL.md'), '---\nname: godot-2d\n---\nyeni\n', 'utf8');
  const once = paketYukle({ paket: 'oyun', paketKoku, hedefKok });
  assert.deepEqual(once.atlanan, [
    { beceri: 'godot-2d', neden: 'ayni-ad' },
    { beceri: 'unity-physics', neden: 'ayni-ad' }
  ]);
  const sonra = paketYukle({ paket: 'oyun', paketKoku, hedefKok, zorla: true });
  assert.deepEqual(sonra.tasinan, ['godot-2d', 'unity-physics']);
  assert.match(fs.readFileSync(path.join(hedefKok, 'skills', 'godot-2d', 'SKILL.md'), 'utf8'), /yeni/);
});

test('paketKaldir: özeti kayıtlı olmayan beceriyi silmez', (t) => {
  const { hedefKok } = ortam(t);
  beceriOlustur(path.join(hedefKok, 'skills'), 'elle-beceri');
  fs.writeFileSync(path.join(hedefKok, 'tr-yukleme.json'), JSON.stringify({
    surum: 1,
    paketler: { 'eski-paket': { tur: 'skills-yukle', beceriler: ['elle-beceri'], ozetler: {} } }
  }), 'utf8');
  const sonuc = paketKaldir({ paket: 'eski-paket', hedefKok });
  assert.deepEqual(sonuc.silinen, []);
  assert.deepEqual(sonuc.atlanan, [{ beceri: 'elle-beceri', neden: 'ozet-yok' }]);
  assert.ok(fs.existsSync(path.join(hedefKok, 'skills', 'elle-beceri', 'SKILL.md')));
  assert.ok(JSON.parse(fs.readFileSync(path.join(hedefKok, 'tr-yukleme.json'), 'utf8')).paketler['eski-paket']);
});

test('paketYukle: yönetilmeyen mevcut beceriye dokunmaz', (t) => {
  const { paketKoku, hedefKok } = ortam(t);
  beceriOlustur(path.join(hedefKok, 'skills'), 'godot-2d');
  fs.writeFileSync(path.join(hedefKok, 'skills', 'godot-2d', 'KULLANICI.txt'), 'korunur', 'utf8');
  const sonuc = paketYukle({ paket: 'oyun', paketKoku, hedefKok });
  assert.deepEqual(sonuc.tasinan, ['unity-physics']);
  assert.deepEqual(sonuc.atlanan, [{ beceri: 'godot-2d', neden: 'yonetilmiyor' }]);
  assert.ok(fs.existsSync(path.join(hedefKok, 'skills', 'godot-2d', 'KULLANICI.txt')));
});

test('paketKaldir: yalnız kendi kaydettiği becerileri siler', (t) => {
  const { paketKoku, hedefKok } = ortam(t);
  beceriOlustur(path.join(hedefKok, 'skills'), 'elle');
  paketYukle({ paket: 'oyun', paketKoku, hedefKok });
  const sonuc = paketKaldir({ paket: 'oyun', hedefKok });
  assert.deepEqual(sonuc.silinen, ['godot-2d', 'unity-physics']);
  assert.ok(!fs.existsSync(path.join(hedefKok, 'skills', 'godot-2d')));
  assert.ok(fs.existsSync(path.join(hedefKok, 'skills', 'elle', 'SKILL.md')));
  assert.deepEqual(manifestOku(hedefKok).paketler, {});
});

test('paketKaldir: dizin dışına çıkan veya kullanıcı dosyası eklenmiş beceriyi silmez', (t) => {
  const { paketKoku, hedefKok } = ortam(t);
  paketYukle({ paket: 'oyun', paketKoku, hedefKok });
  fs.writeFileSync(path.join(hedefKok, 'skills', 'godot-2d', 'KULLANICI.txt'), 'ek', 'utf8');
  const sonuc = paketKaldir({ paket: 'oyun', hedefKok });
  assert.deepEqual(sonuc.silinen, ['unity-physics']);
  assert.deepEqual(sonuc.atlanan, [{ beceri: 'godot-2d', neden: 'degismis' }]);
  assert.ok(fs.existsSync(path.join(hedefKok, 'skills', 'godot-2d', 'KULLANICI.txt')));
  const manifestYolu = path.join(hedefKok, 'tr-yukleme.json');
  const manifest = JSON.parse(fs.readFileSync(manifestYolu, 'utf8'));
  manifest.paketler.oyun.beceriler.push('../disari');
  fs.writeFileSync(manifestYolu, JSON.stringify(manifest), 'utf8');
  assert.throws(() => paketKaldir({ paket: 'oyun', hedefKok }), /geçersiz beceri adı/);
});

test('manifest: kaynak yolunda dizin dışına çıkışı reddeder', (t) => {
  const { dizin, hedefKok } = ortam(t);
  const manifestKoku = path.join(dizin, 'manifestler');
  fs.mkdirSync(manifestKoku, { recursive: true });
  for (const [ad, kaynak] of [
    ['disari', { repo: 'https://ornek/x', yol: '../x', beceri: 'x' }],
    ['beceri', { repo: 'https://ornek/x', beceri: '../x' }],
    ['haric', { repo: 'https://ornek/x', hepsi: true, haric: ['../x'] }]
  ]) {
    fs.writeFileSync(path.join(manifestKoku, ad + '.json'), JSON.stringify({ paket: ad, kaynaklar: [kaynak] }), 'utf8');
    assert.throws(() => paketYukle({ paket: ad, paketKoku: manifestKoku, hedefKok }), /geçersiz/);
  }
});

test('paketYukle: kuru çalışma dosya ve manifest yazmaz', (t) => {
  const { paketKoku, hedefKok } = ortam(t);
  const sonuc = paketYukle({ paket: 'video', paketKoku, hedefKok, kuruCalisma: true });
  assert.deepEqual(sonuc.tasinan, ['brag']);
  assert.ok(!fs.existsSync(path.join(hedefKok, 'skills', 'brag')));
  assert.ok(!fs.existsSync(path.join(hedefKok, 'tr-yukleme.json')));
});

test('paketYukle: manifestteki upstream kaynaktan beceriyi klonlar ve listeler', (t) => {
  const { dizin, hedefKok } = ortam(t);
  const kaynak = path.join(dizin, 'kaynak');
  beceriOlustur(kaynak, 'demo-beceri');
  fs.mkdirSync(path.join(kaynak, 'demo-beceri', 'plugins'), { recursive: true });
  fs.writeFileSync(path.join(kaynak, 'demo-beceri', 'plugins', 'gereksiz.txt'), 'x', 'utf8');
  fs.mkdirSync(path.join(kaynak, 'demo-beceri', 'alt', 'agir'), { recursive: true });
  fs.writeFileSync(path.join(kaynak, 'demo-beceri', 'alt', 'agir', 'buyuk.bin'), 'x', 'utf8');
  fs.writeFileSync(path.join(kaynak, 'demo-beceri', 'alt', 'hafif.txt'), 'x', 'utf8');
  execFileSync('git', ['init', '-q'], { cwd: kaynak });
  execFileSync('git', ['add', '.'], { cwd: kaynak });
  execFileSync('git', ['-c', 'user.name=test', '-c', 'user.email=test@example.com', 'commit', '-q', '-m', 'ilk'], { cwd: kaynak });
  const manifestKoku = path.join(dizin, 'manifestler');
  fs.mkdirSync(manifestKoku, { recursive: true });
  fs.writeFileSync(path.join(manifestKoku, 'demo.json'), JSON.stringify({ paket: 'demo', kaynaklar: [{ repo: kaynak, beceri: 'demo-beceri', haric: ['plugins', 'alt/agir'] }] }), 'utf8');
  assert.equal(manifestPaketOku(manifestKoku, 'demo').kaynaklar.length, 1);
  const sonuc = paketYukle({ paket: 'demo', paketKoku: manifestKoku, hedefKok });
  assert.deepEqual(sonuc.tasinan, ['demo-beceri']);
  assert.ok(fs.existsSync(path.join(hedefKok, 'skills', 'demo-beceri', 'SKILL.md')));
  assert.ok(!fs.existsSync(path.join(hedefKok, 'skills', 'demo-beceri', 'plugins')));
  assert.ok(!fs.existsSync(path.join(hedefKok, 'skills', 'demo-beceri', 'alt', 'agir')));
  assert.ok(fs.existsSync(path.join(hedefKok, 'skills', 'demo-beceri', 'alt', 'hafif.txt')));
  const commit = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: kaynak, encoding: 'utf8' }).trim();
  const manifest = JSON.parse(fs.readFileSync(path.join(hedefKok, 'tr-yukleme.json'), 'utf8'));
  assert.equal(manifest.paketler.demo.commitler[kaynak], commit);
});

test('paketYukle: manifest uyarısı sonuca taşınır, geçersiz uyarı reddedilir', (t) => {
  const { dizin, hedefKok } = ortam(t);
  const kaynak = path.join(dizin, 'kaynak-uyari');
  beceriOlustur(kaynak, 'uyari-beceri');
  execFileSync('git', ['init', '-q'], { cwd: kaynak });
  execFileSync('git', ['add', '.'], { cwd: kaynak });
  execFileSync('git', ['-c', 'user.name=test', '-c', 'user.email=test@example.com', 'commit', '-q', '-m', 'ilk'], { cwd: kaynak });
  const manifestKoku = path.join(dizin, 'manifestler-uyari');
  fs.mkdirSync(manifestKoku, { recursive: true });
  fs.writeFileSync(path.join(manifestKoku, 'demo.json'), JSON.stringify({ paket: 'demo', kaynaklar: [{ repo: kaynak, beceri: 'uyari-beceri', uyari: 'Bu beceri proje dışına yazar; onay gerekir.' }] }), 'utf8');
  const sonuc = paketYukle({ paket: 'demo', paketKoku: manifestKoku, hedefKok });
  assert.deepEqual(sonuc.uyarilar, ['Bu beceri proje dışına yazar; onay gerekir.']);
  fs.writeFileSync(path.join(manifestKoku, 'demo.json'), JSON.stringify({ paket: 'demo', kaynaklar: [{ repo: kaynak, beceri: 'uyari-beceri', uyari: 42 }] }), 'utf8');
  assert.throws(() => paketYukle({ paket: 'demo', paketKoku: manifestKoku, hedefKok }), /geçersiz uyarı/);
});

test('paketYukle: kayıt türünü yazar ve proje-kur kaydıyla ad çakışmasını reddeder', (t) => {
  const { paketKoku, hedefKok } = ortam(t);
  paketYukle({ paket: 'oyun', paketKoku, hedefKok });
  const manifest = JSON.parse(fs.readFileSync(path.join(hedefKok, 'tr-yukleme.json'), 'utf8'));
  assert.equal(manifest.paketler.oyun.tur, 'skills-yukle');
  const cakisan = { surum: 1, paketler: { video: { tur: 'proje-kur', beceriler: ['brag'], ozetler: {} } } };
  fs.writeFileSync(path.join(hedefKok, 'tr-yukleme.json'), JSON.stringify(cakisan), 'utf8');
  assert.throws(() => paketYukle({ paket: 'video', paketKoku, hedefKok }), /proje-kur kaydıyla çakışıyor/);
  const korunan = JSON.parse(fs.readFileSync(path.join(hedefKok, 'tr-yukleme.json'), 'utf8'));
  assert.equal(korunan.paketler.video.tur, 'proje-kur');
});

test('paketKaldir: proje-kur kaydını silmeyi reddeder', (t) => {
  const { hedefKok } = ortam(t);
  fs.mkdirSync(hedefKok, { recursive: true });
  const manifest = { surum: 1, paketler: { 'proje-kaydi': { tur: 'proje-kur', beceriler: ['elle'], ozetler: {} } } };
  fs.writeFileSync(path.join(hedefKok, 'tr-yukleme.json'), JSON.stringify(manifest), 'utf8');
  assert.throws(() => paketKaldir({ paket: 'proje-kaydi', hedefKok }), /proje-kur ile kurulmuş/);
  const sonra = JSON.parse(fs.readFileSync(path.join(hedefKok, 'tr-yukleme.json'), 'utf8'));
  assert.ok(sonra.paketler['proje-kaydi']);
});

test('paketYukle + paketKaldir: proje-kur becerisine dokunmaz, ortak manifesti korur', (t) => {
  const { paketKoku, hedefKok } = ortam(t);
  beceriOlustur(path.join(hedefKok, 'skills'), 'ortak');
  beceriOlustur(path.join(paketKoku, 'karma'), 'ortak');
  beceriOlustur(path.join(paketKoku, 'karma'), 'yeni');
  fs.mkdirSync(hedefKok, { recursive: true });
  fs.writeFileSync(path.join(hedefKok, 'tr-yukleme.json'), JSON.stringify({ surum: 1, paketler: {
    'demo-kayit': { tur: 'proje-kur', beceriler: ['ortak'], mcp: [{ ad: 'x' }], pipPaketleri: [{ paket: 'p', venv: 'v' }], npmPaketleri: ['n'], indirilenler: ['i'], ozetler: {} }
  } }), 'utf8');
  const sonuc = paketYukle({ paket: 'karma', paketKoku, hedefKok });
  assert.deepEqual(sonuc.tasinan, ['yeni']);
  assert.deepEqual(sonuc.atlanan, [{ beceri: 'ortak', neden: 'baska-paket' }]);
  const manifest = JSON.parse(fs.readFileSync(path.join(hedefKok, 'tr-yukleme.json'), 'utf8'));
  assert.equal(manifest.paketler['demo-kayit'].tur, 'proje-kur');
  assert.deepEqual(manifest.paketler['demo-kayit'].mcp, [{ ad: 'x' }]);
  assert.deepEqual(manifest.paketler['demo-kayit'].pipPaketleri, [{ paket: 'p', venv: 'v' }]);
  assert.deepEqual(manifest.paketler['demo-kayit'].npmPaketleri, ['n']);
  assert.deepEqual(manifest.paketler['demo-kayit'].indirilenler, ['i']);
  assert.equal(manifest.paketler.karma.tur, 'skills-yukle');
  assert.deepEqual(manifest.paketler.karma.beceriler, ['yeni']);
  const silme = paketKaldir({ paket: 'karma', hedefKok });
  assert.deepEqual(silme.silinen, ['yeni']);
  assert.ok(fs.existsSync(path.join(hedefKok, 'skills', 'ortak', 'SKILL.md')));
  const sonra = JSON.parse(fs.readFileSync(path.join(hedefKok, 'tr-yukleme.json'), 'utf8'));
  assert.ok(sonra.paketler['demo-kayit']);
  assert.equal(sonra.paketler.karma, undefined);
});

test('paketYukle: hepsi/desen doğrulaması ve boş desen hatası', (t) => {
  const { dizin, hedefKok } = ortam(t);
  const kaynak = path.join(dizin, 'kaynak-desen');
  beceriOlustur(kaynak, 'demo-beceri');
  execFileSync('git', ['init', '-q'], { cwd: kaynak });
  execFileSync('git', ['add', '.'], { cwd: kaynak });
  execFileSync('git', ['-c', 'user.name=test', '-c', 'user.email=test@example.com', 'commit', '-q', '-m', 'ilk'], { cwd: kaynak });
  const manifestKoku = path.join(dizin, 'manifestler-desen');
  fs.mkdirSync(manifestKoku, { recursive: true });
  const yaz = (kaynaklar) => fs.writeFileSync(path.join(manifestKoku, 'demo.json'), JSON.stringify({ paket: 'demo', kaynaklar }), 'utf8');
  yaz([{ repo: kaynak, hepsi: true, beceri: 'demo-beceri' }]);
  assert.throws(() => paketYukle({ paket: 'demo', paketKoku: manifestKoku, hedefKok }), /hepsi:true ile beceri/);
  yaz([{ repo: kaynak, hepsi: false }]);
  assert.throws(() => paketYukle({ paket: 'demo', paketKoku: manifestKoku, hedefKok }), /hepsi:false için beceri/);
  yaz([{ repo: kaynak, desen: 'yok-*' }]);
  assert.throws(() => paketYukle({ paket: 'demo', paketKoku: manifestKoku, hedefKok }), /deseni hiçbir beceriyle eşleşmedi/);
  yaz([{ repo: kaynak, desen: '' }]);
  assert.throws(() => paketYukle({ paket: 'demo', paketKoku: manifestKoku, hedefKok }), /desen boş olamaz/);
});

test('manifestKayitTuru: eski kayıtları kaynak ve yüklenme alanından ayırır', () => {
  assert.equal(manifestKayitTuru({ tur: 'proje-kur' }), 'proje-kur');
  assert.equal(manifestKayitTuru({ tur: 'skills-yukle' }), 'skills-yukle');
  assert.equal(manifestKayitTuru({ kaynak: 'C:\\x\\paketler\\video.json' }), 'skills-yukle');
  assert.equal(manifestKayitTuru({ yuklenme: '2026', beceriler: [] }), 'skills-yukle');
  assert.equal(manifestKayitTuru({ kaynak: 'https://github.com/x/y', tarih: '2026' }), 'proje-kur');
  assert.equal(manifestKayitTuru({ kaynak: 'https://github.com/x/y', yuklenme: '2026', mcp: [{ ad: 'm' }] }), 'proje-kur');
});

test('paketleriTemizle: yalnız skills-yukle paketlerini siler', (t) => {
  const { paketKoku, hedefKok } = ortam(t);
  paketYukle({ paket: 'oyun', paketKoku, hedefKok });
  beceriOlustur(path.join(hedefKok, 'skills'), 'elle');
  const manifest = JSON.parse(fs.readFileSync(path.join(hedefKok, 'tr-yukleme.json'), 'utf8'));
  manifest.paketler['proje-kaydi'] = { tur: 'proje-kur', beceriler: ['elle'], ozetler: {} };
  fs.writeFileSync(path.join(hedefKok, 'tr-yukleme.json'), JSON.stringify(manifest), 'utf8');
  const sonuc = paketleriTemizle({ hedefKok });
  assert.ok(sonuc.silinen.includes('godot-2d'));
  assert.ok(sonuc.atlanan.some((a) => a.beceri === 'proje-kaydi' && a.neden === 'proje-kur-kaydi'));
  assert.ok(fs.existsSync(path.join(hedefKok, 'skills', 'elle', 'SKILL.md')));
  const sonra = JSON.parse(fs.readFileSync(path.join(hedefKok, 'tr-yukleme.json'), 'utf8'));
  assert.ok(sonra.paketler['proje-kaydi']);
  assert.equal(sonra.paketler.oyun, undefined);
});

test('paketYukle: yeniden_adlandir, hepsi+desen ve aynı adı üreten iki kaynak', (t) => {
  const { dizin, hedefKok } = ortam(t);
  const depo = (ad, beceriler) => {
    const kok = path.join(dizin, ad);
    for (const beceri of beceriler) beceriOlustur(kok, beceri);
    execFileSync('git', ['init', '-q'], { cwd: kok });
    execFileSync('git', ['add', '.'], { cwd: kok });
    execFileSync('git', ['-c', 'user.name=test', '-c', 'user.email=test@example.com', 'commit', '-q', '-m', 'ilk'], { cwd: kok });
    return kok;
  };
  const bir = depo('kaynak-bir', ['eski', 'd1', 'd2']);
  const iki = depo('kaynak-iki', ['ayni']);
  const uc = depo('kaynak-uc', ['ayni']);
  const manifestKoku = path.join(dizin, 'manifestler-karisik');
  fs.mkdirSync(manifestKoku, { recursive: true });
  fs.writeFileSync(path.join(manifestKoku, 'demo.json'), JSON.stringify({ paket: 'demo', kaynaklar: [{ repo: bir, beceri: 'eski' }], yeniden_adlandir: { eski: 'yeni-ad' } }), 'utf8');
  assert.deepEqual(paketYukle({ paket: 'demo', paketKoku: manifestKoku, hedefKok }).tasinan, ['yeni-ad']);
  fs.writeFileSync(path.join(manifestKoku, 'demo.json'), JSON.stringify({ paket: 'demo', kaynaklar: [{ repo: bir, hepsi: true, desen: 'd1' }] }), 'utf8');
  assert.deepEqual(paketYukle({ paket: 'demo', paketKoku: manifestKoku, hedefKok }).tasinan, ['d1']);
  fs.writeFileSync(path.join(manifestKoku, 'demo.json'), JSON.stringify({ paket: 'demo', kaynaklar: [{ repo: iki }, { repo: uc }] }), 'utf8');
  const cift = paketYukle({ paket: 'demo', paketKoku: manifestKoku, hedefKok });
  assert.deepEqual(cift.tasinan, ['ayni']);
  assert.deepEqual(cift.atlanan, [{ beceri: 'ayni', neden: 'ayni-ad' }]);
});
