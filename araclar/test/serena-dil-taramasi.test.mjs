import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { projeDilSunuculari, projeDilTaramasi } from '../yerel/serena-sabitleri.mjs';
import { dosyaYaz, geciciDizin } from './yardimci.mjs';

const gecici = (t) => geciciDizin(t, 'serena-dil-');

const dosya = (kok, goreli) => dosyaYaz([kok, ...goreli.split('/')].join(path.sep), 'x');

test('dil taraması: tek dizinin dosyaları sınırı dolduramaz; kardeş dizin yine örneklenir', (t) => {
  const kok = gecici(t);
  for (let i = 0; i < 60; i++) dosya(kok, 'aaa/m' + i + '.ts');
  dosya(kok, 'zzz/a.gd');
  const tarama = projeDilTaramasi(kok, { sinir: 30, dizinSiniri: 20 });
  assert.deepEqual(tarama.diller, ['gdscript', 'typescript']);
  assert.equal(tarama.kesildi, false, 'dizin başı örnekleme kesilme sayılmaz');
});

test('dil taraması: genişlik önceliklidir; ilk alt ağaç sınırı doldurursa bile sonraki üst dizin taranır', (t) => {
  const kok = gecici(t);
  for (let d = 0; d < 5; d++) for (let i = 0; i < 20; i++) dosya(kok, 'aaa/d' + d + '/m' + i + '.ts');
  dosya(kok, 'zzz/a.gd');
  const tarama = projeDilTaramasi(kok, { sinir: 30, dizinSiniri: 20 });
  assert.deepEqual(tarama.diller, ['gdscript', 'typescript']);
  assert.equal(tarama.kesildi, true, 'genel dosya sınırı doldu');
});

test('dil taraması: nokta ve atlanan dizinler ile derinlik sınırı korunur, yardımcı dil yalnız ana dil yokken seçilir', (t) => {
  const kok = gecici(t);
  dosya(kok, '.agents/skills/x/scripts/a.py');
  dosya(kok, 'node_modules/paket/i.ts');
  dosya(kok, 'k/k/k/k/k/k/k/d.py');
  dosya(kok, 'src/a.sh');
  assert.deepEqual(projeDilSunuculari(kok), ['bash']);
  dosya(kok, 'src/b.ts');
  assert.deepEqual(projeDilSunuculari(kok), ['typescript']);
  assert.deepEqual(projeDilTaramasi(kok), { diller: ['typescript'], kesildi: false });
});

test('dil taraması: dizin sayısı da sınırlıdır; sınır dolarsa kesilme bildirilir', (t) => {
  const kok = gecici(t);
  for (let d = 0; d < 12; d++) dosya(kok, 'd' + d + '/a.ts');
  dosya(kok, 'zz/a.gd');
  assert.equal(projeDilTaramasi(kok, { klasorSiniri: 6 }).kesildi, true);
  assert.equal(projeDilTaramasi(kok, { klasorSiniri: 6 }).diller.includes('gdscript'), false, 'sınır dışındaki dizin okunmaz');
  assert.equal(projeDilTaramasi(kok).kesildi, false);
});
