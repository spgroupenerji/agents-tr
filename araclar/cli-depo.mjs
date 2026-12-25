import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

export const VARSAYILAN_KAYNAK = 'https://github.com/spgroupenerji/agents-tr.git';
const ETIKET_DESENI = /^v\d{12}$/;

function git(args, { cwd, env } = {}) {
  const sonuc = spawnSync('git', args, { cwd, encoding: 'utf8', env: env || process.env });
  return { kod: sonuc.status, cikti: (sonuc.stdout || '').trim(), hata: (sonuc.stderr || '').trim() };
}

function gitBekle(args, secenek, mesaj) {
  const sonuc = git(args, secenek);
  if (sonuc.kod !== 0) throw new Error(mesaj + ': ' + (sonuc.hata || sonuc.cikti || ('git çıkış ' + sonuc.kod)));
  return sonuc;
}

export function etiketGecerliMi(tag) {
  return ETIKET_DESENI.test(String(tag || ''));
}

export function lsRemoteEtiketleri(kaynak, { env } = {}) {
  const sonuc = git(['ls-remote', '--tags', kaynak], { env });
  if (sonuc.kod !== 0) throw new Error('Kaynak etiketleri okunamadı (' + kaynak + '): ' + (sonuc.hata || sonuc.cikti));
  const etiketler = new Map();
  for (const satir of sonuc.cikti.split('\n').filter(Boolean)) {
    const [commit, ref] = satir.split(/\s+/);
    if (!ref || !ref.startsWith('refs/tags/')) continue;
    const ad = ref.slice('refs/tags/'.length);
    const peeled = ad.endsWith('^{}');
    const taban = peeled ? ad.slice(0, -3) : ad;
    if (!ETIKET_DESENI.test(taban)) continue;
    if (peeled || !etiketler.has(taban)) etiketler.set(taban, commit);
  }
  return etiketler;
}

function enYeniEtiket(etiketler) {
  return [...etiketler.keys()].sort().pop() || '';
}

function depoEsKit(yol) {
  if (fs.existsSync(yol) && fs.readdirSync(yol).length > 0) throw new Error('Klon hedefi zaten dolu: ' + yol + ' — güncelleme için `sync` kullanılır');
}

export function klonla({ kaynak = VARSAYILAN_KAYNAK, depo, tag = '', env } = {}) {
  if (!depo) throw new Error('depo gerekli');
  const hedef = path.resolve(depo);
  depoEsKit(hedef);
  fs.mkdirSync(path.dirname(hedef), { recursive: true });
  const etiketler = lsRemoteEtiketleri(kaynak, { env });
  const secilen = tag || enYeniEtiket(etiketler);
  if (!etiketGecerliMi(secilen)) throw new Error('Geçerli sürüm etiketi bulunamadı: ' + secilen);
  if (!etiketler.has(secilen)) throw new Error('Etiket kaynakta yok: ' + secilen + ' (' + kaynak + ')');
  const beklenen = etiketler.get(secilen);
  gitBekle(['clone', '--depth', '1', '--branch', secilen, kaynak, hedef], { env }, 'Kaynak klonlanamadı');
  const durum = git(['status', '--porcelain', '--untracked-files=all'], { cwd: hedef, env });
  if (durum.kod !== 0 || durum.cikti) throw new Error('Klon temiz değil: ' + (durum.hata || durum.cikti));
  const head = gitBekle(['rev-parse', 'HEAD'], { cwd: hedef, env }, 'Klon HEAD okunamadı').cikti;
  if (head !== beklenen) throw new Error('Klon HEAD etiket commit ile eşleşmiyor: ' + head + ' ≠ ' + beklenen);
  return { depo: hedef, tag: secilen, commit: head };
}

function yerelEtiketCommit(depo, tag, env) {
  const dogrudan = git(['rev-parse', '--verify', 'refs/tags/' + tag + '^{commit}'], { cwd: depo, env });
  if (dogrudan.kod === 0 && dogrudan.cikti) return dogrudan.cikti;
  const mevcut = git(['describe', '--tags', '--exact-match', 'HEAD'], { cwd: depo, env });
  if (mevcut.kod === 0 && mevcut.cikti === tag) return gitBekle(['rev-parse', 'HEAD'], { cwd: depo, env }, 'HEAD okunamadı').cikti;
  return '';
}

export function depoBilgisi({ depo, env } = {}) {
  const kok = path.resolve(depo);
  const ic = git(['rev-parse', '--is-inside-work-tree'], { cwd: kok, env });
  if (ic.kod !== 0 || ic.cikti !== 'true') throw new Error('Kaynak Git deposu değil: ' + kok);
  const durum = git(['status', '--porcelain', '--untracked-files=all'], { cwd: kok, env });
  const etiket = git(['describe', '--tags', '--exact-match', 'HEAD'], { cwd: kok, env });
  const head = git(['rev-parse', 'HEAD'], { cwd: kok, env });
  return { depo: kok, temiz: durum.kod === 0 && !durum.cikti, tag: etiket.kod === 0 ? etiket.cikti : '', commit: head.kod === 0 ? head.cikti : '' };
}

export function kaynakHazirla({ depo, tag = '', guncelle = true, env } = {}) {
  if (!depo) throw new Error('depo gerekli');
  const kok = path.resolve(depo);
  const depoKontrol = git(['rev-parse', '--is-inside-work-tree'], { cwd: kok, env });
  if (depoKontrol.kod !== 0 || depoKontrol.cikti !== 'true') throw new Error('Kaynak Git deposu değil: ' + kok);
  const temizMi = () => {
    const durum = git(['status', '--porcelain', '--untracked-files=all'], { cwd: kok, env });
    if (durum.kod !== 0) throw new Error('Kaynak depo durumu okunamadı: ' + (durum.hata || durum.cikti));
    return !durum.cikti;
  };
  if (!temizMi()) throw new Error('Kaynak depo temiz değil; sync öncesi değişiklikleri temizleyin');
  const oncekiHead = gitBekle(['rev-parse', 'HEAD'], { cwd: kok, env }, 'Kaynak HEAD okunamadı').cikti;
  if (guncelle) {
    const uzak = git(['remote', 'get-url', 'origin'], { cwd: kok, env });
    if (uzak.kod === 0 && uzak.cikti) gitBekle(['fetch', '--tags', '--prune', 'origin'], { cwd: kok, env }, 'Kaynak etiketleri güncellenemedi');
  }
  let secilen = tag;
  if (!secilen) {
    const liste = gitBekle(['tag', '--list'], { cwd: kok, env }, 'Kaynak etiketleri listelenemedi').cikti
      .split('\n').filter((ad) => ETIKET_DESENI.test(ad)).sort();
    secilen = liste.pop() || '';
  }
  if (!etiketGecerliMi(secilen)) throw new Error('Geçerli etiket yok: ' + secilen + ' — --tag verin');
  let hedefCommit = yerelEtiketCommit(kok, secilen, env);
  if (!hedefCommit) throw new Error('Etiket kaynakta bulunamadı: ' + secilen);
  const oncekiTag = git(['describe', '--tags', '--exact-match', 'HEAD'], { cwd: kok, env });
  if (oncekiHead !== hedefCommit) {
    gitBekle(['-c', 'advice.detachedHead=false', 'checkout', '--detach', secilen], { cwd: kok, env }, 'Etikete geçilemedi');
    hedefCommit = gitBekle(['rev-parse', 'HEAD'], { cwd: kok, env }, 'HEAD okunamadı').cikti;
  }
  if (!temizMi()) throw new Error('Kaynak depo etiket sonrası temiz değil: ' + kok);
  const head = gitBekle(['rev-parse', 'HEAD'], { cwd: kok, env }, 'Kaynak HEAD okunamadı').cikti;
  if (head !== hedefCommit) throw new Error('Kaynak HEAD etiketle eşleşmiyor: ' + head + ' ≠ ' + hedefCommit);
  return { depo: kok, tag: secilen, commit: head, oncekiTag: oncekiTag.kod === 0 && oncekiTag.cikti !== secilen ? oncekiTag.cikti : '' };
}

function npmYolu() {
  const cli = path.join(path.dirname(process.execPath), 'node_modules', 'npm', 'bin', 'npm-cli.js');
  if (fs.existsSync(cli)) return { komut: process.execPath, onEk: [cli] };
  if (process.platform === 'win32') return { komut: process.env.ComSpec || 'cmd.exe', onEk: ['/d', '/s', '/c', 'npm link'] };
  return { komut: 'npm', onEk: [] };
}

export function shimKur({ depo, env } = {}) {
  const kok = path.resolve(depo);
  const npm = npmYolu();
  const sonuc = spawnSync(npm.komut, [...npm.onEk, 'link'], { cwd: kok, encoding: 'utf8', env: env || process.env });
  if (sonuc.status !== 0) throw new Error('agents-tr komutu kurulamadı (npm link): ' + ((sonuc.stderr || sonuc.stdout || '').trim() || ('çıkış ' + sonuc.status)));
  return { komut: 'agents-tr', depo: kok };
}
