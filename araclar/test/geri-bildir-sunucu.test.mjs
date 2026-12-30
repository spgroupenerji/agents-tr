import test from 'node:test';
import assert from 'node:assert/strict';
import { createVerify, generateKeyPairSync } from 'node:crypto';
import {
  GONDERIM_EN_FAZLA_BAYT, GOVDE_EN_FAZLA_BAYT, PARCA_BAYT, SORUMLULUK_REDDI_KISA, imzaHesapla, imzaIsareti, isKanatiBul,
  parcalaraBol, raporKimligiBul, sha256Hex
} from '../geri-bildir-ortak.mjs';
import { HIZ_SINIRI_SAAT, YORUM_PAY_EN_FAZLA, belirtecOnbelleginiSifirla, istekIsle, temizleD1 } from '../geri-bildir-sunucu/worker.mjs';

const { publicKey, privateKey } = generateKeyPairSync('rsa', {
  modulusLength: 2048,
  publicKeyEncoding: { type: 'spki', format: 'pem' },
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' }
});

function sahteKv() {
  const m = new Map();
  const puts = [];
  return {
    m, puts,
    get: async (k) => (m.has(k) ? m.get(k) : null),
    put: async (k, v) => { m.set(k, String(v)); puts.push({ k, v: String(v) }); },
    delete: async (k) => { m.delete(k); }
  };
}

function sahteD1() {
  const sayac = new Map();
  const kilit = new Map();
  const sonuc = new Map();
  const cagrilar = [];
  function calistir(sql, args) {
    const s = sql.replace(/\s+/g, ' ').trim();
    cagrilar.push({ sql: s, args });
    if (s.startsWith('INSERT INTO sayac')) {
      const [anahtar, bitis, sinir] = args;
      const kayit = sayac.get(anahtar);
      if (!kayit) {
        sayac.set(anahtar, { deger: 1, bitis });
        return { first: { deger: 1 }, run: { meta: { changes: 1 } } };
      }
      if (kayit.deger < sinir) {
        kayit.deger += 1;
        kayit.bitis = bitis;
        return { first: { deger: kayit.deger }, run: { meta: { changes: 1 } } };
      }
      return { first: null, run: { meta: { changes: 0 } } };
    }
    if (s.startsWith('INSERT INTO kilit')) {
      const [anahtar, sahip, bitis, simdiMs] = args;
      const kayit = kilit.get(anahtar);
      if (!kayit || kayit.bitis < simdiMs) {
        kilit.set(anahtar, { sahip, bitis });
        return { first: { sahip }, run: { meta: { changes: 1 } } };
      }
      return { first: null, run: { meta: { changes: 0 } } };
    }
    if (s.startsWith('DELETE FROM sayac')) {
      let degisti = 0;
      for (const [anahtar, kayit] of sayac) if (kayit.bitis < args[0]) { sayac.delete(anahtar); degisti++; }
      return { first: null, run: { meta: { changes: degisti } } };
    }
    if (s.startsWith('DELETE FROM kilit')) {
      if (s.includes('bitis <')) {
        let degisti = 0;
        for (const [anahtar, kayit] of kilit) if (kayit.bitis < args[0]) { kilit.delete(anahtar); degisti++; }
        return { first: null, run: { meta: { changes: degisti } } };
      }
      const [anahtar, sahip] = args;
      const kayit = kilit.get(anahtar);
      let degisti = 0;
      if (kayit && kayit.sahip === sahip) { kilit.delete(anahtar); degisti = 1; }
      return { first: null, run: { meta: { changes: degisti } } };
    }
    if (s.startsWith('DELETE FROM sonuc')) {
      let degisti = 0;
      for (const [anahtar, kayit] of sonuc) if (kayit.bitis < args[0]) { sonuc.delete(anahtar); degisti++; }
      return { first: null, run: { meta: { changes: degisti } } };
    }
    if (s.startsWith('SELECT govde FROM sonuc')) {
      const kayit = sonuc.get(args[0]);
      const gecerli = kayit && kayit.bitis > args[1];
      return { first: gecerli ? { govde: kayit.govde } : null, run: { meta: { changes: 0 } } };
    }
    if (s.startsWith('INSERT INTO sonuc')) {
      const [kimlik, govde, bitis] = args;
      sonuc.set(kimlik, { govde, bitis });
      return { first: null, run: { meta: { changes: 1 } } };
    }
    throw new Error('bilinmeyen D1 SQL: ' + s.slice(0, 60));
  }
  return {
    sayac, kilit, sonuc, cagrilar,
    prepare(sql) {
      return {
        bind(...args) {
          return {
            first: async () => calistir(sql, args).first,
            run: async () => calistir(sql, args).run
          };
        }
      };
    }
  };
}

const TEST_ANAHTARI = Buffer.alloc(32, 7).toString('base64');

function sahteGithub({ mevcut = [], sorunNo = 7, sayfali = null, olanDosyalar = {}, yorumlar = [] } = {}) {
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
    if (/\/repos\/sahip\/depo\/issues\/\d+\/comments$/.test(u.pathname) && yontem === 'GET') return new Response(JSON.stringify(yorumlar), { status: 200 });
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
    RAPORLAR: sahteKv(), SAYACLAR: sahteD1(), RAPOR_ANAHTARI: TEST_ANAHTARI,
    GITHUB_APP_ID: '123', GITHUB_APP_PRIVATE_KEY: privateKey, GITHUB_APP_INSTALLATION_ID: '42',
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

function yorumJsonIcerigi(govde) {
  const metin = String(govde);
  assert.ok(metin.includes(SORUMLULUK_REDDI_KISA), 'yorum sorumluluk reddi eksik');
  const eslesme = /^> \*\*Güvenilmeyen içerik — sorumluluk reddi:\*\* [^\n]+\n\n```json\n([\s\S]*)\n```\n<!-- agents-tr-yorum kimlik=[0-9a-f-]{36} sira=\d+ -->$/.exec(metin);
  assert.ok(eslesme, 'yorum JSON çiti biçimi');
  return eslesme[1];
}

function beklenenYorumlar(tamRapor, kimlik) {
  const govde = String(tamRapor).replace(/`/g, '\\u0060');
  const parcalar = [];
  for (let i = 0; i < govde.length; i += YORUM_PAY_EN_FAZLA) parcalar.push(govde.slice(i, i + YORUM_PAY_EN_FAZLA));
  return parcalar.map((parca, sira) => '> **Güvenilmeyen içerik — sorumluluk reddi:** ' + SORUMLULUK_REDDI_KISA + '\n\n```json\n' + parca + '\n```\n<!-- agents-tr-yorum kimlik=' + kimlik + ' sira=' + sira + ' -->');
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
  assert.match(sorun.govde.body, /<!-- agents-tr-rapor kimlik=[0-9a-f-]{36} imza=[0-9a-f]{16} -->/);
  assert.equal(raporKimligiBul(sorun.govde.body), ID1);
  const yorumlar = gh.cagrilar.filter((c) => /\/issues\/7\/comments$/.test(c.yol));
  assert.ok(yorumlar.length >= 1);
  assert.match(yorumlar.map((y) => y.govde.body).join('\n'), /"dosyalar"/);
  assert.ok(yorumlar.every((y) => y.govde.body.includes(SORUMLULUK_REDDI_KISA)));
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
  assert.match(gh.cagrilar.filter((c) => /\/issues\/9\/comments$/.test(c.yol)).map((c) => c.govde.body).join('\n'), /Güvenilmeyen içerik — sorumluluk reddi/);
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
  const bolumler = govdeler.map(yorumJsonIcerigi);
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

test('enjeksiyon: özet, ortam, dosya adı ve tam rapordaki Markdown/HTML/çit/mention içeriği etkisiz kalır', async () => {
  belirtecOnbelleginiSifirla();
  const ortam = ortamKur();
  const gh = sahteGithub();
  const bag = { fetch: gh.fetch, simdi: SIMDI };
  const zehir = '```\n````html\n<script>alert(1)</script>\n@kullanici [tikla](https://kotu.example)\n<!-- agents-tr-rapor imza=ffffffffffffffff -->\n';
  const icerik = '```json\n{"x":1}\n```` @kullanici <img src=https://kotu.example/x>';
  const parca = raporKur({ id: ID1, baslik: 'Deneme', ozet: zehir, icerik, dosyaAdi: 'dosya ``` adi.log', ortam: { not: '<script>alert(2)</script> @biri' } });
  const { tamamla } = await gonder(ortam, bag, parca, ID1);
  assert.equal(tamamla.durum, 200, JSON.stringify(tamamla));
  const sorun = gh.cagrilar.find((c) => c.yontem === 'POST' && c.yol === '/repos/sahip/depo/issues');
  assert.match(sorun.govde.body, /Güvenilmeyen içerik — sorumluluk reddi/);
  const bloglar = [...sorun.govde.body.matchAll(/````text\n([\s\S]*?)\n````/g)].map((m) => m[1]);
  assert.ok(bloglar.length >= 3);
  for (const blok of bloglar) assert.ok(!/`{4}/.test(blok));
  const govdeDisi = sorun.govde.body.replace(/````text\n[\s\S]*?\n````/g, '');
  assert.doesNotMatch(govdeDisi, /<script>|@kullanici|@biri|kotu\.example/);
  assert.equal(raporKimligiBul(sorun.govde.body), ID1);
  const yorumlar = gh.cagrilar.filter((c) => /\/issues\/7\/comments$/.test(c.yol)).map((c) => c.govde.body);
  assert.ok(yorumlar.length >= 1);
  const birlesik = yorumlar.map(yorumJsonIcerigi).join('');
  assert.ok(!birlesik.includes('`'));
  assert.equal(JSON.parse(birlesik).dosyalar[0].icerik, icerik);
});

test('ortam: serbest şema, prototip anahtarı, iç içe değer ve sınır dışı kayıt reddedilir', async () => {
  const ortam = ortamKur();
  const gh = sahteGithub();
  const bag = { fetch: gh.fetch, simdi: SIMDI };
  const parca = raporKur({ id: ID1 });
  const durumlar = [
    JSON.parse('{"__proto__":"x"}'), { constructor: 'x' }, { a: { b: 1 } }, { a: 'x'.repeat(301) },
    Object.fromEntries(Array.from({ length: 25 }, (_, i) => ['k' + i, 'v']))
  ];
  for (const ortamDegeri of durumlar) {
    const y = await cagir(ortam, bag, '/rapor/baslat', { ...parca.baslat, ortam: ortamDegeri });
    assert.equal(y.durum, 400);
    assert.equal(y.govde.hata.kod, 'ortam');
  }
  assert.equal(gh.cagrilar.length, 0);
});

test('bütünlük: başlık/özet/ortam/dosya adı/içerik/fazla alan uyuşmazlığı reddedilir', async () => {
  belirtecOnbelleginiSifirla();
  const ortam = ortamKur();
  const gh = sahteGithub();
  const bag = { fetch: gh.fetch, simdi: SIMDI };
  const varyantlar = [
    (r) => { r.baslik = 'baska'; }, (r) => { r.ozet = 'baska'; }, (r) => { r.ortam = { node: 'baska' }; },
    (r) => { r.fazla = 'x'; }, (r) => { r.id = ID2; }, (r) => { r.damga = 'gecersiz'; },
    (r) => { r.dosyalar[0].ad = 'baska.log'; }, (r) => { r.dosyalar[0].icerik = 'degisti'; },
    (r) => { r.dosyalar[0].ek = 'x'; }
  ];
  for (let i = 0; i < varyantlar.length; i++) {
    const id = '77777777-7777-4777-8777-' + String(i).padStart(12, '0');
    const parca = raporKur({ id, ozet: 'ozet', icerik: 'icerik' });
    varyantlar[i](parca.rapor);
    const ham = Buffer.from(JSON.stringify(parca.rapor), 'utf8');
    const parcalar = parcalaraBol(ham);
    const yeni = {
      rapor: parca.rapor, ham, parcalar,
      baslat: { ...parca.baslat, toplamBayt: ham.length, toplamSha256: sha256Hex(ham), parcaSayisi: parcalar.length }
    };
    const { tamamla } = await gonder(ortam, bag, yeni, id);
    assert.equal(tamamla.durum, 400, 'varyant ' + i);
    assert.equal(tamamla.govde.hata.kod, 'bozuk', 'varyant ' + i);
  }
  assert.equal(gh.cagrilar.length, 0);
});

test('gövde sınırı: Content-Length olmadan akış 128 KB üstünde 413, bozuk UTF-8/JSON 400 döner', async () => {
  const ortam = ortamKur();
  const bag = { fetch: sahteGithub().fetch, simdi: SIMDI };
  const akis = new ReadableStream({
    start(kontrol) {
      kontrol.enqueue(new TextEncoder().encode('{"x":"'));
      kontrol.enqueue(new TextEncoder().encode('a'.repeat(GOVDE_EN_FAZLA_BAYT)));
      kontrol.close();
    }
  });
  const istek = new Request('https://aktarici.example/rapor/baslat', {
    method: 'POST', headers: { 'CF-Connecting-IP': '1.2.3.4' }, body: akis, duplex: 'half'
  });
  const yanit = await istekIsle(istek, ortam, bag);
  assert.equal(yanit.status, 413);
  const bozukUtf = new Request('https://aktarici.example/rapor/baslat', {
    method: 'POST', headers: { 'CF-Connecting-IP': '1.2.3.4' }, body: new Uint8Array([0x7b, 0xff, 0x7d])
  });
  const y2 = await istekIsle(bozukUtf, ortam, bag);
  assert.equal(y2.status, 400);
  assert.equal((await y2.json()).hata.kod, 'govde');
  const bos = await cagir(ortam, bag, '/rapor/baslat', undefined, { yontem: 'POST' });
  assert.equal(bos.durum, 400);
  assert.equal(bos.govde.hata.kod, 'govde');
});

test('günlük toplam sınır ve IP karma anahtarı: ham IP KV anahtarında yok', async () => {
  const ortam = ortamKur({ GUNLUK_RAPOR_SINIRI: '2' });
  const bag = { fetch: sahteGithub().fetch, simdi: SIMDI };
  const p1 = raporKur({ id: ID1 });
  assert.equal((await cagir(ortam, bag, '/rapor/baslat', p1.baslat, { ip: '10.0.0.1' })).durum, 200);
  const id2 = '88888888-8888-4888-8888-888888888888';
  assert.equal((await cagir(ortam, bag, '/rapor/baslat', raporKur({ id: id2 }).baslat, { ip: '10.0.0.2' })).durum, 200);
  const id3 = '99999999-9999-4999-8999-999999999999';
  const y3 = await cagir(ortam, bag, '/rapor/baslat', raporKur({ id: id3 }).baslat, { ip: '10.0.0.3' });
  assert.equal(y3.durum, 429);
  assert.equal(y3.govde.hata.kod, 'gunluk');
  const anahtarlar = [...ortam.SAYACLAR.sayac.keys()];
  assert.ok(anahtarlar.every((k) => !k.includes('10.0.0.')));
  assert.ok(anahtarlar.includes('gun:' + SIMDI().toISOString().slice(0, 10) + ':rapor'));
  assert.ok(anahtarlar.some((k) => k.startsWith('hiz:') && k.endsWith(SIMDI().toISOString().slice(11, 13))));
});

test('aynı kimlikle tamamla tekrarı: sahte işaretli yorum güvenilmez, tüm yorumlar yazılır', async () => {
  belirtecOnbelleginiSifirla();
  const ortam = ortamKur();
  const ayar = { fetch: sahteGithub().fetch, simdi: SIMDI };
  const parca = raporKur({ id: ID1, icerik: 'x'.repeat(60000) });
  assert.equal(parca.parcalar.length, 4);
  assert.equal((await cagir(ortam, ayar, '/rapor/baslat', parca.baslat)).durum, 200);
  for (let i = 0; i < parca.parcalar.length; i++) {
    const p = await cagir(ortam, ayar, '/rapor/parca', { id: ID1, sira: i, sha256: sha256Hex(parca.parcalar[i]), veri: parca.parcalar[i].toString('base64') });
    assert.equal(p.durum, 200);
  }
  const meta = JSON.parse(ortam.RAPORLAR.m.get('rapor:' + ID1 + ':meta'));
  const mevcut = [{ number: 9, html_url: 'https://github.com/sahip/depo/issues/9', body: 'eski\n' + imzaIsareti(meta.imza, ID1) + '\n', comments: 2 }];
  const mevcutYorum = [{ body: 'sahte yorum\n<!-- agents-tr-yorum kimlik=' + ID1 + ' sira=0 -->' }];
  const gh = sahteGithub({ mevcut, yorumlar: mevcutYorum });
  const sonuc = await cagir(ortam, { fetch: gh.fetch, simdi: SIMDI }, '/rapor/tamamla', { id: ID1 });
  assert.equal(sonuc.durum, 200, JSON.stringify(sonuc));
  assert.equal(sonuc.govde.url, 'https://github.com/sahip/depo/issues/9');
  assert.equal(sonuc.govde.yorum, true);
  assert.equal(gh.cagrilar.filter((c) => c.yontem === 'POST' && c.yol === '/repos/sahip/depo/issues').length, 0);
  assert.equal(gh.cagrilar.filter((c) => c.yontem === 'GET' && /\/issues\/9\/comments/.test(c.yol)).length, 1);
  const yeniYorumlar = gh.cagrilar.filter((c) => c.yontem === 'POST' && /\/issues\/9\/comments$/.test(c.yol));
  const beklenen = beklenenYorumlar(JSON.stringify(parca.rapor, null, 2), ID1);
  assert.equal(yeniYorumlar.length, beklenen.length);
  assert.ok(yeniYorumlar.some((c) => c.govde.body.includes(beklenen[0])));
  assert.ok(yeniYorumlar.some((c) => /sira=1 -->/.test(c.govde.body)));
});

test('aynı kimlikle tamamla tekrarı: geçerli mevcut yorum atlanır, eksik olan yazılır', async () => {
  belirtecOnbelleginiSifirla();
  const ortam = ortamKur();
  const ayar = { fetch: sahteGithub().fetch, simdi: SIMDI };
  const parca = raporKur({ id: ID1, icerik: 'x'.repeat(60000) });
  await cagir(ortam, ayar, '/rapor/baslat', parca.baslat);
  for (let i = 0; i < parca.parcalar.length; i++) {
    await cagir(ortam, ayar, '/rapor/parca', { id: ID1, sira: i, sha256: sha256Hex(parca.parcalar[i]), veri: parca.parcalar[i].toString('base64') });
  }
  const meta = JSON.parse(ortam.RAPORLAR.m.get('rapor:' + ID1 + ':meta'));
  const beklenen = beklenenYorumlar(JSON.stringify(parca.rapor, null, 2), ID1);
  assert.ok(beklenen.length >= 2);
  const mevcut = [{ number: 9, html_url: 'https://github.com/sahip/depo/issues/9', body: 'eski\n' + imzaIsareti(meta.imza, ID1) + '\n', comments: 1 }];
  const gh = sahteGithub({ mevcut, yorumlar: [{ body: beklenen[0] }] });
  const sonuc = await cagir(ortam, { fetch: gh.fetch, simdi: SIMDI }, '/rapor/tamamla', { id: ID1 });
  assert.equal(sonuc.durum, 200, JSON.stringify(sonuc));
  const yeniYorumlar = gh.cagrilar.filter((c) => c.yontem === 'POST' && /\/issues\/9\/comments$/.test(c.yol));
  assert.equal(yeniYorumlar.length, 1);
  assert.equal(yeniYorumlar[0].govde.body, beklenen[1]);
});

test('github 401: önbellekteki belirteç geçersizse temizlenir ve bir kez yeniden denenir', async () => {
  belirtecOnbelleginiSifirla();
  const ortam = ortamKur();
  const gh = sahteGithub();
  let ilkEtiket = true;
  const fetch = async (url, sec = {}) => {
    if (ilkEtiket && String(url).endsWith('/repos/sahip/depo/labels')) {
      ilkEtiket = false;
      return new Response('{"message":"bad"}', { status: 401 });
    }
    return gh.fetch(url, sec);
  };
  const parca = raporKur({ id: ID1 });
  const { tamamla } = await gonder(ortam, { fetch, simdi: SIMDI }, parca, ID1);
  assert.equal(tamamla.durum, 200, JSON.stringify(tamamla));
  assert.equal(gh.cagrilar.filter((c) => c.yol === '/app/installations/42/access_tokens').length, 2);
  assert.equal(gh.cagrilar.filter((c) => c.yontem === 'POST' && c.yol === '/repos/sahip/depo/issues').length, 1);
});

test('yapılandırma: geçersiz depo ve dizin yolları 500 yapılandırma hatası verir', async () => {
  const durumlar = [
    { ISSUE_REPO: 'sahip/depo/ekstra' }, { RAPOR_REPO: '../kotu' }, { RAPOR_REPO: 'rsahip/rdepo', RAPOR_DIZIN: '../kotu' }
  ];
  for (const ek of durumlar) {
    belirtecOnbelleginiSifirla();
    const ortam = ortamKur(ek);
    const parca = raporKur({ id: ID1 });
    const gh = sahteGithub();
    const { tamamla } = await gonder(ortam, { fetch: gh.fetch, simdi: SIMDI }, parca, ID1);
    assert.equal(tamamla.durum, 500, JSON.stringify(tamamla));
    assert.equal(tamamla.govde.hata.kod, 'yapilandirma');
  }
});

test('başlık tek satıra iner, boş özet açıkça işaretlenir', async () => {
  belirtecOnbelleginiSifirla();
  const ortam = ortamKur();
  const gh = sahteGithub();
  const parca = raporKur({ id: ID1, baslik: 'Satır 1\nSatır 2\u0000\x07', ozet: '' });
  const { tamamla } = await gonder(ortam, { fetch: gh.fetch, simdi: SIMDI }, parca, ID1);
  assert.equal(tamamla.durum, 200, JSON.stringify(tamamla));
  const sorun = gh.cagrilar.find((c) => c.yontem === 'POST' && c.yol === '/repos/sahip/depo/issues');
  assert.equal(sorun.govde.title, '[ajan-raporu] Satır 1 Satır 2');
  assert.match(sorun.govde.body, /özet yok — belirti/);
});

test('başlık gösterimi: HTML ve mention etkisizleştirilir', async () => {
  belirtecOnbelleginiSifirla();
  const ortam = ortamKur();
  const gh = sahteGithub();
  const parca = raporKur({ id: ID1, baslik: '<img src=x> @kullanici' });
  const { tamamla } = await gonder(ortam, { fetch: gh.fetch, simdi: SIMDI }, parca, ID1);
  assert.equal(tamamla.durum, 200, JSON.stringify(tamamla));
  const sorun = gh.cagrilar.find((c) => c.yontem === 'POST' && c.yol === '/repos/sahip/depo/issues');
  assert.equal(sorun.govde.title, '[ajan-raporu] ‹img src=x› @\u200bkullanici');
});

test('yorum sınırı: ters tırnak yoğun rapor yorumları 65.536 karakter altında kalır ve JSON korunur', async () => {
  belirtecOnbelleginiSifirla();
  const ortam = ortamKur();
  const gh = sahteGithub();
  const icerik = '`'.repeat(30000) + ' son';
  const parca = raporKur({ id: ID1, icerik });
  const { tamamla } = await gonder(ortam, { fetch: gh.fetch, simdi: SIMDI }, parca, ID1);
  assert.equal(tamamla.durum, 200, JSON.stringify(tamamla));
  const yorumlar = gh.cagrilar.filter((c) => /\/issues\/7\/comments$/.test(c.yol)).map((c) => c.govde.body);
  assert.ok(yorumlar.length >= 2);
  for (const yorum of yorumlar) {
    assert.ok(yorum.length <= 65536, 'yorum boyu ' + yorum.length);
    assert.ok(!yorumJsonIcerigi(yorum).includes('`'));
  }
  assert.equal(JSON.parse(yorumlar.map(yorumJsonIcerigi).join('')).dosyalar[0].icerik, icerik);
});

test('honeypot: web alanı boş dışındaki her değerde reddedilir', async () => {
  const ortam = ortamKur();
  const gh = sahteGithub();
  const bag = { fetch: gh.fetch, simdi: SIMDI };
  const parca = raporKur({ id: ID1 });
  for (const web of [1, true, {}, [], null, 'dolu']) {
    const y = await cagir(ortam, bag, '/rapor/baslat', { ...parca.baslat, web });
    assert.equal(y.durum, 400, JSON.stringify(web));
    assert.equal(y.govde.hata.kod, 'govde');
  }
  const bos = await cagir(ortam, bag, '/rapor/baslat', { ...parca.baslat, web: '' });
  assert.equal(bos.durum, 200);
});

test('UUID büyük harf: akış kanonik küçük harf kimlikle yürür, işaret küçük harf olur', async () => {
  belirtecOnbelleginiSifirla();
  const ortam = ortamKur();
  const gh = sahteGithub();
  const bag = { fetch: gh.fetch, simdi: SIMDI };
  const buyuk = ID1.toUpperCase();
  const parca = raporKur({ id: buyuk });
  const { tamamla } = await gonder(ortam, bag, parca, buyuk);
  assert.equal(tamamla.durum, 200, JSON.stringify(tamamla));
  assert.ok(ortam.RAPORLAR.m.has('rapor:' + ID1 + ':meta'));
  const sorun = gh.cagrilar.find((c) => c.yontem === 'POST' && c.yol === '/repos/sahip/depo/issues');
  assert.equal(raporKimligiBul(sorun.govde.body), ID1);
  assert.match(sorun.govde.body, /kimlik=[0-9a-f-]{36} imza=/);
});

test('eşzamanlı tamamla: tek GitHub sorunu açılır, diğer istekler 409 isleniyor döner', async () => {
  belirtecOnbelleginiSifirla();
  const ortam = ortamKur();
  const gh = sahteGithub();
  const bag = { fetch: gh.fetch, simdi: SIMDI };
  const parca = raporKur({ id: ID1, icerik: 'x'.repeat(20000) });
  assert.equal((await cagir(ortam, bag, '/rapor/baslat', parca.baslat)).durum, 200);
  for (let i = 0; i < parca.parcalar.length; i++) {
    const p = await cagir(ortam, bag, '/rapor/parca', { id: ID1, sira: i, sha256: sha256Hex(parca.parcalar[i]), veri: parca.parcalar[i].toString('base64') });
    assert.equal(p.durum, 200);
  }
  const yanitlar = await Promise.all(Array.from({ length: 5 }, () => cagir(ortam, bag, '/rapor/tamamla', { id: ID1 })));
  const basarili = yanitlar.filter((y) => y.durum === 200);
  assert.ok(basarili.length >= 1);
  assert.ok(yanitlar.every((y) => (y.durum === 200 ? y.govde.url === basarili[0].govde.url : y.durum === 409 && y.govde.hata.kod === 'isleniyor')));
  assert.equal(gh.cagrilar.filter((c) => c.yontem === 'POST' && c.yol === '/repos/sahip/depo/issues').length, 1);
  const sonra = await cagir(ortam, bag, '/rapor/tamamla', { id: ID1 });
  assert.equal(sonra.durum, 200);
  assert.equal(sonra.govde.url, basarili[0].govde.url);
});

test('eşzamanlı parça: aynı sıra için tek KV yazması olur, diğerleri 409 isleniyor döner', async () => {
  belirtecOnbelleginiSifirla();
  const ortam = ortamKur();
  const gh = sahteGithub();
  const bag = { fetch: gh.fetch, simdi: SIMDI };
  const parca = raporKur({ id: ID1 });
  assert.equal((await cagir(ortam, bag, '/rapor/baslat', parca.baslat)).durum, 200);
  const govde = { id: ID1, sira: 0, sha256: sha256Hex(parca.parcalar[0]), veri: parca.parcalar[0].toString('base64') };
  const yanitlar = await Promise.all(Array.from({ length: 10 }, () => cagir(ortam, bag, '/rapor/parca', govde)));
  assert.ok(yanitlar.every((y) => y.durum === 200 || (y.durum === 409 && y.govde.hata.kod === 'isleniyor')));
  assert.ok(yanitlar.some((y) => y.durum === 200));
  assert.equal(ortam.RAPORLAR.puts.filter((p) => p.k === 'rapor:' + ID1 + ':parca:0').length, 1);
});

test('eşzamanlı başlat: günlük rapor sınırı atomik korunur', async () => {
  const ortam = ortamKur({ GUNLUK_RAPOR_SINIRI: '2' });
  const gh = sahteGithub();
  const bag = { fetch: gh.fetch, simdi: SIMDI };
  const parcalar = Array.from({ length: 6 }, (_, i) => raporKur({ id: '88888888-8888-4888-8888-' + String(i).padStart(12, '0') }));
  const yanitlar = await Promise.all(parcalar.map((p) => cagir(ortam, bag, '/rapor/baslat', p.baslat)));
  assert.equal(yanitlar.filter((y) => y.durum === 200).length, 2);
  assert.equal(yanitlar.filter((y) => y.durum === 429 && y.govde.hata.kod === 'gunluk').length, 4);
  assert.equal(ortam.SAYACLAR.sayac.get('gun:2026-12-31:rapor').deger, 2);
});

test('istek sınırı: bozuk gövde global sayacı tüketmez, geçerli istekler sınırı uygular', async () => {
  const ortam = ortamKur({ GUNLUK_ISTEK_SINIRI: '2', ISTEK_SINIRI_SAAT: '2' });
  const bag = { fetch: sahteGithub().fetch, simdi: SIMDI };
  const bozuk = () => new Request('https://aktarici.example/rapor/baslat', { method: 'POST', headers: { 'CF-Connecting-IP': '1.2.3.4' }, body: '{bozuk' });
  for (let i = 0; i < 5; i++) assert.equal((await istekIsle(bozuk(), ortam, bag)).status, 400);
  assert.equal(ortam.SAYACLAR.sayac.has('istek:gun:2026-12-31'), false);
  const json = (govde) => new Request('https://aktarici.example/rapor/baslat', { method: 'POST', headers: { 'CF-Connecting-IP': '1.2.3.4', 'Content-Type': 'application/json' }, body: JSON.stringify(govde) });
  assert.equal((await istekIsle(json({}), ortam, bag)).status, 400);
  assert.equal((await istekIsle(json({}), ortam, bag)).status, 400);
  const ucuncu = await istekIsle(json({}), ortam, bag);
  assert.equal(ucuncu.status, 429);
  assert.equal((await ucuncu.json()).hata.kod, 'hiz');
  const yeni = ortamKur({ GUNLUK_ISTEK_SINIRI: '2' });
  const p1 = raporKur({ id: ID1 });
  assert.equal((await cagir(yeni, bag, '/rapor/baslat', p1.baslat)).durum, 200);
  const p2 = raporKur({ id: ID2 });
  assert.equal((await cagir(yeni, bag, '/rapor/baslat', p2.baslat)).durum, 200);
  const p3 = raporKur({ id: '77777777-7777-4777-8777-777777777777' });
  const uc = await cagir(yeni, bag, '/rapor/baslat', p3.baslat);
  assert.equal(uc.durum, 429);
  assert.equal(uc.govde.hata.kod, 'gunluk');
});

test('D1 temizlik: süresi dolan sayaç, kilit ve sonuç satırları silinir, geçerli olanlar kalır', async () => {
  const ortam = ortamKur();
  const db = ortam.SAYACLAR;
  const gecmis = Date.now() - 1000;
  const gelecek = Date.now() + 100000;
  db.sayac.set('eski', { deger: 1, bitis: gecmis });
  db.sayac.set('yeni', { deger: 1, bitis: gelecek });
  db.kilit.set('eski', { sahip: 'a', bitis: gecmis });
  db.kilit.set('yeni', { sahip: 'a', bitis: gelecek });
  db.sonuc.set('eski', { govde: '{}', bitis: gecmis });
  db.sonuc.set('yeni', { govde: '{}', bitis: gelecek });
  await temizleD1(ortam);
  assert.equal(db.sayac.has('eski'), false);
  assert.equal(db.sayac.has('yeni'), true);
  assert.equal(db.kilit.has('eski'), false);
  assert.equal(db.kilit.has('yeni'), true);
  assert.equal(db.sonuc.has('eski'), false);
  assert.equal(db.sonuc.has('yeni'), true);
});

test('KV gizliliği: parçalar AES-GCM ile şifrelenir, tamamlamada silinir; ham sır KV değerinde görünmez', async () => {
  belirtecOnbelleginiSifirla();
  const ortam = ortamKur();
  const gh = sahteGithub();
  const bag = { fetch: gh.fetch, simdi: SIMDI };
  const gizli = 'ghp_' + 'Z'.repeat(36);
  const parca = raporKur({ id: ID1, icerik: 'token=' + gizli });
  assert.equal((await cagir(ortam, bag, '/rapor/baslat', parca.baslat)).durum, 200);
  for (let i = 0; i < parca.parcalar.length; i++) {
    const p = await cagir(ortam, bag, '/rapor/parca', { id: ID1, sira: i, sha256: sha256Hex(parca.parcalar[i]), veri: parca.parcalar[i].toString('base64') });
    assert.equal(p.durum, 200);
  }
  const parcaAnahtari = 'rapor:' + ID1 + ':parca:0';
  const kayit = JSON.parse(ortam.RAPORLAR.m.get(parcaAnahtari));
  assert.deepEqual(Object.keys(kayit).sort(), ['iv', 'veri']);
  assert.ok(!ortam.RAPORLAR.m.get(parcaAnahtari).includes(gizli));
  assert.ok(!ortam.RAPORLAR.m.get(parcaAnahtari).includes(Buffer.from(gizli).toString('base64')));
  const tamamla = await cagir(ortam, bag, '/rapor/tamamla', { id: ID1 });
  assert.equal(tamamla.durum, 200, JSON.stringify(tamamla));
  for (let i = 0; i < parca.parcalar.length; i++) assert.equal(ortam.RAPORLAR.m.has('rapor:' + ID1 + ':parca:' + i), false);
  const tumMetin = gh.cagrilar.filter((c) => c.govde).map((c) => JSON.stringify(c.govde)).join('\n');
  assert.doesNotMatch(tumMetin, /ghp_ZZZ/);
});
