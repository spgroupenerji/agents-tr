import test from 'node:test';
import assert from 'node:assert/strict';
import { BLOK_ISARETLERI, YONETILEN_BLOKLAR, anayasayaBenziyor, kuralDosyasiAyrist, kuralDosyasiKur } from '../kural-sozlesme.mjs';

const ONEK = '# Kurallar\n\nAnayasa gövdesi burada biter.';
const FASTSH = '<!-- fastsh:start -->\n# fastsh Usage (Windows)\n- Use `fastsh` MCP (`run`, `run_batch`, `session`).\n<!-- fastsh:end -->';
const TOOLS = '<!-- agents-tr:tools:start -->\n## Tool order (agents-tr)\n\n1. Start of a task: verify only the tools you will touch.\n2. Change scoping: ripwire.\n<!-- agents-tr:tools:end -->';

test('BLOK_ISARETLERI: iki yönetilen blok, işaret çiftleri plandaki gibidir', () => {
  assert.deepEqual(BLOK_ISARETLERI, {
    fastsh: ['<!-- fastsh:start -->', '<!-- fastsh:end -->'],
    'agents-tr:tools': ['<!-- agents-tr:tools:start -->', '<!-- agents-tr:tools:end -->']
  });
  assert.deepEqual([...YONETILEN_BLOKLAR], ['fastsh', 'agents-tr:tools']);
  assert.equal(Object.isFrozen(YONETILEN_BLOKLAR), true);
});

test('kuralDosyasiAyrist: tek blok — onek kırpılır, sira doğru, artan boş', () => {
  const sonuc = kuralDosyasiAyrist(ONEK + '\n' + FASTSH + '\n');
  assert.equal(sonuc.onek, ONEK);
  assert.deepEqual(sonuc.sira, ['fastsh']);
  assert.equal(sonuc.bloklar.fastsh, FASTSH);
  assert.deepEqual(sonuc.artan, []);
});

test('kuralDosyasiAyrist: iki bloğun sırası korunur (ZCode ve OpenCode düzeni)', () => {
  const zcode = kuralDosyasiAyrist(ONEK + '\n\n' + FASTSH + '\n\n' + TOOLS + '\n');
  assert.deepEqual(zcode.sira, ['fastsh', 'agents-tr:tools']);
  assert.deepEqual(zcode.bloklar.fastsh, FASTSH);
  assert.deepEqual(zcode.bloklar['agents-tr:tools'], TOOLS);
  assert.deepEqual(zcode.artan, []);
  const opencode = kuralDosyasiAyrist(ONEK + '\n\n' + TOOLS + '\n\n' + FASTSH + '\n');
  assert.deepEqual(opencode.sira, ['agents-tr:tools', 'fastsh']);
  assert.deepEqual(opencode.artan, []);
});

test('kuralDosyasiAyrist: bloklar arasındaki serbest metin artan listesinde', () => {
  const sonuc = kuralDosyasiAyrist(ONEK + '\n\n' + FASTSH + '\n\nkullanıcı notu\n\n' + TOOLS + '\nson serbest satır\n');
  assert.deepEqual(sonuc.artan, ['kullanıcı notu', 'son serbest satır']);
});

test('kuralDosyasiAyrist: kapatılmamış ya da yinelenen işaret Türkçe Error', () => {
  assert.throws(() => kuralDosyasiAyrist(ONEK + '\n\n' + '<!-- fastsh:start -->\ngövde'), /kapatılmamış/);
  assert.throws(() => kuralDosyasiAyrist(ONEK + '\n\n' + FASTSH + '\n\n' + FASTSH + '\n'), /yinelenen/);
});

test('kuralDosyasiAyrist: CRLF girdi LF gibi ayrıştırılır, sonuç aynı', () => {
  const lf = kuralDosyasiAyrist(ONEK + '\n' + FASTSH + '\n');
  const crlf = kuralDosyasiAyrist((ONEK + '\n' + FASTSH + '\n').replace(/\n/g, '\r\n'));
  assert.deepEqual(crlf, lf);
});

test('kuralDosyasiKur: onek + \\n + bloklar arası boş satır + sondaki \\n', () => {
  assert.equal(kuralDosyasiKur(ONEK, [FASTSH, TOOLS]), ONEK + '\n' + FASTSH + '\n\n' + TOOLS + '\n');
  assert.equal(kuralDosyasiKur(ONEK, [FASTSH]), ONEK + '\n' + FASTSH + '\n');
});

test('anayasayaBenziyor: anayasa imzası true, kısa serbest metin false', () => {
  const anayasa = '---\ndescription: "Constitution: Deneme"\n---\n\n## 1. Principles\n\nKural.\n\n## 2. Workflow\n\nKural.\n\n## 6. Code Quality\n\nKural.\n\n## 11. Versioning and Release\n\nKural.\n';
  assert.equal(anayasayaBenziyor(anayasa), true);
  assert.equal(anayasayaBenziyor('## 1. Principles\n\n## 2. Workflow\n\n## 6. Code Quality\n\n## 11. Versioning and Release\n'), false);
  assert.equal(anayasayaBenziyor('---\ndescription: "Anayasa"\n---\n\n## 1. Principles\n\n## 2. Workflow\n\n## 6. Code Quality\n\n## 11. Versioning and Release\n'), false);
  assert.equal(anayasayaBenziyor('---\nsade bir ön söz\n---\n'), false);
});

test('gidiş-dönüş: kurulan dosya ayrıştırıldığında onek ve bloklar aynen döner', () => {
  const sonuc = kuralDosyasiAyrist(kuralDosyasiKur(ONEK, [FASTSH, TOOLS]));
  assert.equal(sonuc.onek, ONEK);
  assert.equal(sonuc.bloklar.fastsh, FASTSH);
  assert.equal(sonuc.bloklar['agents-tr:tools'], TOOLS);
  assert.deepEqual(sonuc.sira, ['fastsh', 'agents-tr:tools']);
  assert.deepEqual(sonuc.artan, []);
});
