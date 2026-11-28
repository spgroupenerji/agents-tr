import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const TURKIYE_OFSET_MS = 3 * 60 * 60 * 1000;

// Yayın damgasını makine saat dilimine bakmaksızın sabit Türkiye saatiyle (UTC+3) üretir: vYYYYMMDDHHMM
export function damgaUret(tarih = new Date()) {
  const yerel = new Date(tarih.getTime() + TURKIYE_OFSET_MS);
  const p2 = (n) => String(n).padStart(2, '0');
  return 'v' + yerel.getUTCFullYear() + p2(yerel.getUTCMonth() + 1) + p2(yerel.getUTCDate()) + p2(yerel.getUTCHours()) + p2(yerel.getUTCMinutes());
}

if (process.argv[1] && path.resolve(process.argv[1]).toLowerCase() === fileURLToPath(import.meta.url).toLowerCase()) {
  console.log(damgaUret());
}
