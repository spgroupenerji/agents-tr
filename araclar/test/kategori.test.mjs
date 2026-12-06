import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const BETIK = join(dirname(fileURLToPath(import.meta.url)), '..', 'kategori.mjs');

function ortam() {
  const ev = mkdtempSync(join(tmpdir(), 'kategori-test-'));
  const yaz = (goreli, icerik) => {
    mkdirSync(join(ev, goreli, '..'), { recursive: true });
    writeFileSync(join(ev, goreli), icerik, 'utf8');
  };
  mkdirSync(join(ev, '.agents', 'skills', 'geo-optimizer'), { recursive: true });
  writeFileSync(join(ev, '.agents', 'skills', 'geo-optimizer', 'SKILL.md'), '---\nname: geo-optimizer\n---\n');
  mkdirSync(join(ev, '.agents', 'skills-packs', 'seo', 'seo-expert'), { recursive: true });
  writeFileSync(join(ev, '.agents', 'skills-packs', 'seo', 'seo-expert', 'SKILL.md'), '---\nname: seo-expert\n---\n');
  yaz('.zcode/cli/config.json', JSON.stringify({ mcp: { servers: { context7: { enabled: false }, 'yerel-araclar': { enabled: false }, 'chrome-devtools': { enabled: true }, 'context-mode': { enabled: true }, docling: { enabled: true }, officecli: { enabled: true }, 'geo-mcp': { enabled: true }, 'mcp-gsc': { enabled: true }, serena: {} } } }));
  yaz('.config/opencode/opencode.jsonc', JSON.stringify({ mcp: { 'geo-mcp': { enabled: true }, 'mcp-gsc': { enabled: true } } }));
  yaz('.gemini/config/mcp_config.json', JSON.stringify({ mcpServers: { 'geo-mcp': { disabled: false }, 'mcp-gsc': { disabled: false } } }));
  yaz('.dsh/cordis.patch.yml', '- insert:\n    - id: mcp-context7\n      name: \'@x\'\n      config:\n        serverName: context7\n    - id: mcp-yerel\n      name: \'@x\'\n      config:\n        serverName: yerel-araclar\n    - id: mcp-serena\n      name: \'@x\'\n      config:\n        serverName: serena\n    - id: mcp-chrome\n      name: \'@x\'\n      config:\n        serverName: chrome-devtools\n    - id: mcp-context-mode\n      name: \'@x\'\n      config:\n        serverName: context-mode\n    - id: mcp-docling\n      name: \'@x\'\n      config:\n        serverName: docling\n    - id: mcp-officecli\n      name: \'@x\'\n      config:\n        serverName: officecli\n    # - id: mcp-geo-optimizer\n    #   name: \'@x\'\n    #   config:\n    #     serverName: geo-optimizer\n    # - id: mcp-mcp-gsc\n    #   name: \'@x\'\n    #   config:\n    #     serverName: mcp-gsc\n');
  return ev;
}

function calistir(ev, args) {
  return execFileSync(process.execPath, [BETIK, ...args], { env: { ...process.env, KATEGORI_EV: ev }, encoding: 'utf8' });
}

test('kategori durum dokuz kategoriyi listeler', () => {
  const ev = ortam();
  const cikti = calistir(ev, ['durum', '--json']);
  const rapor = JSON.parse(cikti);
  assert.equal(rapor.length, 9);
  assert.deepEqual(rapor.map((k) => k.kategori), ['video', 'tersine-muhendislik', 'seo-geo', 'oyun', 'ofis', 'tarayici', 'baglam', 'cekirdek', 'kod-gorev']);
  rmSync(ev, { recursive: true, force: true });
});

test('kategori ac/kapat MCP durumunu değiştirir', () => {
  const ev = ortam();
  calistir(ev, ['ac', 'seo']);
  const zcode = JSON.parse(readFileSync(join(ev, '.zcode/cli/config.json'), 'utf8')).mcp.servers;
  const antigravity = JSON.parse(readFileSync(join(ev, '.gemini/config/mcp_config.json'), 'utf8')).mcpServers;
  assert.equal(zcode['geo-mcp'].enabled, true);
  assert.equal(antigravity['geo-mcp'].disabled, false);
  assert.match(readFileSync(join(ev, '.dsh/cordis.patch.yml'), 'utf8'), /^\s+serverName: geo-optimizer$/m);

  calistir(ev, ['kapat', 'seo-geo']);
  const zcode2 = JSON.parse(readFileSync(join(ev, '.zcode/cli/config.json'), 'utf8')).mcp.servers;
  const antigravity2 = JSON.parse(readFileSync(join(ev, '.gemini/config/mcp_config.json'), 'utf8')).mcpServers;
  assert.equal(zcode2['geo-mcp'].enabled, false);
  assert.equal(antigravity2['geo-mcp'].disabled, true);
  assert.match(readFileSync(join(ev, '.dsh/cordis.patch.yml'), 'utf8'), /^\s+# serverName: geo-optimizer$/m);
  const durum = JSON.parse(readFileSync(join(ev, '.agents', 'kategori-durum.json'), 'utf8'));
  assert.equal(durum['seo-geo'].durum, 'pasif');
  rmSync(ev, { recursive: true, force: true });
});

test('kategori --dry-run yazmaz', () => {
  const ev = ortam();
  const once = readFileSync(join(ev, '.zcode/cli/config.json'), 'utf8');
  calistir(ev, ['ac', 'seo', '--dry-run']);
  assert.equal(readFileSync(join(ev, '.zcode/cli/config.json'), 'utf8'), once);
  rmSync(ev, { recursive: true, force: true });
});

test('cekirdek Antigravity context-mode sunucusunu açmaz', () => {
  const ev = ortam();
  const dosya = join(ev, '.gemini/config/mcp_config.json');
  const c = JSON.parse(readFileSync(dosya, 'utf8'));
  c.mcpServers['context-mode'] = { command: 'node', args: ['cli.mjs', 'server'], disabled: true };
  writeFileSync(dosya, JSON.stringify(c));
  calistir(ev, ['ac', 'cekirdek']);
  const sonra = JSON.parse(readFileSync(dosya, 'utf8')).mcpServers['context-mode'];
  assert.equal(sonra.disabled, true);
  rmSync(ev, { recursive: true, force: true });
});

test('cekirdek kapatılamaz', () => {
  const ev = ortam();
  assert.throws(() => calistir(ev, ['kapat', 'cekirdek']), /çekirdek kategorisi kapatılamaz/);
  rmSync(ev, { recursive: true, force: true });
});

test('varsayilan: DSH tam şemada yalnız context7 ve yerel-araclar açar', () => {
  const ev = ortam();
  calistir(ev, ['varsayilan']);
  const yaml = readFileSync(join(ev, '.dsh/cordis.patch.yml'), 'utf8');
  assert.match(yaml, /^\s+serverName: context7$/m);
  assert.match(yaml, /^\s+serverName: yerel-araclar$/m);
  for (const ad of ['serena', 'chrome-devtools', 'context-mode', 'docling', 'officecli']) {
    assert.match(yaml, new RegExp('^\\s+# serverName: ' + ad + '$', 'm'), ad + ' kapanmadı');
  }
  const zcode = JSON.parse(readFileSync(join(ev, '.zcode/cli/config.json'), 'utf8')).mcp.servers;
  for (const ad of ['chrome-devtools', 'context-mode', 'docling', 'officecli']) assert.equal(zcode[ad].enabled, false, ad + ' kapanmadı');
  assert.equal(zcode.context7.enabled, true);
  assert.equal(zcode['yerel-araclar'].enabled, true);
  rmSync(ev, { recursive: true, force: true });
});

test('ac kod-gorev: DSH varsayılanı kapalı olsa da açıkça açılır', () => {
  const ev = ortam();
  calistir(ev, ['varsayilan']);
  calistir(ev, ['ac', 'kod-gorev']);
  assert.match(readFileSync(join(ev, '.dsh/cordis.patch.yml'), 'utf8'), /^\s+serverName: serena$/m);
  rmSync(ev, { recursive: true, force: true });
});
