import { execFile } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { komutYoluBul, shimIcinScript } from '../tarayici/sarmala.mjs';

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
export const RIPWIRE_EYLEMLERI = Object.freeze(['kod_ara', 'etki', 'test_sec', 'kapi', 'oneri']);
export const TRAIL_EYLEMLERI = Object.freeze(['harita', 'cagri', 'kontrol', 'not']);
export const ARAC_ADLARI = Object.freeze(['ripwire', 'trail']);
export const SUPERPOWERS_BECERILERI = Object.freeze(['using-superpowers', 'brainstorming', 'writing-plans', 'executing-plans', 'test-driven-development', 'systematic-debugging', 'verification-before-completion', 'requesting-code-review', 'receiving-code-review', 'dispatching-parallel-agents', 'subagent-driven-development', 'using-git-worktrees', 'finishing-a-development-branch', 'writing-skills', 'diagnosing-superpowers']);

// Eylem verilmezse niyet alanlarından çıkarılır: not için baslik/metin, çağrı için sembol.
function trailEylemi(istek = {}) {
  const ham = typeof istek.eylem === 'string' ? istek.eylem.trim() : '';
  if (ham) return ham;
  if (istek.baslik !== undefined || istek.metin !== undefined) return 'not';
  if (istek.sembol !== undefined) return 'cagri';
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

// Hazırlık kanıtı: yalnız yerel dosya/PATH varlığını okur, süreç başlatmaz ve ağ kullanmaz.
// `var` çalışırlık değildir; MCP el sıkışması, Serena LSP ve Trail check canlı doğrulama ister.
export function hazirlikOlc({ env = process.env, platform = process.platform, home = os.homedir(), dizin = process.cwd(), bul } = {}) {
  const bulFn = bul || ((ad) => aracKomutu(ad, { env, platform }));
  const kanit = [];
  const ekle = (ad, durum, aciklama) => kanit.push({ ad, durum, kanit: aciklama });
  const aracDurum = (ad) => {
    try {
      const arac = bulFn(ad);
      return { var: Boolean(arac), yol: arac ? (arac.yol || arac.komut || '') : '', hata: '' };
    } catch (e) {
      return { var: false, yol: '', hata: e instanceof Error ? e.message : String(e) };
    }
  };
  const ripwire = aracDurum('ripwire');
  ekle('ripwire', ripwire.var ? 'var' : 'yok', ripwire.var ? 'ikili: ' + ripwire.yol : (ripwire.hata || 'ikili bulunamadı'));
  const trail = aracDurum('trail');
  if (!trail.var) ekle('trail', 'yok', trail.hata || 'ikili bulunamadı');
  else {
    const projeTrail = fs.existsSync(path.join(dizin, '.trail'));
    const kisiselTrail = fs.existsSync(path.join(home, '.trail'));
    if (projeTrail || kisiselTrail) ekle('trail', 'var', 'ikili: ' + trail.yol + '; ' + (projeTrail ? 'proje .trail' : '~/.trail') + ' var');
    else ekle('trail', 'proje-yok', 'ikili: ' + trail.yol + '; proje .trail yok; init proje yazımıdır');
  }
  const serena = aracDurum('serena');
  ekle('serena', serena.var ? 'canli-dogrulanmadi' : 'yok', serena.var ? 'ikili: ' + serena.yol + '; MCP/LSP canlı doğrulanmadı' : (serena.hata || 'serena ikilisi bulunamadı'));
  const beceriKoku = path.join(home, '.agents', 'skills');
  const superpowers = SUPERPOWERS_BECERILERI.filter((ad) => fs.existsSync(path.join(beceriKoku, ad, 'SKILL.md')));
  if (superpowers.length === SUPERPOWERS_BECERILERI.length) ekle('superpowers', 'var', SUPERPOWERS_BECERILERI.length + ' beceri: ' + beceriKoku);
  else if (superpowers.length) ekle('superpowers', 'kismi', superpowers.length + '/' + SUPERPOWERS_BECERILERI.length + ' beceri: ' + superpowers.join(', '));
  else ekle('superpowers', 'yok', 'superpowers becerileri yok');
  const calismaZamani = path.join(home, '.agents', 'agents-tr');
  const projeKur = path.join(calismaZamani, 'proje-kur.mjs');
  const katalog = path.join(calismaZamani, 'proje-kur', 'katalog.json');
  if (fs.existsSync(projeKur) && fs.existsSync(katalog)) ekle('proje-kur', 'var', 'çalışma zamanı: ' + calismaZamani);
  else ekle('proje-kur', 'yok', 'çalışma zamanı eksik: ' + calismaZamani);
  return { dizin, kanit, canliDogrulanmadi: ['serena-mcp', 'serena-lsp', 'trail-check', 'mcp-handshake'] };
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

export function varsayilanCalistir(komut, argumanlar, { cwd, zamanAsimi = CALISMA_ZAMAN_ASIMI_MS } = {}) {
  const sinirliSure = zamanAsimiSinirla(zamanAsimi);
  return new Promise((cozum, reddet) => {
    execFile(komut, argumanlar, { cwd, timeout: sinirliSure, maxBuffer: CIKTI_SINIRI_BAYT, windowsHide: true, encoding: 'utf8' }, (hata, cikti, hataCiktisi) => {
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
export function yerelAraclar(secenek = {}) {
  const env = secenek.env || process.env;
  const platform = secenek.platform || process.platform;
  const calistirFn = secenek.calistir || varsayilanCalistir;
  const bulFn = secenek.bul || ((ad) => aracKomutu(ad, { env, platform, varMi: secenek.varMi }));
  const varsayilanDizin = () => secenek.dizin || process.cwd();

  const metinAl = (deger, ad, sinir, zorunlu) => {
    const metin = typeof deger === 'string' ? deger.trim() : '';
    if (!metin && zorunlu) throw new Error('`' + ad + '` gerekli');
    if (metin.length > sinir) throw new Error('`' + ad + '` en çok ' + sinir + ' karakter olmalı');
    return metin;
  };
  const sembolAl = (deger) => {
    const sembol = typeof deger === 'string' ? deger.trim() : '';
    if (!SEMBOL_DESENI.test(sembol) || sembol.startsWith('-')) throw new Error('`sembol` geçersiz: ' + (sembol || '(boş)'));
    return sembol;
  };
  const dosyaListesi = (deger) => {
    if (deger === undefined) return [];
    if (!Array.isArray(deger) || deger.length > DOSYA_SINIRI) throw new Error('`dosyalar` en çok ' + DOSYA_SINIRI + ' öğelik dizi olmalı');
    return deger.map((oge) => {
      const metin = typeof oge === 'string' ? oge.trim() : '';
      if (!DOSYA_DESENI.test(metin) || metin.startsWith('-')) throw new Error('`dosyalar` öğesi geçersiz: ' + (metin || '(boş)'));
      return metin;
    });
  };
  const dizinCoz = (dizin) => {
    const secili = dizin === undefined || dizin === '' ? varsayilanDizin() : dizin;
    if (typeof secili !== 'string' || !path.isAbsolute(secili)) throw new Error('`dizin` mutlak yol olmalı: ' + String(secili));
    if (!fs.existsSync(secili) || !fs.statSync(secili).isDirectory()) throw new Error('`dizin` bir dizin olmalı: ' + secili);
    return secili;
  };
  const aracCoz = (ad) => {
    const arac = bulFn(ad);
    if (!arac) throw new Error(ad + ' bulunamadı; KURULUM.md\'deki ' + ad + ' satırını kur (PATH ya da ' + (ad === 'ripwire' ? 'RIPWIRE_BIN' : 'TRAIL_BIN') + ').');
    return arac;
  };
  const calistirAraci = (arac, argumanlar, dizin, zamanAsimi) => calistirFn(arac.komut, [...arac.on, ...argumanlar], { cwd: dizin, zamanAsimi: zamanAsimiSinirla(zamanAsimi) });

  const sonucYaz = (arac, eylem, sonuc, tam) => ({ arac, eylem, kod: sonuc.kod, cikti: tam ? kisalt(sonuc.cikti, CIKTI_SINIRI_BAYT) : kisalt(sonuc.cikti) });

  const durum = async (istek = {}) => {
    const calisma = dizinCoz(istek.dizin);
    const sonuc = { calismaDizini: calisma };
    for (const ad of ARAC_ADLARI) {
      let arac = null;
      try {
        arac = bulFn(ad);
      } catch (e) {
        sonuc[ad] = { bulundu: false, yol: '', hata: e instanceof Error ? e.message : String(e) };
        continue;
      }
      sonuc[ad] = { bulundu: Boolean(arac), yol: arac ? arac.yol : '' };
      if (arac) {
        try {
          const surum = await calistirFn(arac.komut, [...arac.on, '--version'], { cwd: sonuc.calismaDizini, zamanAsimi: SURUM_ZAMAN_ASIMI_MS });
          sonuc[ad].surum = kisalt(surum.cikti).split('\n')[0].trim();
        } catch {
          sonuc[ad].surum = '(sürüm okunamadı)';
        }
      }
    }
    sonuc.hazirlik = hazirlikOlc({ env, platform, home: secenek.home, dizin: calisma, bul: bulFn });
    return sonuc;
  };

  const ripwire = async (istek = {}) => {
    const eylem = String(istek.eylem || '');
    if (!RIPWIRE_EYLEMLERI.includes(eylem)) throw new Error('ripwire eylemi geçersiz: ' + (eylem || '(boş)') + '; geçerli: ' + RIPWIRE_EYLEMLERI.join(', '));
    const dizin = dizinCoz(istek.dizin);
    let argumanlar;
    if (eylem === 'kod_ara' || eylem === 'oneri') {
      const gorev = metinAl(istek.gorev, 'gorev', GOREV_SINIRI, true);
      argumanlar = [dizin, (eylem === 'kod_ara' ? '--for=' : '--help-task=') + gorev];
    } else if (eylem === 'etki') {
      argumanlar = [dizin, '--impact=' + sembolAl(istek.sembol)];
    } else {
      const dosyalar = dosyaListesi(istek.dosyalar);
      if (eylem === 'test_sec') {
        if (!dosyalar.length) throw new Error('test_sec için en az bir dosya gerekli');
        argumanlar = [dizin, '--affected=' + dosyalar.join(',')];
      } else {
        argumanlar = [dizin, '--test-gate' + (dosyalar.length ? '=' + dosyalar.join(',') : '')];
      }
    }
    const sonuc = await calistirAraci(aracCoz('ripwire'), argumanlar, dizin, istek.zamanAsimi);
    return sonucYaz('ripwire', eylem, sonuc, istek.tam === true);
  };

  const trail = async (istek = {}) => {
    const eylem = trailEylemi(istek);
    if (!TRAIL_EYLEMLERI.includes(eylem)) throw new Error('trail eylemi geçersiz: ' + (eylem || '(boş)') + '; geçerli: ' + TRAIL_EYLEMLERI.join(', ') + '; `baslik`/`metin` verilirse not, `sembol` verilirse cagri varsayılır');
    const dizin = dizinCoz(istek.dizin);
    const arac = aracCoz('trail');
    let sonuc;
    if (eylem === 'not') {
      const argumanlar = ['note', '--title', metinAl(istek.baslik, 'baslik', BASLIK_SINIRI, true), '-m', metinAl(istek.metin, 'metin', METIN_SINIRI, true)];
      if (istek.kisisel === true) argumanlar.push('--personal');
      argumanlar.push(dizin);
      sonuc = await calistirAraci(arac, argumanlar, dizin, istek.zamanAsimi);
    } else if (eylem === 'cagri') {
      const derinlik = istek.derinlik === undefined ? 1 : Number(istek.derinlik);
      if (!Number.isInteger(derinlik) || derinlik < 1 || derinlik > 10) throw new Error('`derinlik` 1-10 arası tam sayı olmalı');
      const yon = istek.yon === 'out' ? 'out' : 'in';
      sonuc = await calistirAraci(arac, ['callers', sembolAl(istek.sembol), '--json', '--direction', yon, '--depth', String(derinlik), dizin], dizin, istek.zamanAsimi);
    } else {
      const argumanlar = eylem === 'harita' ? ['map', '--json', dizin] : ['check', '--json', dizin];
      sonuc = await calistirAraci(arac, argumanlar, dizin, istek.zamanAsimi);
      // Harita istenip grafik henüz kurulmamışsa bir kez inşa edilir (LLM'siz, $0), sonra harita yeniden alınır.
      if (eylem === 'harita' && sonuc.kod !== 0 && /not built|trail build|graft|index/i.test(sonuc.cikti)) {
        await calistirAraci(arac, ['build', dizin], dizin, INSA_ZAMAN_ASIMI_MS);
        sonuc = await calistirAraci(arac, argumanlar, dizin, istek.zamanAsimi);
      }
    }
    return sonucYaz('trail', eylem, sonuc, istek.tam === true);
  };

  return { durum, ripwire, trail };
}
