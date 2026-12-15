import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { EK_HAM_DOSYALAR, PAKET_DOSYALARI, SITE_EK_DOSYALAR, SINIRLAR, icerikleriUret, siteUret } from '../llms-uret.mjs';

test('icerikleriUret: paket çekirdek dosyaları ve sınırların özetini taşır, her çağrıda aynı çıktıyı verir', () => {
  const { llmsTxt, llmsFullTxt } = icerikleriUret();
  for (const d of PAKET_DOSYALARI) {
    assert.ok(llmsFullTxt.includes('DOSYA: ' + d.yol), d.yol + ' tek dosya paketinde yok');
    assert.ok(llmsTxt.includes(d.yol), d.yol + ' indekste yok');
  }
  for (const d of EK_HAM_DOSYALAR) assert.ok(llmsTxt.includes(d.yol), d.yol + ' indekste yok');
  for (const d of SITE_EK_DOSYALAR) assert.ok(!llmsTxt.includes(d.yol), d.yol + ' kurulum indeksine girmemeli');
  for (const s of SINIRLAR) {
    assert.ok(llmsTxt.includes(s), 'özet indekste eksik: ' + s.slice(0, 40));
    assert.ok(llmsFullTxt.includes(s), 'özet pakette eksik: ' + s.slice(0, 40));
  }
  assert.deepEqual(icerikleriUret(), { llmsTxt, llmsFullTxt });
});

test('siteUret: kapsam dışı referans havuzlarını yayınlar ama kurulum paketine katmaz', (t) => {
  const dizin = mkdtempSync(join(tmpdir(), 'agents-tr-site-'));
  t.after(() => rmSync(dizin, { recursive: true, force: true }));
  siteUret(dizin);
  const { llmsFullTxt } = icerikleriUret();
  const index = readFileSync(join(dizin, 'index.html'), 'utf8');
  const sitemap = readFileSync(join(dizin, 'sitemap.xml'), 'utf8');
  for (const d of SITE_EK_DOSYALAR) {
    assert.ok(existsSync(join(dizin, d.yol)), d.yol + ' Pages çıktısında yok');
    assert.ok(!llmsFullTxt.includes('DOSYA: ' + d.yol), d.yol + ' kurulum paketine girmemeli');
    assert.ok(index.includes('./' + d.yol), d.yol + ' index bağlantısı yok');
    assert.ok(sitemap.includes('/' + d.yol), d.yol + ' sitemap kaydı yok');
  }
});

test('siteUret: mevcut ve site çıktısına ait olmayan dizini silmez', (t) => {
  const dizin = mkdtempSync(join(tmpdir(), 'agents-tr-site-koru-'));
  t.after(() => rmSync(dizin, { recursive: true, force: true }));
  const korunan = join(dizin, 'onemli.txt');
  writeFileSync(korunan, 'dokunma\n', 'utf8');
  assert.throws(() => siteUret(dizin), /site hedefi mevcut ve site çıktısına ait değil/);
  assert.ok(existsSync(korunan), 'korunan dosya silinmemeli');
  const hedef = join(dizin, 'site');
  assert.doesNotThrow(() => siteUret(hedef));
  assert.ok(existsSync(join(hedef, 'index.html')));
  assert.doesNotThrow(() => siteUret(hedef));
});
