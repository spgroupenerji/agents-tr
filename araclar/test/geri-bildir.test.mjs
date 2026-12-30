import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { generateKeyPairSync } from 'node:crypto';
import { GONDERIM_EN_FAZLA_BAYT, PARCA_BAYT, YEREL_EN_FAZLA_BAYT, imzaHesapla, sha256Hex } from '../geri-bildir-ortak.mjs';
import { VARSAYILAN_SUNUCU, geriBildirCalistir, onHazirBaglanti, raporGonder, raporMarkdown, raporOlustur, sunucuAdresi } from '../geri-bildir.mjs';
import { istekIsle } from '../geri-bildir-sunucu/worker.mjs';

const { privateKey } = generateKeyPairSync('rsa', {
  modulusLength: 2048,
  publicKeyEncoding: { type: 'spki', format: 'pem' },
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' }
});
const SIMDI = () => new Date('2026-12-31T11:00:00Z');

function gecici(t) {
  const dizin = fs.mkdtempSync(path.join(os.tmpdir(), 'geri-bildir-test-'));
  t.after(() => fs.rmSync(dizin, { recursive: true, force: true }));
  return dizin;
}

function sahteKv() {
  const m = new Map();
  return {
    m,
    get: async (k) => (m.has(k) ? m.get(k) : null),
    put: async (k, v) => { m.set(k, String(v)); },
    delete: async (k) => { m.delete(k); }
  };
}

function sahteD1() {
  const sayac = new Map();
  const kilit = new Map();
  const sonuc = new Map();
  function calistir(sql, args) {
    const s = sql.replace(/\s+/g, ' ').trim();
    if (s.startsWith('INSERT INTO sayac')) {
      const [anahtar, bitis, sinir] = args;
      const kayit = sayac.get(anahtar);
      if (!kayit) { sayac.set(anahtar, { deger: 1, bitis }); return { first: { deger: 1 } }; }
      if (kayit.deger < sinir) { kayit.deger += 1; kayit.bitis = bitis; return { first: { deger: kayit.deger } }; }
      return { first: null };
    }
    if (s.startsWith('INSERT INTO kilit')) {
      const [anahtar, sahip, bitis, simdiMs] = args;
      const kayit = kilit.get(anahtar);
      if (!kayit || kayit.bitis < simdiMs) { kilit.set(anahtar, { sahip, bitis }); return { first: { sahip } }; }
      return { first: null };
    }
    if (s.startsWith('DELETE FROM sayac')) {
      for (const [anahtar, kayit] of sayac) if (kayit.bitis < args[0]) sayac.delete(anahtar);
      return { first: null };
    }
    if (s.startsWith('DELETE FROM kilit')) {
      if (s.includes('bitis <')) {
        for (const [anahtar, kayit] of kilit) if (kayit.bitis < args[0]) kilit.delete(anahtar);
        return { first: null };
      }
      const kayit = kilit.get(args[0]);
      if (kayit && kayit.sahip === args[1]) kilit.delete(args[0]);
      return { first: null };
    }
    if (s.startsWith('DELETE FROM sonuc')) {
      for (const [anahtar, kayit] of sonuc) if (kayit.bitis < args[0]) sonuc.delete(anahtar);
      return { first: null };
    }
    if (s.startsWith('SELECT govde FROM sonuc')) {
      const kayit = sonuc.get(args[0]);
      const gecerli = kayit && kayit.bitis > args[1];
      return { first: gecerli ? { govde: kayit.govde } : null };
    }
    if (s.startsWith('INSERT INTO sonuc')) {
      sonuc.set(args[0], { govde: args[1], bitis: args[2] });
      return { first: null };
    }
    throw new Error('bilinmeyen D1 SQL: ' + s.slice(0, 60));
  }
  return {
    sayac, kilit, sonuc,
    prepare(sql) {
      return {
        bind(...args) {
          return {
            first: async () => calistir(sql, args).first,
            run: async () => calistir(sql, args)
          };
        }
      };
    }
  };
}

const TEST_ANAHTARI = Buffer.alloc(32, 9).toString('base64');

function sahteAktarici({ mevcut = [] } = {}) {
  const cagrilar = [];
  const ghCagrilari = [];
  const ghFetch = async (url, secenek = {}) => {
    const u = new URL(url);
    const yontem = (secenek.method || 'GET').toUpperCase();
    ghCagrilari.push({ yol: u.pathname + u.search, yontem, govde: secenek.body ? JSON.parse(secenek.body) : null });
    if (u.pathname === '/app/installations/42/access_tokens') return new Response(JSON.stringify({ token: 'kurulum-belirteci', expires_at: '2026-12-31T11:50:00Z' }), { status: 201 });
    if (u.pathname === '/repos/sahip/depo/labels' && yontem === 'POST') return new Response(JSON.stringify({ name: 'ajan-raporu' }), { status: 201 });
    if (u.pathname === '/repos/sahip/depo/issues' && yontem === 'GET') return new Response(JSON.stringify(mevcut), { status: 200 });
    if (u.pathname === '/repos/sahip/depo/issues' && yontem === 'POST') return new Response(JSON.stringify({ number: 7, html_url: 'https://github.com/sahip/depo/issues/7' }), { status: 201 });
    if (/\/issues\/\d+\/comments$/.test(u.pathname) && yontem === 'POST') return new Response(JSON.stringify({ id: 1 }), { status: 201 });
    return new Response('{}', { status: 404 });
  };
  const ortam = { RAPORLAR: sahteKv(), SAYACLAR: sahteD1(), RAPOR_ANAHTARI: TEST_ANAHTARI, GITHUB_APP_ID: '123', GITHUB_APP_PRIVATE_KEY: privateKey, GITHUB_APP_INSTALLATION_ID: '42', ISSUE_REPO: 'sahip/depo', RAPOR_REPO: '' };
  const fetch = async (url, sec = {}) => {
    cagrilar.push({ url: String(url), yontem: (sec.method || 'GET').toUpperCase() });
    return istekIsle(new Request(url, sec), ortam, { fetch: ghFetch, simdi: SIMDI });
  };
  return { fetch, cagrilar, ghCagrilari };
}

test('raporOlustur: sırlar ve ev yolu maskelenir; boyut, parça ve özet tutarlıdır', () => {
  const { rapor, ham, parcalar, baslat } = raporOlustur({
    baslik: '',
    ozet: 'kopyala hatası\nayrıntı: ghp_abcdefghijklmnopqrstuvwxyz0123456789 ve C:\\Users\\Ali\\x',
    dosyalar: [{ ad: 'C:\\proje\\hata.log', icerik: 'token=abcdef123456 sk-abcdefghijklmnopqrstuvwxyz0123456789' }],
    ortam: { node: '24.22.3' }, id: '11111111-1111-4111-8111-111111111111', simdi: new Date('2026-12-31T10:00:00Z')
  });
  assert.equal(rapor.baslik, 'kopyala hatası');
  assert.doesNotMatch(JSON.stringify(rapor), /ghp_abc|sk-abc|abcdef123456|Users\\\\Ali/);
  assert.match(rapor.dosyalar[0].icerik, /\[MASKELI\]/);
  assert.equal(rapor.dosyalar[0].ad, 'hata.log');
  assert.equal(sha256Hex(ham), baslat.toplamSha256);
  assert.equal(baslat.parcaSayisi, parcalar.length);
  assert.equal(sha256Hex(Buffer.concat(parcalar)), baslat.toplamSha256);
  assert.equal(baslat.dosyalar[0].sha256, sha256Hex(Buffer.from(rapor.dosyalar[0].icerik, 'utf8')));
  assert.equal(baslat.dosyalar[0].boyut, Buffer.byteLength(rapor.dosyalar[0].icerik, 'utf8'));
  assert.equal(rapor.imza, imzaHesapla('kopyala hatası\n' + rapor.ozet));
});

test('onHazirBaglanti: başlık ve özeti taşır, uzun özette bağlantı sınırlı kalır', () => {
  const baglanti = onHazirBaglanti({ depo: 'sahip/depo', baslik: 'Kopyala hatası', ozet: 'özet metni' });
  const url = new URL(baglanti);
  assert.equal(url.pathname, '/sahip/depo/issues/new');
  assert.equal(url.searchParams.get('title'), '[ajan-raporu] Kopyala hatası');
  assert.match(url.searchParams.get('body'), /özet metni/);
  const uzun = onHazirBaglanti({ depo: 'sahip/depo', baslik: 'x'.repeat(500), ozet: 'e'.repeat(20000) });
  assert.ok(uzun.length < 8000, 'bağlantı uzunluğu ' + uzun.length);
});

test('sunucuAdresi: bayrak > ortam değişkeni > ayar dosyası > varsayılan', (t) => {
  const ev = gecici(t);
  fs.mkdirSync(path.join(ev, '.agents', 'agents-tr'), { recursive: true });
  fs.writeFileSync(path.join(ev, '.agents', 'agents-tr', 'geri-bildir.json'), JSON.stringify({ sunucu: 'https://dosya.example/' }));
  assert.equal(sunucuAdresi({ ev, env: {} }), 'https://dosya.example');
  assert.equal(sunucuAdresi({ ev, env: { AGENTS_TR_GERI_BILDIR_SUNUCU: 'https://ortam.example' } }), 'https://ortam.example');
  assert.equal(sunucuAdresi({ ev, env: { AGENTS_TR_GERI_BILDIR_SUNUCU: 'https://ortam.example' }, bayrak: 'https://bayrak.example' }), 'https://bayrak.example');
  assert.equal(sunucuAdresi({ ev: gecici(t), env: {} }), VARSAYILAN_SUNUCU);
  assert.equal(VARSAYILAN_SUNUCU, 'https://agents-tr-geri-bildir.spgroup-enerji.workers.dev');
});

test('geriBildirCalistir: --onay ile uçtan uca gönderim; sırlar iki tarafta maskeli, yerel kopya tam', async (t) => {
  const ev = gecici(t);
  const log = path.join(ev, 'hata.log');
  fs.writeFileSync(log, 'HATA: kopyala: SKILL.md yok\ntoken=ghp_abcdefghijklmnopqrstuvwxyz0123456789\n' + 'satır\n'.repeat(50), 'utf8');
  const sunucu = sahteAktarici();
  const sonuc = await geriBildirCalistir(
    { konu: 'Kopyala hatası', ozet: 'kopyala: SKILL.md yok', dosyalar: [log], onay: true, sunucu: 'https://aktarici.example', ev },
    { fetch: sunucu.fetch, bekle: async () => {} }
  );
  assert.equal(sonuc.kod, 0, sonuc.metin);
  assert.equal(sonuc.durum, 'gonderildi');
  assert.equal(sonuc.url, 'https://github.com/sahip/depo/issues/7');
  assert.match(sonuc.metin, /gönderildi: https:\/\/github\.com\/sahip\/depo\/issues\/7/);
  assert.match(sonuc.metin, /hazır bağlantı: https:\/\//);
  assert.ok(fs.existsSync(sonuc.yerel));
  const yerel = JSON.parse(fs.readFileSync(sonuc.yerel, 'utf8'));
  assert.equal(yerel.baslik, 'Kopyala hatası');
  assert.match(yerel.dosyalar[0].icerik, /\[MASKELI\]/);
  const sorun = sunucu.ghCagrilari.find((c) => c.yontem === 'POST' && c.yol === '/repos/sahip/depo/issues');
  assert.equal(sorun.govde.title, '[ajan-raporu] Kopyala hatası');
  assert.doesNotMatch(sorun.govde.body, /ghp_abcdef/);
  const yorumlar = sunucu.ghCagrilari.filter((c) => /comments$/.test(c.yol));
  assert.ok(yorumlar.length >= 1);
  assert.doesNotMatch(yorumlar.map((y) => y.govde.body).join('\n'), /ghp_abcdef/);
  assert.ok(fs.readdirSync(path.dirname(sonuc.yerel)).some((ad) => ad.endsWith('.md')));
});

test('geriBildirCalistir: onay yoksa ve uçbirim yoksa ağa çıkmaz, kod 2 ve yedek bağlantı verir', async (t) => {
  const ev = gecici(t);
  const sunucu = sahteAktarici();
  const sonuc = await geriBildirCalistir(
    { konu: 'deneme', ozet: 'x', onay: false, sunucu: 'https://aktarici.example', ev },
    { fetch: sunucu.fetch, bekle: async () => {} }
  );
  assert.equal(sonuc.kod, 2);
  assert.equal(sonuc.durum, 'gonderilmedi');
  assert.equal(sunucu.cagrilar.length, 0);
  assert.match(sonuc.metin, /onay yok/);
  assert.match(sonuc.metin, /hazır bağlantı: https:\/\/github\.com\/spgroupenerji\/agents-tr\/issues\/new\?/);
  assert.ok(fs.existsSync(sonuc.yerel));
});

test('geriBildirCalistir: uçbirimde onay reddedilirse rapor gönderilmez', async (t) => {
  const ev = gecici(t);
  const sunucu = sahteAktarici();
  const sorular = [];
  const sonuc = await geriBildirCalistir(
    { konu: 'deneme', onay: false, sunucu: 'https://aktarici.example', ev },
    { fetch: sunucu.fetch, bekle: async () => {}, sor: async (soru) => { sorular.push(soru); return 'h'; } }
  );
  assert.equal(sonuc.kod, 2);
  assert.equal(sonuc.durum, 'gonderilmedi');
  assert.match(sorular[0], /herkese açık/i);
  assert.equal(sunucu.cagrilar.length, 0);
});

test('geriBildirCalistir: "emin değilim" yanıtı onay sayılmaz, gönderim olmaz', async (t) => {
  const ev = gecici(t);
  const sunucu = sahteAktarici();
  const sonuc = await geriBildirCalistir(
    { konu: 'deneme', onay: false, sunucu: 'https://aktarici.example', ev },
    { fetch: sunucu.fetch, bekle: async () => {}, sor: async () => 'emin değilim' }
  );
  assert.equal(sonuc.kod, 2);
  assert.equal(sonuc.durum, 'gonderilmedi');
  assert.equal(sunucu.cagrilar.length, 0);
});

test('geriBildirCalistir: uçbirimde e yanıtı gönderir', async (t) => {
  const ev = gecici(t);
  const sunucu = sahteAktarici();
  const sonuc = await geriBildirCalistir(
    { konu: 'deneme', onay: false, sunucu: 'https://aktarici.example', ev },
    { fetch: sunucu.fetch, bekle: async () => {}, sor: async () => 'e' }
  );
  assert.equal(sonuc.kod, 0, sonuc.metin);
  assert.equal(sonuc.durum, 'gonderildi');
});

test('geriBildirCalistir: --hazirla ağa çıkmaz, yerel kopya ve hazır bağlantı verir', async (t) => {
  const ev = gecici(t);
  const sunucu = sahteAktarici();
  const sonuc = await geriBildirCalistir({ konu: 'deneme', hazirla: true, sunucu: 'https://aktarici.example', ev }, { fetch: sunucu.fetch });
  assert.equal(sonuc.kod, 0);
  assert.equal(sonuc.durum, 'hazir');
  assert.equal(sunucu.cagrilar.length, 0);
  assert.match(sonuc.metin, /hazır bağlantı: https:\/\//);
  assert.ok(fs.existsSync(sonuc.yerel));
});

test('geriBildirCalistir: sunucu verilmezse varsayılan Workers adresini kullanır', async (t) => {
  const ev = gecici(t);
  const cagrilar = [];
  const fetch = async (url) => {
    cagrilar.push(String(url));
    throw new Error('ağ yok');
  };
  const sonuc = await geriBildirCalistir({ konu: 'deneme', onay: true, ev }, { fetch, bekle: async () => {} });
  assert.equal(sonuc.kod, 1);
  assert.ok(cagrilar.length >= 1);
  assert.equal(cagrilar[0], VARSAYILAN_SUNUCU + '/bilgi');
  assert.match(sonuc.metin, /aktarıcıya ulaşılamadı/);
});

test('geriBildirCalistir: aktarıcıya ulaşılamazsa kod 1, yerel kopya ve hazır bağlantı korunur', async (t) => {
  const ev = gecici(t);
  const fetchHata = async () => { throw new Error('ağ yok'); };
  const sonuc = await geriBildirCalistir(
    { konu: 'deneme', onay: true, sunucu: 'https://aktarici.example', ev },
    { fetch: fetchHata, bekle: async () => {} }
  );
  assert.equal(sonuc.kod, 1);
  assert.equal(sonuc.durum, 'hata');
  assert.match(sonuc.metin, /aktarıcıya ulaşılamadı/);
  assert.match(sonuc.metin, /hazır bağlantı: /);
  assert.ok(fs.existsSync(sonuc.yerel));
});

test('raporGonder: geçici 503 yanıtında tekrar dener ve tamamlar', async () => {
  const parca = raporOlustur({ baslik: 'deneme', ozet: 'deneme', id: '22222222-2222-4222-8222-222222222222' });
  const sunucu = sahteAktarici();
  let kalanHata = 2;
  const fetch = async (url, sec = {}) => {
    if (String(url).endsWith('/rapor/baslat') && kalanHata > 0) {
      kalanHata--;
      return new Response(JSON.stringify({ hata: { kod: 'gecici', mesaj: 'gecici' } }), { status: 503 });
    }
    return sunucu.fetch(url, sec);
  };
  const bekleSayaci = [];
  const sonuc = await raporGonder({
    sunucu: 'https://aktarici.example', parca,
    bagimlilik: { fetch, bekle: async (ms) => { bekleSayaci.push(ms); } }
  });
  assert.equal(sonuc.url, 'https://github.com/sahip/depo/issues/7');
  assert.deepEqual(bekleSayaci, [300, 600]);
});

test('raporOlustur: 16 KB parçalarla birden çok parça; 64 KB üstünde baslat yok, içerik eksilmez', () => {
  const kucuk = raporOlustur({ baslik: 'deneme', ozet: 'd', dosyalar: [{ ad: 'a.log', icerik: 'x'.repeat(20000) }], id: '33333333-3333-4333-8333-333333333333' });
  assert.ok(kucuk.parcalar.length >= 2);
  assert.equal(kucuk.baslat.parcaSayisi, kucuk.parcalar.length);
  assert.equal(sha256Hex(Buffer.concat(kucuk.parcalar)), kucuk.baslat.toplamSha256);
  const buyukIcerik = 'y'.repeat(GONDERIM_EN_FAZLA_BAYT);
  const buyuk = raporOlustur({ baslik: 'deneme', ozet: 'd', dosyalar: [{ ad: 'a.log', icerik: buyukIcerik }], id: '44444444-4444-4444-8444-444444444444' });
  assert.ok(buyuk.ham.length > GONDERIM_EN_FAZLA_BAYT);
  assert.equal(buyuk.baslat, null);
  assert.deepEqual(buyuk.parcalar, []);
  assert.equal(buyuk.rapor.dosyalar[0].icerik, buyukIcerik);
  assert.equal(buyuk.toplamSha256, sha256Hex(buyuk.ham));
});

test('geriBildirCalistir: 64 KB üstü rapor ağa çıkmaz, tam kopya ve hazır bağlantı verir', async (t) => {
  const ev = gecici(t);
  const sunucu = sahteAktarici();
  const icerik = 'z'.repeat(70000) + '\nSON-SATIR-70000\n';
  const log = path.join(ev, 'buyuk.log');
  fs.writeFileSync(log, icerik, 'utf8');
  const sonuc = await geriBildirCalistir(
    { konu: 'Büyük rapor', dosyalar: [log], onay: true, sunucu: 'https://aktarici.example', ev },
    { fetch: sunucu.fetch, bekle: async () => {} }
  );
  assert.equal(sonuc.kod, 2);
  assert.equal(sonuc.durum, 'gonderilmedi');
  assert.equal(sunucu.cagrilar.length, 0);
  assert.match(sonuc.metin, /gönderim sınırı/);
  assert.match(sonuc.metin, /hazır bağlantı: https:\/\/github\.com\//);
  assert.ok(fs.existsSync(sonuc.yerel));
  const yerel = JSON.parse(fs.readFileSync(sonuc.yerel, 'utf8'));
  assert.equal(yerel.dosyalar[0].icerik, icerik);
  const md = fs.readFileSync(sonuc.yerel.replace(/\.json$/, '.md'), 'utf8');
  assert.match(md, /SON-SATIR-70000/);
});

test('geriBildirCalistir: yerel girdi sınırı aşılırsa kesmez, açık hata verir', async (t) => {
  const ev = gecici(t);
  const sunucu = sahteAktarici();
  const log = path.join(ev, 'cok-buyuk.log');
  fs.writeFileSync(log, '');
  fs.truncateSync(log, YEREL_EN_FAZLA_BAYT + 1);
  const sonuc = await geriBildirCalistir(
    { konu: 'Çok büyük', dosyalar: [log], onay: true, sunucu: 'https://aktarici.example', ev },
    { fetch: sunucu.fetch, bekle: async () => {} }
  );
  assert.equal(sonuc.kod, 1);
  assert.equal(sonuc.durum, 'hata');
  assert.equal(sunucu.cagrilar.length, 0);
  assert.match(sonuc.metin, /yerel rapor girdisi sınırı/);
});

test('geriBildirCalistir: özet dosyası ve çok dosya toplamı yerel sınırı aşarsa reddedilir', async (t) => {
  const ev = gecici(t);
  const sunucu = sahteAktarici();
  const ozetDosya = path.join(ev, 'ozet.txt');
  fs.writeFileSync(ozetDosya, '');
  fs.truncateSync(ozetDosya, YEREL_EN_FAZLA_BAYT + 1);
  const ozetSonuc = await geriBildirCalistir(
    { konu: 'Özet', ozetDosya, onay: true, sunucu: 'https://aktarici.example', ev },
    { fetch: sunucu.fetch, bekle: async () => {} }
  );
  assert.equal(ozetSonuc.kod, 1);
  assert.match(ozetSonuc.metin, /yerel rapor girdisi sınırı/);
  const bir = path.join(ev, 'bir.log');
  const iki = path.join(ev, 'iki.log');
  fs.writeFileSync(bir, '');
  fs.truncateSync(bir, 9 * 1024 * 1024);
  fs.writeFileSync(iki, '');
  fs.truncateSync(iki, 2 * 1024 * 1024);
  const toplamSonuc = await geriBildirCalistir(
    { konu: 'Toplam', dosyalar: [bir, iki], onay: true, sunucu: 'https://aktarici.example', ev },
    { fetch: sunucu.fetch, bekle: async () => {} }
  );
  assert.equal(toplamSonuc.kod, 1);
  assert.match(toplamSonuc.metin, /yerel rapor girdisi sınırı/);
  assert.equal(sunucu.cagrilar.length, 0);
});

test('sınır: tam 64 KB gönderilebilir, 64 KB + 1 bayt gönderilemez; 51 dosya reddedilir', () => {
  const simdi = new Date('2026-12-31T10:00:00Z');
  const id = '55555555-5555-4555-8555-555555555555';
  const taban = raporOlustur({ baslik: 'sınır', ozet: '', dosyalar: [{ ad: 'a.log', icerik: '' }], id, simdi });
  const eklenecek = GONDERIM_EN_FAZLA_BAYT - taban.ham.length;
  const tam = raporOlustur({ baslik: 'sınır', ozet: '', dosyalar: [{ ad: 'a.log', icerik: 'a'.repeat(eklenecek) }], id, simdi });
  assert.equal(tam.ham.length, GONDERIM_EN_FAZLA_BAYT);
  assert.equal(tam.parcalar.length, GONDERIM_EN_FAZLA_BAYT / PARCA_BAYT);
  assert.equal(tam.baslat.parcaSayisi, tam.parcalar.length);
  const arti = raporOlustur({ baslik: 'sınır', ozet: '', dosyalar: [{ ad: 'a.log', icerik: 'a'.repeat(eklenecek + 1) }], id, simdi });
  assert.equal(arti.ham.length, GONDERIM_EN_FAZLA_BAYT + 1);
  assert.equal(arti.baslat, null);
  const dosyalar = Array.from({ length: 51 }, (_, i) => ({ ad: 'd' + i + '.log', icerik: 'x' }));
  assert.throws(() => raporOlustur({ baslik: 'x', dosyalar }), /dosya sayısı/);
});

test('raporOlustur: çok satırlı/denetim karakterli başlık tek satıra iner, dosya adı maskelenir, yerel Markdown sorumluluk reddi taşır', () => {
  const { rapor } = raporOlustur({
    baslik: '  Hata\nsatır\u0000\x07  devam  ', ozet: '',
    dosyalar: [{ ad: 'ghp_' + 'A'.repeat(36) + '.log', icerik: 'x' }],
    id: '66666666-6666-4666-8666-666666666666', simdi: new Date('2026-12-31T10:00:00Z')
  });
  assert.equal(rapor.baslik, 'Hata satır devam');
  assert.equal(rapor.dosyalar[0].ad, '[MASKELI].log');
  const md = raporMarkdown(rapor);
  assert.match(md, /Güvenilmeyen içerik — sorumluluk reddi/);
  assert.match(md, /sorumluluk gönderene aittir/);
  assert.match(md, /````text/);
});

test('raporOlustur: ortam içindeki gizli anahtar değerleri maskelenir', () => {
  const { rapor } = raporOlustur({
    baslik: 'x', ozet: 'y', ortam: { apiKey: 'abcdef123456', node: '24.22.3' },
    id: '67676767-6767-4767-8767-676767676767', simdi: new Date('2026-12-31T10:00:00Z')
  });
  assert.equal(rapor.ortam.apiKey, '[MASKELI]');
  assert.equal(rapor.ortam.node, '24.22.3');
});

test('onHazirBaglanti: sorumluluk reddi ve güvenilmeyen içerik uyarısını taşır', () => {
  const url = new URL(onHazirBaglanti({ depo: 'sahip/depo', baslik: 'Başlık', ozet: 'Özet' }));
  assert.match(url.searchParams.get('body'), /Güvenilmeyen içerik — sorumluluk reddi/);
  assert.match(url.searchParams.get('body'), /sorumluluk gönderene aittir/);
});

test('onHazirBaglanti: özet kod çitinde, başlıkta HTML/mention etkisizleştirilir', () => {
  const url = new URL(onHazirBaglanti({
    depo: 'sahip/depo', baslik: '<img src=x> @kullanici',
    ozet: '```\n<script>alert(1)</script> @kullanici [tikla](https://kotu.example)'
  }));
  const body = url.searchParams.get('body');
  assert.match(body, /````text/);
  const govdeDisi = body.replace(/````text\n[\s\S]*?\n````/g, '');
  assert.doesNotMatch(govdeDisi, /<script>|@kullanici|kotu\.example/);
  const baslik = url.searchParams.get('title');
  assert.doesNotMatch(baslik, /<img|@kullanici/);
});

test('raporMarkdown: başlık ve dosya adı ham Markdown/HTML/mention taşımaz', () => {
  const { rapor } = raporOlustur({
    baslik: '<img src=x> @kullanici', ozet: '<script>alert(1)</script> @kullanici',
    dosyalar: [{ ad: '<b>@kullanici</b>.log', icerik: '<svg onload=alert(1)>' }],
    id: '68686868-6868-4868-8868-686868686868', simdi: new Date('2026-12-31T10:00:00Z')
  });
  const md = raporMarkdown(rapor);
  assert.match(md, /^# Ajan raporu\n/);
  const govdeDisi = md.replace(/````text\n[\s\S]*?\n````/g, '');
  assert.doesNotMatch(govdeDisi, /<img|<script|<svg|<b>|@kullanici/);
});

test('raporGonder: isleniyor 409 yanıtında daha uzun bekleyerek tekrar dener', async () => {
  const parca = raporOlustur({ baslik: 'deneme', ozet: 'deneme', id: '69696969-6969-4969-8969-696969696969' });
  let kalan = 2;
  const beklemeler = [];
  const fetch = async (url, sec = {}) => {
    const adres = String(url);
    if (adres.endsWith('/bilgi')) {
      return new Response(JSON.stringify({ surum: 1, parcaBayt: PARCA_BAYT, enFazlaBayt: GONDERIM_EN_FAZLA_BAYT, isKanitiZorluk: 4 }), { status: 200 });
    }
    if (adres.endsWith('/rapor/tamamla')) {
      if (kalan > 0) {
        kalan--;
        return new Response(JSON.stringify({ hata: { kod: 'isleniyor', mesaj: 'işleniyor' } }), { status: 409 });
      }
      return new Response(JSON.stringify({ url: 'https://github.com/sahip/depo/issues/7' }), { status: 200 });
    }
    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  };
  const sonuc = await raporGonder({
    sunucu: 'https://aktarici.example', parca,
    bagimlilik: { fetch, bekle: async (ms) => { beklemeler.push(ms); } }
  });
  assert.equal(sonuc.url, 'https://github.com/sahip/depo/issues/7');
  assert.deepEqual(beklemeler, [500, 1000]);
});

test('raporGonder: sunucunun daha küçük boyut sınırı ve geçersiz iş kanıtı zorluğu reddedilir', async () => {
  const parca = raporOlustur({ baslik: 'deneme', ozet: 'deneme', id: '77777777-7777-4777-8777-777777777777' });
  const bilgi = (ek = {}) => ({ surum: 1, parcaBayt: PARCA_BAYT, enFazlaBayt: GONDERIM_EN_FAZLA_BAYT, isKanitiZorluk: 4, ...ek });
  const sahte = (ek) => async (url) => new Response(JSON.stringify({ url }), { status: 200 });
  await assert.rejects(() => raporGonder({ sunucu: 'https://aktarici.example', parca, bilgi: bilgi({ enFazlaBayt: 10 }), bagimlilik: { fetch: sahte(), bekle: async () => {} } }), /sınırını aşıyor/);
  await assert.rejects(() => raporGonder({ sunucu: 'https://aktarici.example', parca, bilgi: bilgi({ isKanitiZorluk: 99 }), bagimlilik: { fetch: sahte(), bekle: async () => {} } }), /zorluğu geçersiz/);
});

test('geriBildirCalistir: 51 dosya ağa çıkmadan reddedilir; çıktı sınır ve sorumluluk satırlarını taşır', async (t) => {
  const ev = gecici(t);
  const sunucu = sahteAktarici();
  const cok = await geriBildirCalistir(
    { konu: 'x', dosyalar: Array.from({ length: 51 }, (_, i) => 'yok' + i), onay: true, sunucu: 'https://aktarici.example', ev },
    { fetch: sunucu.fetch, bekle: async () => {} }
  );
  assert.equal(cok.kod, 1);
  assert.match(cok.metin, /dosya sayısı sınırı/);
  const hazir = await geriBildirCalistir({ konu: 'deneme', hazirla: true, ev }, { fetch: sunucu.fetch });
  assert.match(hazir.metin, /sınır: gönderim 65536 bayt/);
  assert.match(hazir.metin, /sorumluluk: rapor gönüllüdür/);
  assert.match(hazir.metin, /uyarı: özet boş/);
  assert.equal(sunucu.cagrilar.length, 0);
});
