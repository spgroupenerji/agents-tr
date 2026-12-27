import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

// Geçici dizin açar ve test bitince siler.
export function geciciDizin(t, onek = 'agents-tr-test-') {
  const dizin = fs.mkdtempSync(path.join(os.tmpdir(), onek));
  t.after(() => fs.rmSync(dizin, { recursive: true, force: true }));
  return dizin;
}

// Dosyayı üst dizinini açarak yazar.
export function dosyaYaz(yol, icerik) {
  fs.mkdirSync(path.dirname(yol), { recursive: true });
  fs.writeFileSync(yol, icerik, 'utf8');
}
