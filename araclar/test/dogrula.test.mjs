import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const KOK = fileURLToPath(new URL('../..', import.meta.url));
const EV_ANAHTARI = process.platform === 'win32' ? 'USERPROFILE' : 'HOME';

// Geçici bir ev dizinine verilen yapılandırma dosyaları yazılır ve ortam denetimi çalıştırılır; sonucu çıkış kodu ve ham çıktıdır.
function cevreDenetimi(t, dosyalar) {
  const ev = fs.mkdtempSync(path.join(os.tmpdir(), 'dogrula-test-'));
  t.after(() => fs.rmSync(ev, { recursive: true, force: true }));
  for (const [yol, metin] of Object.entries(dosyalar)) {
    fs.mkdirSync(path.dirname(path.join(ev, yol)), { recursive: true });
    fs.writeFileSync(path.join(ev, yol), metin);
  }
  const sonuc = spawnSync(process.execPath, [path.join(KOK, 'araclar', 'dogrula.mjs'), '--cevre'], { cwd: KOK, env: { ...process.env, [EV_ANAHTARI]: ev }, encoding: 'utf8' });
  return { kod: sonuc.status, cikti: (sonuc.stdout + sonuc.stderr).replace(/\r/g, '') };
}

// Tek bir `@deepseek-ai/dsh-mcp-client` bloğu üretir; yorumlu blok platformdaki "kapalı" biçimidir, liste biçimli `args` ayrı satırlardan okunur.
function blok({ id, ad, komut, args, argsListesi = [], yorumlu = false }) {
  const govde = ['- id: ' + id, "name: '@deepseek-ai/dsh-mcp-client'", 'config:', 'serverName: ' + ad, 'transport: stdio', 'command: ' + komut, 'args: ' + args, ...argsListesi.map((oge) => "- '" + oge + "'"), 'cwd: !!js process.cwd()'];
  const girinti = [0, 2, 4, 6, 6, 6, 6, ...argsListesi.map(() => 6), 6];
  return govde.map((satir, i) => (yorumlu ? '    # ' : '    ') + ' '.repeat(girinti[i]) + satir).join('\n');
}

test('ortam denetimi: DSH yamasında sürümsüz paket hatadır', (t) => {
  const yama = ['- insert:', blok({ id: 'mcp-context7', ad: 'context7', komut: 'npx', args: "['-y', '@upstash/context7-mcp']" }), blok({ id: 'mcp-ornek', ad: 'ornek', komut: 'uvx', args: "['--from', 'ornek-paket', 'ornek']" })].join('\n') + '\n';
  const sonuc = cevreDenetimi(t, { '.dsh/cordis.patch.yml': yama });
  assert.equal(sonuc.kod, 1);
  assert.match(sonuc.cikti, /DeepSeek Harness: 2 etkin \(context7, ornek\), 0 kapalı/);
  assert.match(sonuc.cikti, /DeepSeek Harness: sürümsüz paket: context7 -> @upstash\/context7-mcp/);
  assert.match(sonuc.cikti, /DeepSeek Harness: sürümsüz paket: ornek -> ornek-paket/);
});

test('ortam denetimi: sabit sürümlü DSH girdisi ve yorum satırı blok geçer', (t) => {
  const yama = ['- insert:', blok({ id: 'mcp-context7', ad: 'context7', komut: 'npx', args: "['-y', '@upstash/context7-mcp@4.9.1']" }), blok({ id: 'mcp-ornek', ad: 'ornek', komut: "'C:\\Users\\ornek\\node.exe'", args: '', argsListesi: ['C:\\paket\\cli.mjs', 'server'] }), blok({ id: 'mcp-kapali', ad: 'kapali', komut: 'cmd', args: "['/c', 'ornek']", yorumlu: true })].join('\n') + '\n';
  const sonuc = cevreDenetimi(t, { '.dsh/cordis.patch.yml': yama });
  assert.equal(sonuc.kod, 0, sonuc.cikti);
  assert.match(sonuc.cikti, /DeepSeek Harness: 2 etkin \(context7, ornek\), 1 kapalı \(kapali\)/);
});

test('ortam denetimi: ZCode girdisinde tanınmayan alan sunucuyu düşürür, hatadır', (t) => {
  const config = { mcp: { servers: { ornek: { type: 'stdio', command: 'ornek-komut', args: [], ekle: { enabled: false } } } } };
  const sonuc = cevreDenetimi(t, { '.zcode/cli/config.json': JSON.stringify(config) });
  assert.equal(sonuc.kod, 1);
  assert.match(sonuc.cikti, /ZCode: tanınmayan alan, sunucu yüklenmez \(ornek\): ekle/);
});
