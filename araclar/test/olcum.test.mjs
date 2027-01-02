import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { antigravityOku, antigravityOturumBul, antigravityOturumOku, antigravitySonOturumBul, editNedeni, kapanisMetni, kapanisOturumuBul, komutSinifi, kopruOku, opencodeOku, opencodeOturumBul, opencodeOturumOku, opencodeSonOturumBul, raporMetni, sonOturumBul, zcodeOku, zcodeOturumOku } from '../olcum.mjs';

function gecici(t) {
  const dizin = fs.mkdtempSync(path.join(os.tmpdir(), 'olcum-test-'));
  t.after(() => fs.rmSync(dizin, { recursive: true, force: true }));
  return dizin;
}

test('komutSinifi: okuma, arama ve diğer Bash komutlarını ayırır', () => {
  assert.equal(komutSinifi('cat dosya.txt'), 'okuma');
  assert.equal(komutSinifi('sed -n 1,20p dosya'), 'okuma');
  assert.equal(komutSinifi('grep -n "x" dosya'), 'arama');
  assert.equal(komutSinifi('rg --files'), 'arama');
  assert.equal(komutSinifi('ls -la'), 'arama');
  assert.equal(komutSinifi('ls'), 'arama');
  assert.equal(komutSinifi('npm test'), 'diger');
  assert.equal(komutSinifi('git status'), 'diger');
});

test('editNedeni: ZCode ve OpenCode hata metinlerini sınıflandırır', () => {
  assert.equal(editNedeni('File has not been read yet. Read it first before writing to it.'), 'okunmadi');
  assert.equal(editNedeni('File has been modified since read, either by the user or by a linter.'), 'degisti');
  assert.equal(editNedeni('Found 2 matches of the string to replace, but replace_all is false.'), 'coklu');
  assert.equal(editNedeni('String to replace not found in file.'), 'bulunamadi');
});

test('zcodeOku: araç, edit nedeni, Bash sınıfı, token ve compaction özetini çıkarır', async (t) => {
  const dizin = gecici(t);
  const dbYolu = path.join(dizin, 'zcode.db');
  const db = new DatabaseSync(dbYolu);
  db.exec(`
    create table tool_usage (tool_name text, status text, retry_count integer, output_bytes integer, duration_ms integer, started_at integer, error_message text);
    create table turn_usage (started_at integer, input_tokens integer, output_tokens integer, reasoning_tokens integer, cache_read_input_tokens integer, model_request_count integer, tool_call_count integer);
    create table model_usage (started_at integer, input_tokens integer, cache_read_input_tokens integer);
    create table part (time_created integer, data text);
  `);
  const simdi = Date.now();
  const ekle = db.prepare('insert into tool_usage values (?, ?, 0, ?, 10, ?, ?)');
  ekle.run('Edit', 'completed', 100, simdi, null);
  ekle.run('Edit', 'failed', 0, simdi, 'File has not been read yet. Read it first before writing to it.');
  ekle.run('Bash', 'completed', 500, simdi, null);
  ekle.run('Read', 'completed', 200, simdi, null);
  db.prepare('insert into turn_usage values (?, 1000, 100, 50, 900, 2, 3)').run(simdi);
  db.prepare('insert into model_usage values (?, 1000, 900)').run(simdi);
  const part = db.prepare('insert into part values (?, ?)');
  part.run(simdi, JSON.stringify({ type: 'tool', tool: 'Bash', state: { input: { command: 'cat a.txt' }, output: 'a' } }));
  part.run(simdi, JSON.stringify({ type: 'tool', tool: 'Bash', state: { input: { command: 'git status' }, output: 'b' } }));
  part.run(simdi, JSON.stringify({ type: 'tool', tool: 'Edit', state: { input: { file_path: 'C:/proje/a.mjs' } } }));
  part.run(simdi, JSON.stringify({ type: 'tool', tool: 'Write', state: { input: { file_path: 'C:/proje/README.md' } } }));
  part.run(simdi, JSON.stringify({ type: 'compaction', auto: false, preCompactTokenCount: 600000, postCompactTokenCount: 5000 }));
  db.close();

  const sonuc = await zcodeOku(dbYolu, 7);
  assert.equal(sonuc.durum, 'ok');
  assert.equal(sonuc.araclar.Edit.cagri, 2);
  assert.equal(sonuc.araclar.Edit.hata, 1);
  assert.equal(sonuc.editNedenleri.okunmadi, 1);
  assert.equal(sonuc.bash.toplam, 2);
  assert.equal(sonuc.bash.okuma, 1);
  assert.equal(sonuc.bash.diger, 1);
  assert.equal(sonuc.kodDuzenleme, 1);
  assert.equal(sonuc.token.turn, 1);
  assert.equal(sonuc.token.modelIstegi, 2);
  assert.equal(sonuc.token.enBuyukIstek, 1000);
  assert.equal(sonuc.compaction.toplam, 1);
  assert.equal(sonuc.compaction.manuel, 1);
  assert.equal(sonuc.compaction.enBuyukOncesi, 600000);
});

test('opencodeOku: part ve message kayıtlarından araç ve token özetini çıkarır', async (t) => {
  const dizin = gecici(t);
  const dbYolu = path.join(dizin, 'opencode.db');
  const db = new DatabaseSync(dbYolu);
  db.exec(`
    create table part (time_created integer, data text);
    create table message (data text);
  `);
  const simdi = Date.now();
  const part = db.prepare('insert into part values (?, ?)');
  part.run(simdi, JSON.stringify({ type: 'tool', tool: 'bash', state: { status: 'completed', input: { command: 'grep x a.txt' }, output: 'a' } }));
  part.run(simdi, JSON.stringify({ type: 'tool', tool: 'edit', state: { status: 'error', output: 'File has been modified since read' } }));
  part.run(simdi, JSON.stringify({ type: 'tool', tool: 'read', state: { status: 'completed', output: 'b' } }));
  part.run(simdi, JSON.stringify({ type: 'compaction' }));
  db.prepare('insert into message values (?)').run(JSON.stringify({ role: 'assistant', tokens: { input: 1000, output: 10, reasoning: 5, cache: { read: 900, write: 100 } }, time: { created: simdi } }));
  db.close();

  const sonuc = await opencodeOku(dbYolu, 7);
  assert.equal(sonuc.durum, 'ok');
  assert.equal(sonuc.araclar.Bash.cagri, 1);
  assert.equal(sonuc.araclar.Edit.hata, 1);
  assert.equal(sonuc.editNedenleri.degisti, 1);
  assert.equal(sonuc.bash.arama, 1);
  assert.equal(sonuc.token.istekSayisi, 1);
  assert.equal(sonuc.token.girdi, 2000);
  assert.equal(sonuc.token.cacheOkuma, 900);
  assert.equal(sonuc.token.enBuyukIstek, 2000);
  assert.equal(sonuc.compaction.toplam, 1);
});

test('opencodeOku: session_part ve session_message şemasından araç ve token özetini çıkarır', async (t) => {
  const dizin = gecici(t);
  const dbYolu = path.join(dizin, 'opencode.db');
  const db = new DatabaseSync(dbYolu);
  db.exec(`
    create table session_part (message_id text, session_id text, ordinal integer, type text, call_id text, time_created integer, time_updated integer, data text);
    create table session_message (id text, session_id text, type text, seq integer, time_created integer, time_updated integer, data text);
  `);
  const simdi = Date.now();
  const part = db.prepare('insert into session_part (type, time_created, data) values (?, ?, ?)');
  part.run('tool', simdi, JSON.stringify({ type: 'tool', name: 'shell', state: { status: 'completed', input: { command: 'grep x a.txt' }, content: [{ type: 'text', text: 'a' }] } }));
  part.run('tool', simdi, JSON.stringify({ type: 'tool', name: 'edit', state: { status: 'error', input: {}, error: { type: 'unknown', message: 'File has been modified since read' } } }));
  part.run('tool', simdi, JSON.stringify({ type: 'tool', name: 'read', state: { status: 'completed', input: {}, content: [{ type: 'text', text: 'b' }] } }));
  part.run('compaction', simdi, JSON.stringify({ type: 'compaction' }));
  db.prepare('insert into session_message (type, time_created, data) values (?, ?, ?)').run('assistant', simdi, JSON.stringify({ tokens: { input: 1000, output: 10, reasoning: 5, cache: { read: 900 } }, time: { created: simdi } }));
  db.close();

  const sonuc = await opencodeOku(dbYolu, 7);
  assert.equal(sonuc.durum, 'ok');
  assert.equal(sonuc.araclar.Bash.cagri, 1);
  assert.equal(sonuc.araclar.Bash.bayt, 1);
  assert.equal(sonuc.araclar.Edit.hata, 1);
  assert.equal(sonuc.editNedenleri.degisti, 1);
  assert.equal(sonuc.bash.arama, 1);
  assert.equal(sonuc.token.istekSayisi, 1);
  assert.equal(sonuc.token.girdi, 1900);
  assert.equal(sonuc.compaction.toplam, 1);
});

test('opencodeOturumOku: yalnız verilen oturumun araç, kod düzenleme, token ve Code Mode MCP çağrılarını toplar', async (t) => {
  const dizin = gecici(t);
  const dbYolu = path.join(dizin, 'opencode.db');
  const db = new DatabaseSync(dbYolu);
  db.exec(`
    create table session_part (message_id text, session_id text, ordinal integer, type text, call_id text, time_created integer, time_updated integer, data text);
    create table session_message (id text, session_id text, type text, seq integer, time_created integer, time_updated integer, data text);
  `);
  const simdi = Date.now();
  const part = db.prepare('insert into session_part (session_id, type, time_created, data) values (?, ?, ?, ?)');
  const mesaj = db.prepare('insert into session_message (session_id, type, time_created, data) values (?, ?, ?, ?)');
  part.run('ses-a', 'tool', simdi, JSON.stringify({ type: 'tool', name: 'shell', state: { status: 'completed', input: { command: 'grep x a.txt' }, content: [{ type: 'text', text: 'a' }] } }));
  part.run('ses-a', 'tool', simdi, JSON.stringify({ type: 'tool', name: 'edit', state: { status: 'error', input: { path: 'C:/proje/a.mjs' }, error: { type: 'unknown', message: 'File has been modified since read' } } }));
  part.run('ses-a', 'tool', simdi, JSON.stringify({ type: 'tool', name: 'write', state: { status: 'completed', input: { path: 'C:/proje/b.cs', content: 'x' }, content: [{ type: 'text', text: 'ok' }] } }));
  part.run('ses-a', 'tool', simdi, JSON.stringify({ type: 'tool', name: 'execute', state: { status: 'completed', input: { code: 'const r = await tools["yerel-araclar"].ripwire({ eylem: "kod_ara" }); await tools.serena.get_symbols_overview({ relative_path: "a.mjs" }); return r;' }, content: [{ type: 'text', text: 'ok' }] } }));
  part.run('ses-a', 'compaction', simdi, JSON.stringify({ type: 'compaction' }));
  mesaj.run('ses-a', 'assistant', simdi, JSON.stringify({ tokens: { input: 1000, output: 10, reasoning: 5, cache: { read: 900 } }, time: { created: simdi } }));
  mesaj.run('ses-a', 'user', simdi, JSON.stringify({ time: { created: simdi } }));
  part.run('ses-b', 'tool', simdi, JSON.stringify({ type: 'tool', name: 'shell', state: { status: 'completed', input: { command: 'cat b.txt' }, content: [{ type: 'text', text: 'b' }] } }));
  mesaj.run('ses-b', 'assistant', simdi, JSON.stringify({ tokens: { input: 999, output: 99, reasoning: 9, cache: { read: 0 } }, time: { created: simdi } }));
  db.close();

  const sonuc = await opencodeOturumOku(dbYolu, 'ses-a');
  assert.equal(sonuc.durum, 'ok');
  assert.equal(sonuc.araclar.Bash.cagri, 1);
  assert.equal(sonuc.araclar.Edit.hata, 1);
  assert.equal(sonuc.araclar.Write.cagri, 1);
  assert.equal(sonuc.araclar.Execute.cagri, 1);
  assert.equal(sonuc.araclar['yerel-araclar.ripwire'].cagri, 1);
  assert.equal(sonuc.araclar['serena.get_symbols_overview'].cagri, 1);
  assert.equal(sonuc.editNedenleri.degisti, 1);
  assert.equal(sonuc.bash.arama, 1);
  assert.equal(sonuc.kodDuzenleme, 2);
  assert.equal(sonuc.token.turn, 1);
  assert.equal(sonuc.token.modelIstegi, 1);
  assert.equal(sonuc.token.istekSayisi, 1);
  assert.equal(sonuc.token.girdi, 1900);
  assert.equal(sonuc.token.aracCagrisi, 6);
  assert.equal(sonuc.compaction.toplam, 1);
});

test('opencodeOturumBul ve opencodeSonOturumBul: kimlik ve dizin eşleşmesiyle oturumu bulur', async (t) => {
  const dizin = gecici(t);
  const dbYolu = path.join(dizin, 'opencode.db');
  const db = new DatabaseSync(dbYolu);
  db.exec('create table session_v2 (id text, title text, directory text, time_created integer, time_updated integer);');
  const simdi = Date.now();
  db.prepare('insert into session_v2 values (?,?,?,?,?)').run('ses_a', 'A', 'C:\\is\\bir', simdi, simdi - 1000);
  db.prepare('insert into session_v2 values (?,?,?,?,?)').run('ses_b', 'B', 'C:/is/bir/', simdi, simdi);
  db.prepare('insert into session_v2 values (?,?,?,?,?)').run('ses_eski', 'E', 'C:/is/bir', simdi - 7 * 60 * 60 * 1000, simdi - 7 * 60 * 60 * 1000);
  db.close();

  assert.equal((await opencodeOturumBul(dbYolu, 'ses_b')).title, 'B');
  assert.equal(await opencodeOturumBul(dbYolu, 'yok'), null);
  assert.equal((await opencodeSonOturumBul(dbYolu, 'C:/is/bir', 6, { simdi })).id, 'ses_b');
  assert.equal(await opencodeSonOturumBul(dbYolu, 'C:/baska', 6, { simdi }), null);
});

test('kapanisOturumuBul: ZCode ve OpenCode arasında kimlik, dizin ve platform seçimini uygular', async (t) => {
  const dizin = gecici(t);
  const zcodeDb = path.join(dizin, 'zcode.db');
  const opencodeDb = path.join(dizin, 'opencode.db');
  const zdb = new DatabaseSync(zcodeDb);
  zdb.exec('create table session (id text, title text, directory text, time_created integer, time_updated integer);');
  const simdi = Date.now();
  zdb.prepare('insert into session values (?,?,?,?,?)').run('sess_z', 'Z', 'C:/is/bir', simdi, simdi - 2000);
  zdb.close();
  const odb = new DatabaseSync(opencodeDb);
  odb.exec('create table session_v2 (id text, title text, directory text, time_created integer, time_updated integer);');
  odb.prepare('insert into session_v2 values (?,?,?,?,?)').run('ses_o', 'O', 'C:/is/bir', simdi, simdi - 1000);
  odb.close();

  const ortak = { zcodeDb, opencodeDb, dizin: 'C:/is/bir', saat: 6, simdi };
  assert.deepEqual((await kapanisOturumuBul({ ...ortak, oturum: 'sess_z' })).platform, 'zcode');
  assert.deepEqual((await kapanisOturumuBul({ ...ortak, oturum: 'ses_o' })).platform, 'opencode');
  assert.equal((await kapanisOturumuBul({ ...ortak, oturum: 'yok' })), null);
  assert.equal((await kapanisOturumuBul(ortak)).platform, 'opencode');
  assert.equal((await kapanisOturumuBul({ ...ortak, platform: 'zcode' })).platform, 'zcode');
  assert.equal((await kapanisOturumuBul({ ...ortak, platform: 'opencode' })).platform, 'opencode');
  const yeniZ = new DatabaseSync(zcodeDb);
  yeniZ.prepare('update session set time_updated = ? where id = ?').run(simdi + 5000, 'sess_z');
  yeniZ.close();
  assert.equal((await kapanisOturumuBul(ortak)).platform, 'zcode');
});

test('kopruOku: zaman penceresindeki köprü çağrılarını sayar', (t) => {
  const dizin = gecici(t);
  const log = path.join(dizin, 'kopru.jsonl');
  const simdi = new Date().toISOString();
  const eski = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
  fs.writeFileSync(log, [
    JSON.stringify({ zaman: simdi, arac: 'ripwire', eylem: 'kod_ara', kod: 0, bayt: 100, sureMs: 10 }),
    JSON.stringify({ zaman: simdi, arac: 'trail', eylem: 'kontrol', kod: 1, bayt: 50, sureMs: 5 }),
    JSON.stringify({ zaman: eski, arac: 'ripwire', eylem: 'kod_ara', kod: 0, bayt: 999, sureMs: 10 })
  ].join('\n') + '\n');
  const sonuc = kopruOku(log, 7);
  assert.equal(sonuc.toplam, 2);
  assert.equal(sonuc.hata, 1);
  assert.equal(sonuc.araclar['ripwire/kod_ara'].cagri, 1);
});

test('antigravityOku: olmayan dizinde kaynak-yok döner', async (t) => {
  const dizin = gecici(t);
  const sonuc = await antigravityOku(path.join(dizin, 'yok'));
  assert.equal(sonuc.durum, 'kaynak-yok');
});

test('antigravityOku: metadata protobuf call alanından araç adlarını sayar', async (t) => {
  const dizin = gecici(t);
  const db = new DatabaseSync(path.join(dizin, 'konusma.db'));
  db.exec('create table steps (idx integer, step_type integer, metadata blob, step_payload blob);');
  const protobuf = (kimlik, ad, argsJson = '') => {
    const id = Buffer.from(kimlik, 'latin1');
    const adB = Buffer.from(ad, 'utf8');
    const parcalar = [Buffer.from([0x0a, id.length]), id, Buffer.from([0x12, adB.length]), adB];
    if (argsJson) {
      const jsonB = Buffer.from(argsJson, 'utf8');
      parcalar.push(Buffer.from([0x1a, jsonB.length]), jsonB);
    }
    return Buffer.concat(parcalar);
  };
  const ekle = db.prepare('insert into steps (idx, step_type, metadata, step_payload) values (?, ?, ?, ?)');
  ekle.run(0, 132, protobuf('call_1', 'read_file'), Buffer.alloc(0));
  ekle.run(1, 132, protobuf('call_2', 'mcp_fastsh_run'), Buffer.alloc(0));
  ekle.run(2, 15, protobuf('call_3', 'edit_file'), Buffer.alloc(0));
  ekle.run(3, 132, protobuf('call_4', 'call_mcp_tool', JSON.stringify({ ServerName: 'yerel-araclar', ToolName: 'yerel_durum' })), Buffer.alloc(0));
  db.close();
  const sonuc = await antigravityOku(dizin);
  assert.equal(sonuc.durum, 'kismi');
  assert.equal(sonuc.step, 4);
  assert.equal(sonuc.araclar.Read.cagri, 1);
  assert.equal(sonuc.araclar['mcp__fastsh__run'].cagri, 1);
  assert.equal(sonuc.araclar.Edit.cagri, 1);
  assert.equal(sonuc.araclar['mcp__yerel-araclar__yerel_durum'].cagri, 1);
});

test('antigravity oturum bulma ve kapanış ölçümü: summaries.db ve transcript.jsonl okunur', async (t) => {
  const dizin = gecici(t);
  const ozetDb = path.join(dizin, 'conversation_summaries.db');
  const brainKok = path.join(dizin, 'brain');
  const konusmaKok = path.join(dizin, 'conversations');
  const isDizini = path.join(dizin, 'is', 'bir');
  const simdi = Date.now();
  const db = new DatabaseSync(ozetDb);
  db.exec('create table conversation_summaries (conversation_id text primary key, title text, step_count integer, last_modified_time text, workspace_uris text);');
  db.prepare('insert into conversation_summaries values (?,?,?,?,?)').run(
    'ag-1',
    'AG Test',
    5,
    new Date(simdi).toISOString(),
    JSON.stringify([pathToFileURL(isDizini).href])
  );
  db.close();

  const kayit = await antigravityOturumBul(ozetDb, 'ag-1');
  assert.equal(kayit.title, 'AG Test');
  assert.equal((await antigravitySonOturumBul(ozetDb, isDizini, 6, { simdi })).id, 'ag-1');
  assert.equal((await kapanisOturumuBul({ zcodeDb: path.join(dizin, 'yok-z.db'), opencodeDb: path.join(dizin, 'yok-o.db'), antigravityOzetDb: ozetDb, dizin: isDizini, platform: 'antigravity', simdi })).platform, 'antigravity');

  const logYolu = path.join(brainKok, 'ag-1', '.system_generated', 'logs', 'transcript.jsonl');
  fs.mkdirSync(path.dirname(logYolu), { recursive: true });
  fs.writeFileSync(logYolu, [
    JSON.stringify({ type: 'USER_INPUT', content: 'test' }),
    JSON.stringify({
      type: 'PLANNER_RESPONSE',
      input_tokens: 1000,
      cache_read_tokens: 9000,
      output_tokens: 200,
      tool_calls: [
        { name: 'call_mcp_tool', args: { ServerName: '"yerel-araclar"', ToolName: '"yerel_durum"' } },
        { name: 'edit_file', args: { Path: '"C:/is/bir/a.mjs"' } }
      ]
    })
  ].join('\n') + '\n');

  const olcum = await antigravityOturumOku({ kok: konusmaKok, brainKok, oturumId: 'ag-1' });
  assert.equal(olcum.durum, 'ok');
  assert.equal(olcum.token.turn, 1);
  assert.equal(olcum.token.modelIstegi, 1);
  assert.equal(olcum.token.girdi, 10000);
  assert.equal(olcum.token.cacheOkuma, 9000);
  assert.equal(olcum.token.aracCagrisi, 2);
  assert.equal(olcum.kodDuzenleme, 1);
  assert.equal(olcum.araclar['mcp__yerel-araclar__yerel_durum'].cagri, 1);
  assert.equal(olcum.araclar.Edit.cagri, 1);
});

test('zcodeOturumOku: yalnız verilen oturumun kayıtlarını toplar', async (t) => {
  const dizin = gecici(t);
  const dbYolu = path.join(dizin, 'oturum.db');
  const db = new DatabaseSync(dbYolu);
  db.exec(`
    create table tool_usage (session_id text, tool_name text, status text, retry_count integer, output_bytes integer, duration_ms integer, started_at integer, error_message text);
    create table turn_usage (session_id text, started_at integer, input_tokens integer, output_tokens integer, reasoning_tokens integer, cache_read_input_tokens integer, model_request_count integer, tool_call_count integer);
    create table model_usage (session_id text, started_at integer, input_tokens integer, cache_read_input_tokens integer);
    create table part (session_id text, time_created integer, data text);
  `);
  const simdi = Date.now();
  const ekle = db.prepare('insert into tool_usage values (?, ?, ?, 0, ?, 10, ?, ?)');
  ekle.run('ses-a', 'Edit', 'completed', 10, simdi, null);
  ekle.run('ses-a', 'Bash', 'completed', 20, simdi, null);
  ekle.run('ses-b', 'Edit', 'completed', 999, simdi, null);
  db.prepare('insert into turn_usage values (?, ?, 100, 10, 5, 90, 2, 2)').run('ses-a', simdi);
  db.prepare('insert into turn_usage values (?, ?, 999, 99, 9, 999, 9, 9)').run('ses-b', simdi);
  db.prepare('insert into model_usage values (?, ?, 100, 90)').run('ses-a', simdi);
  db.prepare('insert into model_usage values (?, ?, 999, 999)').run('ses-b', simdi);
  db.prepare('insert into part values (?, ?, ?)').run('ses-a', simdi, JSON.stringify({ type: 'tool', tool: 'Bash', state: { input: { command: 'cat a' }, output: 'x' } }));
  db.prepare('insert into part values (?, ?, ?)').run('ses-b', simdi, JSON.stringify({ type: 'tool', tool: 'Bash', state: { input: { command: 'grep b' }, output: 'y' } }));
  db.close();

  const sonuc = await zcodeOturumOku(dbYolu, 'ses-a');
  assert.equal(sonuc.araclar.Edit.cagri, 1);
  assert.equal(sonuc.araclar.Bash.cagri, 1);
  assert.equal(sonuc.token.turn, 1);
  assert.equal(sonuc.token.girdi, 100);
  assert.equal(sonuc.bash.okuma, 1);
  assert.equal(sonuc.bash.arama, 0);
});

test('sonOturumBul: dizin eşleşen en son oturumu bulur', async (t) => {
  const dizin = gecici(t);
  const dbYolu = path.join(dizin, 'session.db');
  const db = new DatabaseSync(dbYolu);
  db.exec('create table session (id text, title text, directory text, time_created integer, time_updated integer);');
  const simdi = Date.now();
  db.prepare('insert into session values (?,?,?,?,?)').run('a', 'A', 'C:\\is\\bir', simdi, simdi - 1000);
  db.prepare('insert into session values (?,?,?,?,?)').run('b', 'B', 'C:/is/bir/', simdi, simdi);
  db.close();

  const oturum = await sonOturumBul(dbYolu, 'C:/is/bir', 6, { simdi });
  assert.equal(oturum.id, 'b');
});

test('kapanisMetni: araç tablosunu, toplamı ve sapma uyarılarını verir', () => {
  const metin = kapanisMetni({ id: 'sess_x', title: 'Görev' }, {
    araclar: { Bash: { cagri: 10, hata: 0 }, Read: { cagri: 2, hata: 0 }, Edit: { cagri: 1, hata: 1 } },
    bash: { toplam: 10, okuma: 6, arama: 2 },
    kodDuzenleme: 1,
    editNedenleri: { okunmadi: 1, degisti: 0, coklu: 0, bulunamadi: 0, diger: 0 },
    token: { turn: 1, modelIstegi: 120, aracCagrisi: 13, girdi: 1000000, cacheOkuma: 990000 },
    compaction: { toplam: 0 }
  });
  assert.match(metin, /KAPANIŞ ÖLÇÜMÜ/);
  assert.doesNotMatch(metin, /NASIL GELDİM/);
  assert.match(metin, /\| Araç \| Çağrı \| Tespit \|/);
  assert.match(metin, /\| serena \| 0 \| görev aracı; çağrılmadı \|/);
  assert.match(metin, /\| ripwire\/trail \(köprü\) \| 0 \| \*\*kaçırıldı\*\* \|/);
  assert.match(metin, /\| context7 \/ context-mode \| 0 \/ 0 \| sorgu yok; eşik altı \|/);
  assert.match(metin, /\| Bash \| 10 \| 6 okuma, 2 arama; \*\*Read yerine\*\* \|/);
  assert.match(metin, /\| Read \/ Edit \/ Write \| 2 \/ 1 \/ 0 \| 1 hata; okunmadı 1 \|/);
  assert.match(metin, /\*\*Toplam:\*\* 13 araç çağrısı \| 1 turn \| 120 model isteği \| 1,00M girdi \(%99,0 cache\) \| 0 compaction/);
  assert.match(metin, /Uyarı:.*köprü/);
  assert.match(metin, /Edit hata oranı %100 \(eşik %25\)/);
  assert.match(metin, /Bash'te yoğun/);
  assert.match(metin, /compaction yok/);
});

test('kapanisMetni: kod değişikliği yokken serena ve köprüyü sapma saymaz', () => {
  const metin = kapanisMetni({ id: 'sess_z' }, {
    araclar: { Bash: { cagri: 2, hata: 0 }, Edit: { cagri: 1, hata: 0 } },
    bash: { toplam: 2, okuma: 1, arama: 0 },
    kodDuzenleme: 0,
    token: { turn: 1, modelIstegi: 2, aracCagrisi: 3, girdi: 100, cacheOkuma: 0 },
    compaction: { toplam: 0 }
  });
  assert.match(metin, /\| serena \| 0 \| görev aracı; bu oturumda gerekmedi \|/);
  assert.match(metin, /\| ripwire\/trail \(köprü\) \| 0 \| kod değişikliği yok; gerekmedi \|/);
  assert.doesNotMatch(metin, /Uyarı:.*köprü/);
});

test('kapanisMetni: tablo dışı araçları Diğer satırında toplar', () => {
  const metin = kapanisMetni({ id: 'sess_y' }, {
    araclar: { Bash: { cagri: 1, hata: 0 }, 'mcp__docling__x': { cagri: 2, hata: 1 } },
    bash: { toplam: 1, okuma: 1, arama: 0 },
    token: { turn: 0, modelIstegi: 0, aracCagrisi: 3, girdi: 0, cacheOkuma: 0 },
    compaction: { toplam: 0 }
  });
  assert.match(metin, /\| Diğer \| 2 \| mcp__docling__x 2 \|/);
  assert.match(metin, /\*\*Toplam:\*\* 3 araç çağrısı/);
  assert.doesNotMatch(metin, /Uyarı:.*compaction/);
});

test('kapanisMetni: Toplam satır toplamından hesaplanır, Diğer adlarını eksiksiz listeler', () => {
  const metin = kapanisMetni({ id: 'sess_t' }, {
    araclar: {
      Bash: { cagri: 1, hata: 0 },
      'mcp__a__x': { cagri: 2, hata: 0 },
      'mcp__b__y': { cagri: 3, hata: 0 },
      'mcp__c__z': { cagri: 4, hata: 0 },
      'mcp__d__w': { cagri: 1, hata: 0 }
    },
    bash: { toplam: 1, okuma: 0, arama: 0 },
    token: { turn: 1, modelIstegi: 2, aracCagrisi: 99, girdi: 100, cacheOkuma: 0 },
    compaction: { toplam: 0 }
  });
  assert.match(metin, /\*\*Toplam:\*\* 11 araç çağrısı/);
  assert.match(metin, /\| Diğer \| 10 \| mcp__c__z 4, mcp__b__y 3, mcp__a__x 2, mcp__d__w 1 \|/);
});


test('kapanisMetni: kod değişikliği bilinmiyorken köprü sapma sayılmaz ve kapsam yazılır', () => {
  const metin = kapanisMetni({ id: 'sess_b' }, {
    araclar: { Bash: { cagri: 2, hata: 0 } },
    bash: { toplam: 2, okuma: 2, arama: 0 },
    token: { turn: 1, modelIstegi: 2, aracCagrisi: 2, girdi: 100, cacheOkuma: 0 },
    compaction: { toplam: 0 }
  });
  assert.match(metin, /\| ripwire\/trail \(köprü\) \| 0 \| [^|]*ölçülemedi/);
  assert.doesNotMatch(metin, /kaçırıldı/);
  assert.doesNotMatch(metin, /Uyarı:.*köprü/);
  assert.match(metin, /^Oturum: sess_b \(sess_b\) — ana oturum; alt ajan oturumları hariç; veritabanına yazılmış turlar; aktif tur henüz yazılmamış olabilir$/m);
});

test('kapanisMetni: Antigravity kapanışında kapsam transcript kayıtlarıdır', () => {
  const metin = kapanisMetni({ id: 'a1' }, { araclar: {}, token: {}, compaction: { toplam: 0 } }, 'antigravity');
  assert.match(metin, /alt ajan oturumları hariç; transcript kayıtları$/m);
});

test('kapanisMetni: trail ve ripwire çağrıları Diğer satırında yeniden sayılmaz', () => {
  const metin = kapanisMetni({ id: 'sess_k' }, {
    araclar: { 'mcp__yerel-araclar__ripwire': { cagri: 1, hata: 0 }, 'mcp__trail__trail_find_code': { cagri: 2, hata: 0 } },
    bash: { toplam: 0, okuma: 0, arama: 0 },
    kodDuzenleme: 1,
    token: { turn: 1, modelIstegi: 2, aracCagrisi: 3, girdi: 100, cacheOkuma: 0 },
    compaction: { toplam: 0 }
  });
  assert.match(metin, /\| ripwire\/trail \(köprü\) \| 3 \|/);
  assert.doesNotMatch(metin, /\| Diğer \|/);
});

test('kapanisMetni: ripwire adı köprü satırında sayılır, tablo toplamı tutarlı kalır', () => {
  const metin = kapanisMetni({ id: 'sess_r' }, {
    araclar: { ripwire: { cagri: 2, hata: 0 }, Bash: { cagri: 1, hata: 0 } },
    bash: { toplam: 1, okuma: 0, arama: 0 },
    token: { turn: 1, modelIstegi: 1, aracCagrisi: 99, girdi: 0, cacheOkuma: 0 },
    compaction: { toplam: 0 }
  });
  assert.match(metin, /\| ripwire\/trail \(köprü\) \| 2 \|/);
  assert.match(metin, /\*\*Toplam:\*\* 3 araç çağrısı/);
  assert.doesNotMatch(metin, /Uyarı:.*köprü/);
});

test('raporMetni: platform özetlerini tek metinde birleştirir', () => {
  const metin = raporMetni({
    gun: 7,
    platformlar: {
      zcode: { durum: 'ok', araclar: { Edit: { cagri: 2, hata: 1 } }, editNedenleri: { okunmadi: 1, degisti: 0, coklu: 0, bulunamadi: 0, diger: 0 }, bash: { toplam: 1, okuma: 1, arama: 0, diger: 0, bayt: 10 }, token: { turn: 1, modelIstegi: 2, uzunTurn: 0, girdi: 1000, cikti: 10, reasoning: 5, cacheOkuma: 900, enBuyukIstek: 1000, ortalamaIstek: 1000 }, compaction: { toplam: 0, otomatik: 0, manuel: 0 } }
    }
  });
  assert.match(metin, /zcode/);
  assert.match(metin, /edit nedenleri/);
  assert.match(metin, /bash/);
});
