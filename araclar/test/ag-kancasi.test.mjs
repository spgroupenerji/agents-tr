import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { cwdKancasi } from '../yerel/ag-kancasi.mjs';

const KANCA = fileURLToPath(new URL('../yerel/ag-kancasi.mjs', import.meta.url));
const O = 'C:/w/proje';

// Belgeli PreToolUse girdisi (antigravity.google/docs/hooks örnek girdisiyle aynı alanlar) süreçle birlikte koşulur.
function kancaKos(girdi) {
  const s = spawnSync(process.execPath, [KANCA], { input: typeof girdi === 'string' ? girdi : JSON.stringify(girdi), encoding: 'utf8' });
  return { kod: s.status, cikti: s.stdout.trim(), hata: s.stderr };
}

const girdiSar = (name, args) => ({
  toolCall: { id: 'toolu_01', name, args },
  stepIdx: 19,
  hookEventName: 'PreToolUse',
  cwd: O,
  conversationId: 'ec33ebf9-0cba-4100-8142-c61503f6c587',
  workspacePaths: [O],
  modelName: 'gemini-3.6-flash-medium'
});

test('eager mcp_fastsh_run: cwd yoksa allow + overwrite cwd', () => {
  const cikti = cwdKancasi(girdiSar('mcp_fastsh_run', { cmd: 'node derle.mjs' }));
  assert.deepEqual(cikti, { decision: 'allow', overwrite: { cwd: O } });
});

test('eager run_batch/session ve komut anahtarı çeşitleri: cmds/jobs/cmd tamam', () => {
  assert.deepEqual(cwdKancasi(girdiSar('mcp_fastsh_run_batch', { cmds: ['a', 'b'] })), { decision: 'allow', overwrite: { cwd: O } });
  assert.deepEqual(cwdKancasi(girdiSar('mcp_fastsh_session', { cmd: 'x', timeout_ms: 1000 })), { decision: 'allow', overwrite: { cwd: O } });
  assert.deepEqual(cwdKancasi(girdiSar('mcp_fastsh_run', { cmd: 'x', cwd: 'C:/baska' })), { decision: 'allow' });
  assert.deepEqual(cwdKancasi(girdiSar('mcp_fastsh_run_batch', { cmds: ['a'], jobs: [{ cmd: 'b' }] })), { decision: 'allow', overwrite: { cwd: O } });
});

test('eager fastsh komutsuz ve fastsh olmayan araçta overwrite yok', () => {
  assert.deepEqual(cwdKancasi(girdiSar('mcp_fastsh_run', { dizin: O })), { decision: 'allow' });
  assert.deepEqual(cwdKancasi(girdiSar('mcp_serena_find_symbol', { name: 'selam' })), { decision: 'allow' });
});

test('lazy call_mcp_tool: fastsh Arguments içine cwd enjekte edilir (yüzeysel birleştirmede üst düzey anahtar değişimi)', () => {
  const cikti = cwdKancasi(girdiSar('call_mcp_tool', { ServerName: 'fastsh', ToolName: 'run', Arguments: { cmd: 'node derle.mjs', tam: true } }));
  assert.deepEqual(cikti, { decision: 'allow', overwrite: { Arguments: { cmd: 'node derle.mjs', tam: true, cwd: O } } });
  assert.deepEqual(cwdKancasi(girdiSar('call_mcp_tool', { ServerName: 'fastsh', ToolName: 'run_batch', Arguments: { cmds: ['a'] } })), { decision: 'allow', overwrite: { Arguments: { cmds: ['a'], cwd: O } } });
  assert.deepEqual(cwdKancasi(girdiSar('call_mcp_tool', { ServerName: 'fastsh', ToolName: 'session', Arguments: { cmd: 'x', cwd: O } })), { decision: 'allow' });
});

test('lazy call_mcp_tool: fastsh dışı sunucu ve Arguments olmayan biçimde dokunulmaz', () => {
  assert.deepEqual(cwdKancasi(girdiSar('call_mcp_tool', { ServerName: 'serena', ToolName: 'find_symbol', Arguments: { name: 'selam' } })), { decision: 'allow' });
  assert.deepEqual(cwdKancasi(girdiSar('call_mcp_tool', { ServerName: 'fastsh', ToolName: 'run' })), { decision: 'allow' });
});

test('native run_command ve cwd olmadığında: allow, overwrite yok', () => {
  assert.deepEqual(cwdKancasi(girdiSar('run_command', { CommandLine: 'npm test' })), { decision: 'allow' });
  const cwdSiz = girdiSar('mcp_fastsh_run', { cmd: 'x' });
  delete cwdSiz.cwd;
  assert.deepEqual(cwdKancasi(cwdSiz), { decision: 'allow' });
});

test('bozuk girdi ve bozuk JSON: allow, çıkış 0, hata sessizce stderr notu', () => {
  const bozuk = kancaKos('{bozuk');
  assert.equal(bozuk.kod, 0);
  assert.equal(JSON.parse(bozuk.cikti).decision, 'allow');
  const bos = kancaKos('');
  assert.equal(bos.kod, 0);
  assert.equal(JSON.parse(bos.cikti).decision, 'allow');
  const notlu = kancaKos(girdiSar('call_mcp_tool', { ServerName: 'fastsh', ToolName: 'run' }));
  assert.match(notlu.hata, /Arguments nesnesi değil/);
  assert.equal(JSON.parse(notlu.cikti).decision, 'allow');
});

test('süreç: belgeli örnek girdiyle geçerli JSON tek satır döner', () => {
  const r = kancaKos(girdiSar('mcp_fastsh_run', { cmd: 'node derle.mjs' }));
  assert.equal(r.kod, 0);
  assert.deepEqual(JSON.parse(r.cikti), { decision: 'allow', overwrite: { cwd: O } });
});

test('göreli cwd enjekte edilmez: yalnız mutlak oturum dizini geçerli', () => {
  const goreli = { ...girdiSar('mcp_fastsh_run', { cmd: 'ls' }), cwd: 'goreli/klasor' };
  assert.deepEqual(cwdKancasi(goreli), { decision: 'allow' });
  const bos = { ...girdiSar('mcp_fastsh_run_batch', { cmds: ['ls'] }), cwd: '   ' };
  assert.deepEqual(cwdKancasi(bos), { decision: 'allow' });
});
