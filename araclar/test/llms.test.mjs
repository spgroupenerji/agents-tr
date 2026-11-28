import test from 'node:test';
import assert from 'node:assert/strict';
import { EK_HAM_DOSYALAR, PAKET_DOSYALARI, SINIRLAR, icerikleriUret } from '../llms-uret.mjs';

test('icerikleriUret: paket çekirdek dosyaları ve sınırların özetini taşır, her çağrıda aynı çıktıyı verir', () => {
  const { llmsTxt, llmsFullTxt } = icerikleriUret();
  for (const d of PAKET_DOSYALARI) {
    assert.ok(llmsFullTxt.includes('DOSYA: ' + d.yol), d.yol + ' tek dosya paketinde yok');
    assert.ok(llmsTxt.includes(d.yol), d.yol + ' indekste yok');
  }
  for (const d of EK_HAM_DOSYALAR) assert.ok(llmsTxt.includes(d.yol), d.yol + ' indekste yok');
  for (const s of SINIRLAR) {
    assert.ok(llmsTxt.includes(s), 'özet indekste eksik: ' + s.slice(0, 40));
    assert.ok(llmsFullTxt.includes(s), 'özet pakette eksik: ' + s.slice(0, 40));
  }
  assert.deepEqual(icerikleriUret(), { llmsTxt, llmsFullTxt });
});
