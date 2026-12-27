import fs from 'node:fs';
import path from 'node:path';

export const SERENA_ZORUNLU_HARICLER = Object.freeze(['onboarding', 'search_for_pattern', 'read_memory', 'write_memory', 'edit_memory', 'delete_memory', 'rename_memory', 'list_memories']);
// Serena 2.1.0 otomatik algı kümesi (solidlsp/ls_config.py LanguageServerId.get_source_fn_matcher: deneysel olmayan, ikincil olmayan, programlama dili); başka dille çakışan, genel amaçlı ve TypeScript kapsayan uzantılar hariç.
export const DIL_UZANTILARI = Object.freeze({
  '.js': 'typescript', '.jsx': 'typescript', '.cjs': 'typescript', '.cjsx': 'typescript', '.mjs': 'typescript', '.mjsx': 'typescript',
  '.ts': 'typescript', '.tsx': 'typescript', '.cts': 'typescript', '.ctsx': 'typescript', '.mts': 'typescript', '.mtsx': 'typescript',
  '.py': 'python', '.pyi': 'python',
  '.go': 'go',
  '.rs': 'rust',
  '.java': 'java',
  '.kt': 'kotlin', '.kts': 'kotlin',
  '.c': 'cpp', '.h': 'cpp', '.cc': 'cpp', '.cp': 'cpp', '.cpp': 'cpp', '.cxx': 'cpp', '.c++': 'cpp', '.hh': 'cpp', '.hpp': 'cpp', '.hxx': 'cpp',
  '.inl': 'cpp', '.ipp': 'cpp', '.tpp': 'cpp', '.txx': 'cpp', '.c++m': 'cpp', '.cppm': 'cpp', '.cxxm': 'cpp', '.ixx': 'cpp', '.cu': 'cpp', '.hip': 'cpp',
  '.cs': 'csharp',
  '.php': 'php', '.phtml': 'php',
  '.rb': 'ruby', '.erb': 'ruby',
  '.swift': 'swift',
  '.dart': 'dart',
  '.scala': 'scala', '.sbt': 'scala',
  '.lua': 'lua',
  '.luau': 'luau',
  '.ex': 'elixir', '.exs': 'elixir', '.elm': 'elm',
  '.clj': 'clojure', '.cljs': 'clojure', '.cljc': 'clojure', '.edn': 'clojure',
  '.hs': 'haskell', '.lhs': 'haskell',
  '.fs': 'fsharp', '.fsx': 'fsharp', '.fsi': 'fsharp',
  '.r': 'r', '.rmd': 'r', '.rnw': 'r',
  '.cr': 'crystal',
  '.cue': 'cue',
  '.zig': 'zig', '.zon': 'zig',
  '.nix': 'nix',
  '.erl': 'erlang', '.hrl': 'erlang', '.escript': 'erlang',
  '.ml': 'ocaml', '.mli': 'ocaml', '.re': 'ocaml', '.rei': 'ocaml',
  '.al': 'al', '.dal': 'al',
  '.rego': 'rego',
  '.jl': 'julia',
  '.f': 'fortran', '.for': 'fortran', '.fpp': 'fortran', '.f90': 'fortran', '.f95': 'fortran', '.f03': 'fortran', '.f08': 'fortran',
  '.hx': 'haxe',
  '.lean': 'lean4',
  '.pas': 'pascal', '.lpr': 'pascal', '.dpr': 'pascal', '.dpk': 'pascal',
  '.mlx': 'matlab', '.mlapp': 'matlab',
  '.hlsl': 'hlsl', '.hlsli': 'hlsl', '.fx': 'hlsl', '.fxh': 'hlsl', '.cginc': 'hlsl', '.compute': 'hlsl', '.shader': 'hlsl',
  '.glsl': 'hlsl', '.vert': 'hlsl', '.frag': 'hlsl', '.geom': 'hlsl', '.tesc': 'hlsl', '.tese': 'hlsl', '.comp': 'hlsl', '.wgsl': 'hlsl',
  '.sv': 'systemverilog', '.svh': 'systemverilog',
  '.mrc': 'msl',
  '.bsl': 'bsl',
  '.ads': 'ada', '.adb': 'ada', '.ada': 'ada',
  '.gd': 'gdscript', '.gdscript': 'gdscript',
  '.qml': 'qml',
  '.gleam': 'gleam',
  '.nf': 'nextflow',
  '.wl': 'wolfram', '.wls': 'wolfram'
});
// Betik ve işaret dilleri yalnız başka dil kalmadığında seçilir: tek bir .sh/.ps1/.tf sarmalayıcısı proje dili sayılmaz.
const YARDIMCI_DIL_UZANTILARI = Object.freeze({
  '.sh': 'bash', '.bash': 'bash', '.ps1': 'powershell', '.psm1': 'powershell', '.psd1': 'powershell', '.tf': 'terraform', '.tfvars': 'terraform'
});
const DIL_TARAMA_DERINLIGI = 6;
const DIL_TARAMA_SINIRI = 4000;
const DIL_DIZIN_SINIRI = 200;
const DIL_KLASOR_SINIRI = 2000;
const DIL_ATLA = new Set(['.git', 'node_modules', '.serena', '.trail', 'graft', 'dist', 'build', 'coverage', '.venv', 'venv', '__pycache__', 'vendor']);

// Proje dosyalarından Serena dil sunucusu kimliklerini çıkarır: bilinen uzantılar, sınırlı gezinme; hata sessizce yok sayılır.
// Dosyanın uzantısını ana ya da yardımcı dile işler; taranan dosya sayısı için 1 döner.
function dosyaDilEkle(girdi, ana, yardimci) {
  const uzanti = path.extname(girdi.name).toLowerCase();
  const anaDil = DIL_UZANTILARI[uzanti];
  if (anaDil) ana.add(anaDil);
  else if (YARDIMCI_DIL_UZANTILARI[uzanti]) yardimci.add(YARDIMCI_DIL_UZANTILARI[uzanti]);
  return 1;
}

// Proje dosyalarından Serena dil sunucusu kimliklerini çıkarır: genişlik öncelikli, dizin başı örneklemeli gezinme; tek bir dizin sınırı dolduramaz, üst dizinlerin tümü örneklenir.
// Dizin başı örnekleme kesilme sayılmaz; genel dosya ya da klasör sınırı dolarsa `kesildi` doğrudur. Okuma hatası sessizce yok sayılır.
export function projeDilTaramasi(dizin, { sinir = DIL_TARAMA_SINIRI, dizinSiniri = DIL_DIZIN_SINIRI, klasorSiniri = DIL_KLASOR_SINIRI } = {}) {
  const ana = new Set();
  const yardimci = new Set();
  let sayac = 0;
  let klasorSayaci = 0;
  let kesildi = false;
  const sira = [[dizin, 0]];
  while (sira.length) {
    if (klasorSayaci >= klasorSiniri) { kesildi = true; break; }
    klasorSayaci++;
    const [klasor, derinlik] = sira.shift();
    let girdiler;
    try { girdiler = fs.readdirSync(klasor, { withFileTypes: true }); } catch { continue; }
    let dizinSayaci = 0;
    for (const girdi of girdiler) {
      if (girdi.isDirectory()) {
        if (derinlik < DIL_TARAMA_DERINLIGI && !girdi.name.startsWith('.') && !DIL_ATLA.has(girdi.name)) sira.push([path.join(klasor, girdi.name), derinlik + 1]);
        continue;
      }
      if (!girdi.isFile() || dizinSayaci >= dizinSiniri) continue;
      if (sayac >= sinir) { kesildi = true; sira.length = 0; break; }
      dizinSayaci++;
      sayac += dosyaDilEkle(girdi, ana, yardimci);
    }
  }
  return { diller: [...(ana.size ? ana : yardimci)].sort(), kesildi };
}

export function projeDilSunuculari(dizin) {
  return projeDilTaramasi(dizin).diller;
}