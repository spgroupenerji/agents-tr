// Yönetilen blokların işaret çiftleri tek kaynaktır: ayrıştırıcı, kurucu ve doğrulayıcı aynı sabiti paylaşır.
export const BLOK_ISARETLERI = Object.freeze({
  fastsh: Object.freeze(['<!-- fastsh:start -->', '<!-- fastsh:end -->']),
  'agents-tr:tools': Object.freeze(['<!-- agents-tr:tools:start -->', '<!-- agents-tr:tools:end -->'])
});

export const YONETILEN_BLOKLAR = Object.freeze(Object.keys(BLOK_ISARETLERI));
export const ANTIGRAVITY_KURAL_SINIRI_BAYT = 24000;
export const ANTIGRAVITY_EK_FRONTMATTER = [
  '---',
  'trigger: always_on',
  'description: "SP GROUP agents-tr constitution tail and tool order block (Antigravity 24 KB per-file limit)."',
  '---',
  ''
].join('\n') + '\n';

const ANAYASA_BASLIKLARI = Object.freeze(['## 1. Principles', '## 2. Workflow', '## 6. Code Quality', '## 11. Versioning and Release']);
const ANAYASA_TANITIMI = /^description:\s*"?Constitution:/m;

function satirlaraBol(metin) {
  return metin.replace(/\r\n?/g, '\n').split('\n');
}

// Kural dosyasını yönetilen bloklara, öneke ve artan serbest metne ayırır; işaret satırları blok metninde kalır.
export function kuralDosyasiAyrist(metin) {
  const dizi = satirlaraBol(metin);
  const baslangiclar = new Map(YONETILEN_BLOKLAR.map((ad) => [BLOK_ISARETLERI[ad][0], ad]));
  const bitisler = new Map(YONETILEN_BLOKLAR.map((ad) => [BLOK_ISARETLERI[ad][1], ad]));
  const sonuc = { onek: '', bloklar: {}, sira: [], artan: [] };
  let serbest = [];
  let i = 0;
  const serbestiYerlestir = () => {
    const parcasi = serbest.join('\n').trim();
    if (!parcasi) return;
    if (!sonuc.sira.length && !sonuc.onek) sonuc.onek = parcasi;
    else sonuc.artan.push(parcasi);
    serbest = [];
  };
  while (i < dizi.length) {
    const satir = dizi[i];
    if (baslangiclar.has(satir)) {
      const ad = baslangiclar.get(satir);
      if (sonuc.sira.includes(ad)) throw new Error('Kural dosyası ayrıştırılamadı: yinelenen işaret — "' + ad + '" bloğu dosyada ikinci kez başlıyor');
      serbestiYerlestir();
      const bitis = BLOK_ISARETLERI[ad][1];
      const govde = [satir];
      i++;
      while (i < dizi.length && dizi[i] !== bitis) {
        govde.push(dizi[i]);
        i++;
      }
      if (i >= dizi.length) throw new Error('Kural dosyası ayrıştırılamadı: "' + ad + '" bloğunun kapatılmamış işareti var (bitiş işareti yok)');
      govde.push(bitis);
      sonuc.bloklar[ad] = govde.join('\n');
      sonuc.sira.push(ad);
      serbest = [];
      i++;
      continue;
    }
    if (bitisler.has(satir)) {
      const ad = bitisler.get(satir);
      throw new Error('Kural dosyası ayrıştırılamadı: "' + ad + '" bloğunun eşleşmeyen bitiş işareti var (kapatılmamış başlangıç işareti yok)');
    }
    serbest.push(satir);
    i++;
  }
  serbestiYerlestir();
  return sonuc;
}

// Blokları sırayla önekin ardına, aralarında boş satır olacak biçimde birleştirir.
export function kuralDosyasiKur(onek, bloklar) {
  return onek + '\n' + bloklar.join('\n\n') + '\n';
}

// Antigravity her kural dosyasını 24.000 baytta kestiği için büyük metni satır sınırından ana + ek always_on dosyasına böler.
export function antigravityKuralBol(metin, sinirBayt = ANTIGRAVITY_KURAL_SINIRI_BAYT) {
  const norm = String(metin || '').replace(/\r\n?/g, '\n');
  if (Buffer.byteLength(norm, 'utf8') <= sinirBayt) return { ana: norm, ek: '' };
  let bayt = 0;
  let kesim = 0;
  const satirlar = norm.match(/[^\n]*\n|[^\n]+/g) || [];
  for (const satir of satirlar) {
    const uzunluk = Buffer.byteLength(satir, 'utf8');
    if (bayt + uzunluk > sinirBayt) break;
    bayt += uzunluk;
    kesim += satir.length;
  }
  if (kesim === 0) throw new Error('Antigravity kural bölme başarısız: ilk satır ' + sinirBayt + ' bayt sınırını aşıyor');
  const ana = norm.slice(0, kesim);
  const ek = ANTIGRAVITY_EK_FRONTMATTER + norm.slice(kesim);
  if (Buffer.byteLength(ek, 'utf8') > sinirBayt) {
    throw new Error('Antigravity ek kural dosyası ' + sinirBayt + ' bayt sınırını aşıyor (' + Buffer.byteLength(ek, 'utf8') + ' B)');
  }
  return { ana, ek };
}

// Bölünmüş Antigravity ana ve ek kural dosyalarını tek metinde birleştirir; ek frontmatter soyulur.
export function antigravityKuralBirlestir(anaMetin, ekMetin = '') {
  const ana = String(anaMetin || '').replace(/\r\n?/g, '\n');
  const ek = String(ekMetin || '').replace(/\r\n?/g, '\n');
  if (!ek) return ana;
  const govde = ek.startsWith(ANTIGRAVITY_EK_FRONTMATTER) ? ek.slice(ANTIGRAVITY_EK_FRONTMATTER.length) : ek;
  return ana + govde;
}

// Metin anayasa imzası taşıyor mu: Constitution frontmatter tanımı ve dört çekirdek başlık.
export function anayasayaBenziyor(metin) {
  const norm = String(metin || '').replace(/\r\n?/g, '\n');
  if (!norm.startsWith('---\n')) return false;
  const kapanis = norm.indexOf('\n---\n');
  if (kapanis < 0 || !ANAYASA_TANITIMI.test(norm.slice(0, kapanis))) return false;
  return ANAYASA_BASLIKLARI.every((baslik) => norm.includes(baslik));
}
