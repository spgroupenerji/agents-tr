import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BILDIRIM_SURUMU, IS_KANITI_ZORLUK, PARCA_BAYT, degerMaskele, imzaBul, imzaHesapla, imzaIsareti,
  isKanatiBul, isKanatiGecerliMi, metinMaskele, parcalaraBol, sha256Hex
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
