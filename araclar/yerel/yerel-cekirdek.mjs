import { execFile } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { komutYoluBul, shimIcinScript } from '../tarayici/komut.mjs';
import { SERENA_ZORUNLU_HARICLER, projeDilTaramasi } from './serena-sabitleri.mjs';

export const CALISMA_ZAMAN_ASIMI_MS = 60000;
export const INSA_ZAMAN_ASIMI_MS = 180000;
export const SURUM_ZAMAN_ASIMI_MS = 15000;
export const CIKTI_SINIRI_BAYT = 200000;
export const KISALTMA_SINIRI = 12000;
export const GOREV_SINIRI = 2000;
export const METIN_SINIRI = 20000;
export const BASLIK_SINIRI = 200;
export const DOSYA_SINIRI = 20;
export const SEMBOL_DESENI = /^[\w.:#$@/-]{1,120}$/;
export const DOSYA_DESENI = /^[\w./\\-]{1,300}$/;
export const TABAN_DESENI = /^[\w.~^@/{}:\-]{1,120}$/;
export const TRAIL_DOKUNMA_SINIRI = 1000;
export const TRAIL_REPLACES_SINIRI = 200;
export const RIPWIRE_EYLEMLERI = Object.freeze(['kod_ara', 'etki', 'test_sec', 'kapi', 'duzen_kontrol', 'kalite_kapi', 'silme_kontrol', 'oneri']);
export const TRAIL_EYLEMLERI = Object.freeze(['kontrol', 'not', 'oku', 'harita', 'ara', 'hepsi', 'sembol', 'cagri']);
const TRAIL_GRAFIK_ARACLARI = Object.freeze({
  harita: 'trail_repo_map',
  ara: 'trail_find_code',
  hepsi: 'trail_find_all',
  sembol: 'trail_file_api',
  cagri: 'trail_trace_calls'
});
export const OGRENME_OZET_BAYT = 2000;
export const OGRENME_OKU_BAYT = 6000;
const OGRENME_KARAR_SINIRI = 180;
export const ARAC_ADLARI = Object.freeze(['ripwire', 'trail']);
// Kod dosyası uzantıları: düzen kapısı ve belge-only test kapısı aynı kümeyi kullanır.
export const KOD_UZANTILARI = Object.freeze(['.mjs', '.js', '.cjs', '.ts', '.tsx', '.jsx', '.py', '.go', '.rs', '.java', '.kt', '.cs', '.c', '.h', '.cc', '.cpp', '.hpp', '.rb', '.php', '.swift', '.sh', '.ps1']);
export const SUPERPOWERS_BECERILERI = Object.freeze(['using-superpowers', 'brainstorming', 'writing-plans', 'executing-plans', 'test-driven-development', 'systematic-debugging', 'verification-before-completion', 'requesting-code-review', 'receiving-code-review', 'dispatching-parallel-agents', 'subagent-driven-development', 'using-git-worktrees', 'finishing-a-development-branch', 'writing-skills', 'diagnosing-superpowers']);

// Eylem verilmezse niyet alanından çıkarılır: not için baslik/metin.
function trailEylemi(istek = {}) {
  const ham = typeof istek.eylem === 'string' ? istek.eylem.trim() : '';
  if (ham) return ham;
  if (istek.baslik !== undefined || istek.metin !== undefined) return 'not';
  return '';
}

// Komutu PATH, Node dizini, npm genel dizini ve bilinen yerlerde arar; RIPWIRE_BIN/TRAIL_BIN mutlak yolla geçersiz kılar.
// .mjs dosyası Node ile, npm .cmd kısayolu işaret ettiği JS ile çalıştırılır (Windows'ta shim doğrudan çalışmaz).
export function aracKomutu(ad, { env = process.env, platform = process.platform, kok, varMi } = {}) {
  const ozel = ad === 'ripwire' ? env.RIPWIRE_BIN : env.TRAIL_BIN;
  let yol = '';
  if (typeof ozel === 'string' && ozel.trim()) {
    if (!path.isAbsolute(ozel) || !fs.existsSync(ozel)) throw new Error(ad + ' bulunamadı (' + (ad === 'ripwire' ? 'RIPWIRE_BIN' : 'TRAIL_BIN') + ' geçersiz: ' + ozel + ')');
    yol = ozel;
  }
  if (!yol) yol = komutYoluBul(ad, { env, platform, kok, varMi });
  if (!yol) return null;
  if (/\.mjs$/i.test(yol)) return { ad, komut: process.execPath, on: [yol], yol };
  if (/\.(cmd|bat)$/i.test(yol)) {
    const js = shimIcinScript(yol);
    if (js) return { ad, komut: process.execPath, on: [js], yol };
    // Göreli adla cmd yedeği yanlış cwd'de yanlış aracı çalıştırabilir; tam yol zorunlu.
    throw new Error(ad + ' .cmd kısayolu çözülemedi; Node ile çalışan (' + ad + '.mjs) yolu kur ya da ' + (ad === 'ripwire' ? 'RIPWIRE_BIN' : 'TRAIL_BIN') + ' mutlak yolu ver: ' + yol);
  }
  return { ad, komut: yol, on: [], yol };
}

// project.yml'nin üst düzey listesini okur: satır içi `[a, b]` ya da alt satırlarda `- a`; yorum, tırnak ve boş değerler yok sayılır.
function listeOku(metin, anahtarAdi) {
  const satirlar = String(metin).replace(/\r\n?/g, '\n').split('\n');
  const desen = new RegExp('^' + anahtarAdi + '\\s*:');
  const anahtar = satirlar.findIndex((s) => desen.test(s));
  if (anahtar < 0) return [];
  const oge = (s) => s.split('#')[0].replace(/[[\]'"]/g, '').trim();
  const gecerli = (d) => d !== '' && d !== '~' && d !== 'null';
  const satirIci = oge(satirlar[anahtar].slice(satirlar[anahtar].indexOf(':') + 1));
  if (satirIci) return satirIci.split(',').map(oge).filter(gecerli);
  const liste = [];
  for (const satir of satirlar.slice(anahtar + 1)) {
    const ogeSatiri = satir.match(/^\s*-\s*(.*)$/);
    if (ogeSatiri) liste.push(oge(ogeSatiri[1]));
    else if (!/^\s*(#|$)/.test(satir)) break;
  }
  return liste.filter(gecerli);
}

function dilSunuculari(metin) { return listeOku(metin, 'language_servers'); }
function hariciAraclar(metin) { return listeOku(metin, 'excluded_tools'); }

// Trail 0.31.0 haritayı .trail/cache/.graph/wiring.json altında tutar; eski graft/.graph/wiring.json yolu da desteklenir.
const TRAIL_INDEKS_DOSYALARI = Object.freeze([
  Object.freeze(['.trail', 'cache', '.graph', 'wiring.json']),
  Object.freeze(['graft', '.graph', 'wiring.json'])
]);
const TRAIL_PROJE_YOK_NOTU = 'proje .trail/graft yok; harita için `trail build` çalıştırılır';
const TRAIL_INDEKSIZ_NOTU = 'proje var ama indeks yok; MCP 0 araç listeler, hata değildir; harita için `trail build` çalıştırılır';
const TRAIL_INDEKSLI_NOTU = 'proje var, indeks (.trail/cache/.graph/wiring.json ya da eski graft/.graph/wiring.json) var';
const SERENA_PROJE_YOK_NOTU = 'project.yml yok; yalnız .mjs repoda `language_servers: [typescript]` yazılır; sonra yeni oturum';
const SERENA_DIL_YOK_NOTU = 'language_servers boş; yalnız .mjs repoda `language_servers: [typescript]` yazılır; sonra yeni oturum';
const SERENA_HAZIR_NOTU = 'oturumda `initial_instructions` yeterli (proje etkin); proje dışı yüzeyde `activate_project` varsa kullanılır; işlev `serena project health-check` ile kanıtlanır — canli-dogrulanmadi';
const YONLENDIRME_KOD_ARACI = '1. basamak: kod aracı (köprü `trail`) — ilk çağrı `trail` (`harita` ya da `ara`, `dizin` ile)';
const YONLENDIRME_DIL_SUNUCUSU = '2. basamak: dil sunucusu sembol araçları — `initial_instructions` (proje etkinse yeterli); proje dışı yüzeyde `activate_project` varsa kullanılır';
const YONLENDIRME_KAPSAM_ARACI = '3. basamak: kapsam aracı `kod_ara`/`etki` (köprü) — ilk çağrı `kod_ara` (görev metniyle)';
const YONLENDIRME_METIN = '4. basamak: metin arama ve okuma; düşüşü bildir';

const hataMesaji = (e) => (e instanceof Error ? e.message : String(e));

// Serena'nın proje yapılandırmasını okur: dosya, dolu dil listesi ve proje dosyalarının dilleri kapsanmışsa hazır sayılır; excluded_tools notu kanıta eklenir.
export function serenaProjeDurumu(dizin) {
  const yol = path.join(dizin, '.serena', 'project.yml');
  if (!fs.existsSync(yol)) return { durum: 'yapilandirilmamis', not: SERENA_PROJE_YOK_NOTU, excludedNotu: '', kapsamUyarisi: '' };
  let metin;
  let diller;
  try {
    metin = fs.readFileSync(yol, 'utf8');
    diller = dilSunuculari(metin);
  } catch (e) {
    return { durum: 'yapilandirilmamis', not: 'project.yml okunamadı (' + hataMesaji(e) + ')', excludedNotu: '', kapsamUyarisi: '' };
  }
  if (!diller.length) return { durum: 'yapilandirilmamis', not: SERENA_DIL_YOK_NOTU, excludedNotu: '', kapsamUyarisi: '' };
  const harici = hariciAraclar(metin);
  const eksik = SERENA_ZORUNLU_HARICLER.filter((ad) => !harici.includes(ad));
  const excludedNotu = !harici.length
    ? 'excluded_tools yok; proje yüzeyi daraltılmamış (`onboarding`, `search_for_pattern` ve altı bellek aracı eklenmeli)'
    : eksik.length
      ? 'excluded_tools: ' + harici.join(', ') + '; eksik: ' + eksik.join(', ')
      : 'excluded_tools: ' + harici.join(', ');
  const tarama = projeDilTaramasi(dizin);
  const eksikDiller = tarama.diller.filter((dil) => !diller.includes(dil));
  const kapsamUyarisi = eksikDiller.length
    ? 'eksik dil sunucusu: ' + eksikDiller.join(', ') + ' (proje dosyalarında var; language_servers: ' + diller.join(', ') + (tarama.kesildi ? '; tarama sınırlandı, liste eksik olabilir' : '') + '); serena-proje.mjs --proje <dizin> çalıştır ve yeni oturum aç (activate_project project.yml\'i yeniden okumaz; ölçüm 2026-12-27)'
    : '';
  return { durum: 'yapilandirilmis', not: 'dil sunucuları: ' + diller.join(', ') + '; ' + SERENA_HAZIR_NOTU, excludedNotu, kapsamUyarisi };
}

// Yönlendirme: çalışır olan en yüksek basamak ve ilk çağrısı; `.trail` varlığı indeks, proje dosyası varlığı çalışan dil sunucusu demek değildir.
function yonlendirmeYaz(kanit) {
  const durum = (ad) => (kanit.find((k) => k.ad === ad) || {}).durum;
  if (durum('trail') === 'indeksli') return YONLENDIRME_KOD_ARACI;
  if (durum('serena') === 'yapilandirilmis') return YONLENDIRME_DIL_SUNUCUSU;
  if (durum('ripwire') === 'var') return YONLENDIRME_KAPSAM_ARACI;
  return YONLENDIRME_METIN;
}

// Hazırlık kanıtı: yalnız yerel dosya/PATH varlığını okur, süreç başlatmaz ve ağ kullanmaz.
// `var` çalışırlık değildir; MCP el sıkışması, Serena LSP ve Trail check canlı doğrulama ister.
export function hazirlikOlc({ env = process.env, platform = process.platform, home = os.homedir(), dizin = process.cwd(), bul } = {}) {
  const bulFn = bul || ((ad) => aracKomutu(ad, { env, platform }));
  const kanit = [];
  // `kanit` tam kanıttır (ikili yolu ile); `not` aynı kanıtın açılış kancasında basılan kısa halidir.
  const ekle = (ad, durum, not, kanitEk, kanitSonEk) => kanit.push({ ad, durum, kanit: (kanitEk ? kanitEk + '; ' : '') + not + (kanitSonEk ? '; ' + kanitSonEk : ''), not });
  const aracDurum = (ad) => {
    try {
      const arac = bulFn(ad);
      return { var: Boolean(arac), yol: arac ? (arac.yol || arac.komut || '') : '', hata: '' };
    } catch (e) {
      return { var: false, yol: '', hata: e instanceof Error ? e.message : String(e) };
    }
  };
  const ripwire = aracDurum('ripwire');
  ekle('ripwire', ripwire.var ? 'var' : 'yok', ripwire.var ? 'ikili: ' + ripwire.yol : (ripwire.hata || 'ikili bulunamadı'), '', 'bayrak desteği çağrı anında `ripwire --help` ile denetlenir');
  const trail = aracDurum('trail');
  if (!trail.var) ekle('trail', 'yok', trail.hata || 'ikili bulunamadı');
  else {
    const indeksli = TRAIL_INDEKS_DOSYALARI.some((parca) => fs.existsSync(path.join(dizin, ...parca)));
    const projeVar = fs.existsSync(path.join(dizin, '.trail')) || fs.existsSync(path.join(dizin, 'graft'));
    ekle('trail', indeksli ? 'indeksli' : (projeVar ? 'indeksiz' : 'proje-yok'), indeksli ? TRAIL_INDEKSLI_NOTU : (projeVar ? TRAIL_INDEKSIZ_NOTU : TRAIL_PROJE_YOK_NOTU), 'ikili: ' + trail.yol);
  }
  const serena = aracDurum('serena');
  let serenaKapsamUyarisi = '';
  if (!serena.var) ekle('serena', 'yok', serena.hata || 'serena ikilisi bulunamadı');
  else {
    const proje = serenaProjeDurumu(dizin);
    ekle('serena', proje.durum, proje.not, 'ikili: ' + serena.yol, proje.excludedNotu);
    serenaKapsamUyarisi = proje.kapsamUyarisi || '';
  }
  const beceriKoku = path.join(home, '.agents', 'skills');
  const superpowers = SUPERPOWERS_BECERILERI.filter((ad) => fs.existsSync(path.join(beceriKoku, ad, 'SKILL.md')));
  if (superpowers.length === SUPERPOWERS_BECERILERI.length) ekle('superpowers', 'var', SUPERPOWERS_BECERILERI.length + ' beceri: ' + beceriKoku);
  else if (superpowers.length) ekle('superpowers', 'kismi', superpowers.length + '/' + SUPERPOWERS_BECERILERI.length + ' beceri: ' + superpowers.join(', '));
  else ekle('superpowers', 'yok', 'superpowers becerileri yok');
  // Proje bölümü kurulumu tek yüzeyden (`agents-tr proje`) çalışır: komut PATH'te ya da kalıcı klonda hazır olur; ikisi de yoksa npx paketi açık kullanıcı istemiyle kullanılır.
  const agentsTr = aracDurum('agents-tr');
  const klonArac = path.join(home, '.agents', 'agents-tr-repo', 'araclar');
  const klonHazir = fs.existsSync(path.join(klonArac, 'cli-proje.mjs')) && fs.existsSync(path.join(klonArac, 'proje-kur', 'bolumler.json'));
  if (agentsTr.var) ekle('proje-kur', 'var', 'agents-tr komutu: ' + agentsTr.yol);
  else if (klonHazir) ekle('proje-kur', 'var', 'kalıcı klon: ' + path.join(home, '.agents', 'agents-tr-repo'));
  else ekle('proje-kur', 'yok', 'agents-tr komutu ve kalıcı klon yok; proje bölümü kurulumu açık istemle npx paketinden çalışır, aksi hâlde kurulum onay iste');
  const nodeSurumu = process.versions.node;
  const [nodeAna, nodeYan] = nodeSurumu.split('.').map(Number);
  const nodeYeterli = nodeAna > 24 || (nodeAna === 24 && nodeYan >= 15);
  const uyarilar = nodeYeterli ? [] : ['Node ' + nodeSurumu + ' < 24.15; context-mode ZCode kancaları 24.15 ister'];
  if (serenaKapsamUyarisi) uyarilar.push('serena: ' + serenaKapsamUyarisi);
  return { dizin, kanit, uyarilar, nodeSurumu, canliDogrulanmadi: ['serena-mcp', 'serena-lsp', 'trail-check', 'mcp-handshake'], yonlendirme: yonlendirmeYaz(kanit) };
}

// Sınırı aşan çıktıdan baş ve son korunur, ortası sayaçla belirtilir; kanıt gerektiren sayı/liste için `tam` kullanılır.
export function kisalt(metin, sinir = KISALTMA_SINIRI) {
  const m = String(metin || '');
  if (m.length <= sinir) return m;
  const bas = Math.max(1, sinir - 1500);
  return m.slice(0, bas) + '\n…[kısaltıldı: ' + m.length + ' karakter; tam: true ile tümü]…\n' + m.slice(-1000);
}

// Tek CLI çağrısı: shell yok, argümanlar ayrık; çıkış kodu sonuçtur, yalnız çalıştırılamama hata fırlatır.
// Çağıran zaman aşımı tam sayı aralığına kısılır; 0 ya da negatif sınırsız bekleme demek değildir.
export function zamanAsimiSinirla(deger, varsayilan = CALISMA_ZAMAN_ASIMI_MS) {
  const sayi = Number(deger);
  if (!Number.isFinite(sayi) || sayi <= 0) return varsayilan;
  return Math.min(Math.max(Math.round(sayi), 1000), INSA_ZAMAN_ASIMI_MS);
}

// Köprünün başlattığı alt süreçlerde telemetri kapalı tutulur: DO_NOT_TRACK kullanıcının değerinden bağımsız 1 olur.
export function varsayilanCalistir(komut, argumanlar, { cwd, zamanAsimi = CALISMA_ZAMAN_ASIMI_MS } = {}) {
  const sinirliSure = zamanAsimiSinirla(zamanAsimi);
  return new Promise((cozum, reddet) => {
    execFile(komut, argumanlar, { cwd, timeout: sinirliSure, maxBuffer: CIKTI_SINIRI_BAYT, windowsHide: true, encoding: 'utf8', env: { ...process.env, DO_NOT_TRACK: '1' } }, (hata, cikti, hataCiktisi) => {
      // Hata kodu önce: çıktı taşması zaman aşımı sanılmasın.
      if (hata && (hata.code === 'ENOENT' || hata.code === 'EACCES' || hata.code === 'ERR_CHILD_PROCESS_STDIO_MAXBUFFER' || hata.killed)) {
        const neden = hata.code === 'ERR_CHILD_PROCESS_STDIO_MAXBUFFER' ? 'çıktı sınırı aşıldı (' + CIKTI_SINIRI_BAYT + ' bayt)' : hata.killed ? 'zaman aşımı (' + sinirliSure + ' ms)' : hata.code;
        reddet(new Error('Araç çalıştırılamadı (' + komut + '): ' + neden));
        return;
      }
      cozum({ kod: hata ? Number(hata.code) || 1 : 0, cikti: String(cikti || '') + String(hataCiktisi || '') });
    });
  });
}

// Yerel araç köprüsünün çekirdeği: doğrulama, komut çözümü ve kaba çıktı; MCP sunucusu ve code-mode modülü aynı API'yi kullanır.
function metinAl(deger, ad, sinir, zorunlu) {
  const metin = typeof deger === 'string' ? deger.trim() : '';
  if (!metin && zorunlu) throw new Error('`' + ad + '` gerekli');
  if (metin.length > sinir) throw new Error('`' + ad + '` en çok ' + sinir + ' karakter olmalı');
  return metin;
}

function desenliMetinAl(deger, ad, desen, ustDizinYok = false) {
  const metin = typeof deger === 'string' ? deger.trim() : '';
  if (!desen.test(metin) || metin.startsWith('-') || (ustDizinYok && metin.split(/[\\/]/).includes('..'))) {
    throw new Error('`' + ad + '` geçersiz: ' + (metin || '(boş)'));
  }
  return metin;
}

function sembolAl(deger) {
  return desenliMetinAl(deger, 'sembol', SEMBOL_DESENI);
}

function dosyaListesi(deger) {
  if (deger === undefined) return [];
  if (!Array.isArray(deger)) throw new Error('`dosyalar` dizi olmalı');
  if (deger.length > DOSYA_SINIRI) throw new Error('`dosyalar` en çok ' + DOSYA_SINIRI + ' öğelik olabilir; daha büyük değişikliklerde dosyasız `kapi` (--test-gate, git diff) kullan');
  return deger.map((oge) => {
    const metin = typeof oge === 'string' ? oge.trim() : '';
    if (!DOSYA_DESENI.test(metin) || metin.startsWith('-')) throw new Error('`dosyalar` öğesi geçersiz: ' + (metin || '(boş)'));
    return metin;
  });
}

function istegeBagliMetinAl(deger, ad, sinir, desen, hata) {
  if (deger === undefined || deger === '') return '';
  const metin = typeof deger === 'string' ? deger.trim() : '';
  const gecerli = metin && !metin.startsWith('-') && !/[\0\r\n]/.test(metin) && (!sinir || metin.length <= sinir) && (!desen || desen.test(metin));
  if (!gecerli) throw new Error('`' + ad + '` ' + hata);
  return metin;
}

const tabanAl = (deger) => istegeBagliMetinAl(deger, 'taban', null, TABAN_DESENI, 'geçersiz git ref: ' + String(deger));
// ripwire tek refi yalnız o commit (ilk ebeveyniyle) sayar; kullanıcının tabanı çalışma ağacı vs ref olsun diye `ref..` aralığına çevrilir.
const kaliteTabanAl = (deger) => {
  const taban = tabanAl(deger);
  return taban && !taban.includes('..') ? taban + '..' : taban;
};
const dokunmaAl = (deger) => istegeBagliMetinAl(deger, 'touches', TRAIL_DOKUNMA_SINIRI, null, 'geçersiz (en çok ' + TRAIL_DOKUNMA_SINIRI + ' karakter, satır sonu yok)');
const devralinanAl = (deger) => istegeBagliMetinAl(deger, 'replaces', TRAIL_REPLACES_SINIRI, /^[\p{L}\p{N}._-]+\.md$/u, '.trail/learnings altındaki dosya adı olmalı (.md)');

function dizinCoz(dizin, varsayilanDizin) {
  const secili = dizin === undefined || dizin === '' ? varsayilanDizin() : dizin;
  if (typeof secili !== 'string' || !path.isAbsolute(secili)) throw new Error('`dizin` mutlak yol olmalı: ' + String(secili));
  if (!fs.existsSync(secili) || !fs.statSync(secili).isDirectory()) throw new Error('`dizin` bir dizin olmalı: ' + secili);
  return secili;
}

// Git deposu tespiti: dizinden yukarı ilk .git (dizin ya da dosya); alt dizinden çalıştırılan köprü de depoyu bulsun diye tam zincir taranır.
export function gitDeposuMu(dizin) {
  let suAn = path.resolve(dizin);
  while (true) {
    if (fs.existsSync(path.join(suAn, '.git'))) return true;
    const ust = path.dirname(suAn);
    if (ust === suAn) return false;
    suAn = ust;
  }
}

// Ölçüm (2026-12-27, ripwire 0.7.3): git dışı dizinde dosyasız `--test-gate` ve `--quality-delta` çıkış 1 verir; dosya kipli `--test-gate=F1` git dışında da çalışır.
const UYGULANAMAZ_ETIKETI = '[uygulanamaz] ';
const KALITE_GITDISI_NOTU = 'git deposu değil: HEAD\'e göre kalite farkı ölçülemez; değişen dosyalarla `kapi` kullan.';
const KAPI_GITDISI_NOTU = 'dosya listesi gerekli: git deposu olmadığından dosyasız `kapi` git diff kipine düşemez; değişen dosyaları `dosyalar` ile ver.';

// Git dışı dizinde HEAD tabanlı kapı ham hataya düşmeden açık yapılandırılmış sonuç döner; dosya kipli kapi null ile normal akışa bırakılır.
function kapiGitdisiSonucu(eylem, istek) {
  if (eylem === 'kapi' && dosyaListesi(istek.dosyalar).length) return null;
  const metin = eylem === 'kalite_kapi' ? KALITE_GITDISI_NOTU : KAPI_GITDISI_NOTU;
  return { arac: 'ripwire', eylem, kod: 0, durum: 'uygulanamaz', cikti: UYGULANAMAZ_ETIKETI + metin };
}

function aracCoz(bulFn, ad) {
  const arac = bulFn(ad);
  if (!arac) throw new Error(ad + ' bulunamadı; KURULUM.md\'deki ' + ad + ' satırını kur (PATH ya da ' + (ad === 'ripwire' ? 'RIPWIRE_BIN' : 'TRAIL_BIN') + ').');
  return arac;
}

function calistirAraci(calistirFn, arac, argumanlar, dizin, zamanAsimi) {
  return calistirFn(arac.komut, [...arac.on, ...argumanlar], { cwd: dizin, zamanAsimi: zamanAsimiSinirla(zamanAsimi) });
}

function sonucYaz(arac, eylem, sonuc, tam) {
  return { arac, eylem, kod: sonuc.kod, cikti: tam ? kisalt(sonuc.cikti, CIKTI_SINIRI_BAYT) : kisalt(sonuc.cikti) };
}

function ripwireBayraklari(baglam, arac) {
  if (!baglam.ripwireYardim.sozu) {
    baglam.ripwireYardim.sozu = baglam.calistirFn(arac.komut, [...arac.on, '--help'], { cwd: baglam.varsayilanDizin(), zamanAsimi: SURUM_ZAMAN_ASIMI_MS }).then((yardim) => {
      if (yardim.kod !== 0) throw new Error('ripwire yetenek denetimi başarısız (çıkış ' + yardim.kod + '); ripwire --version ile sürümü doğrula');
      return new Set(yardim.cikti.match(/--[a-z][a-z0-9-]*/g) || []);
    });
  }
  return baglam.ripwireYardim.sozu;
}

async function ripwireBayragiGerek(baglam, arac, bayrak) {
  const bayraklar = await ripwireBayraklari(baglam, arac);
  if (!bayraklar.has(bayrak)) throw new Error('ripwire sürümü ' + bayrak + ' bayrağını desteklemiyor; destekleyen bir sürüme yükselt');
}

async function ripwireArgumanlari(baglam, eylem, istek, dizin, aracGerek) {
  if (eylem === 'kod_ara' || eylem === 'oneri') {
    const gorev = metinAl(istek.gorev, 'gorev', GOREV_SINIRI, true);
    return [dizin, (eylem === 'kod_ara' ? '--for=' : '--help-task=') + gorev];
  }
  if (eylem === 'etki') return [dizin, '--impact=' + sembolAl(istek.sembol)];
  if (eylem === 'duzen_kontrol' || eylem === 'silme_kontrol') {
    const sembol = sembolAl(istek.sembol);
    const bayrak = eylem === 'duzen_kontrol' ? '--edit-check' : '--safe-delete';
    await ripwireBayragiGerek(baglam, aracGerek(), bayrak);
    return [dizin, bayrak + '=' + sembol];
  }
  if (eylem === 'kalite_kapi') {
    const taban = kaliteTabanAl(istek.taban);
    await ripwireBayragiGerek(baglam, aracGerek(), '--quality-delta');
    return [dizin, '--quality-delta' + (taban ? '=' + taban : '')];
  }
  return testArgumanlari(eylem, istek, dizin);
}

function testArgumanlari(eylem, istek, dizin) {
  const dosyalar = dosyaListesi(istek.dosyalar);
  if (eylem === 'test_sec') {
    if (!dosyalar.length) throw new Error('test_sec için en az bir dosya gerekli');
    return [dizin, '--affected=' + dosyalar.join(',')];
  }
  return [dizin, '--test-gate' + (dosyalar.length ? '=' + dosyalar.join(',') : '')];
}

async function ripwireUygula(baglam, istek = {}) {
  const eylem = String(istek.eylem || '');
  if (!RIPWIRE_EYLEMLERI.includes(eylem)) throw new Error('ripwire eylemi geçersiz: ' + (eylem || '(boş)') + '; geçerli: ' + RIPWIRE_EYLEMLERI.join(', '));
  const dizin = dizinCoz(istek.dizin, baglam.varsayilanDizin);
  const belgeListesi = eylem === 'kapi' ? dosyaListesi(istek.dosyalar) : [];
  if (belgeListesi.length && belgeListesi.every((d) => !KOD_UZANTILARI.includes(path.extname(d).toLowerCase()))) {
    return { arac: 'ripwire', eylem, kod: 0, durum: 'uygulanamaz', cikti: UYGULANAMAZ_ETIKETI + 'yalnız belge değişikliği: kod dosyası yok; test kapısı gerekmez.' };
  }
  if ((eylem === 'kapi' || eylem === 'kalite_kapi') && !gitDeposuMu(dizin)) {
    if (eylem === 'kalite_kapi') kaliteTabanAl(istek.taban);
    const gitdisi = kapiGitdisiSonucu(eylem, istek);
    if (gitdisi) return gitdisi;
  }
  let arac = null;
  const aracGerek = () => arac || (arac = aracCoz(baglam.bulFn, 'ripwire'));
  const argumanlar = await ripwireArgumanlari(baglam, eylem, istek, dizin, aracGerek);
  const sonuc = await calistirAraci(baglam.calistirFn, aracGerek(), argumanlar, dizin, istek.zamanAsimi);
  return sonucYaz('ripwire', eylem, sonuc, istek.tam === true);
}

function turkceKatla(metin) {
  return String(metin || '')
    .replace(/İ/g, 'i')
    .toLowerCase()
    .replace(/[ğüşıöç]/g, (h) => ({ ğ: 'g', ü: 'u', ş: 's', ı: 'i', ö: 'o', ç: 'c' }[h]));
}

function tirnakTemizle(deger) {
  return String(deger || '').trim().replace(/^["'](.*)["']$/, '$1').trim();
}

function kararSatiriCikar(govde) {
  const satirlar = String(govde || '').split('\n');
  const dogrudan = satirlar.find((s) => /^decided\s*:/i.test(s.trim()));
  if (dogrudan) return dogrudan.trim().replace(/^decided\s*:\s*/i, '').trim();
  const baslik = satirlar.findIndex((s) => /^#{1,4}\s*decided\b/i.test(s.trim()));
  if (baslik >= 0) {
    const sonraki = satirlar.slice(baslik + 1).find((s) => s.trim() && !s.trim().startsWith('#'));
    if (sonraki) return sonraki.trim().replace(/^[-*]\s*/, '').trim();
  }
  const ilk = satirlar.find((s) => s.trim() && !s.trim().startsWith('#'));
  return ilk ? ilk.trim().replace(/^[-*]\s*/, '').trim() : '';
}

function yamlAlanOku(ust, ad) {
  const m = ust.match(new RegExp('^' + ad + '\\s*:\\s*(.+)$', 'm'));
  return m ? tirnakTemizle(m[1]) : '';
}

// Çok satırlı YAML listesini (`touches:`) ya da satır içi değeri tek dizgeye çevirir.
function yamlListeOku(ust, ad) {
  const satirlar = ust.split('\n');
  const bas = satirlar.findIndex((s) => new RegExp('^' + ad + '\\s*:').test(s));
  if (bas < 0) return '';
  const ilk = satirlar[bas].replace(new RegExp('^' + ad + '\\s*:'), '').trim();
  const degerler = [];
  if (ilk) {
    if (ilk.startsWith('[') && ilk.endsWith(']')) degerler.push(...ilk.slice(1, -1).split(',').map((x) => tirnakTemizle(x)));
    else degerler.push(tirnakTemizle(ilk));
  }
  for (let i = bas + 1; i < satirlar.length; i++) {
    const satir = satirlar[i];
    if (/^\s*-\s+/.test(satir)) degerler.push(tirnakTemizle(satir.replace(/^\s*-\s+/, '')));
    else if (satir.trim() && !/^\s/.test(satir)) break;
  }
  return degerler.filter(Boolean).join(', ');
}

function ogrenmeDosyasiOku(yol, dosya, kapsam) {
  let ham;
  try { ham = fs.readFileSync(yol, 'utf8').replace(/\r\n?/g, '\n'); } catch { return null; }
  const fm = ham.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!fm) return null;
  const baslik = yamlAlanOku(fm[1], 'title');
  if (!baslik) return null;
  const govde = fm[2].trim();
  const kind = yamlAlanOku(fm[1], 'kind');
  return {
    id: yamlAlanOku(fm[1], 'id'),
    dosya,
    kapsam,
    tarih: (dosya.match(/^(\d{4}-\d{2}-\d{2})/) || [])[1] || '',
    baslik,
    durum: yamlAlanOku(fm[1], 'status') || 'active',
    standing: yamlAlanOku(fm[1], 'standing') === 'true' || kind === 'guardrail',
    kind,
    replaces: yamlAlanOku(fm[1], 'replaces'),
    touches: yamlListeOku(fm[1], 'touches'),
    karar: kararSatiriCikar(govde),
    govde
  };
}

function kaliciKayitMi(k) {
  return k.standing || /^\[?kalici\b/.test(turkceKatla(k.baslik).trim());
}

function kaliciSiraKarsilastir(a, b) {
  return (Number(kaliciKayitMi(b)) - Number(kaliciKayitMi(a))) || b.tarih.localeCompare(a.tarih) || b.dosya.localeCompare(a.dosya);
}

function ogrenmeSorguFiltrele(kayitlar, sorgu) {
  const katliSorgu = turkceKatla(sorgu).trim();
  if (!katliSorgu) return kayitlar;
  const kelimeler = katliSorgu.split(/\s+/).filter(Boolean);
  return kayitlar.filter((k) => {
    const hedef = turkceKatla([k.baslik, k.touches, k.karar, k.govde].join(' '));
    return kelimeler.every((kelime) => hedef.includes(kelime));
  });
}

function ogrenmeSatiri(kayit) {
  const hamKarar = kayit.karar.replace(/\s+/g, ' ').trim();
  const karar = hamKarar.length > OGRENME_KARAR_SINIRI ? hamKarar.slice(0, OGRENME_KARAR_SINIRI - 1).trimEnd() + '…' : hamKarar;
  const isaret = kayit.standing ? ' [always-follow]' : '';
  return '- [' + kayit.kapsam + ']' + isaret + ' ' + kayit.baslik + (karar ? ': ' + karar : '');
}

function ogrenmeListesiniSinirla(kayitlar, maksBayt) {
  const satirlar = [];
  let boyut = 0;
  for (let i = 0; i < kayitlar.length; i++) {
    const satir = ogrenmeSatiri(kayitlar[i]);
    const kalan = kayitlar.length - i - 1;
    const dipnot = kalan > 0 ? '\n(+' + kalan + ' diğer; trail eylem="oku" sorgu="..." ya da tam: true ile oku)' : '';
    const ekBayt = Buffer.byteLength((satirlar.length ? '\n' : '') + satir, 'utf8');
    if (boyut + ekBayt + Buffer.byteLength(dipnot, 'utf8') > maksBayt) {
      if (!satirlar.length) {
        const kesik = Buffer.from(satir, 'utf8').subarray(0, Math.max(0, maksBayt - Buffer.byteLength(dipnot, 'utf8') - 1)).toString('utf8').replace(/\uFFFD+$/, '').trimEnd();
        satirlar.push(kesik + '…');
      }
      const ekKalan = kayitlar.length - satirlar.length;
      if (ekKalan > 0) satirlar.push('(+' + ekKalan + ' diğer; trail eylem="oku" sorgu="..." ya da tam: true ile oku)');
      return { metin: satirlar.join('\n'), gosterilen: satirlar.filter((s) => s.startsWith('- ')).length, kesildi: true };
    }
    satirlar.push(satir);
    boyut += ekBayt;
  }
  return { metin: satirlar.join('\n'), gosterilen: kayitlar.length, kesildi: false };
}

// Repo ve kişisel .trail/learnings/*.md kayıtlarını replaces zincirini çözerek ve bayt sınırına uyarak okur.
export function ogrenmeleriOku(dizin, { home = os.homedir(), sorgu = '', maksBayt = OGRENME_OZET_BAYT } = {}) {
  const kaynaklar = [];
  const gorulen = new Set();
  const ekle = (kok, kapsam) => {
    const klasor = path.join(kok, '.trail', 'learnings');
    let gercek = klasor;
    try { gercek = fs.realpathSync(klasor); } catch { return; }
    if (gorulen.has(gercek)) return;
    gorulen.add(gercek);
    let girdiler = [];
    try { girdiler = fs.readdirSync(gercek); } catch { return; }
    for (const dosya of girdiler) {
      if (!dosya.endsWith('.md')) continue;
      const kayit = ogrenmeDosyasiOku(path.join(gercek, dosya), dosya, kapsam);
      if (kayit) kaynaklar.push(kayit);
    }
  };
  if (dizin) ekle(dizin, 'repo');
  if (home) ekle(home, 'kişisel');
  const aktifler = kaynaklar.filter((k) => k.durum === 'active');
  const devralinanlar = new Set();
  for (const k of kaynaklar) {
    if (!k.replaces) continue;
    for (const parca of k.replaces.split(',').map((s) => tirnakTemizle(s)).filter(Boolean)) {
      devralinanlar.add(parca);
      devralinanlar.add(path.basename(parca));
      devralinanlar.add(path.basename(parca, '.md'));
    }
  }
  let gunceller = aktifler.filter((k) => !devralinanlar.has(k.id) && !devralinanlar.has(k.dosya) && !devralinanlar.has(path.basename(k.dosya, '.md')));
  gunceller.sort(kaliciSiraKarsilastir);
  gunceller = ogrenmeSorguFiltrele(gunceller, sorgu);
  const sinirli = ogrenmeListesiniSinirla(gunceller, maksBayt);
  return { toplam: gunceller.length, gosterilen: sinirli.gosterilen, kesildi: sinirli.kesildi, kayitlar: gunceller, metin: sinirli.metin };
}

function dosyaYoluAl(deger, ad) {
  return desenliMetinAl(deger, ad, DOSYA_DESENI, true);
}

function limitAl(deger) {
  if (deger === undefined || deger === null || deger === '') return undefined;
  const sayi = Number(deger);
  if (!Number.isInteger(sayi) || sayi < 1 || sayi > 50) throw new Error('`limit` 1-50 arası tam sayı olmalı');
  return sayi;
}

function derinlikAl(deger) {
  if (deger === undefined || deger === null || deger === '') return undefined;
  if (deger === 'all' || deger === 'full') return 'all';
  const sayi = Number(deger);
  if (!Number.isInteger(sayi) || sayi < 1 || sayi > 20) throw new Error('`derinlik` 1-20 arası tam sayı ya da "all" olmalı');
  return sayi;
}

// Grafik eylemlerini hem sıcak MCP callTool hem CLI yedeği için tek doğrulama noktasında hazırlar.
function trailGrafikIstegi(eylem, istek) {
  const mcpArg = {};
  if (eylem === 'harita') return { mcpArg, cliArg: ['map'] };
  const yol = istek.yol !== undefined && istek.yol !== '' ? dosyaYoluAl(istek.yol, 'yol') : '';
  if (eylem === 'ara') {
    const sorgu = metinAl(istek.sorgu, 'sorgu', GOREV_SINIRI, true);
    const limit = limitAl(istek.limit);
    mcpArg.query = sorgu;
    const cliArg = ['ask', '--source'];
    if (limit !== undefined) { mcpArg.limit = limit; cliArg.push('--limit', String(limit)); }
    if (istek.tam === true) { mcpArg.full = true; cliArg.push('--full'); }
    if (yol) { mcpArg.in = yol; cliArg.push('--in', yol); }
    cliArg.push(sorgu);
    return { mcpArg, cliArg };
  }
  if (eylem === 'hepsi') {
    const sorgu = metinAl(istek.sorgu, 'sorgu', GOREV_SINIRI, true);
    mcpArg.pattern = sorgu;
    const cliArg = ['grep'];
    if (istek.sabit === true) { mcpArg.fixed = true; cliArg.push('--fixed'); }
    if (yol) { mcpArg.in = yol; cliArg.push('--in', yol); }
    cliArg.push(sorgu);
    return { mcpArg, cliArg };
  }
  if (eylem === 'sembol') {
    const dosya = dosyaYoluAl(istek.dosya, 'dosya');
    mcpArg.file = dosya;
    return { mcpArg, cliArg: ['skeleton', dosya] };
  }
  const sembol = sembolAl(istek.sembol);
  const yon = istek.yon === 'out' ? 'out' : (istek.yon === undefined || istek.yon === '' || istek.yon === 'in' ? 'in' : '');
  if (!yon) throw new Error('`yon` geçersiz: in ya da out olmalı');
  const derinlik = derinlikAl(istek.derinlik);
  mcpArg.symbol = sembol;
  const cliArg = ['callers'];
  if (yon === 'out') { mcpArg.direction = 'out'; cliArg.push('--direction', 'out'); }
  if (derinlik !== undefined) { mcpArg.depth = derinlik; cliArg.push('--depth', String(derinlik)); }
  if (yol) { mcpArg.in = yol; cliArg.push('--in', yol); }
  cliArg.push(sembol);
  return { mcpArg, cliArg };
}

// @trailhq/trail-code iç tools.js modülünü süreç ömrünce bir kez yükler; başarısızsa null önbellekler.
async function trailSicakModulAl(baglam, arac) {
  if (baglam.trailModul.yuklendi) return baglam.trailModul.deger;
  baglam.trailModul.yuklendi = true;
  try {
    let mod;
    if (typeof baglam.trailModulYukle === 'function') mod = await baglam.trailModulYukle(arac);
    else {
      const giris = arac && Array.isArray(arac.on) ? arac.on[0] : '';
      if (!giris || !/trail\.js$/i.test(giris)) throw new Error('trail JS girdisi çözülemedi');
      const toolsYolu = path.resolve(path.dirname(giris), '..', 'mcp', 'tools.js');
      if (!fs.existsSync(toolsYolu)) throw new Error('mcp/tools.js yok: ' + toolsYolu);
      mod = await import(pathToFileURL(toolsYolu).href);
    }
    if (!mod || typeof mod.callTool !== 'function') throw new Error('callTool bulunamadı');
    baglam.trailModul.deger = mod;
  } catch (e) {
    process.stderr.write('[yerel-araclar] trail sıcak modül yüklenemedi, CLI yedeğine düşülüyor: ' + hataMesaji(e) + '\n');
    baglam.trailModul.deger = null;
  }
  return baglam.trailModul.deger;
}

async function trailGrafikUygula(baglam, eylem, istek, dizin, arac) {
  const { mcpArg, cliArg } = trailGrafikIstegi(eylem, istek);
  const mod = await trailSicakModulAl(baglam, arac);
  if (mod) {
    try {
      const yanit = await mod.callTool(dizin, TRAIL_GRAFIK_ARACLARI[eylem], mcpArg);
      return sonucYaz('trail', eylem, { kod: yanit && yanit.isError ? 1 : 0, cikti: String((yanit && yanit.text) || '') }, istek.tam === true);
    } catch (e) {
      process.stderr.write('[yerel-araclar] trail sıcak çağrı hatası, CLI yedeğine düşülüyor: ' + hataMesaji(e) + '\n');
    }
  }
  const sonuc = await calistirAraci(baglam.calistirFn, arac, [...cliArg, dizin], dizin, istek.zamanAsimi);
  return sonucYaz('trail', eylem, sonuc, istek.tam === true);
}

function trailOkuUygula(baglam, istek, dizin) {
  const sorgu = istegeBagliMetinAl(istek.sorgu, 'sorgu', GOREV_SINIRI, null, 'geçersiz (en çok ' + GOREV_SINIRI + ' karakter, satır sonu yok)');
  const maksBayt = istek.tam === true ? Infinity : OGRENME_OKU_BAYT;
  const ozet = ogrenmeleriOku(dizin, { home: baglam.home || os.homedir(), sorgu, maksBayt });
  const bosMesaj = sorgu ? 'Sorguya uyan öğrenme kaydı yok.' : 'Aktif öğrenme kaydı yok.';
  return { arac: 'trail', eylem: 'oku', kod: 0, cikti: ozet.metin || bosMesaj };
}

async function trailUygula(baglam, istek = {}) {
  const eylem = trailEylemi(istek);
  if (!TRAIL_EYLEMLERI.includes(eylem)) throw new Error('trail eylemi geçersiz: ' + (eylem || '(boş)') + '; geçerli: ' + TRAIL_EYLEMLERI.join(', ') + '; `baslik`/`metin` verilirse not varsayılır');
  const dizin = dizinCoz(istek.dizin, baglam.varsayilanDizin);
  if (eylem === 'oku') return trailOkuUygula(baglam, istek, dizin);
  const arac = aracCoz(baglam.bulFn, 'trail');
  if (Object.hasOwn(TRAIL_GRAFIK_ARACLARI, eylem)) return trailGrafikUygula(baglam, eylem, istek, dizin, arac);
  let sonuc;
  if (eylem === 'not') {
    const argumanlar = ['note', '--title', metinAl(istek.baslik, 'baslik', BASLIK_SINIRI, true), '-m', metinAl(istek.metin, 'metin', METIN_SINIRI, true)];
    if (istek.kisisel === true) argumanlar.push('--personal');
    if (istek.alwaysFollow === true) argumanlar.push('--always-follow');
    const touches = dokunmaAl(istek.touches);
    if (touches) argumanlar.push('--touches', touches);
    const replaces = devralinanAl(istek.replaces);
    if (replaces) argumanlar.push('--replaces', replaces);
    argumanlar.push(dizin);
    sonuc = await calistirAraci(baglam.calistirFn, arac, argumanlar, dizin, istek.zamanAsimi);
  } else {
    sonuc = await calistirAraci(baglam.calistirFn, arac, ['check', '--json', dizin], dizin, istek.zamanAsimi);
  }
  return sonucYaz('trail', eylem, sonuc, istek.tam === true);
}

async function durumUygula(baglam, istek = {}) {
  const calisma = dizinCoz(istek.dizin, baglam.varsayilanDizin);
  const sonuc = { calismaDizini: calisma };
  for (const ad of ARAC_ADLARI) {
    let arac = null;
    try {
      arac = baglam.bulFn(ad);
    } catch (e) {
      sonuc[ad] = { bulundu: false, yol: '', hata: e instanceof Error ? e.message : String(e) };
      continue;
    }
    sonuc[ad] = { bulundu: Boolean(arac), yol: arac ? arac.yol : '' };
    if (arac) {
      try {
        const surum = await baglam.calistirFn(arac.komut, [...arac.on, '--version'], { cwd: sonuc.calismaDizini, zamanAsimi: SURUM_ZAMAN_ASIMI_MS });
        sonuc[ad].surum = kisalt(surum.cikti).split('\n')[0].trim();
      } catch {
        sonuc[ad].surum = '(sürüm okunamadı)';
      }
    }
  }
  sonuc.hazirlik = hazirlikOlc({ env: baglam.env, platform: baglam.platform, home: baglam.home, dizin: calisma, bul: baglam.bulFn });
  return sonuc;
}

// Yerel araç köprüsünün çekirdeği: doğrulama, komut çözümü ve kaba çıktı; MCP sunucusu ve code-mode modülü aynı API'yi kullanır.
export function yerelAraclar(secenek = {}) {
  const env = secenek.env || process.env;
  const platform = secenek.platform || process.platform;
  const calistirFn = secenek.calistir || varsayilanCalistir;
  const bulFn = secenek.bul || ((ad) => aracKomutu(ad, { env, platform, varMi: secenek.varMi }));
  const baglam = {
    env,
    platform,
    home: secenek.home,
    calistirFn,
    bulFn,
    trailModulYukle: secenek.trailModulYukle,
    trailModul: { yuklendi: false, deger: null },
    varsayilanDizin: () => secenek.dizin || process.cwd(),
    ripwireYardim: { sozu: null }
  };
  return {
    durum: (istek = {}) => durumUygula(baglam, istek),
    ripwire: (istek = {}) => ripwireUygula(baglam, istek),
    trail: (istek = {}) => trailUygula(baglam, istek)
  };
}
