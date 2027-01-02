import test from 'node:test';
import { dosyaYaz as yaz } from './yardimci.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import {
  bilinenBeceriAdlari, chromeAdaylari, durumOku, fastshAtikTemizle, fastshKancaDuzelt, gereksinimDenetle, hedefYol,
  hedefleriCoz, kurulumCalistir, kurulumPlaniOlustur, manifestDogrula, manifestOku, opsiyonellerCoz, opsiyonellerTespit,
  tarayiciAyari
} from '../kurulum.mjs';
import { beceriKaynaklariTopla, becerileriYerlestir, gitEtiketleri, gitRefCoz, kararliSurumMu, surumKarsilastir } from '../kurulum-arac.mjs';

function gecici(t, onek = 'kurulum-test-') {
  const dizin = fs.mkdtempSync(path.join(os.tmpdir(), onek));
  t.after(() => fs.rmSync(dizin, { recursive: true, force: true }));
  return dizin;
}


function gitDepo(t, hazirla) {
  const dizin = gecici(t, 'kurulum-git-');
  const git = (args) => {
    const sonuc = spawnSync('git', args, { cwd: dizin, encoding: 'utf8', env: { ...process.env, GIT_CONFIG_GLOBAL: path.join(dizin, 'gitconfig'), GIT_CONFIG_NOSYSTEM: '1' } });
    assert.equal(sonuc.status, 0, sonuc.stderr + sonuc.stdout);
    return sonuc.stdout.trim();
  };
  git(['init']);
  git(['config', 'user.name', 'kurulum-test']);
  git(['config', 'user.email', 'kurulum-test@ornek.yerel']);
  hazirla(dizin, git);
  return { dizin, git };
}

function miniManifest(beceriler = []) {
  return {
    surum: 1,
    opsiyoneller: [{ id: 'ek', ad: 'Ek paket', bilesenler: ['ek-npm'] }],
    tarayici: { ayarYolu: ['.agents', 'tarayici.json'], varsayilanPortlar: { alt: 9222, ust: 9228 }, arkaPlanSekmeleri: true, bilesenler: [] },
    bilesenler: [
      { id: 'a', ad: 'A', tur: 'npm', paket: 'a', kapsam: 'cekirdek' },
      { id: 'b', ad: 'B', tur: 'npm', paket: 'b', kapsam: 'cekirdek', beceriler: [{ tip: 'dizin', kaynak: 'x', hedef: 'skill-b' }] },
      { id: 'c', ad: 'C', tur: 'uv', paket: 'serena-agent', spec: 'serena-agent', kapsam: 'cekirdek' },
      {
        id: 'r', ad: 'R', tur: 'release', repo: 'x/r', kapsam: 'cekirdek',
        varliklar: { 'linux-x64': 'r-{surum}.tar.gz' }, sha256: '{varlik}.sha256', ikili: 'r{exe}', hedefDizin: ['.local', 'bin'],
        beceriler: [{ tip: 'dizinler', dizin: 'skills' }]
      },
      {
        id: 'w', ad: 'W', tur: 'release', repo: 'x/w', os: ['win32'], kapsam: 'cekirdek-windows',
        varliklar: { 'win32-x64': 'w-{surum}.exe' }, sha256: 'SHA256SUMS.txt', hedef: ['localappdata', 'w', 'w{exe}']
      },
      { id: 'g', ad: 'G', tur: 'skill-git', repo: 'x/g', ref: 'son-etiket', kapsam: 'cekirdek', beceriler: [{ tip: 'dizinler', dizin: 'skills' }] },
      { id: 'ek-npm', ad: 'Ek', tur: 'npm', paket: 'ek-npm', kapsam: 'opsiyonel', opsiyonel: 'ek' },
      ...beceriler
    ]
  };
}

test('manifest: gerçek manifest geçerli ve çekirdek/opsiyonel satırları kapsar', () => {
  const manifest = manifestOku();
  assert.deepEqual(manifestDogrula(manifest), []);
  const idler = new Set(manifest.bilesenler.map((b) => b.id));
  for (const zorunlu of ['context7', 'trail', 'context-mode', 'chrome-devtools', 'agent-browser', 'serena', 'ripwire', 'fastsh', 'beceri-ponytail', 'beceri-simplify-codebase', 'beceri-vibesec', 'beceri-superpowers']) {
    assert.ok(idler.has(zorunlu), 'eksik bileşen: ' + zorunlu);
  }
  for (const opsiyonel of ['sp-skills', 'officecli', 'docling', 'poline', 'obsidian-skills']) assert.ok(idler.has(opsiyonel), 'eksik opsiyonel: ' + opsiyonel);
  const bozuk = structuredClone(manifest);
  bozuk.bilesenler.push({ ...bozuk.bilesenler[0], id: 'context7' });
  assert.ok(manifestDogrula(bozuk).some((h) => h.includes('Yinelenen bileşen')));
  const yüzen = structuredClone(manifest);
  yüzen.bilesenler[0].paket = '@upstash/context7-mcp@latest';
  assert.ok(manifestDogrula(yüzen).some((h) => h.includes('@latest')));
  const kapsamsiz = structuredClone(manifest);
  kapsamsiz.bilesenler.push({ id: 'y', ad: 'Y', tur: 'npm', paket: 'y', kapsam: 'cekirdek' });
  kapsamsiz.bilesenler.at(-1).opsiyonel = 'yok';
  kapsamsiz.bilesenler.at(-1).kapsam = 'opsiyonel';
  assert.ok(manifestDogrula(kapsamsiz).some((h) => h.includes('Opsiyonel seçime bağlı değil')));
});

test('sürüm karşılaştırma ve kararlı etiket filtresi', () => {
  assert.equal(surumKarsilastir('0.7.2', '0.7.3'), -1);
  assert.equal(surumKarsilastir('v2.1.0', '2.1.0'), 0);
  assert.equal(surumKarsilastir('1.0.0', '1.0.0-beta'), 1);
  assert.equal(surumKarsilastir('10.0.0', '9.9.9'), 1);
  assert.equal(kararliSurumMu('v1.2.3'), true);
  assert.equal(kararliSurumMu('v1.2.3-beta.1'), false);
  assert.equal(kararliSurumMu('202612260900'), true);
});

test('opsiyonel seçimi ve bilinen beceri adları', () => {
  const manifest = manifestOku();
  assert.deepEqual(opsiyonellerCoz(manifest, 'hepsi'), ['sp-skills', 'officecli', 'docling', 'poline', 'obsidian-skills']);
  assert.deepEqual(opsiyonellerCoz(manifest, 'hic'), []);
  assert.deepEqual(opsiyonellerCoz(manifest, 'officecli, poline'), ['officecli', 'poline']);
  assert.throws(() => opsiyonellerCoz(manifest, 'bilinmeyen'), /Bilinmeyen opsiyonel/);
  assert.deepEqual(bilinenBeceriAdlari([{ tip: 'secili-dizinler', adlar: ['x', 'y'] }, { tip: 'dizin', hedef: 'z' }, { tip: 'dizinler', dizin: 'skills' }]), ['x', 'y', 'z']);
});

test('git etiket çözümü: kararlı en yüksek etiket ve baş commit', (t) => {
  const { dizin, git } = gitDepo(t, (d, g) => {
    yaz(path.join(d, 'a.txt'), 'bir\n');
    g(['add', '-A']);
    g(['commit', '-m', 'ilk']);
    g(['tag', 'v1.0.0-beta']);
    g(['tag', 'v1.0.0']);
    yaz(path.join(d, 'a.txt'), 'iki\n');
    g(['add', '-A']);
    g(['commit', '-m', 'ikinci']);
    g(['tag', 'v1.2.0']);
    g(['tag', 'v2.0.0-rc1']);
  });
  const url = pathToFileURL(dizin).href;
  assert.deepEqual(gitEtiketleri(url), ['v1.2.0', 'v1.0.0']);
  const ref = gitRefCoz(url, 'son-etiket');
  assert.equal(ref.etiket, 'v1.2.0');
  const bas = gitRefCoz(url, 'varsayilan');
  assert.match(bas.commit, /^[0-9a-f]{40}$/);
  assert.equal(bas.etiket, '');
});

test('geliştirme durumu: kaynak depo baş refi son etiketin ilerisindeyse etiketsiz sayılır', (t) => {
  const { dizin, git } = gitDepo(t, (d, g) => {
    yaz(path.join(d, 'a.txt'), 'bir\n');
    g(['add', '-A']);
    g(['commit', '-m', 'ilk']);
    g(['tag', 'v1.0.0']);
  });
  const url = pathToFileURL(dizin).href;
  assert.equal(gitRefCoz(url, 'son-etiket').etiketsiz, false);
  yaz(path.join(dizin, 'a.txt'), 'iki\n');
  git(['add', '-A']);
  git(['commit', '-m', 'yayınlanmamış']);
  const gelistirme = gitRefCoz(url, 'son-etiket');
  assert.equal(gelistirme.etiket, 'v1.0.0');
  assert.equal(gelistirme.etiketsiz, true);
  assert.notEqual(gelistirme.basCommit, gelistirme.commit);
});

test('skill-git geliştirme durumu: kurulu etiket güncel olsa da kaynak depo baş ref ilerideyse plan uyarı taşır', async (t) => {
  const repo = gitDepo(t, (d, g) => {
    yaz(path.join(d, 'skills', 'deneme', 'SKILL.md'), '# deneme\n');
    g(['add', '-A']);
    g(['commit', '-m', 'v1']);
    g(['tag', 'v202612260001']);
  });
  const manifest = {
    surum: 1, opsiyoneller: [],
    tarayici: { ayarYolu: ['.agents', 'tarayici.json'], varsayilanPortlar: { alt: 9222, ust: 9228 }, arkaPlanSekmeleri: true },
    bilesenler: [{ id: 'g', ad: 'G', tur: 'skill-git', kapsam: 'cekirdek', repo: pathToFileURL(repo.dizin).href, ref: 'son-etiket', gelistirmeDenetimi: true, beceriler: [{ tip: 'dizinler', dizin: 'skills' }] }]
  };
  const ev = gecici(t);
  const kok = path.join(ev, '.agents', 'agents-tr');
  const ilk = await kurulumCalistir({ manifest, ev, kok, platformlar: [], opsiyoneller: 'hic' });
  assert.equal(ilk.basarili, true, JSON.stringify(ilk.hatalar));
  yaz(path.join(repo.dizin, 'skills', 'deneme', 'yeni.md'), 'yeni\n');
  repo.git(['add', '-A']);
  repo.git(['commit', '-m', 'yayınlanmamış']);
  const plan = await kurulumCalistir({ manifest, ev, kok, platformlar: [], opsiyoneller: 'hic', kuruCalisma: true });
  const g = plan.bilesenler.find((b) => b.id === 'g');
  assert.equal(g.durum, 'ayni');
  assert.equal(g.yayin.etiketsiz, true);
  assert.match(g.yayin.basCommit, /^[0-9a-f]{40}$/);
  assert.notEqual(g.yayin.basCommit, g.yayin.etiketCommit);
});

test('release hedef yolu işletim sistemine göre çözülür', () => {
  const manifest = manifestOku();
  const ripwire = manifest.bilesenler.find((b) => b.id === 'ripwire');
  const fastsh = manifest.bilesenler.find((b) => b.id === 'fastsh');
  assert.equal(hedefYol(ripwire, { ev: '/ev', env: {}, os: 'linux', arch: 'x64' }), path.join('/ev', '.local', 'bin', 'ripwire'));
  assert.equal(hedefYol(ripwire, { ev: '/ev', env: {}, os: 'win32', arch: 'x64' }), path.join('/ev', '.local', 'bin', 'ripwire.exe'));
  assert.equal(hedefYol(fastsh, { ev: '/ev', env: { LOCALAPPDATA: '/yerel' }, os: 'win32', arch: 'x64' }), path.join('/yerel', 'fastsh', 'fastsh.exe'));
});

test('hedef çözümü: işletim sistemine uymayan satır ağa çıkmadan atlanır', async () => {
  const manifest = {
    surum: 1, opsiyoneller: [], tarayici: { ayarYolu: ['.agents', 'tarayici.json'], varsayilanPortlar: { alt: 9222, ust: 9228 }, arkaPlanSekmeleri: true },
    bilesenler: [{ id: 'w', ad: 'W', tur: 'release', repo: 'x/w', os: ['win32'], kapsam: 'cekirdek-windows', varliklar: { 'win32-x64': 'w.exe' }, sha256: 'SHA256SUMS.txt', hedef: ['localappdata', 'w', 'w{exe}'] }]
  };
  const hedefler = await hedefleriCoz({ manifest, secim: [], os: 'linux', arch: 'x64', env: process.env });
  assert.deepEqual(hedefler.w, { durum: 'atla', neden: 'atlandı (işletim sistemi)' });
});

test('plan: npm, uv, release ve beceri durumları; beceri eksiği güncelleme sayılır', (t) => {
  const ev = gecici(t);
  const kok = path.join(ev, '.agents', 'agents-tr');
  const beceriKok = path.join(ev, '.agents', 'skills');
  yaz(path.join(beceriKok, 'skill-b', 'SKILL.md'), '# b\n');
  yaz(path.join(beceriKok, 'skill-g', 'SKILL.md'), '# g\n');
  const manifest = miniManifest();
  const hedefler = {
    a: { durum: 'hedef', surum: '2.0.0' }, b: { durum: 'hedef', surum: '1.0.0' }, c: { durum: 'hedef', surum: '2.1.0' },
    r: { durum: 'hedef', surum: '2.0.0', etiket: 'v2.0.0' }, w: { durum: 'atla', neden: 'atlandı (işletim sistemi)' },
    g: { durum: 'hedef', etiket: 'v1', commit: 'abc' }, 'ek-npm': { durum: 'atla', neden: 'atlandı (opsiyonel)' }
  };
  const kurulu = {
    npmKok: '/npm', npm: { a: { surum: '1.0.0' }, b: { surum: '1.0.0' }, 'ek-npm': { surum: '1.0.0' } },
    uv: { 'serena-agent': '2.0.0' }, uvHata: '', release: { r: { var: true, surum: '1.0.0', yol: '/r' }, w: { var: false, surum: '', yol: '/w' } }, beceriKok
  };
  const durum = { surum: 1, bilesenler: { g: { etiket: 'v1', commit: 'abc', beceriler: ['skill-g'] } }, opsiyoneller: [], tarayici: null };
  const plan = kurulumPlaniOlustur({ manifest, ev, kok, env: {}, os: 'linux', arch: 'x64', platformlar: [], secim: [], hedefler, kurulu, durum, chrome: {} });
  const durumlar = Object.fromEntries(plan.bilesenler.map((b) => [b.id, b.durum]));
  assert.deepEqual(durumlar, { a: 'guncelle', b: 'ayni', c: 'guncelle', r: 'guncelle', w: 'atla', g: 'ayni', 'ek-npm': 'atla' });
  assert.deepEqual(Object.fromEntries(plan.bilesenler.filter((x) => x.paketDegistir !== undefined).map((x) => [x.id, x.paketDegistir])), { a: true, b: false, c: true, r: true });
  assert.equal(plan.ozet.kur, 0);
  assert.equal(plan.ozet.guncelle, 3);
  fs.rmSync(path.join(beceriKok, 'skill-b', 'SKILL.md'));
  const plan2 = kurulumPlaniOlustur({ manifest, ev, kok, env: {}, os: 'linux', arch: 'x64', platformlar: [], secim: [], hedefler, kurulu, durum, chrome: {} });
  const b = plan2.bilesenler.find((x) => x.id === 'b');
  assert.equal(b.durum, 'guncelle');
  assert.equal(b.beceriEksik, true);
  assert.equal(b.paketDegistir, false);
  assert.equal(plan.tarayici.degisir, true);
});

test('opsiyonel tespiti: kurulu beceri işareti seçimi korur', async (t) => {
  const ev = gecici(t);
  const kok = path.join(ev, '.agents', 'agents-tr');
  yaz(path.join(ev, '.agents', 'skills', 'sp-a', 'SKILL.md'), '# a\n');
  const manifest = {
    surum: 1, opsiyoneller: [{ id: 'sp', ad: 'SP', bilesenler: ['sp-beceri'] }],
    tarayici: { ayarYolu: ['.agents', 'tarayici.json'], varsayilanPortlar: { alt: 9222, ust: 9228 }, arkaPlanSekmeleri: true },
    bilesenler: [{ id: 'sp-beceri', ad: 'SP', tur: 'skill-git', kapsam: 'opsiyonel', opsiyonel: 'sp', repo: 'x', ref: 'varsayilan', beceriler: [{ tip: 'dizinler', dizin: '.' }], tespitBeceri: ['sp-a'] }]
  };
  const secim = await opsiyonellerTespit({ manifest, ev, kok, env: process.env, os: process.platform, durum: durumOku(kok) });
  assert.deepEqual(secim, ['sp']);
});

test('beceri kaynak kuralları: dizinler, seçili dizinler, dizin ve içerik', (t) => {
  const kaynak = gecici(t, 'kurulum-kaynak-');
  yaz(path.join(kaynak, 'skills', 'ponytail-a', 'SKILL.md'), '# a\n');
  yaz(path.join(kaynak, 'skills', 'ponytail-b', 'SKILL.md'), '# b\n');
  yaz(path.join(kaynak, 'skills', 'baska', 'SKILL.md'), '# c\n');
  yaz(path.join(kaynak, 'repo', '.git', 'config'), 'gizli');
  yaz(path.join(kaynak, 'repo', 'SKILL.md'), '# repo\n');
  yaz(path.join(kaynak, 'repo', 'references', 'x.md'), 'x');
  yaz(path.join(kaynak, 'sp-1', 'SKILL.md'), '# sp\n');
  yaz(path.join(kaynak, 'SKILL.md'), '# kok\n');
  yaz(path.join(kaynak, 'LICENSE'), 'MIT');
  yaz(path.join(kaynak, 'references', 'belge.md'), 'belge');
  const liste1 = beceriKaynaklariTopla(kaynak, [{ tip: 'dizinler', dizin: 'skills', onEk: 'ponytail' }]);
  assert.deepEqual(liste1.map((x) => x.ad), ['ponytail-a', 'ponytail-b']);
  const liste2 = beceriKaynaklariTopla(kaynak, [{ tip: 'secili-dizinler', dizin: 'skills', adlar: ['baska'] }]);
  assert.deepEqual(liste2.map((x) => x.ad), ['baska']);
  const liste3 = beceriKaynaklariTopla(kaynak, [{ tip: 'dizin', kaynak: 'repo', hedef: 'simplify-codebase', disla: ['.git'] }]);
  assert.equal(liste3[0].ad, 'simplify-codebase');
  const liste4 = beceriKaynaklariTopla(kaynak, [{ tip: 'icerik', hedef: 'vibesec', ogeler: ['SKILL.md', 'references', 'LICENSE'] }]);
  assert.equal(liste4[0].ad, 'vibesec');
  assert.throws(() => beceriKaynaklariTopla(kaynak, [{ tip: 'dizinler', dizin: 'skills', onEk: 'yok' }]), /Beceri kaynağı boş/);
  assert.throws(() => beceriKaynaklariTopla(kaynak, [{ tip: 'secili-dizinler', dizin: 'skills', adlar: ['baska', 'yok-beceri'] }]), /SKILL\.md içermiyor/);
  const hedefKok = path.join(kaynak, 'hedef');
  yaz(path.join(hedefKok, 'ponytail-a', 'SKILL.md'), '# eski\n');
  yaz(path.join(hedefKok, 'ponytail-a', 'eski-dosya.md'), 'silinmeli\n');
  const yerlestirilen = becerileriYerlestir(liste1, hedefKok);
  assert.deepEqual(yerlestirilen, ['ponytail-a', 'ponytail-b']);
  assert.equal(fs.readFileSync(path.join(hedefKok, 'ponytail-a', 'SKILL.md'), 'utf8'), '# a\n');
  assert.equal(fs.existsSync(path.join(hedefKok, 'ponytail-a', 'eski-dosya.md')), false);
  assert.equal(fs.readdirSync(hedefKok).some((ad) => ad.includes('.eski-') || ad.includes('.yeni-')), false);
});

test('tarayıcı ayarı: seçimsiz atlanır, bayrakla yazılır, mevcut ayar korunur', async (t) => {
  const manifest = manifestOku();
  const ev = gecici(t);
  const ayar = path.join(ev, '.agents', 'tarayici.json');
  const atla = await tarayiciAyari({ manifest, ev, env: {}, os: 'linux' });
  assert.equal(atla.durum, 'atlandi');
  assert.equal(fs.existsSync(ayar), false);
  const chrome1 = path.join(ev, 'test-chrome');
  const chrome2 = path.join(ev, 'kisisel-chrome');
  yaz(chrome1, 'x');
  yaz(chrome2, 'y');
  const ilk = await tarayiciAyari({ manifest, ev, env: {}, os: 'linux', chrome: { uygulama: chrome1, kisisel: chrome2 }, chromeDevtoolsSurum: '1.17.0' });
  assert.equal(ilk.durum, 'yazildi');
  const yazilan = JSON.parse(fs.readFileSync(ayar, 'utf8'));
  assert.equal(yazilan.uygulama, chrome1);
  assert.equal(yazilan.yasakUygulama, chrome2);
  assert.deepEqual(yazilan.chromePortlari, { alt: 9222, ust: 9228 });
  assert.equal(yazilan.arkaPlanSekmeleri, true);
  assert.equal(yazilan.chromeDevtoolsSurum, '1.17.0');
  const korunan = await tarayiciAyari({ manifest, ev, env: {}, os: 'linux', chrome: {} });
  assert.equal(korunan.durum, 'korundu');
  const ikinci = await tarayiciAyari({ manifest, ev, env: {}, os: 'linux', chrome: { kisisel: chrome1 }, chromeDevtoolsSurum: '1.17.0' });
  assert.equal(ikinci.durum, 'yazildi');
  assert.equal(JSON.parse(fs.readFileSync(ayar, 'utf8')).uygulama, chrome1);
  assert.equal(JSON.parse(fs.readFileSync(ayar, 'utf8')).yasakUygulama, chrome1);
  assert.equal(fs.readdirSync(path.dirname(ayar)).some((ad) => ad.includes('.yedek-')), false);
  const hata = await tarayiciAyari({ manifest, ev: gecici(t), env: {}, os: 'linux', chrome: { uygulama: path.join(ev, 'yok.exe') } });
  assert.equal(hata.durum, 'hata');
});

test('Chrome adayları: pasif dosya yolu taraması ve klasörler', (t) => {
  const ev = gecici(t);
  const pfx = path.join(ev, 'ProgramFiles');
  yaz(path.join(pfx, 'chrome-win64', 'chrome.exe'), 'x');
  yaz(path.join(pfx, 'Google', 'Chrome', 'Application', 'chrome.exe'), 'y');
  const adaylar = chromeAdaylari({ os: 'win32', env: { ProgramFiles: pfx, LOCALAPPDATA: path.join(ev, 'Local') }, ev });
  assert.equal(adaylar.length, 2);
  assert.ok(adaylar.some((a) => a.tur === 'cft'));
  assert.ok(adaylar.some((a) => a.tur === 'chrome'));
});

test('fastsh kanca düzeltmesi onError alanını kaldırır, grubu ilk sıraya alır ve atığı temizler', (t) => {
  const ev = gecici(t);
  const yapYolu = path.join(ev, '.zcode', 'cli', 'config.json');
  yaz(yapYolu, JSON.stringify({
    hooks: { events: { PreToolUse: [
      { hooks: [{ type: 'process', command: 'node', args: ['x.mjs'] }] },
      { hooks: [{ type: 'process', command: 'C:/fastsh.exe', args: ['mcp'], onError: 'kill' }] }
    ] } }
  }, null, 2) + '\n');
  assert.equal(fastshKancaDuzelt(ev), true);
  const yeni = JSON.parse(fs.readFileSync(yapYolu, 'utf8'));
  const liste = yeni.hooks.events.PreToolUse;
  assert.ok(JSON.stringify(liste[0]).includes('fastsh'));
  assert.equal(Object.hasOwn(liste[0].hooks[0], 'onError'), false);
  assert.equal(fastshKancaDuzelt(ev), false);
  assert.equal(fs.readdirSync(path.dirname(yapYolu)).some((ad) => ad.includes('.yedek-')), false);
  yaz(path.join(ev, '.zcode', 'eski.fastsh.bak'), 'x');
  yaz(path.join(ev, '.zcode', 'koru.txt'), 'y');
  const silinen = fastshAtikTemizle(ev);
  assert.equal(silinen.length, 1);
  assert.equal(fs.existsSync(path.join(ev, '.zcode', 'eski.fastsh.bak')), false);
  assert.equal(fs.existsSync(path.join(ev, '.zcode', 'koru.txt')), true);
});

test('gereksinim denetimi: düşük sürüm ve ZCode düğüm eşiği', () => {
  const hatalar = gereksinimDenetle({ manifest: { gereksinimler: { node: '999.0.0', nodeZcodeKanca: '999.0.0' } }, platformlar: ['zcode'], env: {}, ev: '/ev' });
  assert.ok(hatalar.some((h) => h.includes('Node.js en az 999.0.0')));
  assert.ok(hatalar.some((h) => h.includes('ZCode context-mode kancaları')));
});

test('kurulum uçtan uca: yerel git deposundan beceri kurulur, durum yazılır, ikinci çalıştırma aynıdır', async (t) => {
  const repo = gitDepo(t, (d, g) => {
    yaz(path.join(d, 'skills', 'deneme', 'SKILL.md'), '# deneme\n');
    g(['add', '-A']);
    g(['commit', '-m', 'beceri']);
    g(['tag', 'v202612260001']);
  });
  const manifest = {
    surum: 1, opsiyoneller: [],
    tarayici: { ayarYolu: ['.agents', 'tarayici.json'], varsayilanPortlar: { alt: 9222, ust: 9228 }, arkaPlanSekmeleri: true },
    bilesenler: [{ id: 'g', ad: 'G', tur: 'skill-git', kapsam: 'cekirdek', repo: pathToFileURL(repo.dizin).href, ref: 'son-etiket', beceriler: [{ tip: 'dizinler', dizin: 'skills' }] }]
  };
  const ev = gecici(t);
  const kok = path.join(ev, '.agents', 'agents-tr');
  const ilk = await kurulumCalistir({ manifest, ev, kok, platformlar: [], opsiyoneller: 'hic' });
  assert.equal(ilk.basarili, true, JSON.stringify(ilk.hatalar));
  assert.equal(fs.readFileSync(path.join(ev, '.agents', 'skills', 'deneme', 'SKILL.md'), 'utf8'), '# deneme\n');
  const durum = durumOku(kok);
  assert.equal(durum.bilesenler.g.etiket, 'v202612260001');
  assert.deepEqual(durum.bilesenler.g.beceriler, ['deneme']);
  assert.match(durum.bilesenler.g.commit, /^[0-9a-f]{40}$/);
  assert.equal(durum.tarayici.durum, 'atlandi');
  const ikinci = await kurulumCalistir({ manifest, ev, kok, platformlar: [], opsiyoneller: 'hic' });
  assert.equal(ikinci.basarili, true);
  assert.equal(ikinci.uygulanan.find((u) => u.id === 'g').islem, 'ayni');
  assert.equal(ikinci.plan.bilesenler.find((b) => b.id === 'g').durum, 'ayni');
});

test('skill-git güncellemesi yeni sürümde kaldırılan beceriyi siler, korunan ve yabancı becerilere dokunmaz', async (t) => {
  const repo = gitDepo(t, (d, g) => {
    yaz(path.join(d, 'skills', 'eski', 'SKILL.md'), '# eski\n');
    yaz(path.join(d, 'skills', 'kalan', 'SKILL.md'), '# kalan v1\n');
    g(['add', '-A']);
    g(['commit', '-m', 'v1']);
    g(['tag', 'v202612260001']);
  });
  const manifest = {
    surum: 1, opsiyoneller: [],
    tarayici: { ayarYolu: ['.agents', 'tarayici.json'], varsayilanPortlar: { alt: 9222, ust: 9228 }, arkaPlanSekmeleri: true },
    bilesenler: [{ id: 'g', ad: 'G', tur: 'skill-git', kapsam: 'cekirdek', repo: pathToFileURL(repo.dizin).href, ref: 'son-etiket', beceriler: [{ tip: 'dizinler', dizin: 'skills' }] }]
  };
  const ev = gecici(t);
  const kok = path.join(ev, '.agents', 'agents-tr');
  yaz(path.join(ev, '.agents', 'skills', 'elle-beceri', 'SKILL.md'), '# elle\n');
  const ilk = await kurulumCalistir({ manifest, ev, kok, platformlar: [], opsiyoneller: 'hic' });
  assert.equal(ilk.basarili, true, JSON.stringify(ilk.hatalar));
  assert.ok(fs.existsSync(path.join(ev, '.agents', 'skills', 'eski', 'SKILL.md')));
  fs.rmSync(path.join(repo.dizin, 'skills', 'eski'), { recursive: true, force: true });
  yaz(path.join(repo.dizin, 'skills', 'kalan', 'SKILL.md'), '# kalan v2\n');
  yaz(path.join(repo.dizin, 'skills', 'yeni', 'SKILL.md'), '# yeni\n');
  repo.git(['add', '-A']);
  repo.git(['commit', '-m', 'v2']);
  repo.git(['tag', 'v202612260002']);
  const ikinci = await kurulumCalistir({ manifest, ev, kok, platformlar: [], opsiyoneller: 'hic' });
  assert.equal(ikinci.basarili, true, JSON.stringify(ikinci.hatalar));
  assert.equal(fs.existsSync(path.join(ev, '.agents', 'skills', 'eski')), false);
  assert.equal(fs.readFileSync(path.join(ev, '.agents', 'skills', 'kalan', 'SKILL.md'), 'utf8'), '# kalan v2\n');
  assert.equal(fs.readFileSync(path.join(ev, '.agents', 'skills', 'yeni', 'SKILL.md'), 'utf8'), '# yeni\n');
  assert.ok(fs.existsSync(path.join(ev, '.agents', 'skills', 'elle-beceri', 'SKILL.md')));
  assert.deepEqual(durumOku(kok).bilesenler.g.beceriler, ['kalan', 'yeni']);
  assert.deepEqual(ikinci.uygulanan.find((u) => u.id === 'g').kaldirilan, ['eski']);
});

test('kurulumCalistir: opsiyonellerEkle mevcut seçimi korur, yenisini ekler ve --opsiyoneller çakışmasını reddeder', async (t) => {
  const repo = gitDepo(t, (d, g) => {
    yaz(path.join(d, 'plugins', 'obsidian', 'skills', 'obsidian-cli', 'SKILL.md'), '# cli\n');
    yaz(path.join(d, 'plugins', 'obsidian', 'skills', 'defuddle', 'SKILL.md'), '# defuddle\n');
    g(['add', '-A']);
    g(['commit', '-m', 'obsidian']);
    g(['tag', '1.2.4']);
  });
  const manifest = {
    surum: 1,
    opsiyoneller: [
      { id: 'mevcut', ad: 'Mevcut', bilesenler: ['mevcut'] },
      { id: 'obsidian-skills', ad: 'Obsidian skills', bilesenler: ['obsidian-skills'] }
    ],
    tarayici: { ayarYolu: ['.agents', 'tarayici.json'], varsayilanPortlar: { alt: 9222, ust: 9228 }, arkaPlanSekmeleri: true },
    bilesenler: [
      { id: 'mevcut', ad: 'Mevcut', tur: 'skill-git', kapsam: 'opsiyonel', opsiyonel: 'mevcut', repo: pathToFileURL(repo.dizin).href, ref: 'son-etiket', beceriler: [{ tip: 'secili-dizinler', dizin: 'plugins/obsidian/skills', adlar: ['obsidian-cli'] }] },
      { id: 'obsidian-skills', ad: 'Obsidian skills', tur: 'skill-git', kapsam: 'opsiyonel', opsiyonel: 'obsidian-skills', repo: pathToFileURL(repo.dizin).href, ref: 'son-etiket', beceriler: [{ tip: 'secili-dizinler', dizin: 'plugins/obsidian/skills', adlar: ['obsidian-cli'] }] }
    ]
  };
  const ev = gecici(t);
  const kok = path.join(ev, '.agents', 'agents-tr');
  await assert.rejects(() => kurulumCalistir({ manifest, ev, kok, platformlar: [], opsiyoneller: 'hic', opsiyonellerEkle: 'obsidian-skills' }), /birlikte kullanılamaz/);
  const ilk = await kurulumCalistir({ manifest, ev, kok, platformlar: [], opsiyoneller: 'mevcut' });
  assert.deepEqual(ilk.durum.opsiyoneller, ['mevcut']);
  const ikinci = await kurulumCalistir({ manifest, ev, kok, platformlar: [], opsiyonellerEkle: 'obsidian-skills' });
  assert.deepEqual(ikinci.durum.opsiyoneller, ['mevcut', 'obsidian-skills']);
  assert.equal(fs.existsSync(path.join(ev, '.agents', 'skills', 'obsidian-cli', 'SKILL.md')), true);
  assert.equal(fs.existsSync(path.join(ev, '.agents', 'skills', 'defuddle', 'SKILL.md')), false);
});
