#!/usr/bin/env node
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { JSON_GIRINTI, argumanlariCoz, configDosyadanOku, gercekOrtam, kisayolSil, kisayolTanimi, kisayolYaz, tarayiciOlustur } from './cekirdek.mjs';

// Komut satırı girişi: TARAYICI_KOK ortam değişkeni config ve kayıt dosyalarının kökünü değiştirir (test için); `kisayol` tanımı basar, yazar ya da siler.
async function ana() {
  const kok = process.env.TARAYICI_KOK || path.join(os.homedir(), '.agents');
  const ayar = argumanlariCoz(process.argv.slice(2));
  let sonuc;
  if (ayar.komut === 'kisayol') {
    const tanim = kisayolTanimi(configDosyadanOku(kok), { yer: ayar.yer, port: ayar.port });
    if (ayar.plan) sonuc = tanim;
    else if (ayar.sil) sonuc = kisayolSil(tanim);
    else sonuc = await kisayolYaz(tanim);
  } else {
    const denetci = tarayiciOlustur({ config: configDosyadanOku(kok), kayitYolu: path.join(kok, 'tarayici-surec.json'), ortam: gercekOrtam() });
    sonuc = ayar.komut === 'ac' ? await denetci.ac(ayar) : ayar.komut === 'kapat' ? await denetci.kapat(ayar) : await denetci.durum();
  }
  process.stdout.write(JSON.stringify(sonuc, null, JSON_GIRINTI) + '\n');
}

if (process.argv[1] && path.resolve(process.argv[1]).toLowerCase() === fileURLToPath(import.meta.url).toLowerCase()) {
  ana().catch((e) => {
    console.error(e instanceof Error ? e.message : String(e));
    process.exitCode = 1;
  });
}
