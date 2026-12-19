// Yönetilen blokların işaret çiftleri tek kaynaktır: ayrıştırıcı, kurucu ve doğrulayıcı aynı sabiti paylaşır.
export const BLOK_ISARETLERI = Object.freeze({
  fastsh: Object.freeze(['<!-- fastsh:start -->', '<!-- fastsh:end -->']),
  'agents-tr:tools': Object.freeze(['<!-- agents-tr:tools:start -->', '<!-- agents-tr:tools:end -->'])
});

export const YONETILEN_BLOKLAR = Object.freeze(Object.keys(BLOK_ISARETLERI));

const ANAYASA_BASLIKLARI = Object.freeze(['## 1. Principles', '## 11. Versioning and Release']);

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

// Metin anayasa imzası taşıyor mu: frontmatter ile iki imza başlığı.
export function anayasayaBenziyor(metin) {
  return metin.startsWith('---') && ANAYASA_BASLIKLARI.every((baslik) => metin.includes(baslik));
}
