import test from 'node:test';
import assert from 'node:assert/strict';
import { gorevleriYukle, kendiniDene } from '../eval/olc.mjs';

test('eval görevleri: en az beş görev, taban başarısız ve çözüm başarılı', () => {
  const gorevler = gorevleriYukle();
  assert.ok(gorevler.length >= 5, 'en az 5 eval görevi gerekli');
  const sonuc = kendiniDene({ gorevler });
  assert.equal(sonuc.basarili, true, JSON.stringify(sonuc));
  assert.equal(sonuc.toplam, gorevler.length);
  for (const gorev of sonuc.gorevler) {
    assert.ok(!gorev.tabanGecti, gorev.id + ' taban testi beklenmedik biçimde geçti');
    assert.ok(gorev.cozumGecti, gorev.id + ' çözüm testi geçmedi');
  }
});
