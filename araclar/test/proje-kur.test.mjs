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
  const config = JSON.parse(fs.readFileSync(path.join(proje, '.zcode', 'config.json'), 'utf8'));
  assert.equal(config.hooks.events.SessionStart.length, 2);
  const bizim = config.hooks.events.SessionStart.find((g) => (g.hooks || []).some((h) => (h.args || []).includes('obsidian-hafiza')));
  assert.ok(bizim);
  assert.equal(bizim.matcher, 'startup|resume|fork|clear|compact');
  assert.equal(bizim.hooks[0].type, 'process');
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

test('obsidian kancası: kasadan oturum bağlamı ve istek bağlamı enjekte eder', (t) => {
  const kok = gecici(t);
  const proje = path.join(kok, 'proje');
  const kasa = path.join(kok, 'kasa');
  fs.mkdirSync(path.join(proje, '.agents', 'obsidian'), { recursive: true });
  fs.copyFileSync(path.join(import.meta.dirname, '..', 'proje-kur', 'sablonlar', 'obsidian-kanca.mjs'), path.join(proje, '.agents', 'obsidian', 'kanca.mjs'));
  fs.mkdirSync(path.join(kasa, 'hafiza'), { recursive: true });
  const projeAdi = path.basename(proje);
  fs.mkdirSync(path.join(kasa, '01_calisma', projeAdi), { recursive: true });
  fs.writeFileSync(path.join(kasa, 'hafiza', 'INDEKS.md'), '# INDEKS\n- harita\n', 'utf8');
  fs.writeFileSync(path.join(kasa, 'hafiza', 'PROFIL.md'), '# PROFIL\n- tercih\n', 'utf8');
  fs.writeFileSync(path.join(kasa, 'hafiza', 'BECERI-DISIPLINI.md'), '# BECERI\n## 3. Teklif akışı\n- teklif kuralı\n', 'utf8');
  fs.writeFileSync(path.join(kasa, 'hafiza', 'MEDYA-VE-MARKA.md'), '# MEDYA\n## 1. Telaffuz\n- SP -> Sepe\n## 2. Ses\n- temiz ses\n', 'utf8');
  fs.writeFileSync(path.join(kasa, '01_calisma', projeAdi, 'KONU.md'), '# KONU\n- karar satırı\n', 'utf8');
  const betik = path.join(proje, '.agents', 'obsidian', 'kanca.mjs');
  const env = { ...process.env, OBSIDIAN_SP_KASA: kasa };
  const oturum = spawnSync(process.execPath, [betik, '--platform', 'zcode'], {
    input: JSON.stringify({ hook_event_name: 'SessionStart', source: 'startup' }),
    encoding: 'utf8',
    env
  });
  assert.equal(oturum.status, 0);
  const oturumCikti = JSON.parse(oturum.stdout);
  const baglam = oturumCikti.hookSpecificOutput.additionalContext;
  assert.ok(baglam.includes('# INDEKS'));
  assert.ok(baglam.includes('# PROFIL'));
  assert.ok(baglam.includes('# KONU'));
  assert.ok(baglam.includes('Sepe'));
  const istek = spawnSync(process.execPath, [betik, '--platform', 'zcode'], {
    input: JSON.stringify({ hook_event_name: 'UserPromptSubmit', prompt: 'video seslendirme hazırla' }),
    encoding: 'utf8',
    env
  });
  const istekCikti = JSON.parse(istek.stdout);
  assert.ok(istekCikti.hookSpecificOutput.additionalContext.includes('SP -> Sepe'));
  const antigravity = spawnSync(process.execPath, [betik, '--platform', 'antigravity'], {
    input: JSON.stringify({ hookEventName: 'SessionStart', conversationId: 'c1', workspacePaths: [proje] }),
    encoding: 'utf8',
    env
  });
  const antigravityCikti = JSON.parse(antigravity.stdout);
  assert.ok(antigravityCikti.injectSteps[0].systemMessage.systemMessage.includes('# PROFIL'));
});
