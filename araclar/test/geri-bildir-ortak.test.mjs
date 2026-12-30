import test from 'node:test';
import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import {
  BILDIRIM_SURUMU, GONDERIM_EN_FAZLA_BAYT, IS_KANITI_ZORLUK, PARCA_BAYT, YEREL_EN_FAZLA_BAYT, degerMaskele,
  imzaBul, imzaHesapla, imzaIsareti, isKanatiBul, isKanatiGecerliMi, metinMaskele, metinParcalari, parcalaraBol, sha256Hex
} from '../geri-bildir-ortak.mjs';

test('metinMaskele: sır biçimleri maskelenir, zararsız içerik ve yapı korunur', () => {
  const metin = [
    'token: ghp_abcdefghijklmnopqrstuvwxyz0123456789',
    'GITHUB_TOKEN=github_pat_11ABCDEFG0abcdefghijklmnopqrstuvwxyz1234567890',
    'api_key = "sk-abcdefghijklmnopqrstuvwxyz0123456789"',
    'Authorization: Bearer eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.abcdefghijklmnop',
    'uzak: https://kullanici:sifre123@example.com/yol',
    'parola: cokgizli123',
    'AWS anahtar: AKIAIOSFODNN7EXAMPLE',
    '-----BEGIN RSA PRIVATE KEY-----\nMIIabc\n-----END RSA PRIVATE KEY-----',
    'json: {"token":"abcdef123456","not":"normal metin"}',
    'yol: C:\\Users\\Ali\\proje\\a.mjs ve /home/veli/x ve /Users/ayse/y'
  ].join('\n');
  const sonuc = metinMaskele(metin);
  assert.doesNotMatch(sonuc, /ghp_abc|github_pat_11|sk-abc|cokgizli123|AKIAIOSFODNN7EXAMPLE|MIIabc|eyJhbGci|sifre123|abcdef123456/);
  assert.match(sonuc, /normal metin/);
  assert.match(sonuc, /C:\\Users\\~\\proje\\a\.mjs/);
  assert.match(sonuc, /\/home\/~\/x/);
  assert.match(sonuc, /\{"token":"\[MASKELI\]"/);
  assert.doesNotMatch(sonuc, /kullanici/);
});

test('metinMaskele: uzun düz metin karesel geri izlemeye girmez, içerik korunur', () => {
  const uzun = 'x'.repeat(300000);
  const sonuc = metinMaskele(uzun);
  assert.equal(sonuc.length, uzun.length);
  assert.equal(sonuc, uzun);
  assert.match(metinMaskele('a'.repeat(50000) + ' https://k:s@ornek.test/x'), /\[MASKELI\]@ornek\.test\/x$/);
});

test('metinMaskele: evKullanici false kullanıcı adını bırakır, sırları yine maskeler', () => {
  const sonuc = metinMaskele('C:\\Users\\Ali\\x ghp_abcdefghijklmnopqrstuvwxyz0123456789', { evKullanici: false });
  assert.match(sonuc, /Users\\Ali/);
  assert.doesNotMatch(sonuc, /ghp_/);
});

test('parcalaraBol ve sha256Hex: parçalar birleşimi özgün baytları verir', () => {
  const ham = Buffer.alloc(PARCA_BAYT + 7, 0x41);
  const parcalar = parcalaraBol(ham);
  assert.equal(parcalar.length, 2);
  assert.equal(parcalar[0].length, PARCA_BAYT);
  assert.equal(parcalar[1].length, 7);
  assert.equal(sha256Hex(Buffer.concat(parcalar)), sha256Hex(ham));
  assert.deepEqual(parcalaraBol(Buffer.alloc(0)), []);
});

test('isKanatiBul ve isKanatiGecerliMi: zorluk sağlanır, bozuk kanıt reddedilir', () => {
  const id = '00000000-0000-4000-8000-000000000001';
  const nonce = isKanatiBul(id, 2);
  assert.equal(isKanatiGecerliMi(id, nonce, 2), true);
  assert.equal(isKanatiGecerliMi(id, nonce, 64), false);
  assert.equal(isKanatiGecerliMi(id, 'x', 2), false);
  assert.equal(isKanatiGecerliMi('baska', nonce, 2), false);
  assert.equal(IS_KANITI_ZORLUK, 4);
});

test('imzaHesapla: aynı hata farklı kimliklerle aynı imzayı verir; imza işareti gidiş-dönüşü', () => {
  const a = imzaHesapla('HATA: kopyala: SKILL.md yok: . (commit 5f90051, oturum 1234)');
  const b = imzaHesapla('hata:  kopyala: SKILL.md yok: . (commit 36d0cfe, oturum 98765)');
  assert.equal(a, b);
  assert.notEqual(a, imzaHesapla('baska hata'));
  assert.equal(a.length, 16);
  assert.equal(imzaBul('govde\n' + imzaIsareti(a)), a);
  assert.equal(imzaBul(imzaIsareti(a) + '\nson'), '');
  assert.equal(imzaBul('isaretsiz'), '');
  assert.equal(BILDIRIM_SURUMU, 1);
});

test('metinMaskele: access_token/api_secret/secret_key, JSON kaçışlı anahtar ve eğik çizgili ev yolu maskelenir', () => {
  const metin = [
    'access_token=abcdef123456',
    'api_secret=abcdef123456',
    'secret_key=abcdef123456',
    'govde: \\"password\\":\\"cokgizli123\\" bitti',
    'url: https:\\/\\/kullanici:sifre123@ornek.test\\/yol',
    'yol: C:/Users/Ali/proje/a.mjs'
  ].join('\n');
  const sonuc = metinMaskele(metin);
  assert.doesNotMatch(sonuc, /abcdef123456|cokgizli123|sifre123|Users\/Ali/);
  assert.match(sonuc, /access_token=\[MASKELI\]/);
  assert.match(sonuc, /api_secret=\[MASKELI\]/);
  assert.match(sonuc, /secret_key=\[MASKELI\]/);
  assert.match(sonuc, /C:\/Users\/~\/proje/);
  assert.match(sonuc, /\\"password\\":\\"\[MASKELI\]\\"/);
});

test('degerMaskele: iç içe nesne ve dizilerdeki metinleri maskeler, yapıyı korur', () => {
  const veri = { baslik: 'token=abcdef123456', dizi: ['C:\\Users\\Ali\\x', { icerik: 'ghp_abcdefghijklmnopqrstuvwxyz0123456789' }], sayi: 5 };
  const temiz = degerMaskele(veri);
  assert.equal(temiz.baslik, 'token=[MASKELI]');
  assert.equal(temiz.dizi[0], 'C:\\Users\\~\\x');
  assert.equal(temiz.dizi[1].icerik, '[MASKELI]');
  assert.equal(temiz.sayi, 5);
  assert.doesNotMatch(JSON.stringify(temiz), /abcdef123456|ghp_abc/);
});

test('metinMaskele: kapanmamış çok sayıda PEM başlığı hızlı işlenir ve maskeleme atlanmaz', () => {
  const metin = '-----BEGIN RSA PRIVATE KEY----- a\n'.repeat(3000);
  const sonuc = metinMaskele(metin);
  assert.doesNotMatch(sonuc, /PRIVATE KEY-----/);
  assert.match(sonuc, /\[MASKELI/);
});

test('sınırlar: gönderim 64 KB, parça 16 KB, yerel girdi 10 MB', () => {
  assert.equal(GONDERIM_EN_FAZLA_BAYT, 64 * 1024);
  assert.equal(PARCA_BAYT, 16 * 1024);
  assert.equal(YEREL_EN_FAZLA_BAYT, 10 * 1024 * 1024);
  assert.equal(GONDERIM_EN_FAZLA_BAYT % PARCA_BAYT, 0);
});

test('metinMaskele: yalın token biçimleri, JWT ve URL kullanıcı bilgisi maskelenir; zararsız metin korunur', () => {
  const jwt = 'eyJ' + 'A'.repeat(12) + '.' + 'B'.repeat(12) + '.' + 'C'.repeat(12);
  const metin = [
    'ghp_' + 'A'.repeat(36), 'gho_' + 'B'.repeat(36), 'ghu_' + 'C'.repeat(36), 'ghs_' + 'D'.repeat(36), 'ghr_' + 'E'.repeat(36),
    'github_pat_' + 'F'.repeat(30), 'sk-' + 'G'.repeat(25), 'AKIAIOSFODNN7EXAMPLE', 'ASIAIOSFODNN7EXAMPLE',
    'xoxb-1234567890-abcdef', 'xoxp-1234567890-abcdef', jwt,
    'Basic dXNlcjpwYXNzd29yZA==', 'https://kullanici@ornek.test/yol', 'https://kullanici:sifre@ornek.test/yol',
    'zararsız metin user@example.com'
  ].join('\n');
  const sonuc = metinMaskele(metin);
  assert.doesNotMatch(sonuc, /gh[pousr]_|github_pat_|sk-G|AKIA|ASIA|xox[baprs]-|eyJA{12}|dXNlcjpwYXNzd29yZA|kullanici/);
  assert.match(sonuc, /zararsız metin user@example\.com/);
  assert.equal((sonuc.match(/\[MASKELI\]@ornek\.test\/yol/g) || []).length, 2);
});

test('metinMaskele: JWT benzeri tekrarlar karesel geri izlemeye girmez', () => {
  for (const metin of ['eyJ-'.repeat(20000), '-eyJ'.repeat(16000), 'eyJ'.repeat(3000), 'eyJ' + 'A'.repeat(100000)]) {
    const bas = performance.now();
    metinMaskele(metin);
    const sure = performance.now() - bas;
    assert.ok(sure < 500, 'süre ' + sure.toFixed(1) + ' ms');
  }
});

test('metinParcalari: sınırda vekil çifti bölmez, geçersiz sınırı reddeder', () => {
  const metin = 'abcd😀efg😀hij';
  const parcalar = metinParcalari(metin, 5);
  assert.equal(parcalar.join(''), metin);
  assert.ok(parcalar.every((p) => p.length <= 5));
  assert.ok(parcalar.every((p) => !/[\uD800-\uDBFF]$/.test(p) && !/^[\uDC00-\uDFFF]/.test(p)));
  assert.deepEqual(metinParcalari('', 5), []);
  for (const sinir of [0, -1, 1, 2.5, Number.NaN]) assert.throws(() => metinParcalari('abc', sinir), RangeError);
});
