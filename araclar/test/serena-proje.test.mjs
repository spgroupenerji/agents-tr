import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { SERENA_ZORUNLU_HARICLER, serenaProjeGuncelle, serenaProjeUygula } from '../serena-proje.mjs';
import { DIL_UZANTILARI, projeDilSunuculari } from '../yerel/serena-sabitleri.mjs';

const KOK = fileURLToPath(new URL('../..', import.meta.url));
const BETIK = path.join(KOK, 'araclar', 'serena-proje.mjs');

function projeDizini(t) {
  const taban = fs.mkdtempSync(path.join(os.tmpdir(), 'sp-serena-proje-'));
  const dizin = path.join(taban, 'proje');
  fs.mkdirSync(path.join(dizin, '.serena'), { recursive: true });
  t.after(() => fs.rmSync(taban, { recursive: true, force: true }));
  return dizin;
}

function satirListesi(metin, anahtar) {
  const satirlar = metin.split('\n');
  const bas = satirlar.findIndex((s) => s === anahtar + ':');
  assert.ok(bas >= 0, anahtar + ' bölümü yok');
  const degerler = [];
  for (let i = bas + 1; i < satirlar.length; i++) {
    const s = satirlar[i];
    if (!/^\s*-\s*/.test(s)) break;
    degerler.push(s.replace(/^\s*-\s*/, '').replace(/\s+#.*$/, '').trim());
  }
  return degerler;
}

// Projeye boş dosyalar ekler; ara dizinler yoksa oluşturulur.
function dosyaKoy(dizin, ...dosyalar) {
  for (const ad of dosyalar) {
    const yol = path.join(dizin, ad);
    fs.mkdirSync(path.dirname(yol), { recursive: true });
    fs.writeFileSync(yol, '');
  }
}

function yazilanDiller(proje) {
  return satirListesi(fs.readFileSync(path.join(proje, '.serena', 'project.yml'), 'utf8'), 'language_servers');
}

test('serenaProjeGuncelle: eksik dosyada project_name, language_servers ve sekiz excluded_tools üretir', () => {
  assert.equal(SERENA_ZORUNLU_HARICLER.length, 8);
  const sonuc = serenaProjeGuncelle('', { projeAdi: 'ornek-proje', diller: ['typescript'], haricler: SERENA_ZORUNLU_HARICLER });
  assert.equal(sonuc.degisti, true);
  assert.match(sonuc.metin, /^project_name: "ornek-proje"$/m);
  assert.deepEqual(satirListesi(sonuc.metin, 'language_servers'), ['typescript']);
  assert.deepEqual(satirListesi(sonuc.metin, 'excluded_tools'), [...SERENA_ZORUNLU_HARICLER]);
});

test('serenaProjeGuncelle: yorumları ve diğer anahtarları korur, eksikleri ekler, ikinci çağrı değişmez', () => {
  const metin = [
    'project_name: "agents-tr"',
    'language_servers:',
    '- typescript',
    'encoding: "utf-8"',
    'excluded_tools:',
    '- onboarding',
    '- search_for_pattern',
    '# kullanıcı notu',
    'read_only: false',
    ''
  ].join('\n');
  const ilk = serenaProjeGuncelle(metin, { projeAdi: 'yoksay', diller: ['typescript'], haricler: SERENA_ZORUNLU_HARICLER });
  assert.equal(ilk.degisti, true);
  assert.ok(ilk.metin.includes('# kullanıcı notu'));
  assert.ok(ilk.metin.includes('read_only: false'));
  assert.match(ilk.metin, /^project_name: "agents-tr"$/m);
  assert.deepEqual(satirListesi(ilk.metin, 'excluded_tools'), [...SERENA_ZORUNLU_HARICLER]);
  assert.deepEqual(satirListesi(ilk.metin, 'language_servers'), ['typescript']);
  const ikinci = serenaProjeGuncelle(ilk.metin, { projeAdi: 'yoksay', diller: ['typescript'], haricler: SERENA_ZORUNLU_HARICLER });
  assert.equal(ikinci.degisti, false);
  assert.equal(ikinci.metin, ilk.metin);
});

test('serenaProjeGuncelle: satır içi listeleri okur, dilleri korur, excluded_tools' + "'u birleştirir", () => {
  const metin = 'project_name: "x"\nlanguage_servers: [javascript]\nexcluded_tools: [onboarding, ozel]\n';
  const sonuc = serenaProjeGuncelle(metin, { projeAdi: 'x', diller: ['typescript'], haricler: SERENA_ZORUNLU_HARICLER });
  assert.equal(sonuc.degisti, true);
  assert.deepEqual(satirListesi(sonuc.metin, 'language_servers'), ['javascript', 'typescript']);
  assert.deepEqual(satirListesi(sonuc.metin, 'excluded_tools'), [...SERENA_ZORUNLU_HARICLER, 'ozel']);
  const tekrar = serenaProjeGuncelle(sonuc.metin, { projeAdi: 'x', diller: ['typescript'], haricler: SERENA_ZORUNLU_HARICLER });
  assert.equal(tekrar.degisti, false);
});

test('serenaProjeGuncelle: eksik excluded_tools bölümünü ekler ve project_name yoksa üretir', () => {
  const sonuc = serenaProjeGuncelle('language_servers: [typescript]\n', { projeAdi: 'yeni', diller: ['typescript'], haricler: SERENA_ZORUNLU_HARICLER });
  assert.match(sonuc.metin, /^project_name: "yeni"$/m);
  assert.deepEqual(satirListesi(sonuc.metin, 'excluded_tools'), [...SERENA_ZORUNLU_HARICLER]);
});

test('serenaProjeUygula: dosyayı yazar, memories klasörünü kaldırır, değişmeyen dosyada yazmaz', (t) => {
  const proje = projeDizini(t);
  fs.mkdirSync(path.join(proje, '.serena', 'memories'), { recursive: true });
  fs.writeFileSync(path.join(proje, '.serena', 'memories', 'eski.md'), 'x');
  const ilk = serenaProjeUygula({ proje, diller: ['typescript'] });
  assert.equal(ilk.degisti, true);
  assert.equal(ilk.memoriesSilindi, true);
  assert.equal(fs.existsSync(path.join(proje, '.serena', 'memories')), false);
  const yazilan = fs.readFileSync(path.join(proje, '.serena', 'project.yml'), 'utf8');
  assert.deepEqual(satirListesi(yazilan, 'language_servers'), ['typescript']);
  assert.deepEqual(satirListesi(yazilan, 'excluded_tools'), [...SERENA_ZORUNLU_HARICLER]);
  assert.ok(serenaProjeUygula({ proje, diller: ['typescript'] }).degisti === false);
});

test('serenaProjeUygula: değişen mevcut dosyayı yedeksiz günceller; --kuru-calisma hiçbir şey yazmaz', (t) => {
  const proje = projeDizini(t);
  fs.mkdirSync(path.join(proje, '.serena'), { recursive: true });
  const dosya = path.join(proje, '.serena', 'project.yml');
  fs.writeFileSync(dosya, 'project_name: "x"\nlanguage_servers: [typescript]\nexcluded_tools: [onboarding]\n');
  const kuru = serenaProjeUygula({ proje, diller: ['typescript'], kuruCalisma: true });
  assert.equal(kuru.degisti, true);
  assert.ok(fs.readFileSync(dosya, 'utf8').includes('excluded_tools: [onboarding]'));
  const gercek = serenaProjeUygula({ proje, diller: ['typescript'] });
  assert.equal(gercek.degisti, true);
  assert.equal(Object.hasOwn(gercek, 'yedek'), false);
  assert.equal(fs.readdirSync(path.join(proje, '.serena')).some((ad) => ad.startsWith('project.yml.yedek-')), false);
  assert.deepEqual(satirListesi(fs.readFileSync(dosya, 'utf8'), 'excluded_tools'), [...SERENA_ZORUNLU_HARICLER]);
});

test('serenaProjeUygula: diller verilmezse proje dosyalarından algılanır; Python projeye typescript eklenmez', (t) => {
  const proje = projeDizini(t);
  fs.mkdirSync(path.join(proje, 'core'), { recursive: true });
  fs.writeFileSync(path.join(proje, 'core', 'a.mjs'), '');
  fs.writeFileSync(path.join(proje, 'core', 'b.py'), '');
  serenaProjeUygula({ proje });
  assert.deepEqual(satirListesi(fs.readFileSync(path.join(proje, '.serena', 'project.yml'), 'utf8'), 'language_servers'), ['python', 'typescript']);
  const sadecePy = projeDizini(t);
  fs.writeFileSync(path.join(sadecePy, 'arac.py'), '');
  serenaProjeUygula({ proje: sadecePy });
  assert.deepEqual(satirListesi(fs.readFileSync(path.join(sadecePy, '.serena', 'project.yml'), 'utf8'), 'language_servers'), ['python']);
});

test('CLI: --proje ve --kuru-calisma ile JSON rapor verir; dosya oluşturmaz', (t) => {
  const proje = projeDizini(t);
  const r = spawnSync(process.execPath, [BETIK, '--proje', proje, '--kuru-calisma', '--json'], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  const veri = JSON.parse(r.stdout);
  assert.equal(veri.degisti, true);
  assert.equal(fs.existsSync(path.join(proje, '.serena', 'project.yml')), false);
  const uygula = spawnSync(process.execPath, [BETIK, '--proje', proje], { encoding: 'utf8' });
  assert.equal(uygula.status, 0, uygula.stderr);
  assert.equal(fs.existsSync(path.join(proje, '.serena', 'project.yml')), true);
});

test('projeDilSunuculari: yalnız .go içeren projede go döner, typescript yok', (t) => {
  const proje = projeDizini(t);
  dosyaKoy(proje, 'cmd/sunucu.go', 'main.go');
  assert.deepEqual(projeDilSunuculari(proje), ['go']);
  const sonuc = serenaProjeUygula({ proje });
  assert.equal(sonuc.algilanamadi, false);
  assert.deepEqual(yazilanDiller(proje), ['go']);
});

test('serenaProjeUygula: tanınmayan uzantılı projede typescript yazılmaz, language_servers [] kalır, "algılanamadı" uyarısı verilir', (t) => {
  const proje = projeDizini(t);
  dosyaKoy(proje, 'a.xyzabc');
  const sonuc = serenaProjeUygula({ proje });
  assert.equal(sonuc.algilanamadi, true);
  const yazilan = fs.readFileSync(path.join(proje, '.serena', 'project.yml'), 'utf8');
  assert.match(yazilan, /^language_servers: \[\]$/m);
  assert.equal(yazilan.includes('typescript'), false);
  assert.deepEqual(satirListesi(yazilan, 'excluded_tools'), [...SERENA_ZORUNLU_HARICLER]);
  const metin = spawnSync(process.execPath, [BETIK, '--proje', proje, '--kuru-calisma'], { encoding: 'utf8' });
  assert.equal(metin.status, 0, metin.stderr);
  assert.match(metin.stdout, /^Uyarı: .*algılanamadı.*$/m);
  const json = spawnSync(process.execPath, [BETIK, '--proje', proje, '--json'], { encoding: 'utf8' });
  assert.equal(json.status, 0, json.stderr);
  const veri = JSON.parse(json.stdout);
  assert.equal(veri.algilanamadi, true);
  assert.deepEqual(veri.diller, []);
});

test('serenaProjeUygula: dil algılanamasa da mevcut language_servers korunur', (t) => {
  const proje = projeDizini(t);
  dosyaKoy(proje, 'a.xyzabc');
  fs.writeFileSync(path.join(proje, '.serena', 'project.yml'), 'project_name: "x"\nlanguage_servers: [rust]\n');
  const sonuc = serenaProjeUygula({ proje });
  assert.equal(sonuc.algilanamadi, true);
  assert.match(fs.readFileSync(path.join(proje, '.serena', 'project.yml'), 'utf8'), /^language_servers: \[rust\]$/m);
});

test('serenaProjeUygula: karışık .ts + .py projede ikisi de yazılır', (t) => {
  const proje = projeDizini(t);
  dosyaKoy(proje, 'kaynak/a.ts', 'betik/b.py');
  const sonuc = serenaProjeUygula({ proje });
  assert.equal(sonuc.algilanamadi, false);
  assert.deepEqual(yazilanDiller(proje), ['python', 'typescript']);
});

test('projeDilSunuculari: tablo Serena 2.1.0 otomatik kümesindeki birincil sunucu kimliklerini taşır', () => {
  const beklenen = [
    'ada', 'al', 'bsl', 'clojure', 'cpp', 'crystal', 'csharp', 'cue', 'dart', 'elixir', 'elm', 'erlang', 'fortran', 'fsharp', 'gdscript', 'gleam', 'go',
    'haskell', 'haxe', 'hlsl', 'java', 'julia', 'kotlin', 'lean4', 'lua', 'luau', 'matlab', 'msl', 'nextflow', 'nix', 'ocaml', 'pascal',
    'php', 'python', 'qml', 'r', 'rego', 'ruby', 'rust', 'scala', 'swift', 'systemverilog', 'typescript', 'wolfram', 'zig'
  ];
  assert.deepEqual([...new Set(Object.values(DIL_UZANTILARI))].sort(), [...beklenen].sort());
  assert.equal(beklenen.length, 45);
  assert.deepEqual(
    ['.jsx', '.cts', '.mtsx', '.pyi', '.rs', '.java', '.kts', '.c', '.h', '.hpp', '.cs', '.rb', '.erb', '.php', '.swift', '.dart', '.scala'].map((u) => DIL_UZANTILARI[u]),
    ['typescript', 'typescript', 'typescript', 'python', 'rust', 'java', 'kotlin', 'cpp', 'cpp', 'cpp', 'csharp', 'ruby', 'ruby', 'php', 'swift', 'dart', 'scala']
  );
});

test('projeDilSunuculari: başka dille çakışan, genel amaçlı ve TypeScript kapsayan uzantılar dil sayılmaz', (t) => {
  const proje = projeDizini(t);
  dosyaKoy(proje, 'a.m', 'b.cl', 'c.t', 'd.pp', 'e.inc', 'f.v', 'g.yml', 'h.yaml', 'i.json', 'j.md', 'k.vue', 'l.os', 'm.config');
  assert.deepEqual(projeDilSunuculari(proje), []);
});

test('projeDilSunuculari: betik ve işaret dilleri yalnız başka dil kalmadığında seçilir', (t) => {
  const karisik = projeDizini(t);
  dosyaKoy(karisik, 'araclar/tarayici.sh', 'araclar/tarayici.ps1', 'araclar/x.mjs');
  assert.deepEqual(projeDilSunuculari(karisik), ['typescript']);
  const tek = (ad) => {
    const dizin = projeDizini(t);
    dosyaKoy(dizin, ad);
    return projeDilSunuculari(dizin);
  };
  assert.deepEqual(tek('a.sh'), ['bash']);
  assert.deepEqual(tek('a.ps1'), ['powershell']);
  assert.deepEqual(tek('infra/main.tf'), ['terraform']);
});
