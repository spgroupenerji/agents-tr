import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { katalogOku, kayitBul, planCikar, kur, durum, kaldir, temizle, calistirVarsayilan } from '../proje-kur.mjs';

function gecici(t) {
  const dizin = fs.mkdtempSync(path.join(os.tmpdir(), 'proje-kur-'));
  t.after(() => fs.rmSync(dizin, { recursive: true, force: true }));
  return dizin;
}

function beceriDeposu(kok, ad) {
  const dizin = path.join(kok, ad);
  fs.mkdirSync(dizin, { recursive: true });
  fs.writeFileSync(path.join(dizin, 'SKILL.md'), '---\nname: ' + ad + '\n---\n', 'utf8');
  execFileSync('git', ['init', '-q'], { cwd: kok });
  execFileSync('git', ['add', '.'], { cwd: kok });
  execFileSync('git', ['-c', 'user.name=test', '-c', 'user.email=test@example.com', 'commit', '-q', '-m', 'ilk'], { cwd: kok });
  return kok;
}

function katalogYaz(kok, kayitlar) {
  const yol = path.join(kok, 'katalog.json');
  fs.writeFileSync(yol, JSON.stringify({ surum: 1, kayitlar }, null, 2), 'utf8');
  return yol;
}

function sahteCalistir() {
  const cagrilar = [];
  const calistir = (komut, args, secenekler = {}) => {
    cagrilar.push({ komut, args, cwd: secenekler.cwd });
    if (komut === 'yanlis' || args.includes('yanlis')) throw new Error('sahte hata');
    return '';
  };
  return { cagrilar, calistir };
}

function venvKomutuOlustur(proje, ad) {
  const dizin = process.platform === 'win32'
    ? path.join(proje, '.agents', 'araclar', 'venv', 'Scripts')
    : path.join(proje, '.agents', 'araclar', 'venv', 'bin');
  fs.mkdirSync(dizin, { recursive: true });
  fs.writeFileSync(path.join(dizin, ad + (process.platform === 'win32' ? '.exe' : '')), '', 'utf8');
}

test('calistirVarsayilan: npm komutu gerçek npm sürümünü döndürür', () => {
  const cikti = String(calistirVarsayilan('npm', ['--version'], { encoding: 'utf8' }));
  assert.match(cikti.trim(), /^\d+\.\d+\.\d+/);
});

test('katalogOku: kayıtları doğrular; yinelenen ad, eksik adım ve @latest reddedilir', (t) => {
  const kok = gecici(t);
  const gecerli = katalogYaz(kok, [{ ad: 'demo', repo: 'https://ornek/demo', adimlar: [{ tip: 'komut', komut: ['true'] }] }]);
  assert.equal(katalogOku(gecerli).kayitlar.length, 1);
  const yinelenen = katalogYaz(kok, [
    { ad: 'demo', adimlar: [{ tip: 'komut', komut: ['true'] }] },
    { ad: 'demo', adimlar: [{ tip: 'komut', komut: ['true'] }] }
  ]);
  assert.throws(() => katalogOku(yinelenen), /yinelenen ad/);
  const adsiz = katalogYaz(kok, [{ ad: '', adimlar: [{ tip: 'komut', komut: ['true'] }] }]);
  assert.throws(() => katalogOku(adsiz), /adsız/);
  const adimsiz = katalogYaz(kok, [{ ad: 'demo', adimlar: [] }]);
  assert.throws(() => katalogOku(adimsiz), /adımsız/);
  const yüzen = katalogYaz(kok, [{ ad: 'demo', adimlar: [{ tip: 'komut', komut: ['npx', 'paket@latest'] }] }]);
  assert.throws(() => katalogOku(yüzen), /@latest/);
  const kotuProtokol = katalogYaz(kok, [{ ad: 'demo', adimlar: [{ tip: 'mcp', ad: 'm', komut: 'x', protokol: 'auto' }], dogrula: [{ tip: 'mcp', ad: 'm' }] }]);
  assert.throws(() => katalogOku(kotuProtokol), /protokol/);
  const disariHedef = katalogYaz(kok, [{ ad: 'demo', adimlar: [{ tip: 'indir', url: 'https://ornek/x', hedef: '../disari.bin', sha256: 'a'.repeat(64) }] }]);
  assert.throws(() => katalogOku(disariHedef), /göreli hedef/);
  const kabukSpec = katalogYaz(kok, [{ ad: 'demo', adimlar: [{ tip: 'npm', spec: 'paket@1.0.0 & calc' }] }]);
  assert.throws(() => katalogOku(kabukSpec), /güvenli olmalı/);
  const disariCwd = katalogYaz(kok, [{ ad: 'demo', adimlar: [{ tip: 'komut', komut: ['true'], cwd: '../disari' }] }]);
  assert.throws(() => katalogOku(disariCwd), /cwd göreli/);
});

test('kayitBul: ad, takma ad ve repo URL ile bulur', (t) => {
  const kok = gecici(t);
  const katalog = katalogOku(katalogYaz(kok, [{ ad: 'geo', takmaAdlar: ['g'], repo: 'https://ornek/geo', adimlar: [{ tip: 'komut', komut: ['true'] }] }]));
  assert.equal(kayitBul(katalog, 'geo').ad, 'geo');
  assert.equal(kayitBul(katalog, 'g').ad, 'geo');
  assert.equal(kayitBul(katalog, 'https://ornek/geo/').ad, 'geo');
  assert.equal(kayitBul(katalog, 'yok'), null);
});

test('kur: kopyala adımı beceriyi yükler, manifest yazar ve ikinci çalıştırma atlanır', async (t) => {
  const kok = gecici(t);
  const kaynak = beceriDeposu(path.join(kok, 'kaynak'), 'demo');
  const proje = path.join(kok, 'proje');
  fs.mkdirSync(proje, { recursive: true });
  const kayit = {
    ad: 'demo',
    repo: kaynak,
    adimlar: [{ tip: 'kopyala', repo: kaynak, yol: 'demo', beceri: 'demo' }],
    dogrula: [{ tip: 'dosya', yol: '.agents/skills/demo/SKILL.md' }]
  };
  const { calistir } = sahteCalistir();
  const sonuc = await kur({ kayit, proje, platform: 'zcode', calistir });
  assert.equal(sonuc.durum, 'kuruldu');
  assert.ok(fs.existsSync(path.join(proje, '.agents', 'skills', 'demo', 'SKILL.md')));
  const manifest = JSON.parse(fs.readFileSync(path.join(proje, '.agents', 'tr-yukleme.json'), 'utf8'));
  assert.deepEqual(manifest.paketler.demo.beceriler, ['demo']);
  const ikinci = await kur({ kayit, proje, platform: 'zcode', calistir });
  assert.equal(ikinci.durum, 'zaten-yuklu');
  const guncel = await kur({ kayit, proje, platform: 'zcode', calistir, guncelle: true });
  assert.equal(guncel.durum, 'kuruldu');
  assert.equal(durum({ proje, platform: 'zcode' })[0].eksik.length, 0);
  const silme = kaldir({ ad: 'demo', proje, platform: 'zcode', calistir });
  assert.deepEqual(silme.silinen, ['demo']);
  assert.ok(!fs.existsSync(path.join(proje, '.agents', 'skills', 'demo')));
});

test('kur: pip ve mcp adımları venv yolunu ve proje MCP girdisini yazar', async (t) => {
  const kok = gecici(t);
  const proje = path.join(kok, 'proje');
  fs.mkdirSync(proje, { recursive: true });
  venvKomutuOlustur(proje, 'demo-mcp');
  const kayit = {
    ad: 'demo-mcp-paketi',
    repo: 'https://ornek/demo',
    adimlar: [
      { tip: 'pip', spec: 'demo-paket==1.2.3', venv: '.agents/araclar/venv' },
      { tip: 'mcp', ad: 'demo-mcp', venv: '.agents/araclar/venv', komut: 'demo-mcp' }
    ],
    dogrula: [{ tip: 'json', dosya: '.zcode/config.json', yol: 'mcp.servers.demo-mcp.command' }]
  };
  const { cagrilar, calistir } = sahteCalistir();
  const sonuc = await kur({ kayit, proje, platform: 'zcode', calistir });
  assert.equal(sonuc.durum, 'kuruldu');
  assert.ok(cagrilar.some((c) => c.args.includes('install') && c.args.includes('demo-paket==1.2.3')));
  const yapilandirma = JSON.parse(fs.readFileSync(path.join(proje, '.zcode', 'config.json'), 'utf8'));
  assert.equal(yapilandirma.mcp.servers['demo-mcp'].type, 'stdio');
  assert.equal(yapilandirma.mcp.servers['demo-mcp'].enabled, true);
  assert.ok(yapilandirma.mcp.servers['demo-mcp'].command.includes('demo-mcp'));
  const manifest = JSON.parse(fs.readFileSync(path.join(proje, '.agents', 'tr-yukleme.json'), 'utf8'));
  assert.equal(manifest.paketler['demo-mcp-paketi'].tur, 'proje-kur');
  assert.equal(manifest.paketler['demo-mcp-paketi'].surum, '1.2.3');
  assert.deepEqual(manifest.paketler['demo-mcp-paketi'].pipPaketleri, [{ paket: 'demo-paket', venv: '.agents/araclar/venv' }]);
  const silme = kaldir({ ad: 'demo-mcp-paketi', proje, platform: 'zcode', calistir });
  assert.ok(silme.silinen.includes('mcp:demo-mcp'));
  assert.ok(cagrilar.some((c) => c.args.includes('uninstall') && c.args.includes('demo-paket')));
  const silinmis = JSON.parse(fs.readFileSync(path.join(proje, '.zcode', 'config.json'), 'utf8'));
  assert.equal(silinmis.mcp.servers['demo-mcp'], undefined);
});

test('kur: OpenCode MCP girdisi yerel şema, environment ve açık protocol ile yazılır', async (t) => {
  const kok = gecici(t);
  const proje = path.join(kok, 'proje');
  fs.mkdirSync(proje, { recursive: true });
  fs.writeFileSync(path.join(proje, 'opencode.json'), '{}\n');
  venvKomutuOlustur(proje, 'demo-mcp');
  const kayit = {
    ad: 'demo-mcp-paketi',
    repo: 'https://ornek/demo',
    adimlar: [
      { tip: 'pip', spec: 'demo-paket==1.2.3', venv: '.agents/araclar/venv' },
      { tip: 'mcp', ad: 'demo-mcp', venv: '.agents/araclar/venv', komut: 'demo-mcp', env: { DEMO: '1' } }
    ],
    dogrula: [{ tip: 'json', dosya: 'opencode.json', yol: 'mcp.servers.demo-mcp.protocol' }]
  };
  const { calistir } = sahteCalistir();
  const sonuc = await kur({ kayit, proje, platform: 'opencode', calistir });
  assert.equal(sonuc.durum, 'kuruldu');
  const yapilandirma = JSON.parse(fs.readFileSync(path.join(proje, 'opencode.json'), 'utf8'));
  const girdi = yapilandirma.mcp.servers['demo-mcp'];
  assert.equal(girdi.type, 'local');
  assert.equal(girdi.enabled, true);
  assert.equal(girdi.protocol, 'legacy');
  assert.ok(Array.isArray(girdi.command));
  assert.ok(girdi.command[0].includes('demo-mcp'));
  assert.deepEqual(girdi.environment, { DEMO: '1' });
  assert.equal(girdi.env, undefined);
  const silme = kaldir({ ad: 'demo-mcp-paketi', proje, platform: 'opencode', calistir });
  assert.ok(silme.silinen.includes('mcp:demo-mcp'));
  const silinmis = JSON.parse(fs.readFileSync(path.join(proje, 'opencode.json'), 'utf8'));
  assert.equal(silinmis.mcp.servers['demo-mcp'], undefined);
});

test('proje-kur: skills-yukle kaydıyla ad çakışmasını ve kaldırmayı reddeder', async (t) => {
  const kok = gecici(t);
  const proje = path.join(kok, 'proje');
  fs.mkdirSync(path.join(proje, '.agents'), { recursive: true });
  const manifest = { surum: 1, paketler: { video: { tur: 'skills-yukle', beceriler: ['brag'], ozetler: {} } } };
  fs.writeFileSync(path.join(proje, '.agents', 'tr-yukleme.json'), JSON.stringify(manifest), 'utf8');
  const kayit = { ad: 'video', repo: 'https://ornek/video', adimlar: [{ tip: 'komut', komut: ['true'] }] };
  const { calistir } = sahteCalistir();
  await assert.rejects(() => kur({ kayit, proje, platform: 'zcode', calistir }), /skills-yukle paketine ait/);
  const korunan = JSON.parse(fs.readFileSync(path.join(proje, '.agents', 'tr-yukleme.json'), 'utf8'));
  assert.equal(korunan.paketler.video.tur, 'skills-yukle');
  assert.deepEqual(korunan.paketler.video.beceriler, ['brag']);
  assert.throws(() => kaldir({ ad: 'video', proje, platform: 'zcode', calistir }), /skills-yukle paketine ait/);
});

test('proje-kur: temizle yalnız kendi kayıtlarını siler, skills-yukle kaydını korur', (t) => {
  const kok = gecici(t);
  const proje = path.join(kok, 'proje');
  fs.mkdirSync(path.join(proje, '.agents'), { recursive: true });
  const manifest = { surum: 1, paketler: {
    demo: { tur: 'proje-kur', beceriler: [], mcp: [], pipPaketleri: [], npmPaketleri: [], indirilenler: [], ozetler: {} },
    video: { tur: 'skills-yukle', beceriler: ['brag'], ozetler: {} }
  } };
  fs.writeFileSync(path.join(proje, '.agents', 'tr-yukleme.json'), JSON.stringify(manifest), 'utf8');
  const { calistir } = sahteCalistir();
  const sonuc = temizle({ proje, platform: 'zcode', calistir });
  assert.ok(sonuc.atlanan.some((a) => a.ad === 'video' && a.neden === 'skills-yukle-kaydi'));
  const sonra = JSON.parse(fs.readFileSync(path.join(proje, '.agents', 'tr-yukleme.json'), 'utf8'));
  assert.equal(sonra.paketler.demo, undefined);
  assert.ok(sonra.paketler.video);
});

test('kur: doğrulama hatası manifestte işaretlenir ve hata fırlatılır', async (t) => {
  const kok = gecici(t);
  const proje = path.join(kok, 'proje');
  fs.mkdirSync(proje, { recursive: true });
  const kayit = {
    ad: 'hatali',
    adimlar: [{ tip: 'komut', komut: ['true'] }],
    dogrula: [{ tip: 'komut', komut: ['yanlis'] }]
  };
  const { calistir } = sahteCalistir();
  await assert.rejects(() => kur({ kayit, proje, platform: 'zcode', calistir }), /doğrulama başarısız/);
  const manifest = JSON.parse(fs.readFileSync(path.join(proje, '.agents', 'tr-yukleme.json'), 'utf8'));
  assert.equal(manifest.paketler.hatali.durum, 'dogrulama-hatasi');
});

test('planCikar: dosya yazmadan adımları listeler', (t) => {
  const kok = gecici(t);
  const proje = path.join(kok, 'proje');
  fs.mkdirSync(proje);
  const plan = planCikar({
    ad: 'demo',
    adimlar: [
      { tip: 'pip', spec: 'demo==1.0.0', venv: '.agents/araclar/venv' },
      { tip: 'mcp', ad: 'demo-mcp', venv: '.agents/araclar/venv', komut: 'demo-mcp' }
    ],
    dogrula: [{ tip: 'dosya', yol: '.agents/skills/demo/SKILL.md' }]
  }, { proje, platform: 'zcode' });
  assert.equal(plan.adimlar.length, 2);
  assert.equal(plan.platform, 'zcode');
  assert.ok(!fs.existsSync(path.join(proje, '.agents')));
});

function obsidianKaydi() {
  return {
    ad: 'obsidian-hafiza',
    repo: 'https://github.com/obsidianmd/obsidian-skills',
    adimlar: [
      { tip: 'sablon', kaynak: 'obsidian-kanca.mjs', hedef: '.agents/obsidian/kanca.mjs' },
      { tip: 'kural', ad: 'obsidian', kaynak: 'obsidian-kural.txt' },
      {
        tip: 'kanca',
        ad: 'obsidian-hafiza',
        betik: '.agents/obsidian/kanca.mjs',
        olaylar: { zcode: ['SessionStart', 'UserPromptSubmit'], antigravity: ['SessionStart', 'PreInvocation'] },
        zamanAsimiMs: 5000
      }
    ],
    dogrula: [
      { tip: 'dosya', yol: '.agents/obsidian/kanca.mjs' },
      { tip: 'icerik', dosya: 'AGENTS.md', desen: 'agents-tr:kural:obsidian:start' },
      { tip: 'json', platform: 'zcode', dosya: '.zcode/config.json', yol: 'hooks.enabled', beklenen: true },
      { tip: 'json', platform: 'antigravity', dosya: '.agents/hooks.json', yol: 'obsidian-hafiza.SessionStart' }
    ]
  };
}

test('kur: sablon, kural ve ZCode kancası yazar; güncelleme çoğaltmaz; kaldir temizler', async (t) => {
  const kok = gecici(t);
  const proje = path.join(kok, 'proje');
  fs.mkdirSync(path.join(proje, '.zcode'), { recursive: true });
  const kullaniciKurali = '# Kullanıcı kuralı\n\nMevcut içerik korunur.\n';
  fs.writeFileSync(path.join(proje, 'AGENTS.md'), kullaniciKurali, 'utf8');
  fs.writeFileSync(path.join(proje, '.zcode', 'config.json'), JSON.stringify({
    mcp: { servers: {} },
    hooks: { enabled: true, events: { SessionStart: [{ matcher: 'startup', hooks: [{ type: 'process', command: 'x', args: ['y'] }] }] } }
  }, null, 2), 'utf8');
  const { calistir } = sahteCalistir();
  const sonuc = await kur({ kayit: obsidianKaydi(), proje, platform: 'zcode', calistir });
  assert.equal(sonuc.durum, 'kuruldu');
  assert.ok(fs.existsSync(path.join(proje, '.agents', 'obsidian', 'kanca.mjs')));
  const metin = fs.readFileSync(path.join(proje, 'AGENTS.md'), 'utf8');
  assert.ok(metin.includes('Mevcut içerik korunur.'));
  assert.equal((metin.match(/agents-tr:kural:obsidian:start/g) || []).length, 1);
  assert.ok(metin.includes('Obsidian ajan hafızası'));
  assert.ok(metin.includes('tek satır'));
  assert.ok(metin.includes('ham çıktı'));
  assert.ok(metin.includes('uygun üretilir'));
  assert.ok(!metin.includes('tek kelime'));
  const config = JSON.parse(fs.readFileSync(path.join(proje, '.zcode', 'config.json'), 'utf8'));
  assert.equal(config.hooks.events.SessionStart.length, 2);
  const bizim = config.hooks.events.SessionStart.find((g) => (g.hooks || []).some((h) => (h.args || []).includes('obsidian-hafiza')));
  assert.ok(bizim);
  assert.equal(bizim.matcher, 'startup|resume|fork|clear|compact');
  assert.deepEqual(Object.keys(bizim.hooks[0]).sort(), ['args', 'command', 'statusMessage', 'timeoutMs', 'type']);
  assert.ok(config.hooks.events.UserPromptSubmit.some((g) => (g.hooks || []).some((h) => (h.args || []).includes('obsidian-hafiza'))));
  assert.equal(durum({ proje, platform: 'zcode' })[0].eksik.length, 0);
  const manifest = JSON.parse(fs.readFileSync(path.join(proje, '.agents', 'tr-yukleme.json'), 'utf8'));
  assert.equal(manifest.paketler['obsidian-hafiza'].dosyalar.length, 1);
  assert.equal(manifest.paketler['obsidian-hafiza'].kurallar[0].ad, 'obsidian');
  await kur({ kayit: obsidianKaydi(), proje, platform: 'zcode', calistir, guncelle: true });
  const tekrar = JSON.parse(fs.readFileSync(path.join(proje, '.zcode', 'config.json'), 'utf8'));
  assert.equal(tekrar.hooks.events.SessionStart.length, 2);
  assert.equal((fs.readFileSync(path.join(proje, 'AGENTS.md'), 'utf8').match(/agents-tr:kural:obsidian:start/g) || []).length, 1);
  const silme = kaldir({ ad: 'obsidian-hafiza', proje, platform: 'zcode', calistir });
  assert.ok(silme.silinen.includes('dosya:.agents/obsidian/kanca.mjs'));
  assert.ok(silme.silinen.includes('kural:obsidian'));
  assert.ok(silme.silinen.includes('kanca:obsidian-hafiza'));
  assert.ok(!fs.existsSync(path.join(proje, '.agents', 'obsidian', 'kanca.mjs')));
  assert.equal(fs.readFileSync(path.join(proje, 'AGENTS.md'), 'utf8'), kullaniciKurali);
  const kalan = JSON.parse(fs.readFileSync(path.join(proje, '.zcode', 'config.json'), 'utf8'));
  assert.equal(kalan.hooks.events.SessionStart.length, 1);
  assert.equal(kalan.hooks.events.UserPromptSubmit, undefined);
});

test('kur/kaldir: --guncelle platform değişiminde önceki kanca kaydını korur; kaldir iki platformu da temizler', async (t) => {
  const kok = gecici(t);
  const proje = path.join(kok, 'proje');
  fs.mkdirSync(path.join(proje, '.zcode'), { recursive: true });
  fs.mkdirSync(path.join(proje, '.agents'), { recursive: true });
  fs.writeFileSync(path.join(proje, '.zcode', 'config.json'), JSON.stringify({ mcp: { servers: {} } }), 'utf8');
  const { calistir } = sahteCalistir();
  assert.equal((await kur({ kayit: obsidianKaydi(), proje, platform: 'zcode', calistir })).durum, 'kuruldu');
  assert.equal((await kur({ kayit: obsidianKaydi(), proje, platform: 'antigravity', guncelle: true, calistir })).durum, 'kuruldu');
  const manifest = JSON.parse(fs.readFileSync(path.join(proje, '.agents', 'tr-yukleme.json'), 'utf8'));
  assert.deepEqual(manifest.paketler['obsidian-hafiza'].kancalar.map((k) => k.platform).sort(), ['antigravity', 'zcode']);
  assert.equal(manifest.paketler['obsidian-hafiza'].dosyalar.length, 1);
  assert.equal(manifest.paketler['obsidian-hafiza'].kurallar.length, 1);
  const zconf = JSON.parse(fs.readFileSync(path.join(proje, '.zcode', 'config.json'), 'utf8'));
  assert.ok(zconf.hooks.events.SessionStart.some((g) => (g.hooks || []).some((h) => (h.args || []).includes('obsidian-hafiza'))));
  const aconf = JSON.parse(fs.readFileSync(path.join(proje, '.agents', 'hooks.json'), 'utf8'));
  assert.ok(aconf['obsidian-hafiza'].SessionStart);
  const silme = kaldir({ ad: 'obsidian-hafiza', proje, platform: 'antigravity', calistir });
  assert.ok(silme.silinen.includes('kanca:obsidian-hafiza'));
  const zson = JSON.parse(fs.readFileSync(path.join(proje, '.zcode', 'config.json'), 'utf8'));
  assert.equal((zson.hooks?.events?.SessionStart || []).some((g) => (g.hooks || []).some((h) => (h.args || []).includes('obsidian-hafiza'))), false);
  assert.equal(zson.hooks, undefined);
  const ason = JSON.parse(fs.readFileSync(path.join(proje, '.agents', 'hooks.json'), 'utf8'));
  assert.equal(ason['obsidian-hafiza'], undefined);
  assert.ok(!fs.existsSync(path.join(proje, '.agents', 'obsidian')));
});

test('kur: gerçek katalogdaki obsidian-hafiza kaydı şablonlarıyla kurulur', async (t) => {
  const katalog = katalogOku();
  const kayit = kayitBul(katalog, 'obsidian-hafiza');
  assert.ok(kayit && kayit.kapsam === 'proje');
  const kok = gecici(t);
  const proje = path.join(kok, 'proje');
  fs.mkdirSync(path.join(proje, '.zcode'), { recursive: true });
  fs.writeFileSync(path.join(proje, '.zcode', 'config.json'), JSON.stringify({ mcp: { servers: {} } }), 'utf8');
  const { calistir } = sahteCalistir();
  const sonuc = await kur({ kayit, proje, platform: 'zcode', calistir });
  assert.equal(sonuc.durum, 'kuruldu');
  assert.ok(fs.existsSync(path.join(proje, '.agents', 'obsidian', 'kanca.mjs')));
  assert.ok(fs.readFileSync(path.join(proje, 'AGENTS.md'), 'utf8').includes('agents-tr:kural:obsidian:start'));
});

test('kur: Antigravity kancası komut dizgesiyle yazılır, diğer kancalar korunur', async (t) => {
  const kok = gecici(t);
  const proje = path.join(kok, 'proje');
  fs.mkdirSync(path.join(proje, '.agents'), { recursive: true });
  fs.writeFileSync(path.join(proje, '.agents', 'hooks.json'), JSON.stringify({ baska: { Stop: [{ type: 'command', command: 'x' }] } }), 'utf8');
  const { calistir } = sahteCalistir();
  const sonuc = await kur({ kayit: obsidianKaydi(), proje, platform: 'antigravity', calistir });
  assert.equal(sonuc.durum, 'kuruldu');
  const veri = JSON.parse(fs.readFileSync(path.join(proje, '.agents', 'hooks.json'), 'utf8'));
  assert.ok(veri.baska);
  assert.ok(veri['obsidian-hafiza'].SessionStart[0].command.includes('--platform antigravity'));
  assert.ok(veri['obsidian-hafiza'].PreInvocation[0].command.includes('kanca.mjs'));
  assert.equal(veri['obsidian-hafiza'].SessionStart[0].timeout, 5);
  const silme = kaldir({ ad: 'obsidian-hafiza', proje, platform: 'antigravity', calistir });
  assert.ok(silme.silinen.includes('kanca:obsidian-hafiza'));
  const kalan = JSON.parse(fs.readFileSync(path.join(proje, '.agents', 'hooks.json'), 'utf8'));
  assert.ok(kalan.baska);
  assert.equal(kalan['obsidian-hafiza'], undefined);
});

test('kur: OpenCode kancası atlanır; kural ve sablon yazılır; platform doğrulamaları atlanır', async (t) => {
  const kok = gecici(t);
  const proje = path.join(kok, 'proje');
  fs.mkdirSync(proje);
  const { calistir } = sahteCalistir();
  const sonuc = await kur({ kayit: obsidianKaydi(), proje, platform: 'opencode', calistir });
  assert.equal(sonuc.durum, 'kuruldu');
  assert.ok(sonuc.atlananlar.some((a) => a.tip === 'kanca' && a.neden === 'platform-desteklemiyor'));
  assert.ok(sonuc.dogrulama.filter((d) => d.sonuc === 'atlandi').length >= 2);
  assert.ok(fs.existsSync(path.join(proje, 'AGENTS.md')));
  assert.ok(!fs.existsSync(path.join(proje, '.agents', 'hooks.json')));
});

function obsidianKancasi(t, secenekler = {}) {
  const kok = gecici(t);
  const proje = path.join(kok, secenekler.projeDizini || 'proje');
  const kasa = path.join(kok, 'kasa');
  const betik = path.join(proje, '.agents', 'obsidian', 'kanca.mjs');
  fs.mkdirSync(path.dirname(betik), { recursive: true });
  fs.copyFileSync(path.join(import.meta.dirname, '..', 'proje-kur', 'sablonlar', 'obsidian-kanca.mjs'), betik);
  if (secenekler.ayar !== false) {
    const ayarDegeri = typeof secenekler.ayar === 'function'
      ? secenekler.ayar(kasa)
      : secenekler.ayar !== undefined ? secenekler.ayar : { kasa };
    fs.writeFileSync(path.join(proje, '.agents', 'obsidian', 'ayar.json'), typeof ayarDegeri === 'string' ? ayarDegeri : JSON.stringify(ayarDegeri), 'utf8');
  }
  const yaz = (goreli, icerik) => {
    const tam = path.join(kasa, goreli);
    fs.mkdirSync(path.dirname(tam), { recursive: true });
    fs.writeFileSync(tam, icerik, 'utf8');
  };
  if (!secenekler.kasaYok) {
    yaz('hafiza/INDEKS.md', secenekler.indeks ?? '# INDEKS\n- harita\n');
    yaz('hafiza/PROFIL.md', secenekler.profil ?? '# PROFIL\n- tercih\n');
    yaz('hafiza/BECERI-DISIPLINI.md', secenekler.beceri ?? '# BECERI\n## 3. Teklif akışı\n- teklif kuralı\n');
    yaz('hafiza/MEDYA-VE-MARKA.md', secenekler.medya ?? '# MEDYA\n## 1. Telaffuz\n- SP -> iki hece\n## 2. Ses\n- temiz ses\n## 3. Görsel\n- logo kuralı\n## 4. Sunum\n- sayfa kuralı\n\n## Değişiklik günlüğü\n- eski medya\n');
    yaz('hafiza/PLATFORMLAR.md', secenekler.platformlar ?? '# PLATFORMLAR\n- platform matrisi\n');
    yaz('hafiza/GIZLI-SIR.md', '# SIR\n- kanca okumamalı-sir\n');
    yaz('kayitlar/sp-group-enerji.md', '# KAYIT\n- kanca okumamalı-kayit\n');
    yaz('raw/gizli.md', '# RAW\n- kanca okumamalı-raw\n');
    yaz(path.join('01_calisma', secenekler.konuProje || 'proje', 'KONU.md'), secenekler.konu ?? '# KONU\n- karar satırı\n');
  }
  const ortam = { ...process.env };
  delete ortam.OBSIDIAN_SP_KASA;
  Object.assign(ortam, secenekler.env || {});
  const calistir = (args, girdi = null, ek = {}) => spawnSync(process.execPath, [betik, ...args], {
    input: girdi === null ? undefined : JSON.stringify(girdi),
    encoding: 'utf8',
    env: { ...ortam, ...(ek.env || {}) }
  });
  return { kok, proje, kasa, betik, ortam, calistir };
}

function baglamAl(spawn) {
  assert.equal(spawn.status, 0, spawn.stderr);
  return JSON.parse(spawn.stdout).hookSpecificOutput.additionalContext;
}

test('obsidian kancası: oturum bağlamı ikinci beyin sözleşmesini taşır; medya/teklif/platform bölümleri oturumda bir kez enjekte edilir', (t) => {
  const { proje, calistir } = obsidianKancasi(t);
  const oturum = calistir(['--platform', 'zcode'], { hook_event_name: 'SessionStart', session_id: 'oturum-1', source: 'startup' });
  const baglam = baglamAl(oturum);
  assert.ok(baglam.includes('# Obsidian ajan hafızası'));
  assert.ok(baglam.includes('# INDEKS'));
  assert.ok(baglam.includes('# PROFIL'));
  assert.ok(baglam.includes('# BECERI'));
  assert.ok(baglam.includes('## 01_calisma/proje/KONU.md'));
  assert.ok(baglam.includes('karar satırı'));
  assert.ok(baglam.includes('kritik noktayı'));
  assert.ok(baglam.includes('Kod kalitesi'));
  assert.ok(!baglam.includes('kanca okumamalı-sir'));
  assert.ok(!baglam.includes('kanca okumamalı-kayit'));
  assert.ok(!baglam.includes('kanca okumamalı-raw'));

  const medya = calistir(['--platform', 'zcode'], { hook_event_name: 'UserPromptSubmit', session_id: 'oturum-1', prompt: 'GÖRSEL ve VİDEO hazırla' });
  const medyaMetni = baglamAl(medya);
  assert.ok(medyaMetni.includes('## 1. Telaffuz'));
  assert.ok(medyaMetni.includes('## 4. Sunum'));
  assert.ok(medyaMetni.includes('logo kuralı'));
  assert.ok(medyaMetni.includes('sayfa kuralı'));
  assert.ok(!medyaMetni.includes('eski medya'));

  const tekrar = calistir(['--platform', 'zcode'], { hook_event_name: 'UserPromptSubmit', session_id: 'oturum-1', prompt: 'başka video' });
  assert.equal(tekrar.status, 0);
  assert.equal(tekrar.stdout.trim(), '');

  const teklif = calistir(['--platform', 'zcode'], { hook_event_name: 'UserPromptSubmit', session_id: 'oturum-1', prompt: 'TEKLİF ve RFQ hazırla' });
  const teklifMetni = baglamAl(teklif);
  assert.ok(teklifMetni.includes('teklif kuralı'));
  assert.ok(teklifMetni.includes('kayitlar/sp-group-enerji.md'));
  assert.ok(teklifMetni.includes('01_calisma/proje/KONU.md'));

  const platform = calistir(['--platform', 'zcode'], { hook_event_name: 'UserPromptSubmit', session_id: 'oturum-1', prompt: 'ZCode kancasını ayarla' });
  assert.ok(baglamAl(platform).includes('platform matrisi'));

  const kayit = calistir(['--platform', 'zcode'], { hook_event_name: 'UserPromptSubmit', session_id: 'oturum-1', prompt: 'Bundan sonra bunu kaydet' });
  const kayitMetni = baglamAl(kayit);
  assert.ok(kayitMetni.includes('Kalıcı kritik nokta'));
  assert.ok(kayitMetni.includes('≤160 karakter'));
  assert.ok(!kayitMetni.includes('Bundan sonra bunu kaydet'));
  const kayitTekrar = calistir(['--platform', 'zcode'], { hook_event_name: 'UserPromptSubmit', session_id: 'oturum-1', prompt: 'Kural: bunu da kaydet' });
  assert.equal(kayitTekrar.stdout.trim(), '');

  const ilgisiz = calistir(['--platform', 'zcode'], { hook_event_name: 'UserPromptSubmit', session_id: 'oturum-1', prompt: 'merhaba' });
  assert.equal(ilgisiz.stdout.trim(), '');
  // İngilizce benzer sözcükler ("session", "satisfy") ve genel "anlat" medya/teklif bölümü tetiklemez.
  const benzer = calistir(['--platform', 'zcode'], { hook_event_name: 'UserPromptSubmit', session_id: 'o-benzer', prompt: 'session state debug, satisfy condition, bunu anlat, test senaryosu, kurgu' });
  assert.equal(benzer.stdout.trim(), '');

  // SessionStart (compact dâhil) kategori durumunu sıfırlar; medya bölümleri yeniden gelir.
  const yeni = calistir(['--platform', 'zcode'], { hook_event_name: 'SessionStart', session_id: 'oturum-1', source: 'compact' });
  assert.ok(baglamAl(yeni).includes('# PROFIL'));
  const medyaTekrar = calistir(['--platform', 'zcode'], { hook_event_name: 'UserPromptSubmit', session_id: 'oturum-1', prompt: 'video düzenle' });
  assert.ok(baglamAl(medyaTekrar).includes('## 2. Ses'));
});

test('obsidian kancası: Antigravity aynı isteği tekilleştirir; konuşma başına durum tutar', (t) => {
  const { proje, calistir } = obsidianKancasi(t);
  const oturum = calistir(['--platform', 'antigravity'], { hookEventName: 'SessionStart', conversationId: 'c1', workspacePaths: [proje] });
  const baglam = JSON.parse(oturum.stdout).injectSteps[0].systemMessage.systemMessage;
  assert.ok(baglam.includes('# PROFIL'));
  const istek = (konusma, numara, metin) => calistir(['--platform', 'antigravity'], {
    hookEventName: 'PreInvocation', conversationId: konusma, invocationNum: numara, lastUserInput: metin, workspacePaths: [proje]
  });
  const ilk = istek('c1', 1, 'video hazırla');
  assert.ok(JSON.parse(ilk.stdout).injectSteps[0].systemMessage.systemMessage.includes('## 2. Ses'));
  const ayni = istek('c1', 1, 'video hazırla');
  assert.deepEqual(JSON.parse(ayni.stdout), {});
  const teklif = istek('c1', 2, 'teklif hazırla');
  assert.ok(JSON.parse(teklif.stdout).injectSteps[0].systemMessage.systemMessage.includes('teklif kuralı'));
  const teklifAyni = istek('c1', 2, 'teklif hazırla');
  assert.deepEqual(JSON.parse(teklifAyni.stdout), {});
  const yeniKonusma = calistir(['--platform', 'antigravity'], { hookEventName: 'SessionStart', conversationId: 'c2', workspacePaths: [proje] });
  assert.ok(JSON.parse(yeniKonusma.stdout).injectSteps[0].systemMessage.systemMessage.includes('# INDEKS'));
  const medyaYeni = istek('c2', 1, 'video hazırla');
  assert.ok(JSON.parse(medyaYeni.stdout).injectSteps[0].systemMessage.systemMessage.includes('## 1. Telaffuz'));
});

test('obsidian kancası: ayar proje adı, güvenli ad ve kasa yolu önceliği; --durum/--baglam/--istem', (t) => {
  const ozel = obsidianKancasi(t, {
    projeDizini: 'repo-dizini',
    ayar: (kasa) => ({ kasa, proje: 'ozel-proje' }),
    konuProje: 'ozel-proje',
    konu: '# KONU\n- ozel karar\n'
  });
  const durum = ozel.calistir(['--durum']);
  assert.equal(durum.status, 0);
  assert.ok(durum.stdout.includes('proje: ozel-proje'));
  assert.ok(durum.stdout.includes('kasaKaynagi: ayar'));
  assert.ok(durum.stdout.includes('01_calisma/ozel-proje/KONU.md: var'));
  assert.ok(ozel.calistir(['--baglam']).stdout.includes('ozel karar'));
  const istem = ozel.calistir(['--istem', 'TEKLİF hazırla']);
  assert.ok(istem.stdout.includes('teklif kuralı'));
  assert.equal(ozel.calistir(['--istem', 'TEKLİF hazırla']).stdout, istem.stdout);
  assert.ok(ozel.calistir(['--istem', 'video hazırla']).stdout.includes('## 4. Sunum'));
  assert.ok(ozel.calistir(['--istem', 'MCP sunucusu ekle']).stdout.includes('platform matrisi'));
  assert.ok(ozel.calistir(['--istem', 'kanca ayarla']).stdout.includes('platform matrisi'));
  assert.ok(ozel.calistir(['--istem', 'platform ayarla']).stdout.includes('platform matrisi'));
  assert.ok(ozel.calistir(['--istem', 'yazışma taslağı hazırla']).stdout.includes('teklif kuralı'));
  assert.ok(ozel.calistir(['--istem', 'bunu kaydedelim']).stdout.includes('Kalıcı kritik nokta'));
  assert.ok(ozel.calistir(['--istem', 'not al: bu kural geçerli']).stdout.includes('Kalıcı kritik nokta'));
  assert.equal(ozel.calistir(['--istem', 'merhaba']).stdout, '');
  assert.equal(ozel.calistir(['--istem', 'React hook kullan']).stdout, '');
  assert.equal(ozel.calistir(['--istem', 'cross-platform uygulama']).stdout, '');

  // Güvenli olmayan proje adı yol kaçışı yapmaz; dizin adına düşer.
  const kacis = obsidianKancasi(t, {
    projeDizini: 'repo-dizini',
    ayar: (kasa) => ({ kasa, proje: '../kacis' }),
    konuProje: 'repo-dizini',
    konu: '# KONU\n- guvenli karar\n'
  });
  const kacisDurum = kacis.calistir(['--durum']);
  assert.equal(kacisDurum.status, 0);
  assert.ok(kacisDurum.stdout.includes('proje: repo-dizini'));
  assert.ok(kacis.calistir(['--baglam']).stdout.includes('guvenli karar'));

  // Açık ortam değişkeni ayar.json'un önündedir; geçersiz yolda varsayılana düşmez.
  const oncelik = ozel.calistir(['--durum'], null, { env: { OBSIDIAN_SP_KASA: path.join(ozel.kok, 'olmayan-kasa') } });
  assert.equal(oncelik.status, 1);
  assert.ok(oncelik.stdout.includes('kasa: bulunamadi'));
  assert.ok(!oncelik.stdout.includes(ozel.kasa));
});

test('obsidian kancası: kasa yokken uyarı verir, işi durdurmaz; büyük bağlam boyut sınırına çekilir', (t) => {
  const yok = obsidianKancasi(t, {
    kasaYok: true,
    ayar: (kasa) => ({ kasa: path.join(kasa, 'yok') })
  });
  const oturum = yok.calistir(['--platform', 'zcode'], { hook_event_name: 'SessionStart', session_id: 'o-yok' });
  const baglam = baglamAl(oturum);
  assert.ok(baglam.includes('Kasa bulunamadı'));
  assert.ok(baglam.includes('.agents/obsidian/ayar.json'));
  const durum = yok.calistir(['--durum']);
  assert.equal(durum.status, 1);
  assert.ok(durum.stdout.includes('kasa: bulunamadi'));
  assert.equal(yok.calistir(['--platform', 'zcode'], { hook_event_name: 'UserPromptSubmit', session_id: 'o-yok', prompt: 'videoyu hazırla' }).stdout.trim(), '');
  const kayit = baglamAl(yok.calistir(['--platform', 'zcode'], { hook_event_name: 'UserPromptSubmit', session_id: 'o-yok', prompt: 'bunu kaydet' }));
  assert.ok(kayit.includes('Kasa bulunamadı'));

  const buyuk = obsidianKancasi(t, { konu: '# KONU\n' + '- eski karar\n'.repeat(8000) + '- son karar\n' });
  const buyukBaglam = buyuk.calistir(['--baglam']).stdout.trimEnd();
  assert.ok(Buffer.byteLength(buyukBaglam, 'utf8') <= 24000);
  assert.ok(buyukBaglam.includes('01_calisma/proje/KONU.md'));
  assert.ok(buyukBaglam.includes('başı kısaltıldı'));
  assert.ok(buyukBaglam.includes('son karar'));
  assert.ok(buyukBaglam.includes('# PROFIL'));

  // Büyük INDEKS aktif proje KONU.md'yi dışarıda bırakmamalı; istek bağlamı 18000 baytla sınırlanmalı.
  const buyukIndeks = obsidianKancasi(t, { indeks: '# INDEKS\n' + '- harita satırı\n'.repeat(6000), konu: '# KONU\n- kritik karar\n' });
  const indeksBaglam = buyukIndeks.calistir(['--baglam']).stdout.trimEnd();
  assert.ok(Buffer.byteLength(indeksBaglam, 'utf8') <= 24000);
  assert.ok(indeksBaglam.includes('bağlam boyut sınırı nedeniyle kısaltıldı'));
  assert.ok(indeksBaglam.includes('kritik karar'));
  assert.ok(indeksBaglam.includes('## 01_calisma/proje/KONU.md'));
  assert.ok(indeksBaglam.includes('# PROFIL'));
  const buyukMedya = obsidianKancasi(t, { medya: '# MEDYA\n## 1. Telaffuz\n' + '- satır\n'.repeat(5000) + '## 2. Ses\n- ses kuralı\n' });
  const istekCikti = buyukMedya.calistir(['--istem', 'video hazırla']).stdout.trimEnd();
  assert.ok(Buffer.byteLength(istekCikti, 'utf8') <= 18000);
  assert.ok(istekCikti.includes('bağlam boyut sınırı nedeniyle kısaltıldı'));

  const eksikKonu = obsidianKancasi(t, { konu: '' });
  const eksikBaglam = eksikKonu.calistir(['--baglam']).stdout;
  assert.ok(eksikBaglam.includes('KONU.md bulunamadı'));
  assert.ok(eksikBaglam.includes('.agents/obsidian/ayar.json'));
});

test('obsidian kancası: sembolik bağlantılı kasa dosyası okunmaz; okunamayan platform sayfası sessizce geçilmez', (t) => {
  const ortam = obsidianKancasi(t);
  const hedef = path.join(ortam.kasa, 'hafiza', 'PROFIL.md');
  const raw = path.join(ortam.kasa, 'raw', 'gizli.md');
  fs.writeFileSync(raw, '# RAW\n- sembolik-sizinti\n', 'utf8');
  fs.rmSync(hedef, { force: true });
  try {
    fs.symlinkSync(raw, hedef, 'file');
  } catch (e) {
    if (process.platform === 'win32' && e && ['EPERM', 'EACCES'].includes(e.code)) {
      t.skip('Windows sembolik bağlantı yetkisi yok');
      return;
    }
    throw e;
  }
  const baglamSonuc = ortam.calistir(['--baglam']);
  assert.equal(baglamSonuc.status, 0);
  const baglam = baglamSonuc.stdout;
  assert.ok(!baglam.includes('sembolik-sizinti'));
  assert.ok(!baglam.includes('## hafiza/PROFIL.md'));
  assert.ok(baglam.includes('# INDEKS'));

  fs.rmSync(path.join(ortam.kasa, 'hafiza', 'PLATFORMLAR.md'), { force: true });
  const platform = ortam.calistir(['--istem', 'MCP sunucusu ekle']).stdout;
  assert.ok(platform.includes('PLATFORMLAR.md'));
  assert.ok(platform.includes('okunamadı'));
  assert.ok(!platform.includes('platform matrisi'));

  const bozuk = spawnSync(process.execPath, [ortam.betik, '--platform', 'zcode'], { input: '{bozuk', encoding: 'utf8', env: ortam.ortam });
  assert.equal(bozuk.status, 0);
  assert.equal(bozuk.stdout.trim(), '');
  const bos = spawnSync(process.execPath, [ortam.betik, '--platform', 'zcode'], { input: '', encoding: 'utf8', env: ortam.ortam });
  assert.equal(bos.status, 0);
  assert.equal(bos.stdout.trim(), '');
  const asiri = spawnSync(process.execPath, [ortam.betik, '--platform', 'zcode'], { input: 'x'.repeat(1024 * 1024 + 16), encoding: 'utf8', env: ortam.ortam });
  assert.equal(asiri.status, 0);
  assert.equal(asiri.stdout.trim(), '');
});
