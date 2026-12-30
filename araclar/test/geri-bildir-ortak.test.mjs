import test from 'node:test';
import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import {
  BILDIRIM_SURUMU, GONDERIM_EN_FAZLA_BAYT, IS_KANITI_ZORLUK, PARCA_BAYT, YEREL_EN_FAZLA_BAYT, baslikTemizle, degerMaskele,
  imzaBul, imzaHesapla, imzaIsareti, isKanatiBul, isKanatiGecerliMi, jsonKodBlogu, kodBlogu, metinGorunumTemizle, metinMaskele,
  metinParcalari, ortamDogrula, parcalaraBol, raporKimligiBul, sha256Hex, uuidTemizle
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
  const kimlik = '11111111-1111-4111-8111-111111111111';
  const isaret = imzaIsareti(a, kimlik);
  assert.equal(imzaBul('govde\n' + isaret + '\n'), a);
  assert.equal(raporKimligiBul('govde\n' + isaret + '\n'), kimlik);
  assert.equal(imzaBul('govde\n' + imzaIsareti(a, kimlik.toUpperCase()) + '\n'), a);
  assert.equal(raporKimligiBul('govde\n' + imzaIsareti(a, kimlik.toUpperCase()) + '\n'), kimlik);
  assert.equal(raporKimligiBul(imzaIsareti(a)), '');
  assert.equal(uuidTemizle(kimlik.toUpperCase()), kimlik);
  assert.throws(() => uuidTemizle('gecersiz'), /id geçersiz/);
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

test('degerMaskele: __proto__ anahtarı prototipi kirletmez, kendi özelliği olarak maskelenir', () => {
  const veri = JSON.parse('{"__proto__":{"token":"abcdef123456"},"normal":"x"}');
  const temiz = degerMaskele(veri);
  assert.equal(Object.getPrototypeOf(temiz), Object.prototype);
  assert.equal(({}).token, undefined);
  assert.equal(temiz.normal, 'x');
  assert.equal(temiz.__proto__.token, '[MASKELI]');
});

test('metinMaskele: yeni sağlayıcı token ve webhook biçimleri maskelenir', () => {
  const metin = [
    'glpat-' + 'A'.repeat(24), 'npm_' + 'B'.repeat(36), 'pypi-' + 'C'.repeat(24), 'hf_' + 'D'.repeat(24),
    'dop_v1_' + 'a'.repeat(64), 'SG.' + 'E'.repeat(20) + '.' + 'F'.repeat(20), 'AIza' + 'G'.repeat(35),
    'sk_live_' + 'H'.repeat(24), 'ABIA' + 'I'.repeat(16), '123456789:' + 'J'.repeat(35),
    'xapp-1-A1234567890-abcdef', 'whsec_' + 'K'.repeat(24),
    'https://hooks.slack.com/services/T000/B000/XYZ', 'https://discord.com/api/webhooks/123456789/abcdefghijk',
    'Authorization: token abcdefgh12345678', 'Authorization: Basic dXNlcjpwYXNz',
    'password="correct horse battery staple"', '"password": "correct horse battery staple"',
    'gizliAnahtar: abcdef123456', 'private_key: abcdef123456', 'access_key=abcdef123456'
  ].join('\n');
  const sonuc = metinMaskele(metin);
  assert.doesNotMatch(sonuc, /glpat-A|npm_B|pypi-C|hf_D|dop_v1_|SG\.EEEE|AIzaG|sk_live_H|ABIAIIII|123456789:J|hooks\.slack\.com|discord\.com\/api\/webhooks|abcdefgh12345678|dXNlcjpwYXNz|correct horse|battery staple|xapp-1|whsec_K|abcdef123456/);
  assert.match(sonuc, /\[MASKELI\]/);
  assert.match(sonuc, /password="\[MASKELI\]"/);
});

test('metinMaskele: PEM blokları 100 üstü ve 20 KB üstü gövdede de tamamen maskelenir', () => {
  const bloklar = Array.from({ length: 101 }, (_, i) => '-----BEGIN RSA PRIVATE KEY-----\nGIZLI-GOVDE-' + i + '\n-----END RSA PRIVATE KEY-----').join('\n');
  const sonuc = metinMaskele(bloklar);
  assert.doesNotMatch(sonuc, /GIZLI-GOVDE/);
  assert.ok((sonuc.match(/\[MASKELI\]/g) || []).length >= 101);
  const uzun = '-----BEGIN RSA PRIVATE KEY-----\n' + 'A'.repeat(21000) + '\n-----END RSA PRIVATE KEY-----';
  assert.doesNotMatch(metinMaskele(uzun), /A{100}/);
  const kapanmamis = 'ön -----BEGIN PRIVATE KEY-----\nGIZLI-KALAN' + 'B'.repeat(100);
  const kapanmamisSonuc = metinMaskele(kapanmamis);
  assert.doesNotMatch(kapanmamisSonuc, /GIZLI-KALAN|BBBB/);
  assert.match(kapanmamisSonuc, /ön \[MASKELI\]/);
  const pgp = '-----BEGIN PGP PRIVATE KEY BLOCK-----\nPGP-GIZLI-GOVDE\n-----END PGP PRIVATE KEY BLOCK-----';
  assert.doesNotMatch(metinMaskele(pgp), /PGP-GIZLI-GOVDE|PGP PRIVATE KEY/);
});

test('metinMaskele: çok kelimeli, uzun ve ek anahtar adlı sırlar ile uzun URL kullanıcı bilgisi maskelenir', () => {
  const uzunParola = 'gizli kelime '.repeat(300);
  const uzunUrl = 'https://kullanici:' + 'p'.repeat(300) + '@ornek.test/yol';
  const metin = [
    'password: my secret', 'password="correct horse battery staple"', 'password="' + uzunParola + '"',
    'pass: abc123', 'pwd=def456', 'cookie: oturum123', 'session=oturum456',
    'sshKey: abcdef123456', 'signingKey=abcdef123456', 'key: abcdef123456', 'monkey: normal metin',
    'gizliAnahtar: abcdef123456', 'private_key: abcdef123456', 'access_key=abcdef123456',
    uzunUrl, 'zararsız: https://ornek.test/yol'
  ].join('\n');
  const sonuc = metinMaskele(metin);
  assert.doesNotMatch(sonuc, /my secret|correct horse|battery staple|gizli kelime|abc123|def456|oturum123|oturum456|abcdef123456|pppppppp|kullanici/);
  assert.match(sonuc, /password: \[MASKELI\]/);
  assert.match(sonuc, /password="\[MASKELI\]"/);
  assert.match(sonuc, /monkey: normal metin/);
  assert.match(sonuc, /zararsız: https:\/\/ornek\.test\/yol/);
});

test('güvenli gösterim: başlık tek satır, kod çiti enjeksiyonu engellenir, JSON ters tırnağı korunur', () => {
  assert.equal(baslikTemizle('  a\nb\tc\u0000\u202e  '), 'a b c');
  assert.equal(baslikTemizle('x'.repeat(300)).length, 200);
  assert.equal(metinGorunumTemizle('a\u202eb\r\nc'), 'ab\nc');
  const zehir = 'önce\n````json\n<script>alert(1)</script> @kullanici\n```\nson';
  const blok = kodBlogu(zehir);
  assert.ok(blok.startsWith('````text\n') && blok.endsWith('\n````'));
  const icerik = blok.slice('````text\n'.length, -'\n````'.length);
  assert.ok(!/`{4}/.test(icerik));
  const json = JSON.stringify({ x: '``` kapanış ```` son' });
  const jsonBlogu = jsonKodBlogu(json);
  assert.ok(jsonBlogu.startsWith('```json\n') && jsonBlogu.endsWith('\n```'));
  const jsonIcerik = jsonBlogu.slice('```json\n'.length, -'\n```'.length);
  assert.ok(!jsonIcerik.includes('`'));
  assert.deepEqual(JSON.parse(jsonIcerik), { x: '``` kapanış ```` son' });
  const karmasik = { x: 'a\\`b ```` c } "' };
  const karmasikBlog = jsonKodBlogu(JSON.stringify(karmasik));
  assert.deepEqual(JSON.parse(karmasikBlog.slice('```json\n'.length, -'\n```'.length)), karmasik);
});

test('metinMaskele: 64 KB günlük ve sır yoğun metin hızlı taranır', () => {
  for (const metin of ['x'.repeat(64 * 1024), 'token=abcdefgh '.repeat(5000), 'https://k:sifre123@ornek.test/yol '.repeat(1600)]) {
    const bas = performance.now();
    metinMaskele(metin);
    const sure = performance.now() - bas;
    assert.ok(sure < 100, 'süre ' + sure.toFixed(1) + ' ms');
  }
});

test('ortamDogrula: düz anahtar-değer sınırı, prototip ve enjeksiyon reddi', () => {
  const temiz = ortamDogrula({ node: '24.22.3', platform: 'zcode', sayi: 3, bayrak: true });
  assert.deepEqual(Object.keys(temiz).sort(), ['bayrak', 'node', 'platform', 'sayi']);
  assert.equal(temiz.sayi, '3');
  assert.throws(() => ortamDogrula(JSON.parse('{"constructor":"x"}')), /ortam anahtarı/);
  assert.throws(() => ortamDogrula(JSON.parse('{"__proto__":"x"}')), /ortam anahtarı/);
  assert.throws(() => ortamDogrula({ 'a b': 'x' }), /ortam anahtarı/);
  assert.throws(() => ortamDogrula({ a: { b: 1 } }), /ortam değeri/);
  assert.throws(() => ortamDogrula({ a: 'x'.repeat(301) }), /ortam değeri/);
  const cok = Object.fromEntries(Array.from({ length: 25 }, (_, i) => ['k' + i, 'v']));
  assert.throws(() => ortamDogrula(cok), /ortam kayıt/);
  assert.deepEqual(ortamDogrula(undefined), {});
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
