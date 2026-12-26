import fs from 'node:fs';
import path from 'node:path';

export const SERENA_ZORUNLU_HARICLER = Object.freeze(['onboarding', 'search_for_pattern', 'read_memory', 'write_memory', 'edit_memory', 'delete_memory', 'rename_memory', 'list_memories']);
export const DIL_UZANTILARI = Object.freeze({
  '.js': 'typescript', '.mjs': 'typescript', '.cjs': 'typescript', '.jsx': 'typescript',
  '.ts': 'typescript', '.tsx': 'typescript', '.mts': 'typescript', '.cts': 'typescript',
  '.py': 'python', '.pyi': 'python'
});
const DIL_TARAMA_DERINLIGI = 6;
const DIL_TARAMA_SINIRI = 4000;
const DIL_ATLA = new Set(['.git', 'node_modules', '.serena', '.trail', 'graft', 'dist', 'build', 'coverage', '.venv', 'venv', '__pycache__', 'vendor']);

// Proje dosyalarından Serena dil sunucusu kimliklerini çıkarır: bilinen uzantılar, sınırlı gezinme; hata sessizce yok sayılır.
export function projeDilSunuculari(dizin) {
  const bulunan = new Set();
  let sayac = 0;
  const gez = (klasor, derinlik) => {
    let girdiler;
    try { girdiler = fs.readdirSync(klasor, { withFileTypes: true }); } catch { return; }
    for (const girdi of girdiler) {
      if (sayac >= DIL_TARAMA_SINIRI) return;
      if (girdi.isDirectory()) {
        if (derinlik < DIL_TARAMA_DERINLIGI && !girdi.name.startsWith('.') && !DIL_ATLA.has(girdi.name)) gez(path.join(klasor, girdi.name), derinlik + 1);
        continue;
      }
      if (!girdi.isFile()) continue;
      sayac++;
      const dil = DIL_UZANTILARI[path.extname(girdi.name).toLowerCase()];
      if (dil) bulunan.add(dil);
    }
  };
  gez(dizin, 0);
  return [...bulunan].sort();
}
