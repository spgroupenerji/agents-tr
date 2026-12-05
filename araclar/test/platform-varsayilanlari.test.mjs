import test from 'node:test';
import assert from 'node:assert/strict';
import { DSH_MINIMAL, TAM_SEMA_PLATFORMLARI, varsayilanAktif } from '../platform-varsayilanlari.mjs';

test('varsayilanAktif: tam şema platformunda yalnız ortak payda açık', () => {
  assert.deepEqual(TAM_SEMA_PLATFORMLARI, ['dsh']);
  assert.deepEqual(DSH_MINIMAL, ['context7', 'yerel-araclar']);
  assert.equal(varsayilanAktif('aktif', 'zcode', 'chrome-devtools'), true);
  assert.equal(varsayilanAktif('aktif', 'dsh', 'context7'), true);
  assert.equal(varsayilanAktif('aktif', 'dsh', 'yerel-araclar'), true);
  assert.equal(varsayilanAktif('aktif', 'dsh', 'chrome-devtools'), false);
  assert.equal(varsayilanAktif('aktif', 'dsh', 'serena'), false);
  assert.equal(varsayilanAktif('pasif', 'zcode', 'serena'), false);
});
