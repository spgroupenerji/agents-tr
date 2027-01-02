// Global kurulum adaptörünün düşük seviyeli yardımcıları: süreç, ağ, sürüm, arşiv ve dosya kopyalama.
import { hash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { komutYoluBul, winArgumanKacis } from './tarayici/komut.mjs';

function sha256Tampon(tampon) {
  return hash('sha256', tampon, 'hex');
}

export function sha256Dosya(yol) {
  return sha256Tampon(fs.readFileSync(yol));
}

export function surumParcala(ham) {
  const metin = String(ham || '').trim().replace(/^v/i, '');
  const eslesme = metin.match(/^(\d+(?:\.\d+)*)(?:-([0-9A-Za-z.-]+))?/);
  if (!eslesme) return null;
  return { sayilar: eslesme[1].split('.').map(Number), onSurum: eslesme[2] || '' };
}

export function kararliSurumMu(ham) {
  const parca = surumParcala(ham);
  return Boolean(parca && !parca.onSurum);
}

export function surumKarsilastir(a, b) {
  const pa = surumParcala(a);
  const pb = surumParcala(b);
  if (!pa && !pb) return 0;
  if (!pa) return -1;
  if (!pb) return 1;
  const uzunluk = Math.max(pa.sayilar.length, pb.sayilar.length);
  for (let i = 0; i < uzunluk; i++) {
    const fark = (pa.sayilar[i] || 0) - (pb.sayilar[i] || 0);
    if (fark !== 0) return fark < 0 ? -1 : 1;
  }
  if (pa.onSurum === pb.onSurum) return 0;
  if (!pa.onSurum) return 1;
  if (!pb.onSurum) return -1;
  return pa.onSurum < pb.onSurum ? -1 : 1;
}

export function komutCalistir(ad, args = [], { env = process.env, cwd, timeout = 0, girdi } = {}) {
  const secenek = { cwd, encoding: 'utf8', env };
  if (timeout > 0) secenek.timeout = timeout;
  if (girdi !== undefined) secenek.input = girdi;
  let komut = ad;
  let gercekArgs = args;
  if (process.platform === 'win32' && /\.(cmd|bat)$/i.test(path.basename(ad))) {
    komut = env.ComSpec || process.env.ComSpec || 'cmd.exe';
    gercekArgs = ['/d', '/s', '/c', winArgumanKacis(ad), ...args.map((arg) => winArgumanKacis(arg))];
  }
  const sonuc = spawnSync(komut, gercekArgs, secenek);
  return {
    kod: sonuc.status === null ? 1 : sonuc.status,
    cikti: (sonuc.stdout || '').trim(),
    hata: (sonuc.stderr || '').trim(),
    sinyal: sonuc.signal || '',
    hataMesaji: sonuc.error ? sonuc.error.message : ''
  };
}

export function komutBasarili(sonuc, mesaj) {
  if (sonuc.kod === 0) return sonuc;
  const ayrinti = sonuc.hata || sonuc.cikti || sonuc.hataMesaji;
  throw new Error(mesaj + ' (çıkış ' + sonuc.kod + ')' + (ayrinti ? ': ' + ayrinti : ''));
}

export function npmKomutYolu(env = process.env) {
  const cli = path.join(path.dirname(process.execPath), 'node_modules', 'npm', 'bin', 'npm-cli.js');
  if (fs.existsSync(cli)) return { komut: process.execPath, onEk: [cli] };
  if (process.platform === 'win32') return { komut: env.ComSpec || 'cmd.exe', onEk: ['/d', '/s', '/c', 'npm'] };
  return { komut: 'npm', onEk: [] };
}

export function npmCalistir(args, { env = process.env, cwd, timeout = 0 } = {}) {
  const npm = npmKomutYolu(env);
  const secenek = { cwd, encoding: 'utf8', env };
  if (timeout > 0) secenek.timeout = timeout;
  const sonuc = spawnSync(npm.komut, [...npm.onEk, ...args], secenek);
  return {
    kod: sonuc.status === null ? 1 : sonuc.status,
    cikti: (sonuc.stdout || '').trim(),
    hata: (sonuc.stderr || '').trim(),
    sinyal: sonuc.signal || '',
    hataMesaji: sonuc.error ? sonuc.error.message : ''
  };
}

export function gitCalistir(args, { env = process.env, cwd } = {}) {
  return komutCalistir('git', args, { env, cwd });
}

export function komutYolu(ad, { env = process.env, kok, os = process.platform } = {}) {
  return komutYoluBul(ad, { env, kok, platform: os });
}

export function ortamKur(ekler, taban = process.env) {
  return { ...taban, ...(ekler || {}) };
}

export function hataMesaji(hata) {
  return hata instanceof Error ? hata.message : String(hata);
}

export function jsonOku(yol, varsayilan = null) {
  try {
    return JSON.parse(fs.readFileSync(yol, 'utf8').replace(/^\uFEFF/, ''));
  } catch {
    return varsayilan;
  }
}

export function atomikYaz(yol, icerik) {
  const klasor = path.dirname(yol);
  fs.mkdirSync(klasor, { recursive: true });
  const gecici = path.join(klasor, '.' + path.basename(yol) + '.gecici-' + process.pid);
  const tanitici = fs.openSync(gecici, 'w');
  try { fs.writeFileSync(tanitici, icerik, 'utf8'); } finally { fs.closeSync(tanitici); }
  fs.renameSync(gecici, yol);
}

export function jsonAtomikYaz(yol, veri) {
  atomikYaz(yol, JSON.stringify(veri, null, 2) + '\n');
}

export async function jsonAl(url, { fetchFn = fetch } = {}) {
  const metin = await indirMetin(url, { fetchFn });
  try { return JSON.parse(metin); } catch { throw new Error('Geçersiz JSON yanıtı: ' + url); }
}

export async function npmSurumAl(paket, { fetchFn = fetch } = {}) {
  const ad = paket.startsWith('@') ? '@' + encodeURIComponent(paket.slice(1)) : encodeURIComponent(paket);
  const veri = await jsonAl('https://registry.npmjs.org/' + ad + '/latest', { fetchFn });
  if (!veri || typeof veri.version !== 'string') throw new Error('npm sürümü okunamadı: ' + paket);
  if (!kararliSurumMu(veri.version)) throw new Error('npm latest kararlı sürüm değil: ' + paket + '@' + veri.version);
  return { surum: veri.version };
}

// PyPI kararlı sürümü: PEP 440 ön sürüm ekli (a/b/rc/dev) sürümleri dışlar; info.version kararsızsa en yüksek kararlı sürüm seçilir.
function pypiKararliMi(ham) {
  const metin = String(ham || '').trim().replace(/^v/i, '');
  return /^\d+(?:\.\d+)*$/.test(metin);
}

export async function pypiSurumAl(paket, { fetchFn = fetch } = {}) {
  const veri = await jsonAl('https://pypi.org/pypi/' + encodeURIComponent(paket) + '/json', { fetchFn });
  let surum = veri && veri.info ? veri.info.version : '';
  if (typeof surum !== 'string' || !surum) throw new Error('PyPI sürümü okunamadı: ' + paket);
  if (!pypiKararliMi(surum)) {
    const kararli = Object.keys(veri.releases || {})
      .filter((s) => pypiKararliMi(s) && Array.isArray(veri.releases[s]) && veri.releases[s].length)
      .sort(surumKarsilastir)
      .pop();
    if (!kararli) throw new Error('PyPI kararlı sürümü bulunamadı: ' + paket);
    surum = kararli;
  }
  return { surum };
}

export function gexe(os = process.platform) {
  return os === 'win32' ? '.exe' : '';
}

export async function webVarMi(url, { fetchFn = fetch, token = '' } = {}) {
  const yanit = await fetchFn(url, { method: 'HEAD', redirect: 'manual', headers: { 'User-Agent': 'agents-tr', ...(token ? { Authorization: 'Bearer ' + token } : {}) } });
  return yanit.status === 200 || yanit.status === 301 || yanit.status === 302 || yanit.status === 303 || yanit.status === 307 || yanit.status === 308;
}

export async function indirDosya(url, hedef, { fetchFn = fetch, token = '' } = {}) {
  const yanit = await fetchFn(url, {
    redirect: 'follow',
    headers: { 'User-Agent': 'agents-tr', ...(token ? { Authorization: 'Bearer ' + token } : {}) }
  });
  if (!yanit.ok) throw new Error('İndirme başarısız (HTTP ' + yanit.status + '): ' + url);
  const veri = Buffer.from(await yanit.arrayBuffer());
  const ozet = sha256Tampon(veri);
  atomikYaz(hedef, veri);
  return { boyut: veri.length, sha256: ozet };
}

export async function indirMetin(url, { fetchFn = fetch, token = '' } = {}) {
  const yanit = await fetchFn(url, { redirect: 'follow', headers: { 'User-Agent': 'agents-tr', ...(token ? { Authorization: 'Bearer ' + token } : {}) } });
  if (!yanit.ok) throw new Error('İndirme başarısız (HTTP ' + yanit.status + '): ' + url);
  return yanit.text();
}

export function sha256Bekle(metin) {
  const eslesme = String(metin || '').match(/\b([a-fA-F0-9]{64})\b/);
  return eslesme ? eslesme[1].toLowerCase() : '';
}

export function arsivCikar(arsiv, hedef) {
  fs.mkdirSync(hedef, { recursive: true });
  const zipMi = /\.zip$/i.test(arsiv);
  const uzanti = zipMi ? '.zip' : '.tar.gz';
  const geciciAd = 'arsiv-' + process.pid + uzanti;
  const geciciYol = path.join(hedef, geciciAd);
  fs.copyFileSync(arsiv, geciciYol);
  const winTar = 'C:\\Windows\\System32\\tar.exe';
  const bsdtar = process.platform === 'win32' && fs.existsSync(winTar) ? [[winTar, zipMi ? ['-xf', geciciAd] : ['-xzf', geciciAd]]] : [];
  const denemeler = zipMi
    ? [...bsdtar, ['tar', ['-xf', geciciAd]], ['unzip', ['-q', '-o', geciciAd]], ['python3', ['-m', 'zipfile', '-e', geciciAd, '.']]]
    : [...bsdtar, ['tar', ['-xzf', geciciAd]]];
  const hatalar = [];
  try {
    for (const [komut, args] of denemeler) {
      const sonuc = komutCalistir(komut, args, { cwd: hedef, timeout: 120000 });
      if (sonuc.kod === 0) return;
      hatalar.push(komut + ': ' + (sonuc.hata || sonuc.cikti || sonuc.hataMesaji));
    }
    throw new Error('Arşiv çıkarılamadı (' + path.basename(arsiv) + '): ' + hatalar.join(' | '));
  } finally {
    fs.rmSync(geciciYol, { force: true });
  }
}

export function tekKokDizin(dizin) {
  const parcalar = fs.readdirSync(dizin).filter((ad) => !ad.startsWith('.'));
  if (parcalar.length === 1 && fs.statSync(path.join(dizin, parcalar[0])).isDirectory()) return path.join(dizin, parcalar[0]);
  return dizin;
}

export function gitEtiketKayitlari(repo, { env = process.env } = {}) {
  const sonuc = gitCalistir(['ls-remote', '--tags', '--refs', repo], { env });
  if (sonuc.kod !== 0) throw new Error('Depo etiketleri okunamadı (' + repo + '): ' + (sonuc.hata || sonuc.cikti));
  const etiketler = new Map();
  for (const satir of sonuc.cikti.split('\n').filter(Boolean)) {
    const [commit, refAdi] = satir.split(/\s+/);
    const ad = (refAdi || '').replace(/^refs\/tags\//, '');
    if (!commit || !ad || !kararliSurumMu(ad)) continue;
    etiketler.set(ad, commit);
  }
  return [...etiketler.entries()]
    .map(([etiket, commit]) => ({ etiket, commit }))
    .sort((a, b) => surumKarsilastir(a.etiket, b.etiket))
    .reverse();
}

export function gitEtiketleri(repo, { env = process.env } = {}) {
  return gitEtiketKayitlari(repo, { env }).map((kayit) => kayit.etiket);
}

function gitBasCommit(repo, { env = process.env } = {}) {
  const sonuc = komutBasarili(gitCalistir(['ls-remote', repo, 'HEAD'], { env }), 'Depo baş refi okunamadı (' + repo + ')');
  const commit = (sonuc.cikti.split(/\s+/)[0] || '');
  if (!commit) throw new Error('Depo baş refi çözülemedi: ' + repo);
  return commit;
}

export function gitRefCoz(repo, ref, { env = process.env, basDenetle = true } = {}) {
  if (ref !== 'varsayilan') {
    let kayitlar = [];
    try { kayitlar = gitEtiketKayitlari(repo, { env }); } catch { kayitlar = []; }
    if (kayitlar.length) {
      const son = kayitlar[0];
      const basCommit = basDenetle ? gitBasCommit(repo, { env }) : '';
      return { etiket: son.etiket, commit: son.commit, etiketler: kayitlar.map((kayit) => kayit.etiket), basCommit, etiketsiz: Boolean(basDenetle && basCommit !== son.commit) };
    }
  }
  const commit = gitBasCommit(repo, { env });
  return { etiket: '', commit, etiketler: [], basCommit: commit, etiketsiz: false };
}

export function gitKlonla({ repo, ref = '', hedef, env = process.env }) {
  fs.mkdirSync(hedef, { recursive: true });
  if (fs.readdirSync(hedef).length) throw new Error('Klon hedefi boş değil: ' + hedef);
  const args = ['-c', 'core.autocrlf=false', 'clone', '--depth', '1', ...(ref ? ['--branch', ref] : []), repo, hedef];
  komutBasarili(gitCalistir(args, { env }), 'Kaynak klonlanamadı: ' + repo);
  const commit = komutBasarili(gitCalistir(['rev-parse', 'HEAD'], { cwd: hedef, env }), 'Klon commit okunamadı').cikti;
  return { commit };
}

export function dizinKopyala(kaynak, hedef, { disla = [] } = {}) {
  const dislanan = new Set(disla);
  fs.cpSync(kaynak, hedef, {
    recursive: true,
    filter: (kaynakYol) => {
      if (dislanan.has(path.basename(kaynakYol))) return false;
      if (fs.lstatSync(kaynakYol).isSymbolicLink()) throw new Error('sembolik bağlantı reddedildi: ' + path.relative(kaynak, kaynakYol));
      return true;
    }
  });
}

export function beceriKaynaklariTopla(kaynakKok, kurallar) {
  const sonuc = [];
  for (const kural of kurallar || []) {
    if (kural.tip === 'dizinler' || kural.tip === 'secili-dizinler') {
      const dizin = path.join(kaynakKok, ...String(kural.dizin || '').split('/'));
      if (!fs.existsSync(dizin) || !fs.statSync(dizin).isDirectory()) throw new Error('Beceri kaynak dizini yok: ' + kural.dizin);
      const disla = new Set(kural.dislaAdlar || []);
      let adlar;
      if (kural.tip === 'secili-dizinler') adlar = kural.adlar || [];
      else adlar = fs.readdirSync(dizin).filter((ad) => {
        if (ad.startsWith('.') || disla.has(ad)) return false;
        if (kural.onEk && !ad.startsWith(kural.onEk)) return false;
        const tam = path.join(dizin, ad);
        return fs.statSync(tam).isDirectory() && fs.existsSync(path.join(tam, 'SKILL.md'));
      }).sort();
      for (const ad of adlar) {
        const kaynak = path.join(dizin, ad);
        if (kural.tip === 'secili-dizinler' && !fs.existsSync(path.join(kaynak, 'SKILL.md'))) throw new Error('Beceri SKILL.md içermiyor: ' + ad);
        sonuc.push({ ad, tip: 'dizin', kaynak });
      }
      if (!adlar.length) throw new Error('Beceri kaynağı boş: ' + kural.dizin);
      continue;
    }
    if (kural.tip === 'dizin') {
      const kaynak = path.join(kaynakKok, ...String(kural.kaynak || '').split('/'));
      if (!fs.existsSync(path.join(kaynak, 'SKILL.md'))) throw new Error('Beceri SKILL.md içermiyor: ' + kural.hedef);
      sonuc.push({ ad: kural.hedef, tip: 'dizin', kaynak, disla: kural.disla || [] });
      continue;
    }
    if (kural.tip === 'icerik') {
      const ogeler = (kural.ogeler || []).map((oge) => ({ goreli: oge, kaynak: path.join(kaynakKok, ...oge.split('/')) })).filter((oge) => fs.existsSync(oge.kaynak));
      if (!ogeler.some((oge) => oge.goreli === 'SKILL.md')) throw new Error('Beceri SKILL.md içermiyor: ' + kural.hedef);
      sonuc.push({ ad: kural.hedef, tip: 'icerik', kaynakKok, ogeler });
      continue;
    }
    throw new Error('Bilinmeyen beceri kopyalama kuralı: ' + JSON.stringify(kural));
  }
  return sonuc;
}

function kopyalamaStajHazirla(kaynak, hedef) {
  fs.rmSync(hedef, { recursive: true, force: true });
  if (kaynak.tip === 'dizin') dizinKopyala(kaynak.kaynak, hedef, { disla: kaynak.disla || [] });
  else {
    fs.mkdirSync(hedef, { recursive: true });
    for (const oge of kaynak.ogeler) {
      const hedefYol = path.join(hedef, ...oge.goreli.split('/'));
      if (fs.statSync(oge.kaynak).isDirectory()) dizinKopyala(oge.kaynak, hedefYol);
      else {
        fs.mkdirSync(path.dirname(hedefYol), { recursive: true });
        fs.copyFileSync(oge.kaynak, hedefYol);
      }
    }
  }
}

// Beceri hedeflerini geçici kopyada hazırlar, hedefi atomik değiştirir; hata halinde eski kopyayı geri koyar.
export function becerileriYerlestir(kaynaklar, hedefKok, { pid = process.pid } = {}) {
  fs.mkdirSync(hedefKok, { recursive: true });
  const yerlestirilen = [];
  for (const kaynak of kaynaklar) {
    const hedef = path.join(hedefKok, kaynak.ad);
    const staj = hedef + '.yeni-' + pid;
    const eski = hedef + '.eski-' + pid;
    kopyalamaStajHazirla(kaynak, staj);
    fs.rmSync(eski, { recursive: true, force: true });
    const vardi = fs.existsSync(hedef);
    try {
      if (vardi) fs.renameSync(hedef, eski);
      fs.renameSync(staj, hedef);
      fs.rmSync(eski, { recursive: true, force: true });
    } catch (hata) {
      fs.rmSync(staj, { recursive: true, force: true });
      if (vardi && fs.existsSync(eski) && !fs.existsSync(hedef)) fs.renameSync(eski, hedef);
      throw hata;
    }
    yerlestirilen.push(kaynak.ad);
  }
  return yerlestirilen;
}

export function workbuddyBagla(ev, beceriler, { os = process.platform } = {}) {
  const kok = path.join(ev, '.workbuddy');
  if (!fs.existsSync(kok) || !fs.statSync(kok).isDirectory()) return [];
  const dizin = path.join(kok, 'skills');
  fs.mkdirSync(dizin, { recursive: true });
  const sonuc = [];
  for (const ad of beceriler) {
    const hedef = path.join(ev, '.agents', 'skills', ad);
    const baglanti = path.join(dizin, ad);
    try {
      let mevcut = null;
      try { mevcut = fs.lstatSync(baglanti); } catch { /* bağlantı yok */ }
      if (mevcut && !mevcut.isSymbolicLink()) continue;
      if (mevcut) fs.rmSync(baglanti, { force: true });
      fs.symlinkSync(path.resolve(hedef), baglanti, os === 'win32' ? 'junction' : 'dir');
      sonuc.push(ad);
    } catch {
      sonuc.push('hata:' + ad);
    }
  }
  return sonuc;
}

