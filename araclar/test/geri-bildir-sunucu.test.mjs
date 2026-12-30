import test from 'node:test';
import assert from 'node:assert/strict';
import { createVerify, generateKeyPairSync } from 'node:crypto';
import { GONDERIM_EN_FAZLA_BAYT, PARCA_BAYT, imzaHesapla, imzaIsareti, isKanatiBul, parcalaraBol, sha256Hex } from '../geri-bildir-ortak.mjs';
import { HIZ_SINIRI_SAAT, belirtecOnbelleginiSifirla, istekIsle } from '../geri-bildir-sunucu/worker.mjs';

const { publicKey, privateKey } = generateKeyPairSync('rsa', {
  modulusLength: 2048,
  publicKeyEncoding: { type: 'spki', format: 'pem' },
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' }
});

function sahteKv() {
  const m = new Map();
  return { m, get: async (k) => (m.has(k) ? m.get(k) : null), put: async (k, v) => { m.set(k, String(v)); } };
}

function sahteGithub({ mevcut = [], sorunNo = 7, sayfali = null, olanDosyalar = {} } = {}) {
  const cagrilar = [];
  const fetch = async (url, secenek = {}) => {
    const u = new URL(url);
    const yontem = (secenek.method || 'GET').toUpperCase();
    cagrilar.push({ yol: u.pathname + u.search, yontem, basliklar: secenek.headers || {}, govde: secenek.body ? JSON.parse(secenek.body) : null });
    if (u.pathname === '/app/installations/42/access_tokens' && yontem === 'POST') {
      return new Response(JSON.stringify({ token: 'kurulum-belirteci', expires_at: '2026-12-31T10:50:00Z' }), { status: 201 });
    }
    if (u.pathname === '/repos/sahip/depo/labels' && yontem === 'POST') return new Response(JSON.stringify({ name: 'ajan-raporu' }), { status: 201 });
    if (u.pathname === '/repos/sahip/depo/issues' && yontem === 'GET') {
      if (sayfali) {
        const sayfa = Number(u.searchParams.get('page') || '1');
        return new Response(JSON.stringify(sayfali[sayfa] || []), { status: 200 });
      }
      return new Response(JSON.stringify(mevcut), { status: 200 });
    }
    if (u.pathname === '/repos/sahip/depo/issues' && yontem === 'POST') {
      return new Response(JSON.stringify({ number: sorunNo, html_url: 'https://github.com/sahip/depo/issues/' + sorunNo }), { status: 201 });
    }
    if (/\/repos\/sahip\/depo\/issues\/\d+\/comments$/.test(u.pathname) && yontem === 'POST') return new Response(JSON.stringify({ id: 1 }), { status: 201 });
    if (/\/repos\/rsahip\/rdepo\/contents\//.test(u.pathname) && yontem === 'GET') {
      const yol = u.pathname.replace('/repos/rsahip/rdepo/contents/', '');
      if (olanDosyalar[yol]) return new Response(JSON.stringify({ sha: olanDosyalar[yol] }), { status: 200 });
      return new Response('{"message":"Not Found"}', { status: 404 });
    }
    if (/\/repos\/rsahip\/rdepo\/contents\//.test(u.pathname) && yontem === 'PUT') return new Response(JSON.stringify({ content: { path: u.pathname } }), { status: 201 });
    return new Response('{"message":"yok"}', { status: 404 });
  };
  return { cagrilar, fetch };
}

function ortamKur(ek = {}) {
  return {
    RAPORLAR: sahteKv(), GITHUB_APP_ID: '123', GITHUB_APP_PRIVATE_KEY: privateKey, GITHUB_APP_INSTALLATION_ID: '42',
    ISSUE_REPO: 'sahip/depo', RAPOR_REPO: '', RAPOR_DIZIN: 'raporlar', ...ek
  };
}

function istekYap(yol, govde, { yontem = 'POST', ip = '1.2.3.4' } = {}) {
  const secenek = { method: yontem, headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': ip } };
  if (govde !== undefined) secenek.body = JSON.stringify(govde);
  return new Request('https://aktarici.example' + yol, secenek);
}

async function cagir(ortam, bagimlilik, yol, govde, sec = {}) {
  const yanit = await istekIsle(istekYap(yol, govde, sec), ortam, bagimlilik);
  return { durum: yanit.status, govde: await yanit.json() };
}

function raporKur({ id, baslik = 'Kopyala hatası', ozet = 'kopyala: SKILL.md yok', icerik = 'merhaba', dosyaAdi = 'hata.log', ortam = { node: '24.22.3', platform: 'zcode' } }) {
  const rapor = {
    surum: 1, id, damga: '2026-12-31T00:00:00.000Z', baslik, ozet, ortam,
    dosyalar: [{ ad: dosyaAdi, icerik }],
    imza: imzaHesapla(baslik + '\n' + ozet)
  };
  const ham = Buffer.from(JSON.stringify(rapor), 'utf8');
  const parcalar = parcalaraBol(ham);
  const baslat = {
    surum: 1, id, baslik, ozet, ortam,
    dosyalar: [{ ad: dosyaAdi, boyut: Buffer.byteLength(icerik), sha256: sha256Hex(Buffer.from(icerik)) }],
    toplamBayt: ham.length, toplamSha256: sha256Hex(ham), parcaSayisi: parcalar.length, iskanat: isKanatiBul(id)
  };
  return { rapor, ham, parcalar, baslat };
}

async function gonder(ortam, bagimlilik, parca, id, ek = {}) {
  const baslat = await cagir(ortam, bagimlilik, '/rapor/baslat', { ...parca.baslat, ...ek, iskanat: ek.iskanat ?? parca.baslat.iskanat });
  const parcalar = [];
  for (let i = 0; i < parca.parcalar.length; i++) {
    parcalar.push(await cagir(ortam, bagimlilik, '/rapor/parca', { id, sira: i, sha256: sha256Hex(parca.parcalar[i]), veri: parca.parcalar[i].toString('base64') }));
  }
  const tamamla = await cagir(ortam, bagimlilik, '/rapor/tamamla', { id });
  return { baslat, parcalar, tamamla };
}

const ID1 = '11111111-1111-4111-8111-111111111111';
const ID2 = '22222222-2222-4222-8222-222222222222';
const SIMDI = () => new Date('2026-12-31T10:00:00Z');

test('/bilgi: sözleşme sınırlarını ve gizliDepo durumunu döndürür', async () => {
  const ortam = ortamKur();
  const b = await cagir(ortam, { simdi: SIMDI }, '/bilgi', undefined, { yontem: 'GET' });
  assert.equal(b.durum, 200);
  assert.equal(b.govde.surum, 1);
  assert.equal(b.govde.gizliDepo, false);
  assert.equal(b.govde.parcaBayt, PARCA_BAYT);
  assert.equal(b.govde.enFazlaBayt, GONDERIM_EN_FAZLA_BAYT);
  assert.ok(b.govde.parcaBayt > 0 && b.govde.enFazlaBayt > b.govde.parcaBayt && b.govde.isKanitiZorluk > 0);
  const g = await cagir(ortamKur({ RAPOR_REPO: 'rsahip/rdepo' }), { simdi: SIMDI }, '/bilgi', undefined, { yontem: 'GET' });
  assert.equal(g.govde.gizliDepo, true);
});

test('baslat: honeypot, iş kanıtı, parça sayısı ve boyut doğrulanır', async () => {
  const ortam = ortamKur();
  const gh = sahteGithub();
  const bag = { fetch: gh.fetch, simdi: SIMDI };
  const parca = raporKur({ id: ID1 });
  const bot = await cagir(ortam, bag, '/rapor/baslat', { ...parca.baslat, web: 'doldur' });
  assert.equal(bot.durum, 400);
  assert.equal(bot.govde.hata.kod, 'govde');
  const kanitsiz = await cagir(ortam, bag, '/rapor/baslat', { ...parca.baslat, iskanat: 'x' });
  assert.equal(kanitsiz.durum, 400);
  assert.equal(kanitsiz.govde.hata.kod, 'is-kaniti');
  const yanlisParca = await cagir(ortam, bag, '/rapor/baslat', { ...parca.baslat, parcaSayisi: parca.baslat.parcaSayisi + 1 });
  assert.equal(yanlisParca.durum, 400);
  assert.equal(yanlisParca.govde.hata.kod, 'parca');
  const buyuk = await cagir(ortam, bag, '/rapor/baslat', { ...parca.baslat, toplamBayt: 50 * 1024 * 1024 });
  assert.equal(buyuk.durum, 413);
  assert.equal(buyuk.govde.hata.kod, 'boyut');
  assert.equal(gh.cagrilar.length, 0);
});

test('akis: baslat, parça, tamamla → GitHub App belirteciyle sorun açılır, JWT imzası doğrulanır', async () => {
  belirtecOnbelleginiSifirla();
  const ortam = ortamKur();
  const gh = sahteGithub();
  const bag = { fetch: gh.fetch, simdi: SIMDI };
  const parca = raporKur({ id: ID1, icerik: 'uzun içerik ' + 'x'.repeat(40000) });
  assert.ok(parca.parcalar.length >= 3);
  const { tamamla } = await gonder(ortam, bag, parca, ID1);
  assert.equal(tamamla.durum, 200);
  assert.equal(tamamla.govde.url, 'https://github.com/sahip/depo/issues/7');
  assert.equal(tamamla.govde.yorum, false);
  assert.equal(tamamla.govde.gizliDepo, false);

  const belirtecCagrilari = gh.cagrilar.filter((c) => c.yol === '/app/installations/42/access_tokens');
  assert.equal(belirtecCagrilari.length, 1);
  const jwt = belirtecCagrilari[0].basliklar.Authorization.replace(/^Bearer /, '');
  const [bas, govde, imza] = jwt.split('.');
  assert.equal(JSON.parse(Buffer.from(bas, 'base64url').toString()).alg, 'RS256');
  const yuk = JSON.parse(Buffer.from(govde, 'base64url').toString());
  assert.equal(yuk.iss, 123);
  assert.equal(yuk.exp - yuk.iat, 600);
  const dogrulayici = createVerify('RSA-SHA256');
  dogrulayici.update(bas + '.' + govde);
  assert.equal(dogrulayici.verify(publicKey, Buffer.from(imza, 'base64url')), true);

  const sorun = gh.cagrilar.find((c) => c.yontem === 'POST' && c.yol === '/repos/sahip/depo/issues');
  assert.equal(sorun.basliklar.Authorization, 'Bearer kurulum-belirteci');
  assert.equal(sorun.govde.title, '[ajan-raporu] Kopyala hatası');
  assert.deepEqual(sorun.govde.labels, ['ajan-raporu']);
  assert.ok(gh.cagrilar.some((c) => c.yontem === 'POST' && c.yol === '/repos/sahip/depo/labels'));
  assert.match(sorun.govde.body, /kopyala: SKILL\.md yok/);
  assert.match(sorun.govde.body, /node: 24\.22\.3/);
  assert.match(sorun.govde.body, /<!-- agents-tr-rapor imza=[0-9a-f]{16} -->/);
  const yorumlar = gh.cagrilar.filter((c) => /\/issues\/7\/comments$/.test(c.yol));
  assert.ok(yorumlar.length >= 1);
  assert.match(yorumlar.map((y) => y.govde.body).join('\n'), /"dosyalar"/);
});

test('sır maskeleme: rapordaki token sorun gövdesinde ve yorumlarda maskelenir', async () => {
  belirtecOnbelleginiSifirla();
  const ortam = ortamKur();
  const gh = sahteGithub();
  const bag = { fetch: gh.fetch, simdi: SIMDI };
  const parca = raporKur({ id: ID1, icerik: 'anahtar: ghp_abcdefghijklmnopqrstuvwxyz0123456789 son', ozet: 'api_key=sk-abcdefghijklmnopqrstuvwxyz0123456789' });
  const { tamamla } = await gonder(ortam, bag, parca, ID1);
  assert.equal(tamamla.durum, 200);
  const tumMetin = gh.cagrilar.filter((c) => c.govde && c.govde.body).map((c) => c.govde.body).join('\n') + gh.cagrilar.filter((c) => c.yontem === 'POST' && c.yol === '/repos/sahip/depo/issues').map((c) => c.govde.body).join('\n');
  assert.doesNotMatch(tumMetin, /ghp_abcdef|sk-abcdefghijklmnop/);
  assert.match(tumMetin, /\[MASKELI\]/);
});

test('tekrar: aynı imzalı açık sorun varsa yeni sorun açılmaz, yorum eklenir', async () => {
  belirtecOnbelleginiSifirla();
  const ortam = ortamKur();
  const imza = imzaHesapla('Kopyala hatası\nkopyala: SKILL.md yok');
  const mevcut = [{ number: 9, html_url: 'https://github.com/sahip/depo/issues/9', body: 'eski sorun\n' + imzaIsareti(imza) + '\n' }];
  const gh = sahteGithub({ mevcut });
  const bag = { fetch: gh.fetch, simdi: SIMDI };
  const parca = raporKur({ id: ID2 });
  const { tamamla } = await gonder(ortam, bag, parca, ID2);
  assert.equal(tamamla.durum, 200);
  assert.equal(tamamla.govde.url, 'https://github.com/sahip/depo/issues/9');
  assert.equal(tamamla.govde.yorum, true);
  assert.equal(gh.cagrilar.filter((c) => c.yontem === 'POST' && c.yol === '/repos/sahip/depo/issues').length, 0);
  assert.match(gh.cagrilar.filter((c) => /\/issues\/9\/comments$/.test(c.yol)).map((c) => c.govde.body).join('\n'), /Aynı hata tekrar bildirildi/);
});

test('özel depo: ham rapor özel depoya yazılır, sorun yalnız bağlantıyı taşır, yorum açılmaz', async () => {
  belirtecOnbelleginiSifirla();
  const ortam = ortamKur({ RAPOR_REPO: 'rsahip/rdepo' });
  const gh = sahteGithub();
  const bag = { fetch: gh.fetch, simdi: SIMDI };
  const parca = raporKur({ id: ID1 });
  const { tamamla } = await gonder(ortam, bag, parca, ID1);
  assert.equal(tamamla.govde.gizliDepo, true);
  const yazma = gh.cagrilar.find((c) => c.yontem === 'PUT' && c.yol === '/repos/rsahip/rdepo/contents/raporlar/' + ID1 + '.json');
  assert.ok(yazma);
  assert.equal(yazma.govde.sha, undefined);
  assert.ok(gh.cagrilar.some((c) => c.yontem === 'GET' && /\/contents\/raporlar\//.test(c.yol)));
  const icerik = Buffer.from(yazma.govde.content, 'base64').toString('utf8');
  assert.match(icerik, /"baslik": "Kopyala hatası"/);
  const sorun = gh.cagrilar.find((c) => c.yontem === 'POST' && c.yol === '/repos/sahip/depo/issues');
  assert.match(sorun.govde.body, new RegExp('Özel depoda: https://github\\.com/rsahip/rdepo/blob/HEAD/raporlar/' + ID1 + '\\.json'));
  assert.equal(gh.cagrilar.filter((c) => /comments$/.test(c.yol)).length, 0);
});

test('parça doğrulaması: eksik parça ve bozuk özet reddedilir', async () => {
  const ortam = ortamKur();
  const bag = { fetch: sahteGithub().fetch, simdi: SIMDI };
  const parca = raporKur({ id: ID1 });
  await cagir(ortam, bag, '/rapor/baslat', parca.baslat);
  const eksik = await cagir(ortam, bag, '/rapor/tamamla', { id: ID1 });
  assert.equal(eksik.durum, 400);
  assert.equal(eksik.govde.hata.kod, 'eksik-parca');
  const bozuk = await cagir(ortam, bag, '/rapor/parca', { id: ID1, sira: 0, sha256: '0'.repeat(64), veri: parca.parcalar[0].toString('base64') });
  assert.equal(bozuk.durum, 400);
  assert.equal(bozuk.govde.hata.kod, 'ozet');
  const baslatTekrar = await cagir(ortam, bag, '/rapor/baslat', parca.baslat);
  assert.equal(baslatTekrar.durum, 200);
  const cakisma = await cagir(ortam, bag, '/rapor/baslat', { ...parca.baslat, toplamSha256: 'f'.repeat(64) });
  assert.equal(cakisma.durum, 409);
});

test('tamamla idempotent: ikinci çağrı önbellekten döner, yeni GitHub isteği açılmaz', async () => {
  belirtecOnbelleginiSifirla();
  const ortam = ortamKur();
  const gh = sahteGithub();
  const bag = { fetch: gh.fetch, simdi: SIMDI };
  const parca = raporKur({ id: ID1 });
  await cagir(ortam, bag, '/rapor/baslat', parca.baslat);
  await cagir(ortam, bag, '/rapor/parca', { id: ID1, sira: 0, sha256: sha256Hex(parca.parcalar[0]), veri: parca.parcalar[0].toString('base64') });
  const ilk = await cagir(ortam, bag, '/rapor/tamamla', { id: ID1 });
  const oncekiSayi = gh.cagrilar.length;
  const ikinci = await cagir(ortam, bag, '/rapor/tamamla', { id: ID1 });
  assert.equal(ikinci.durum, 200);
  assert.deepEqual(ikinci.govde, ilk.govde);
  assert.equal(gh.cagrilar.length, oncekiSayi);
});

test('hız sınırı: aynı IP saatte sınırı aşınca 429 döner', async () => {
  const ortam = ortamKur();
  const bag = { fetch: sahteGithub().fetch, simdi: SIMDI };
  for (let i = 0; i < HIZ_SINIRI_SAAT; i++) {
    const id = '33333333-3333-4333-8333-' + String(i).padStart(12, '0');
    const parca = raporKur({ id });
    const y = await cagir(ortam, bag, '/rapor/baslat', parca.baslat);
    assert.equal(y.durum, 200, 'rapor ' + i);
  }
  const sonId = '44444444-4444-4444-8444-444444444444';
  const son = raporKur({ id: sonId });
  const yanit = await cagir(ortam, bag, '/rapor/baslat', son.baslat);
  assert.equal(yanit.durum, 429);
  assert.equal(yanit.govde.hata.kod, 'hiz');
});

test('özel depo mevcut dosya sha ile güncellenir', async () => {
  belirtecOnbelleginiSifirla();
  const ortam = ortamKur({ RAPOR_REPO: 'rsahip/rdepo' });
  const gh = sahteGithub({ olanDosyalar: { ['raporlar/' + ID1 + '.json']: 'abc123' } });
  const bag = { fetch: gh.fetch, simdi: SIMDI };
  const parca = raporKur({ id: ID1 });
  const { tamamla } = await gonder(ortam, bag, parca, ID1);
  assert.equal(tamamla.durum, 200);
  const yazma = gh.cagrilar.find((c) => c.yontem === 'PUT' && /\/contents\/raporlar\//.test(c.yol));
  assert.equal(yazma.govde.sha, 'abc123');
});

test('özel depo tekrar: yeni sorun açılmaz, yalnız işaret yorumu eklenir', async () => {
  belirtecOnbelleginiSifirla();
  const imza = imzaHesapla('Kopyala hatası\nkopyala: SKILL.md yok');
  const mevcut = [{ number: 9, html_url: 'https://github.com/sahip/depo/issues/9', body: 'eski sorun\n' + imzaIsareti(imza) + '\n' }];
  const ortam = ortamKur({ RAPOR_REPO: 'rsahip/rdepo' });
  const gh = sahteGithub({ mevcut });
  const bag = { fetch: gh.fetch, simdi: SIMDI };
  const parca = raporKur({ id: ID2 });
  const { tamamla } = await gonder(ortam, bag, parca, ID2);
  assert.equal(tamamla.durum, 200);
  assert.equal(tamamla.govde.yorum, true);
  const yorumlar = gh.cagrilar.filter((c) => /\/issues\/9\/comments$/.test(c.yol));
  assert.equal(yorumlar.length, 1);
  assert.match(yorumlar[0].govde.body, /Aynı hata tekrar bildirildi/);
  assert.doesNotMatch(yorumlar[0].govde.body, /"dosyalar"/);
});

test('ikinci maskeleme: başlık, ortam ve dosya adı da maskelenir', async () => {
  belirtecOnbelleginiSifirla();
  const ortam = ortamKur();
  const gh = sahteGithub();
  const bag = { fetch: gh.fetch, simdi: SIMDI };
  const parca = raporKur({
    id: ID1, baslik: 'access_token=abcdef123456', ozet: 'secret_key=abcdef123456', icerik: 'password: cokgizli123',
    dosyaAdi: 'ghp_abcdefghijklmnopqrstuvwxyz0123456789.log', ortam: { not: 'api_secret=abcdef123456' }
  });
  const { tamamla } = await gonder(ortam, bag, parca, ID1);
  assert.equal(tamamla.durum, 200, JSON.stringify(tamamla));
  const sorun = gh.cagrilar.find((c) => c.yontem === 'POST' && c.yol === '/repos/sahip/depo/issues');
  assert.equal(sorun.govde.title, '[ajan-raporu] access_token=[MASKELI]');
  assert.doesNotMatch(sorun.govde.body, /abcdef123456|ghp_abcdef/);
  assert.match(sorun.govde.body, /api_secret=\[MASKELI\]/);
  const yorumMetni = gh.cagrilar.filter((c) => /comments$/.test(c.yol)).map((c) => c.govde.body).join('\n');
  assert.doesNotMatch(yorumMetni, /cokgizli123|ghp_abcdef|abcdef123456/);
  assert.match(yorumMetni, /\[MASKELI\]/);
});

test('tamamla bozuk: boyut ve dosya özeti uyuşmazlığı reddedilir', async () => {
  const ortam = ortamKur();
  const gh = sahteGithub();
  const bag = { fetch: gh.fetch, simdi: SIMDI };
  const parca = raporKur({ id: ID1 });
  await cagir(ortam, bag, '/rapor/baslat', { ...parca.baslat, toplamBayt: parca.ham.length - 1 });
  await cagir(ortam, bag, '/rapor/parca', { id: ID1, sira: 0, sha256: sha256Hex(parca.parcalar[0]), veri: parca.parcalar[0].toString('base64') });
  const boyut = await cagir(ortam, bag, '/rapor/tamamla', { id: ID1 });
  assert.equal(boyut.durum, 400);
  assert.equal(boyut.govde.hata.kod, 'bozuk');
  assert.match(boyut.govde.hata.mesaj, /boyu/);
  const parca2 = raporKur({ id: ID2 });
  parca2.baslat.dosyalar[0].sha256 = 'f'.repeat(64);
  await cagir(ortam, bag, '/rapor/baslat', parca2.baslat);
  await cagir(ortam, bag, '/rapor/parca', { id: ID2, sira: 0, sha256: sha256Hex(parca2.parcalar[0]), veri: parca2.parcalar[0].toString('base64') });
  const ozet = await cagir(ortam, bag, '/rapor/tamamla', { id: ID2 });
  assert.equal(ozet.durum, 400);
  assert.equal(ozet.govde.hata.kod, 'bozuk');
  assert.match(ozet.govde.hata.mesaj, /dosya özeti/);
});

test('sayfalama: aynı imza ikinci sayfada bulunur, yeni sorun açılmaz', async () => {
  belirtecOnbelleginiSifirla();
  const imza = imzaHesapla('Kopyala hatası\nkopyala: SKILL.md yok');
  const yuz = Array.from({ length: 100 }, (_, i) => ({ number: 1000 + i, html_url: 'https://github.com/sahip/depo/issues/' + (1000 + i), body: 'dolu\n' }));
  const sayfali = { 1: yuz, 2: [{ number: 42, html_url: 'https://github.com/sahip/depo/issues/42', body: 'eski\n' + imzaIsareti(imza) }] };
  const ortam = ortamKur();
  const gh = sahteGithub({ sayfali });
  const bag = { fetch: gh.fetch, simdi: SIMDI };
  const parca = raporKur({ id: ID1 });
  const { tamamla } = await gonder(ortam, bag, parca, ID1);
  assert.equal(tamamla.govde.yorum, true);
  assert.equal(tamamla.govde.url, 'https://github.com/sahip/depo/issues/42');
  const sayfaCagrilari = gh.cagrilar.filter((c) => c.yol.startsWith('/repos/sahip/depo/issues?'));
  assert.match(sayfaCagrilari[0].yol, /page=1/);
  assert.match(sayfaCagrilari[1].yol, /page=2/);
});

test('64 KB sınırı: sınıra yakın rapor çok parçayla işlenir, sınır üstü reddedilir', async () => {
  belirtecOnbelleginiSifirla();
  const ortam = ortamKur();
  const gh = sahteGithub();
  const bag = { fetch: gh.fetch, simdi: SIMDI };
  const yakin = raporKur({ id: ID1, icerik: 'x'.repeat(45000) });
  assert.ok(yakin.ham.length <= GONDERIM_EN_FAZLA_BAYT);
  assert.equal(yakin.parcalar.length, 3);
  const { tamamla } = await gonder(ortam, bag, yakin, ID1);
  assert.equal(tamamla.durum, 200);
  const yorumlar = gh.cagrilar.filter((c) => /\/issues\/7\/comments$/.test(c.yol));
  assert.ok(yorumlar.length >= 1 && yorumlar.length <= 2);
  const asan = raporKur({ id: ID2, icerik: 'x'.repeat(GONDERIM_EN_FAZLA_BAYT) });
  assert.ok(asan.ham.length > GONDERIM_EN_FAZLA_BAYT);
  const red = await cagir(ortam, bag, '/rapor/baslat', asan.baslat);
  assert.equal(red.durum, 413);
  assert.equal(red.govde.hata.kod, 'boyut');
  const eksi = await cagir(ortam, bag, '/rapor/baslat', { ...asan.baslat, toplamBayt: 0 });
  assert.equal(eksi.durum, 413);
});

test('metinParcalari: yorum sınırı vekil çiftinin ortasına düşse de emoji bölünmez', async () => {
  belirtecOnbelleginiSifirla();
  const ortam = ortamKur();
  const gh = sahteGithub();
  const bag = { fetch: gh.fetch, simdi: SIMDI };
  const baslangic = raporKur({ id: ID1, icerik: '😀' + 'b'.repeat(20) });
  const emojiIndeksi = JSON.stringify(baslangic.rapor, null, 2).indexOf('😀');
  const icerik = 'a'.repeat(59799 - emojiIndeksi) + '😀' + 'b'.repeat(20);
  const parca = raporKur({ id: ID1, icerik });
  assert.ok(parca.parcalar.length >= 3);
  const { tamamla } = await gonder(ortam, bag, parca, ID1);
  assert.equal(tamamla.durum, 200, JSON.stringify(tamamla));
  const govdeler = gh.cagrilar.filter((c) => /\/issues\/7\/comments$/.test(c.yol)).map((c) => c.govde.body);
  assert.equal(govdeler.length, 2);
  const bolumler = govdeler.map((g) => g.replace(/^```json\n/, '').replace(/\n```$/, ''));
  assert.equal(bolumler.join(''), JSON.stringify(parca.rapor, null, 2));
  for (const b of bolumler) {
    assert.ok(!/[\uD800-\uDBFF]$/.test(b), 'yüksek vekil parça sonunda kaldı');
    assert.ok(!/^[\uDC00-\uDFFF]/.test(b), 'düşük vekil parça başında kaldı');
  }
});

function sinirRaporu(id, hedefBayt) {
  const bos = raporKur({ id, icerik: '' });
  return raporKur({ id, icerik: 'a'.repeat(hedefBayt - bos.ham.length) });
}

test('tam sınır: 65536 bayt kabul, 65537 bayt reddedilir ve 128 KB gövde sınırı uygulanır', async () => {
  belirtecOnbelleginiSifirla();
  const ortam = ortamKur();
  const gh = sahteGithub();
  const bag = { fetch: gh.fetch, simdi: SIMDI };
  const tam = sinirRaporu(ID1, GONDERIM_EN_FAZLA_BAYT);
  assert.equal(tam.ham.length, GONDERIM_EN_FAZLA_BAYT);
  assert.equal(tam.parcalar.length, 4);
  const { tamamla } = await gonder(ortam, bag, tam, ID1);
  assert.equal(tamamla.durum, 200, JSON.stringify(tamamla));
  const arti = sinirRaporu(ID2, GONDERIM_EN_FAZLA_BAYT + 1);
  assert.equal(arti.ham.length, GONDERIM_EN_FAZLA_BAYT + 1);
  const red = await cagir(ortam, bag, '/rapor/baslat', arti.baslat);
  assert.equal(red.durum, 413);
  assert.equal(red.govde.hata.kod, 'boyut');
  const govde = JSON.stringify({ surum: 1, id: ID1, web: '', doldur: 'a'.repeat(140000) });
  const buyuk = await istekIsle(new Request('https://aktarici.example/rapor/baslat', {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '1.2.3.4' }, body: govde
  }), ortam, bag);
  assert.equal(buyuk.status, 413);
});
