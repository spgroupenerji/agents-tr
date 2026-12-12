import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { depoDurumu, paketKaldir, paketListesi, paketYukle, paketAdiGecerliMi } from '../skills-yukle.mjs';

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

test('paketAdiGecerliMi: yol ve tire ile başlayan adları reddeder', () => {
  assert.equal(paketAdiGecerliMi('oyun'), true);
  assert.equal(paketAdiGecerliMi('seo-geo'), true);
  assert.equal(paketAdiGecerliMi('../x'), false);
  assert.equal(paketAdiGecerliMi('-x'), false);
  assert.equal(paketAdiGecerliMi('.'), false);
});

test('paketListesi: SKILL.md taşıyan paketleri sayar', (t) => {
  const { paketKoku } = ortam(t);
  assert.deepEqual(paketListesi(paketKoku), [
    { paket: 'oyun', beceri: 2 },
    { paket: 'video', beceri: 1 }
  ]);
});

test('paketYukle: becerileri hedefe kopyalar ve manifest yazar', (t) => {
  const { paketKoku, hedefKok } = ortam(t);
  const sonuc = paketYukle({ paket: 'oyun', paketKoku, hedefKok });
  assert.deepEqual(sonuc.tasinan, ['godot-2d', 'unity-physics']);
  assert.ok(fs.existsSync(path.join(hedefKok, 'skills', 'godot-2d', 'SKILL.md')));
  assert.ok(fs.existsSync(path.join(hedefKok, 'tr-yukleme.json')));
  const durum = depoDurumu({ hedefKok });
  assert.equal(durum.length, 1);
  assert.equal(durum[0].paket, 'oyun');
  assert.equal(durum[0].beceri, 2);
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
  assert.deepEqual(depoDurumu({ hedefKok }), []);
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
  assert.deepEqual(paketListesi(manifestKoku), [{ paket: 'demo', beceri: 1 }]);
  const sonuc = paketYukle({ paket: 'demo', paketKoku: manifestKoku, hedefKok });
  assert.deepEqual(sonuc.tasinan, ['demo-beceri']);
  assert.ok(fs.existsSync(path.join(hedefKok, 'skills', 'demo-beceri', 'SKILL.md')));
  assert.ok(!fs.existsSync(path.join(hedefKok, 'skills', 'demo-beceri', 'plugins')));
  assert.ok(!fs.existsSync(path.join(hedefKok, 'skills', 'demo-beceri', 'alt', 'agir')));
  assert.ok(fs.existsSync(path.join(hedefKok, 'skills', 'demo-beceri', 'alt', 'hafif.txt')));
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
