#!/usr/bin/env node
// WMI ile başlatılan komutun ortam değişkenlerini kurup hedefi çalıştırır; daemon başlatıcıların fastsh iş ağacından çıkmasını sağlar.
import { spawnSync } from 'node:child_process';

const ham = process.argv.slice(2);
const ortam = { ...process.env };
while (ham[0] === '--env') {
  if (!ham[1] || !ham[1].includes('=')) {
    console.error('Geçersiz --env değeri');
    process.exit(2);
  }
  const ayir = ham[1].indexOf('=');
  ortam[ham[1].slice(0, ayir)] = ham[1].slice(ayir + 1);
  ham.splice(0, 2);
}
if (ham[0] === '--') ham.shift();
if (!ham.length) {
  console.error('Hedef komut gerekli');
  process.exit(2);
}
const [hedef, ...argumanlar] = ham;
const sonuc = spawnSync(hedef, argumanlar, { stdio: 'ignore', env: ortam, windowsHide: true });
process.exit(sonuc.error ? 1 : (sonuc.status === null ? 1 : sonuc.status));
