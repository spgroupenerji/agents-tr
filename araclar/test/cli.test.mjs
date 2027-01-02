import test from 'node:test';
import { dosyaYaz as yaz } from './yardimci.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KOK = fileURLToPath(new URL('../..', import.meta.url));
const CLI = path.join(KOK, 'araclar', 'cli.mjs');

function geciciDizin(t, onek = 'cli-test-') {
  const dizin = fs.mkdtempSync(path.join(os.tmpdir(), onek));
  t.after(() => fs.rmSync(dizin, { recursive: true, force: true }));
  return dizin;
}


function stub(ad, govde) {
  return [
    "import fs from 'node:fs';",
    "import path from 'node:path';",
    'const args = process.argv.slice(2);',
    "fs.appendFileSync(process.env.STUB_LOG, JSON.stringify({ ad: '" + ad + "', args, cwd: process.cwd(), home: process.env.HOME, profile: process.env.USERPROFILE }) + '\\n');",
    govde
  ].join('\n');
}

function fixtureDepo(t, { etiket = 'v202612260900' } = {}) {
  const kok = geciciDizin(t, 'cli-depo-');
  const depo = path.join(kok, 'repo');
  yaz(path.join(depo, '.gitattributes'), '* text=auto eol=lf\n');
  const stubDosyalar = {
    'araclar/ajan-yaz.mjs': stub('ajan-yaz', [
      "if (args[0] === 'plan') { console.log('değişiklik: 1'); process.exit(0); }",
      "if (process.env.STUB_AJAN_FAIL === '1') { console.error('ajan hata'); process.exit(1); }",
      "const i = args.indexOf('--ev'); const ev = i >= 0 ? args[i + 1] : '';",
      "if (args[0] === 'uygula' && ev) { const hedef = path.join(ev, '.zcode', 'cli', 'config.json'); fs.mkdirSync(path.dirname(hedef), { recursive: true }); fs.writeFileSync(hedef, JSON.stringify({ stub: args }) + '\\n'); }"
    ].join('\n')),
    'araclar/serena-proje.mjs': stub('serena-proje', "if (process.env.STUB_SERENA_FAIL === '1') process.exit(1);"),
    'araclar/beceri-uyarla.mjs': stub('beceri-uyarla', "if (process.env.STUB_BECERI_YAZ === '1') { const kok = args[args.indexOf('--kok') + 1]; for (const [ad, goreli] of [['yeni-beceri', 'SKILL.md'], ['yeni-beceri', 'references/a.md'], ['eski-beceri', 'SKILL.md'], ['eski-beceri', 'references/b.md']]) { const hedef = path.join(kok, ad, goreli); fs.mkdirSync(path.dirname(hedef), { recursive: true }); fs.writeFileSync(hedef, goreli); } }"),
    'araclar/dogrula.mjs': stub('dogrula', "if (process.env.STUB_DOGRULA_FAIL === '1') { console.error('dogrula hata'); process.exit(1); } console.log('Doğrulama geçti');")
  };
  for (const [goreli, icerik] of Object.entries(stubDosyalar)) yaz(path.join(depo, goreli), icerik);
  for (const goreli of [
    'araclar/olcum.mjs',
    'araclar/temizle.mjs',
    'araclar/kapanis-denetle.mjs',
    'araclar/serena-proje.mjs',
    'araclar/beceri-uyarla.mjs',
    'araclar/surum.mjs'
  ]) {
    if (!fs.existsSync(path.join(depo, goreli))) yaz(path.join(depo, goreli), '// ' + goreli + '\n');
  }
  yaz(path.join(depo, 'araclar', 'tarayici', 'tarayici-fixture.mjs'), '// tarayici\n');
  yaz(path.join(depo, 'araclar', 'yerel', 'yerel-fixture.mjs'), '// yerel\n');
  yaz(path.join(depo, '01-yuklenecekler', 'arac-talimati.md'), 'talimat-fixture\n');
  const git = (args) => {
    const sonuc = spawnSync('git', args, { cwd: depo, encoding: 'utf8', env: { ...process.env, GIT_CONFIG_GLOBAL: path.join(kok, 'gitconfig'), GIT_CONFIG_NOSYSTEM: '1' } });
    assert.equal(sonuc.status, 0, sonuc.stderr + sonuc.stdout);
    return sonuc.stdout;
  };
  git(['init']);
  git(['config', 'user.name', 'cli-test']);
  git(['config', 'user.email', 'cli-test@ornek.yerel']);
  git(['add', '-A']);
  git(['commit', '-m', 'fixture']);
  git(['tag', etiket]);
  return { kok, depo, etiket };
}

function ortam(t, fixture) {
  const ev = geciciDizin(t, 'cli-ev-');
  const kok = geciciDizin(t, 'cli-kok-');
  const proje = geciciDizin(t, 'cli-proje-');
  const log = path.join(geciciDizin(t, 'cli-log-'), 'stub.log');
  return { ev, kok, proje, log, depo: fixture.depo, tag: fixture.etiket };
}

function cli(args, { log, env = {} } = {}) {
  const sonuc = spawnSync(process.execPath, [CLI, ...args], {
    cwd: KOK,
    encoding: 'utf8',
    env: { ...process.env, STUB_LOG: log, ...env }
  });
  return sonuc;
}

function logOku(log) {
  if (!fs.existsSync(log)) return [];
  return fs.readFileSync(log, 'utf8').trim().split('\n').filter(Boolean).map((s) => JSON.parse(s));
}

function syncArgs(o, ek = []) {
  return ['sync', '--depo', o.depo, '--tag', o.tag, '--ev', o.ev, '--kok', o.kok, '--proje', o.proje, '--platform', 'zcode', '--maskesiz', ...ek];
}

test('cli sync: runtime dosyalarını atomik kopyalar, durum dizinlerini korur, stub yazıcıları çağırır ve sürümü yazar', (t) => {
  const fixture = fixtureDepo(t);
  const o = ortam(t, fixture);
  yaz(path.join(o.kok, 'kullanim', 'durum.txt'), 'durum-koru\n');

  const r = cli(syncArgs(o, ['--json']), { log: o.log });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const rapor = JSON.parse(r.stdout);
  assert.equal(rapor.tag, o.tag);
  assert.equal(rapor.runtime.eklenen > 0, true);
  assert.equal(fs.readFileSync(path.join(o.kok, 'olcum.mjs'), 'utf8'), '// araclar/olcum.mjs\n');
  assert.equal(fs.readFileSync(path.join(o.kok, 'yerel', 'arac-talimati.md'), 'utf8'), 'talimat-fixture\n');
  assert.equal(fs.readFileSync(path.join(o.kok, 'yerel', 'yerel-fixture.mjs'), 'utf8'), '// yerel\n');
  assert.equal(fs.readFileSync(path.join(o.kok, 'tarayici', 'tarayici-fixture.mjs'), 'utf8'), '// tarayici\n');
  // Proje bölümü altyapısı (katalog, paketler, bölüm kayıt defteri) runtime kopyasına girmez; `agents-tr proje` paket içinden okur.
  assert.ok(!fs.existsSync(path.join(o.kok, 'proje-kur')));
  assert.ok(!fs.existsSync(path.join(o.kok, 'proje-kur.mjs')));
  assert.equal(fs.readFileSync(path.join(o.kok, 'surum.txt'), 'utf8').trim(), o.tag);
  assert.equal(fs.readFileSync(path.join(o.kok, 'kullanim', 'durum.txt'), 'utf8'), 'durum-koru\n');
  assert.ok(fs.existsSync(path.join(o.kok, 'kayit', 'araclar-tr-runtime.json')));
  assert.ok(fs.existsSync(path.join(o.ev, '.zcode', 'cli', 'config.json')));

  const adlar = logOku(o.log).map((k) => k.ad);
  assert.ok(adlar.includes('ajan-yaz'));
  assert.ok(adlar.includes('serena-proje'));
  assert.ok(adlar.includes('beceri-uyarla'));
  assert.ok(adlar.includes('dogrula'));
  const ajan = logOku(o.log).find((k) => k.ad === 'ajan-yaz');
  assert.equal(ajan.args[0], 'uygula');
  assert.ok(ajan.args.includes('--platform') && ajan.args[ajan.args.indexOf('--platform') + 1] === 'zcode');
  assert.ok(ajan.args.includes('--surum') && ajan.args[ajan.args.indexOf('--surum') + 1] === o.tag);
  assert.ok(ajan.args.includes('--kok') && path.resolve(ajan.args[ajan.args.indexOf('--kok') + 1]) === path.resolve(o.kok));
  const dogrula = logOku(o.log).find((k) => k.ad === 'dogrula');
  assert.ok(dogrula.args.includes('--cevre'));
  assert.ok(dogrula.args.includes('--platform') && dogrula.args[dogrula.args.indexOf('--platform') + 1] === 'zcode');
  const serena = logOku(o.log).find((k) => k.ad === 'serena-proje');
  assert.equal(serena.args[0], '--proje');
  assert.equal(path.resolve(serena.args[1]), path.resolve(o.proje));
  const beceri = logOku(o.log).find((k) => k.ad === 'beceri-uyarla');
  assert.ok(beceri.args.includes('--kok'));
  assert.equal(path.resolve(beceri.args[beceri.args.indexOf('--kok') + 1]), path.resolve(path.join(o.ev, '.agents', 'skills')));
});

test('cli sync --check: hiçbir dosya yazmaz, plan komutlarını çağırır ve değişiklikleri raporlar', (t) => {
  const fixture = fixtureDepo(t);
  const o = ortam(t, fixture);
  const r = cli(syncArgs(o, ['--check', '--json']), { log: o.log });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const rapor = JSON.parse(r.stdout);
  assert.equal(rapor.kuruCalisma, true);
  assert.equal(rapor.runtime.eklenen > 0, true);
  assert.equal(fs.existsSync(path.join(o.kok, 'olcum.mjs')), false);
  assert.equal(fs.existsSync(path.join(o.kok, 'surum.txt')), false);
  assert.equal(fs.existsSync(path.join(o.ev, '.zcode', 'cli', 'config.json')), false);
  const kayitlar = logOku(o.log);
  assert.equal(kayitlar.find((k) => k.ad === 'ajan-yaz').args[0], 'plan');
  assert.ok(kayitlar.find((k) => k.ad === 'serena-proje').args.includes('--kuru-calisma'));
  assert.ok(kayitlar.find((k) => k.ad === 'beceri-uyarla').args.includes('--kuru-calisma'));
  assert.equal(kayitlar.some((k) => k.ad === 'dogrula'), false);
});

test('cli sync: ikinci çalıştırma idempotenttir; eski yönetilen dosyayı manifestten siler', (t) => {
  const fixture = fixtureDepo(t);
  const o = ortam(t, fixture);
  let r = cli(syncArgs(o, ['--json']), { log: o.log });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  r = cli(syncArgs(o, ['--json']), { log: o.log });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const ikinci = JSON.parse(r.stdout);
  assert.equal(ikinci.runtime.eklenen, 0);
  assert.equal(ikinci.runtime.guncellenen, 0);
  assert.equal(ikinci.runtime.silinen, 0);

  yaz(path.join(o.kok, 'eski-yonetilen.mjs'), 'eski\n');
  const manifestYolu = path.join(o.kok, 'kayit', 'araclar-tr-runtime.json');
  const manifest = JSON.parse(fs.readFileSync(manifestYolu, 'utf8'));
  manifest.dosyalar = [...new Set([...(manifest.dosyalar || []), 'eski-yonetilen.mjs'])];
  fs.writeFileSync(manifestYolu, JSON.stringify(manifest, null, 2) + '\n');
  r = cli(syncArgs(o, ['--json']), { log: o.log });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.equal(fs.existsSync(path.join(o.kok, 'eski-yonetilen.mjs')), false);
});

test('cli sync: kirli kaynak repoda durur ve hiçbir şey yazmaz', (t) => {
  const fixture = fixtureDepo(t);
  const o = ortam(t, fixture);
  fs.writeFileSync(path.join(o.depo, 'araclar', 'olcum.mjs'), '// kirli\n');
  const r = cli(syncArgs(o), { log: o.log });
  assert.notEqual(r.status, 0);
  assert.match(r.stderr + r.stdout, /kirli|temiz değil/i);
  assert.equal(fs.existsSync(path.join(o.kok, 'olcum.mjs')), false);
});

test('cli sync: doğrulama hatasında snapshot geri yüklenir (eski runtime ve config)', (t) => {
  const fixture = fixtureDepo(t);
  const o = ortam(t, fixture);
  yaz(path.join(o.kok, 'olcum.mjs'), 'eski-runtime\n');
  yaz(path.join(o.ev, '.zcode', 'cli', 'config.json'), '{"eski":true}\n');
  const r = cli(syncArgs(o), { log: o.log, env: { STUB_DOGRULA_FAIL: '1' } });
  assert.notEqual(r.status, 0);
  assert.match(r.stderr + r.stdout, /dogrula hata|doğrulama/i);
  assert.equal(fs.readFileSync(path.join(o.kok, 'olcum.mjs'), 'utf8'), 'eski-runtime\n');
  assert.equal(fs.readFileSync(path.join(o.ev, '.zcode', 'cli', 'config.json'), 'utf8'), '{"eski":true}\n');
  assert.equal(fs.existsSync(path.join(o.kok, 'tarayici', 'tarayici-fixture.mjs')), false);
  assert.equal(fs.existsSync(path.join(o.kok, 'yerel', 'arac-talimati.md')), false);
  assert.equal(fs.existsSync(path.join(o.kok, 'surum.txt')), false);
  assert.equal(fs.existsSync(path.join(o.kok, 'yedek')), false);
});

test('cli sync: eski yedek dizinini ve .yedek- kalıntılarını temizler; kalıcı yedek bırakmaz', (t) => {
  const fixture = fixtureDepo(t);
  const o = ortam(t, fixture);
  yaz(path.join(o.kok, 'yedek', '20261219-181500', 'zcode__AGENTS.md'), 'eski\n');
  yaz(path.join(o.ev, '.zcode', 'cli', 'config.json.yedek-v202612190000-1'), 'eski\n');
  yaz(path.join(o.proje, '.serena', 'project.yml.yedek-v202612190000-1'), 'eski\n');
  const r = cli(syncArgs(o, ['--json']), { log: o.log });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.equal(fs.existsSync(path.join(o.kok, 'yedek')), false);
  assert.equal(fs.existsSync(path.join(o.ev, '.zcode', 'cli', 'config.json.yedek-v202612190000-1')), false);
  assert.equal(fs.existsSync(path.join(o.proje, '.serena', 'project.yml.yedek-v202612190000-1')), false);
  assert.equal(Object.hasOwn(JSON.parse(r.stdout), 'yedek'), false);
});

test('cli sync: doğrulama hatasında kurulumun yarattığı beceri dizini tamamen geri alınır, önceden var olan dizin korunur', (t) => {
  const fixture = fixtureDepo(t);
  const o = ortam(t, fixture);
  const beceriKok = path.join(o.ev, '.agents', 'skills');
  yaz(path.join(beceriKok, 'eski-beceri', 'SKILL.md'), 'eski\n');
  const r = cli(syncArgs(o), { log: o.log, env: { STUB_DOGRULA_FAIL: '1', STUB_BECERI_YAZ: '1' } });
  assert.notEqual(r.status, 0);
  assert.equal(fs.existsSync(path.join(beceriKok, 'yeni-beceri')), false);
  assert.equal(fs.existsSync(path.join(beceriKok, 'eski-beceri', 'SKILL.md')), true);
});

test('cli sync: beceri kökü yokken doğrulama hatası kurulumun yarattığı tüm beceri dizinlerini kaldırır', (t) => {
  const fixture = fixtureDepo(t);
  const o = ortam(t, fixture);
  const beceriKok = path.join(o.ev, '.agents', 'skills');
  const r = cli(syncArgs(o), { log: o.log, env: { STUB_DOGRULA_FAIL: '1', STUB_BECERI_YAZ: '1' } });
  assert.notEqual(r.status, 0);
  assert.deepEqual(fs.existsSync(beceriKok) ? fs.readdirSync(beceriKok) : [], []);
});

test('cli status: salt okunur rapor verir; doctor dogrula çıkışını taşır', (t) => {
  const fixture = fixtureDepo(t);
  const o = ortam(t, fixture);
  let r = cli(syncArgs(o, ['--json']), { log: o.log });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  yaz(path.join(o.kok, 'kurulum-durum.json'), JSON.stringify({
    surum: 1,
    opsiyoneller: ['officecli', 'obsidian-skills'],
    bilesenler: { context7: { surum: '1.0.0' } },
    tarayici: { durum: 'korundu' }
  }, null, 2) + '\n');
  r = cli(['status', '--depo', o.depo, '--ev', o.ev, '--kok', o.kok, '--proje', o.proje, '--platform', 'zcode', '--maskesiz', '--json'], { log: o.log });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const durum = JSON.parse(r.stdout);
  assert.equal(durum.temiz, true);
  assert.equal(durum.tag, o.tag);
  assert.equal(durum.runtime.eklenecek, 0);
  assert.equal(durum.runtime.guncellenecek, 0);
  r = cli(['status', '--depo', o.depo, '--ev', o.ev, '--kok', o.kok, '--proje', o.proje, '--platform', 'zcode', '--maskesiz'], { log: o.log });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /Kurulum: 1 kayıtlı bileşen — opsiyonel: officecli, obsidian-skills/);
  assert.match(r.stdout, /Tarayıcı: korundu/);
  assert.doesNotMatch(r.stdout, /opsiyonel: hic|0 satır işlendi/);

  r = cli(['doctor', '--depo', o.depo, '--ev', o.ev, '--kok', o.kok, '--platform', 'zcode'], { log: o.log });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  r = cli(['doctor', '--depo', o.depo, '--ev', o.ev, '--kok', o.kok, '--platform', 'zcode'], { log: o.log, env: { STUB_DOGRULA_FAIL: '1' } });
  assert.notEqual(r.status, 0);
});

test('cli init: kalıcı klon tüm yayın etiketlerini getirir; sığ klon yalnız seçilen etiketi getirir', (t) => {
  const IKINCI_ETIKET = 'v202612270900';
  const fixture = fixtureDepo(t);
  const git = (args) => {
    const sonuc = spawnSync('git', args, { cwd: fixture.depo, encoding: 'utf8', env: { ...process.env, GIT_CONFIG_GLOBAL: path.join(fixture.kok, 'gitconfig'), GIT_CONFIG_NOSYSTEM: '1' } });
    assert.equal(sonuc.status, 0, sonuc.stderr + sonuc.stdout);
    return sonuc.stdout;
  };
  yaz(path.join(fixture.depo, 'ikinci.md'), 'ikinci\n');
  git(['add', '-A']);
  git(['commit', '-m', 'ikinci']);
  git(['tag', IKINCI_ETIKET]);
  const klon = path.join(geciciDizin(t, 'cli-klon-'), 'agents-tr-repo');
  const log = path.join(geciciDizin(t, 'cli-log-'), 'stub.log');
  const r = cli(['init', '--depo', klon, '--kaynak', pathToFileURL(fixture.depo).href, '--tag', IKINCI_ETIKET, '--ev', geciciDizin(t, 'cli-ev-'), '--kok', geciciDizin(t, 'cli-kok-'), '--proje', geciciDizin(t, 'cli-proje-'), '--platform', 'zcode', '--shim-yok', '--maskesiz', '--json'], { log });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const etiketler = spawnSync('git', ['tag', '--list'], { cwd: klon, encoding: 'utf8' }).stdout.trim().split('\n').sort();
  assert.deepEqual(etiketler, [fixture.etiket, IKINCI_ETIKET].sort());
});

test('cli init: etiketli kalıcı klon açar, runtime ve configleri senkronlar, şim etiketlemeyi seçer', (t) => {
  const fixture = fixtureDepo(t);
  const ev = geciciDizin(t, 'cli-ev-');
  const kok = geciciDizin(t, 'cli-kok-');
  const proje = geciciDizin(t, 'cli-proje-');
  const klon = path.join(geciciDizin(t, 'cli-klon-'), 'agents-tr-repo');
  const log = path.join(geciciDizin(t, 'cli-log-'), 'stub.log');
  let r = cli(['init', '--depo', klon, '--kaynak', fixture.depo, '--tag', fixture.etiket, '--ev', ev, '--kok', kok, '--proje', proje, '--platform', 'zcode', '--shim-yok', '--maskesiz', '--json'], { log });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const rapor = JSON.parse(r.stdout);
  assert.equal(rapor.tag, fixture.etiket);
  assert.equal(fs.existsSync(path.join(klon, '.git')), true);
  assert.equal(spawnSync('git', ['status', '--porcelain'], { cwd: klon, encoding: 'utf8' }).stdout.trim(), '');
  assert.equal(fs.readFileSync(path.join(kok, 'olcum.mjs'), 'utf8'), '// araclar/olcum.mjs\n');
  assert.equal(fs.readFileSync(path.join(kok, 'surum.txt'), 'utf8').trim(), fixture.etiket);

  const ikinciKlon = path.join(geciciDizin(t, 'cli-klon2-'), 'agents-tr-repo');
  r = cli(['init', '--depo', ikinciKlon, '--kaynak', fixture.depo, '--ev', ev, '--kok', kok, '--proje', proje, '--platform', 'zcode', '--shim-yok', '--maskesiz', '--json'], { log });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.equal(JSON.parse(r.stdout).tag, fixture.etiket);
});

test('cli init --check: plan döndürür; kalıcı klon, surum.txt ve config yazmaz', (t) => {
  const fixture = fixtureDepo(t);
  const ev = geciciDizin(t, 'cli-ev-');
  const kok = geciciDizin(t, 'cli-kok-');
  const proje = geciciDizin(t, 'cli-proje-');
  const klon = path.join(geciciDizin(t, 'cli-klon-'), 'agents-tr-repo');
  const log = path.join(geciciDizin(t, 'cli-log-'), 'stub.log');
  const r = cli(['init', '--check', '--depo', klon, '--kaynak', fixture.depo, '--tag', fixture.etiket, '--ev', ev, '--kok', kok, '--proje', proje, '--platform', 'zcode', '--shim-yok', '--maskesiz', '--json'], { log });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const rapor = JSON.parse(r.stdout);
  assert.equal(rapor.kuruCalisma, true);
  assert.equal(rapor.tag, fixture.etiket);
  assert.equal(fs.existsSync(klon), false);
  assert.equal(fs.existsSync(path.join(kok, 'surum.txt')), false);
  assert.equal(fs.existsSync(path.join(ev, '.zcode', 'cli', 'config.json')), false);
});

test('cli sync: kalıcı klonun origin etiketlerini çeker ve yeni etikete geçer', (t) => {
  const fixture = fixtureDepo(t);
  const ev = geciciDizin(t, 'cli-ev-');
  const kok = geciciDizin(t, 'cli-kok-');
  const proje = geciciDizin(t, 'cli-proje-');
  const klon = path.join(geciciDizin(t, 'cli-klon-'), 'agents-tr-repo');
  const log = path.join(geciciDizin(t, 'cli-log-'), 'stub.log');
  let r = cli(['init', '--depo', klon, '--kaynak', fixture.depo, '--tag', fixture.etiket, '--ev', ev, '--kok', kok, '--proje', proje, '--platform', 'zcode', '--shim-yok', '--maskesiz', '--json'], { log });
  assert.equal(r.status, 0, r.stdout + r.stderr);

  fs.writeFileSync(path.join(fixture.depo, 'araclar', 'olcum.mjs'), '// yeni\n');
  const gitEnv = { ...process.env, GIT_CONFIG_GLOBAL: path.join(fixture.kok, 'gitconfig'), GIT_CONFIG_NOSYSTEM: '1' };
  for (const args of [['add', '-A'], ['commit', '-m', 'yeni'], ['tag', 'v202612260901']]) {
    const sonuc = spawnSync('git', args, { cwd: fixture.depo, encoding: 'utf8', env: gitEnv });
    assert.equal(sonuc.status, 0, sonuc.stderr + sonuc.stdout);
  }
  r = cli(['sync', '--depo', klon, '--ev', ev, '--kok', kok, '--proje', proje, '--platform', 'zcode', '--maskesiz', '--json'], { log });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const rapor = JSON.parse(r.stdout);
  assert.equal(rapor.tag, 'v202612260901');
  assert.equal(fs.readFileSync(path.join(kok, 'olcum.mjs'), 'utf8'), '// yeni\n');
  assert.equal(fs.readFileSync(path.join(kok, 'surum.txt'), 'utf8').trim(), 'v202612260901');
});

test('cli sync --kuru-calisma: takma ad da kuru çalıştırır, hiçbir dosya yazmaz', (t) => {
  const fixture = fixtureDepo(t);
  const o = ortam(t, fixture);
  const r = cli(syncArgs(o, ['--kuru-calisma', '--json']), { log: o.log });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.equal(JSON.parse(r.stdout).kuruCalisma, true);
  assert.equal(fs.existsSync(path.join(o.kok, 'olcum.mjs')), false);
  assert.equal(fs.existsSync(path.join(o.kok, 'surum.txt')), false);
  assert.equal(fs.existsSync(path.join(o.ev, '.zcode', 'cli', 'config.json')), false);
});

test('cli runtime --kuru-calisma: takma ad da kuru çalıştırır, hiçbir dosya yazmaz', (t) => {
  const fixture = fixtureDepo(t);
  const ev = geciciDizin(t, 'cli-runtime-ev-');
  const kok = geciciDizin(t, 'cli-runtime-kok-');
  const log = path.join(geciciDizin(t, 'cli-runtime-log-'), 'stub.log');
  const r = cli(['runtime', '--depo', fixture.depo, '--ev', ev, '--kok', kok, '--tag', fixture.etiket, '--kuru-calisma', '--maskesiz', '--json'], { log });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.equal(JSON.parse(r.stdout).kuruCalisma, true);
  assert.equal(fs.existsSync(path.join(kok, 'olcum.mjs')), false);
  assert.equal(fs.existsSync(path.join(kok, 'surum.txt')), false);
});

test('cli runtime: yalnız runtime kopyalar, config yazmaz; --check hiçbir şey yazmaz', (t) => {
  const fixture = fixtureDepo(t);
  const ev = geciciDizin(t, 'cli-runtime-ev-');
  const kok = geciciDizin(t, 'cli-runtime-kok-');
  const log = path.join(geciciDizin(t, 'cli-runtime-log-'), 'stub.log');
  let r = cli(['runtime', '--depo', fixture.depo, '--ev', ev, '--kok', kok, '--tag', fixture.etiket, '--check', '--maskesiz', '--json'], { log });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const plan = JSON.parse(r.stdout);
  assert.equal(plan.kuruCalisma, true);
  assert.ok(plan.runtime.eklenen > 0);
  assert.equal(fs.existsSync(path.join(kok, 'olcum.mjs')), false);
  assert.equal(fs.existsSync(path.join(kok, 'surum.txt')), false);

  r = cli(['runtime', '--depo', fixture.depo, '--ev', ev, '--kok', kok, '--tag', fixture.etiket, '--maskesiz', '--json'], { log });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const rapor = JSON.parse(r.stdout);
  assert.equal(rapor.tag, fixture.etiket);
  assert.equal(fs.readFileSync(path.join(kok, 'olcum.mjs'), 'utf8'), '// araclar/olcum.mjs\n');
  assert.equal(fs.readFileSync(path.join(kok, 'surum.txt'), 'utf8').trim(), fixture.etiket);
  assert.ok(fs.existsSync(path.join(kok, 'kayit', 'araclar-tr-runtime.json')));
  assert.equal(fs.existsSync(path.join(ev, '.zcode', 'cli', 'config.json')), false);
  assert.equal(logOku(log).length, 0);
});

test('cli geri-bildir: --hazirla yerel kopya ve hazır bağlantı üretir; kullanım metni komutu anar', (t) => {
  const ev = geciciDizin(t, 'cli-gb-');
  const log = path.join(geciciDizin(t, 'cli-gb-log-'), 'stub.log');
  const dosya = path.join(ev, 'hata.log');
  fs.writeFileSync(dosya, 'HATA: örnek token=ghp_abcdefghijklmnopqrstuvwxyz0123456789\n', 'utf8');
  const sonuc = cli(['geri-bildir', '--hazirla', '--konu', 'Deneme', '--ev', ev, dosya], { log });
  assert.equal(sonuc.status, 0, sonuc.stderr);
  assert.match(sonuc.stdout, /hazır bağlantı: https:\/\/github\.com\/spgroupenerji\/agents-tr\/issues\/new\?/);
  assert.match(sonuc.stdout, /yerel kopya: %USERPROFILE%/);
  const yollar = fs.readdirSync(path.join(ev, '.agents', 'agents-tr', 'geri-bildir'));
  assert.ok(yollar.some((ad) => ad.endsWith('.json')));
  const md = fs.readFileSync(path.join(ev, '.agents', 'agents-tr', 'geri-bildir', yollar.find((ad) => ad.endsWith('.md'))), 'utf8');
  assert.doesNotMatch(md, /ghp_abcdef/);
  assert.match(md, /\[MASKELI\]/);
  const yardim = cli(['--help']);
  assert.match(yardim.stdout, /geri-bildir/);
  assert.equal(logOku(log).length, 0);
});
