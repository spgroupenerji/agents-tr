#!/usr/bin/env node
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { JSON_GIRINTI, argumanlariCoz, configDosyadanOku, kullaniciKisayolTanimi, kisayolSil, kisayolYaz } from './cekirdek.mjs';

// Kullanıcının Başlat menüsü Chrome kısayolunu seçili Chrome için uzaktan hata ayıklama portuyla yazar.
async function ana() {
  const kok = process.env.TARAYICI_KOK || path.join(os.homedir(), '.agents');
  const ayar = argumanlariCoz(['kisayol', ...process.argv.slice(2)]);
  const tanim = kullaniciKisayolTanimi(configDosyadanOku(kok), { yer: ayar.yer, port: ayar.port });
  let sonuc;
  if (ayar.plan) sonuc = tanim;
  else if (ayar.sil) sonuc = kisayolSil(tanim);
  else sonuc = await kisayolYaz(tanim);
  process.stdout.write(JSON.stringify(sonuc, null, JSON_GIRINTI) + '\n');
}

if (process.argv[1] && path.resolve(process.argv[1]).toLowerCase() === fileURLToPath(import.meta.url).toLowerCase()) {
  ana().catch((e) => {
    console.error(e instanceof Error ? e.message : String(e));
    process.exitCode = 1;
  });
}
