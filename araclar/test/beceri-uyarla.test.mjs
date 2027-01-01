import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { UYARLAMA_BASI, UYARLAMA_SONU, beceriDenetle, beceriUyarla } from '../beceri-uyarla.mjs';
import { geciciDizin } from './yardimci.mjs';

const KOK = fileURLToPath(new URL('../..', import.meta.url));

function beceriKoku(t) {
  const kok = geciciDizin(t, 'sp-beceri-uyarla-');
  fs.mkdirSync(path.join(kok, 'iz'), { recursive: true });
  fs.writeFileSync(path.join(kok, 'iz', 'durum.txt'), 'hazir');
  return kok;
}

function beceriKur(kok, kayitlar) {
  for (const [ad, govde] of Object.entries(kayitlar)) {
    const klasor = path.join(kok, ad);
    fs.mkdirSync(klasor, { recursive: true });
    fs.writeFileSync(path.join(klasor, 'SKILL.md'), govde, 'utf8');
  }
}

test('beceriUyarla: frontmatter sonrasına yönetilen bloğu ekler, gövdeyi ve ilgisiz beceriyi korur', (t) => {
  const kok = beceriKoku(t);
  const govde = '---\nname: agent-browser\n---\n\n# agent-browser\n\nDoğrudan `agent-browser open` kullan.\n';
  beceriKur(kok, {
    'agent-browser': govde,
    'chrome-devtools-cli': '# CLI\n\n`chrome-devtools list_pages`\n',
    ilgisiz: '# Dokunma\n'
  });
  const ilk = beceriUyarla({ kok });
  assert.equal(ilk.guncellenen.length, 2);
  const ab = fs.readFileSync(path.join(kok, 'agent-browser', 'SKILL.md'), 'utf8');
  assert.ok(ab.startsWith('---\nname: agent-browser\n---\n\n' + UYARLAMA_BASI));
  assert.ok(ab.includes('tarayici.mjs ab'));
  assert.ok(ab.includes('Doğrudan `agent-browser open` kullan.'));
  assert.ok(ab.includes('snapshot -i'));
  assert.ok(ab.includes('ab --observe batch "snapshot -i" "click @e3"'));
  assert.ok(ab.includes('Ekran görüntüsü kuralı'));
  assert.ok(ab.includes('Sekme kurtarma'));
  assert.ok(ab.includes(UYARLAMA_SONU));
  const cd = fs.readFileSync(path.join(kok, 'chrome-devtools-cli', 'SKILL.md'), 'utf8');
  assert.ok(cd.includes('tarayici.mjs cd'));
  assert.ok(cd.includes('İş bölümü'));
  assert.ok(cd.includes('take_screenshot'));
  assert.ok(cd.includes('Chrome DevTools MCP sunucusu kayıtlı değildir'));
  assert.equal(fs.readFileSync(path.join(kok, 'ilgisiz', 'SKILL.md'), 'utf8'), '# Dokunma\n');
  const ikinci = beceriUyarla({ kok });
  assert.equal(ikinci.guncellenen.length, 0);
  assert.equal(beceriDenetle({ kok }).gecerli, true);
});

test('beceriUyarla: mevcut yönetilen bloğu günceller, çoğaltmaz; eksik beceriyi atlar', (t) => {
  const kok = beceriKoku(t);
  beceriKur(kok, {
    'memory-leak-debugging': '---\nname: memory-leak-debugging\n---\n\n# Bellek\n',
    'ripwire-mcp': '---\nname: ripwire-mcp\n---\n\n# MCP\n'
  });
  const ilk = beceriUyarla({ kok });
  assert.equal(ilk.guncellenen.length, 2);
  const eski = fs.readFileSync(path.join(kok, 'memory-leak-debugging', 'SKILL.md'), 'utf8');
  assert.ok(eski.includes('--memoryDebugging'));
  const guncellenmis = eski.replace('agents-tr uyarlaması', 'ESKİ');
  fs.writeFileSync(path.join(kok, 'memory-leak-debugging', 'SKILL.md'), guncellenmis);
  const ikinci = beceriUyarla({ kok });
  assert.equal(ikinci.guncellenen.length, 1);
  const son = fs.readFileSync(path.join(kok, 'memory-leak-debugging', 'SKILL.md'), 'utf8');
  assert.equal((son.match(new RegExp(UYARLAMA_BASI, 'g')) || []).length, 1);
  assert.ok(son.includes('agents-tr uyarlaması'));
  const rip = fs.readFileSync(path.join(kok, 'ripwire-mcp', 'SKILL.md'), 'utf8');
  assert.ok(rip.includes('ripwire wrap'));
  assert.ok(rip.includes('resmî MCP sunucusu kayıtlı değildir'));
  assert.equal(ikinci.atlanan.length > 0, true);
});

test('beceriUyarla: sp-google-web-ai, sp-gorsel-tedarik ve sp-video-tedarik tarayıcı sarmalayıcısına bağlanır', (t) => {
  const kok = beceriKoku(t);
  beceriKur(kok, {
    'sp-google-web-ai': '---\nname: sp-google-web-ai\n---\n\n# Google Web AI\n',
    'sp-gorsel-tedarik': '---\nname: sp-gorsel-tedarik\n---\n\n# Görsel\n',
    'sp-video-tedarik': '---\nname: sp-video-tedarik\n---\n\n# Video\n'
  });
  const ilk = beceriUyarla({ kok });
  for (const ad of ['sp-google-web-ai', 'sp-gorsel-tedarik', 'sp-video-tedarik']) {
    assert.ok(ilk.guncellenen.some((k) => k.ad === ad), ad);
  }
  const google = fs.readFileSync(path.join(kok, 'sp-google-web-ai', 'SKILL.md'), 'utf8');
  assert.ok(google.includes('tarayici.mjs ab'));
  assert.ok(google.includes('Chrome/CDP oturumu gerekmez'));
  assert.ok(google.includes('agent-browser') && google.includes('chrome-devtools-mcp'));
  assert.ok(google.includes('durum'));
  const gorsel = fs.readFileSync(path.join(kok, 'sp-gorsel-tedarik', 'SKILL.md'), 'utf8');
  assert.ok(gorsel.includes('DOM ölçümü ve ekran görüntüsü → `cd`'));
  assert.ok(gorsel.includes('Chrome/CDP oturumu ön koşul değildir'));
  const video = fs.readFileSync(path.join(kok, 'sp-video-tedarik', 'SKILL.md'), 'utf8');
  assert.ok(video.includes('ağ incelemesi, DOM ölçümü → `cd`'));
  assert.ok(video.includes('araç yokluğu `durum` denemeden bildirilmez'));
  assert.equal(beceriDenetle({ kok }).gecerli, true);
});

test('beceriDenetle: blok yoksa veya eskiyse geçersiz; kuru çalışma yazmaz', (t) => {
  const kok = beceriKoku(t);
  beceriKur(kok, { 'debug-optimize-lcp': '# LCP\n' });
  const kuru = beceriUyarla({ kok, kuruCalisma: true });
  assert.equal(kuru.degisti, true);
  assert.ok(!fs.readFileSync(path.join(kok, 'debug-optimize-lcp', 'SKILL.md'), 'utf8').includes(UYARLAMA_BASI));
  assert.equal(beceriDenetle({ kok }).gecerli, false);
  beceriUyarla({ kok });
  assert.equal(beceriDenetle({ kok }).gecerli, true);
});
