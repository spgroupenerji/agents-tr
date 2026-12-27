// Antigravity PreToolUse kancası (agents-tr-cwd): fastsh çağrılarında `cwd` eksikse oturum çalışma dizinini ekler.
// Resmî şema (antigravity.google/docs/hooks + /docs/mcp, 2026-12-27): girdi toolCall.{id,name,args} + cwd; overwrite toolCall.args ile yüzeysel birleştirilir;
// lazy çağrılar call_mcp_tool{ServerName,ToolName,Arguments} üzerinden geçer, bu yüzden eksik cwd yalnız üst düzey anahtara yazılabilen biçimlerde tamamlanır.
// Kanca asla engellemez: her durumda decision üretir, hata olursa allow + stderr notu ile düşer.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const FASTSH_ADLARI = new Set(['run', 'run_batch', 'session']);
const EAGER_DESENI = /^mcp_fastsh_(run|run_batch|session)$/;
const GIRDI_SINIRI_BAYT = 64 * 1024;
const DEADLINE_MS = 3000;

function duzNesne(deger) {
  return deger !== null && typeof deger === 'object' && !Array.isArray(deger);
}

// fastsh komutunu taşıyan çağrı: run/session `cmd`, run_batch `cmds`/`jobs`/`commands`.
function komutTasiyorMu(argumanlar) {
  return (typeof argumanlar.cmd === 'string' && argumanlar.cmd.trim()) ||
    Array.isArray(argumanlar.cmds) || Array.isArray(argumanlar.jobs) || Array.isArray(argumanlar.commands);
}

function allow(overwrite) {
  return overwrite ? { decision: 'allow', overwrite } : { decision: 'allow' };
}

export function cwdKancasi(girdi) {
  const veri = duzNesne(girdi) ? girdi : {};
  const oturumDizini = typeof veri.cwd === 'string' && path.isAbsolute(veri.cwd.trim()) ? veri.cwd.trim() : '';
  const arac = duzNesne(veri.toolCall) ? veri.toolCall : {};
  const ad = typeof arac.name === 'string' ? arac.name : '';
  const argumanlar = duzNesne(arac.args) ? arac.args : {};
  if (!oturumDizini) return allow();
  if (EAGER_DESENI.test(ad)) {
    // Eager MCP aracı: argümanlar toolCall.args üst düzeyinde, yüzeysel overwrite yeterli.
    if (komutTasiyorMu(argumanlar) && !argumanlar.cwd) return allow({ cwd: oturumDizini });
    return allow();
  }
  if (ad === 'call_mcp_tool') {
    const ic = argumanlar.Arguments;
    const fastsh = String(argumanlar.ServerName || '') === 'fastsh' && FASTSH_ADLARI.has(String(argumanlar.ToolName || ''));
    if (fastsh && duzNesne(ic) && komutTasiyorMu(ic) && !ic.cwd) return allow({ Arguments: { ...ic, cwd: oturumDizini } });
    if (fastsh && !duzNesne(ic)) process.stderr.write('[ag-kancasi] call_mcp_tool Arguments nesnesi değil; cwd enjekte edilmedi\n');
    return allow();
  }
  return allow();
}

async function ana() {
  let ham = '';
  process.stdin.setEncoding('utf8');
  const baslangic = Date.now();
  for await (const parca of process.stdin) {
    ham += parca;
    if (ham.length > GIRDI_SINIRI_BAYT || Date.now() - baslangic > DEADLINE_MS) break;
  }
  let girdi;
  try {
    girdi = ham.trim() ? JSON.parse(ham.trim()) : {};
  } catch (e) {
    process.stderr.write('[ag-kancasi] girdi JSON değil: ' + (e instanceof Error ? e.message : String(e)) + '\n');
    girdi = {};
  }
  let cikti;
  try {
    cikti = cwdKancasi(girdi);
  } catch (e) {
    process.stderr.write('[ag-kancasi] kanda hata, allow: ' + (e instanceof Error ? e.message : String(e)) + '\n');
    cikti = { decision: 'allow' };
  }
  process.stdout.write(JSON.stringify(cikti) + '\n');
}

function ayniDosyaMi(a, b) {
  const norm = (x) => { try { return fs.realpathSync(x); } catch { return path.resolve(x); } };
  const ka = norm(a), kb = norm(b);
  return process.platform === 'win32' || process.platform === 'darwin' ? ka.toLowerCase() === kb.toLowerCase() : ka === kb;
}

if (process.argv[1] && ayniDosyaMi(process.argv[1], fileURLToPath(import.meta.url))) {
  // Kanca hiçbir koşulda süreci düşürmez: beklenmeyen hatada da allow yazılır.
  ana().catch((e) => {
    process.stdout.write(JSON.stringify({ decision: 'allow' }) + '\n');
    process.stderr.write('[ag-kancasi] ' + (e instanceof Error ? e.message : String(e)) + '\n');
  });
}
