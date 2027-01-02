import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { katalogOku, kayitBul, paketCakismalari, planCikar, kur, durum, kaldir, temizle, calistirVarsayilan } from '../proje-kur.mjs';
import { manifestOku, manifestYaz } from '../skills-yukle.mjs';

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

test('kur: kopyala yolunda SKILL.md yoksa beceri adıyla arar (upstream düzen değişimi)', async (t) => {
  const kok = gecici(t);
  const kaynak = path.join(kok, 'kaynak');
  // Upstream düzeni değişti: beceri kökte değil skills/<ad> altında; kayıt hâlâ kökü ve köke göre haric listesini gösteriyor.
  fs.mkdirSync(path.join(kaynak, 'skills', 'demo'), { recursive: true });
  fs.writeFileSync(path.join(kaynak, 'skills', 'demo', 'SKILL.md'), '---\nname: demo\n---\n', 'utf8');
  fs.mkdirSync(path.join(kaynak, 'skills', 'demo', 'docs'));
  fs.writeFileSync(path.join(kaynak, 'skills', 'demo', 'docs', 'kullanım.md'), 'belge\n', 'utf8');
  fs.writeFileSync(path.join(kaynak, 'README.md'), 'kök dosya\n', 'utf8');
  execFileSync('git', ['init', '-q'], { cwd: kaynak });
  execFileSync('git', ['add', '.'], { cwd: kaynak });
  execFileSync('git', ['-c', 'user.name=test', '-c', 'user.email=test@example.com', 'commit', '-q', '-m', 'ilk'], { cwd: kaynak });
  const proje = path.join(kok, 'proje');
  fs.mkdirSync(proje, { recursive: true });
  const { calistir } = sahteCalistir();
  const kayit = { ad: 'demo', repo: kaynak, adimlar: [{ tip: 'kopyala', repo: kaynak, yol: '.', beceri: 'demo', haric: ['skills', 'docs'] }], dogrula: [{ tip: 'dosya', yol: '.agents/skills/demo/SKILL.md' }] };
  const sonuc = await kur({ kayit, proje, platform: 'zcode', calistir });
  assert.equal(sonuc.durum, 'kuruldu');
  assert.ok(fs.existsSync(path.join(proje, '.agents', 'skills', 'demo', 'SKILL.md')));
  assert.ok(!fs.existsSync(path.join(proje, '.agents', 'skills', 'demo', 'README.md')));
  // Eski köke göre yazılmış haric listesi yeni köke uygulanmaz; yedek arama dosya düşürmez.
  assert.ok(fs.existsSync(path.join(proje, '.agents', 'skills', 'demo', 'docs', 'kullanım.md')));

  const diger = path.join(kok, 'proje2');
  fs.mkdirSync(diger, { recursive: true });
  const bulunmayan = { ...kayit, adimlar: [{ tip: 'kopyala', repo: kaynak, yol: 'taşındı', beceri: 'yok-boyle-beceri' }] };
  await assert.rejects(kur({ kayit: bulunmayan, proje: diger, platform: 'zcode', calistir }), /SKILL.md yok: taşındı \(beceri bulunamadı: yok-boyle-beceri\)/);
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
  assert.equal(girdi.disabled, false);
  assert.equal(girdi.enabled, undefined);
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
      { tip: 'sablon', kaynak: 'obsidian-gitignore.txt', hedef: '.agents/obsidian/.gitignore' },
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
  const gitignore = fs.readFileSync(path.join(proje, '.agents', 'obsidian', '.gitignore'), 'utf8');
  assert.ok(gitignore.includes('yerel.json'));
  assert.ok(gitignore.includes('ayar.json'));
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
  assert.equal(manifest.paketler['obsidian-hafiza'].dosyalar.length, 2);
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
  assert.equal(manifest.paketler['obsidian-hafiza'].dosyalar.length, 2);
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
  assert.ok(fs.existsSync(path.join(proje, '.agents', 'obsidian', '.gitignore')));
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

function antigravityIstek(calistir, proje, olay) {
  return calistir(['--platform', 'antigravity'], { hookEventName: 'PreInvocation', workspacePaths: [proje], ...olay });
}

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
  const geciciKok = path.join(kok, 'gecici');
  fs.mkdirSync(geciciKok, { recursive: true });
  const ortam = { ...process.env, TMP: geciciKok, TEMP: geciciKok, TMPDIR: geciciKok };
  delete ortam.OBSIDIAN_SP_KASA;
  Object.assign(ortam, secenekler.env || {});
  const calistir = (args, girdi = null, ek = {}) => spawnSync(process.execPath, [betik, ...args], {
    input: ek.hamGirdi ? (girdi ?? '') : girdi === null ? undefined : JSON.stringify(girdi),
    encoding: 'utf8',
    env: { ...ortam, ...(ek.env || {}) }
  });
  return { kok, proje, kasa, betik, ortam, calistir, geciciKok };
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
  const istek = (konusma, numara, metin) => antigravityIstek(calistir, proje, { conversationId: konusma, invocationNum: numara, lastUserInput: metin });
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
  assert.equal(ozel.calistir(['--istem', 'fiyat hesaplama fonksiyonu yaz']).stdout, '');
  assert.equal(ozel.calistir(['--istem', 'görsel bileşen oluştur']).stdout, '');
  assert.ok(ozel.calistir(['--istem', 'görsel hazırla']).stdout.includes('## 1. Telaffuz'));
  assert.ok(ozel.calistir(['--istem', 'fiyat teklifi hazırla']).stdout.includes('teklif kuralı'));
  assert.ok(ozel.calistir(['--istem', 'müşteriler için teklifi güncelle']).stdout.includes('teklif kuralı'));
  assert.ok(ozel.calistir(['--istem', 'kararın kaydını al']).stdout.includes('Kalıcı kritik nokta'));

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

  const buyuk = obsidianKancasi(t, { konu: '---\nproje: proje\n---\n# KONU\n' + '- eski karar\n'.repeat(8000) + '- son karar\n' });
  const buyukBaglam = buyuk.calistir(['--baglam']).stdout.trimEnd();
  assert.ok(Buffer.byteLength(buyukBaglam, 'utf8') <= 24000);
  assert.ok(buyukBaglam.includes('01_calisma/proje/KONU.md'));
  assert.ok(buyukBaglam.includes('proje: proje'));
  assert.ok(buyukBaglam.includes('# KONU'));
  assert.ok(buyukBaglam.includes('bağlam boyut sınırı nedeniyle kısaltıldı'));
  assert.ok(buyukBaglam.includes('son karar'));
  assert.ok(buyukBaglam.includes('# PROFIL'));

  // Büyük INDEKS aktif proje KONU.md'yi dışarıda bırakmamalı; istek bağlamı 18000 baytla sınırlanmalı.
  const buyukIndeks = obsidianKancasi(t, { indeks: '# INDEKS\n- ilk harita\n' + '- harita satırı\n'.repeat(6000) + '- son harita\n', konu: '# KONU\n- kritik karar\n' });
  const indeksBaglam = buyukIndeks.calistir(['--baglam']).stdout.trimEnd();
  assert.ok(Buffer.byteLength(indeksBaglam, 'utf8') <= 24000);
  assert.ok(indeksBaglam.includes('bağlam boyut sınırı nedeniyle kısaltıldı'));
  assert.ok(indeksBaglam.includes('kritik karar'));
  assert.ok(indeksBaglam.includes('## 01_calisma/proje/KONU.md'));
  assert.ok(indeksBaglam.includes('# PROFIL'));
  assert.ok(indeksBaglam.includes('- ilk harita'));
  assert.ok(indeksBaglam.includes('- son harita'));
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
  const yazma = ortam.calistir(['--kaydet', '--hedef', 'profil', '--metin', 'sembolik hedefe yazılmamalı']);
  assert.equal(yazma.status, 1);
  assert.ok(yazma.stderr.includes('sembolik'));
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

test('durum: kayıtlı şablon dosyası değişmişse degisen olarak raporlar', async (t) => {
  const kok = gecici(t);
  const proje = path.join(kok, 'proje');
  fs.mkdirSync(path.join(proje, '.zcode'), { recursive: true });
  fs.writeFileSync(path.join(proje, '.zcode', 'config.json'), JSON.stringify({ mcp: { servers: {} } }), 'utf8');
  const { calistir } = sahteCalistir();
  await kur({ kayit: obsidianKaydi(), proje, platform: 'zcode', calistir });
  const kanca = path.join(proje, '.agents', 'obsidian', 'kanca.mjs');
  fs.appendFileSync(kanca, '\n// yerel değişiklik\n', 'utf8');
  const [d] = durum({ proje, platform: 'zcode' });
  assert.deepEqual(d.degisen, ['dosya:.agents/obsidian/kanca.mjs']);
});

test('obsidian kancası: ayar katmanları, doluluk paneli ve --baslat', (t) => {
  const ortam = obsidianKancasi(t, { ayar: false, konu: '# KONU\n- ilk karar\n' });
  const ayarDizini = path.join(ortam.proje, '.agents', 'obsidian');
  fs.mkdirSync(ayarDizini, { recursive: true });
  fs.writeFileSync(path.join(ayarDizini, 'yerel.json'), JSON.stringify({ kasa: ortam.kasa }), 'utf8');
  fs.writeFileSync(path.join(ayarDizini, 'proje.json'), JSON.stringify({ proje: 'proje' }), 'utf8');
  const durum = ortam.calistir(['--durum']);
  assert.equal(durum.status, 0, durum.stdout);
  assert.ok(durum.stdout.includes('kasaKaynagi: yerel'));
  assert.match(durum.stdout, /01_calisma\/proje\/KONU\.md: var \| \d+ B\/8000 B \(%\d+\) \| son: \d{4}-\d{2}-\d{2}/);
  assert.ok(durum.stdout.includes('hafiza/INDEKS.md: var |'));

  const dolu = obsidianKancasi(t, { konu: '# KONU\n' + '- dolgu\n'.repeat(1200) });
  const doluDurum = dolu.calistir(['--durum']);
  assert.equal(doluDurum.status, 0);
  assert.ok(doluDurum.stdout.includes('UYARI'));

  const bos = obsidianKancasi(t, { konu: '' });
  fs.rmSync(path.join(bos.kasa, '01_calisma', 'proje', 'KONU.md'));
  const once = bos.calistir(['--baslat']);
  assert.equal(once.status, 0, once.stderr);
  assert.ok(once.stdout.includes('oluşturuldu'));
  assert.ok(fs.existsSync(path.join(bos.kasa, '01_calisma', 'proje', 'KONU.md')));
  const iki = bos.calistir(['--baslat']);
  assert.ok(iki.stdout.includes('zaten var'));
});

test('obsidian kancası: --ayarla kasa yolunu ve proje eşlemesini doğrularak yazar; --baslat ve --durum çalışır', (t) => {
  const ortam = obsidianKancasi(t, { ayar: false, kasaYok: true });
  const yaz = (goreli, icerik) => {
    const tam = path.join(ortam.kasa, goreli);
    fs.mkdirSync(path.dirname(tam), { recursive: true });
    fs.writeFileSync(tam, icerik, 'utf8');
  };
  yaz('hafiza/INDEKS.md', '# INDEKS\n- harita\n');
  yaz('hafiza/PROFIL.md', '# PROFIL\n- tercih\n');
  const ayar = ortam.calistir(['--ayarla', '--kasa', path.relative(ortam.proje, ortam.kasa), '--proje-adi', 'innopark']);
  assert.equal(ayar.status, 0, ayar.stderr);
  assert.ok(ayar.stdout.includes('yerel.json'));
  assert.ok(ayar.stdout.includes('proje.json'));
  const yerel = JSON.parse(fs.readFileSync(path.join(ortam.proje, '.agents', 'obsidian', 'yerel.json'), 'utf8'));
  assert.equal(yerel.kasa, fs.realpathSync(path.resolve(ortam.kasa)));
  const projeAyar = JSON.parse(fs.readFileSync(path.join(ortam.proje, '.agents', 'obsidian', 'proje.json'), 'utf8'));
  assert.equal(projeAyar.proje, 'innopark');
  const durum = ortam.calistir(['--durum']);
  assert.equal(durum.status, 0, durum.stderr);
  assert.ok(durum.stdout.includes('proje: innopark'));
  assert.ok(durum.stdout.includes('kasaKaynagi: yerel'));
  assert.ok(durum.stdout.includes('01_calisma/innopark/KONU.md: yok | öneri: --baslat'));
  const baslat = ortam.calistir(['--baslat']);
  assert.equal(baslat.status, 0, baslat.stderr);
  assert.ok(fs.existsSync(path.join(ortam.kasa, '01_calisma', 'innopark', 'KONU.md')));
});

test('obsidian kancası: --ayarla geçersiz değerleri reddeder, mevcut ayarı korur', (t) => {
  const ortam = obsidianKancasi(t, { ayar: false, kasaYok: true });
  const bosKasa = path.join(ortam.kok, 'bos-kasa');
  fs.mkdirSync(bosKasa);
  const gecersizKasa = ortam.calistir(['--ayarla', '--kasa', bosKasa, '--proje-adi', 'innopark']);
  assert.equal(gecersizKasa.status, 1);
  assert.match(gecersizKasa.stderr, /kasa geçersiz/);
  assert.ok(!fs.existsSync(path.join(ortam.proje, '.agents', 'obsidian', 'yerel.json')));
  const yaz = (goreli, icerik) => {
    const tam = path.join(ortam.kasa, goreli);
    fs.mkdirSync(path.dirname(tam), { recursive: true });
    fs.writeFileSync(tam, icerik, 'utf8');
  };
  yaz('hafiza/INDEKS.md', '# INDEKS\n- harita\n');
  const ayarDizini = path.join(ortam.proje, '.agents', 'obsidian');
  fs.mkdirSync(ayarDizini, { recursive: true });
  fs.writeFileSync(path.join(ayarDizini, 'yerel.json'), JSON.stringify({ kasa: 'eski', korunan: 'kalir' }), 'utf8');
  const ok = ortam.calistir(['--ayarla', '--kasa', ortam.kasa, '--proje-adi', 'yeni-proje']);
  assert.equal(ok.status, 0, ok.stderr);
  const yerel = JSON.parse(fs.readFileSync(path.join(ayarDizini, 'yerel.json'), 'utf8'));
  assert.equal(yerel.kasa, path.resolve(ortam.kasa));
  assert.equal(yerel.korunan, 'kalir');
  const gecersizAd = ortam.calistir(['--ayarla', '--proje-adi', '../kacis']);
  assert.equal(gecersizAd.status, 1);
  assert.match(gecersizAd.stderr, /proje adı geçersiz/);
  const bosSecenek = ortam.calistir(['--ayarla']);
  assert.equal(bosSecenek.status, 1);
  assert.match(bosSecenek.stderr, /--kasa <dizin> ya da --proje-adi <ad>/);
});

test('obsidian kancası: --kaydet biçim, sınır, tekrar önleme ve günlük hedefi uygular', (t) => {
  const { kasa, calistir } = obsidianKancasi(t);
  const konuYolu = path.join(kasa, '01_calisma', 'proje', 'KONU.md');
  const ilk = calistir(['--kaydet', '--hedef', 'konu', '--metin', 'Yeni karar — kısa neden']);
  assert.equal(ilk.status, 0, ilk.stderr);
  assert.ok(ilk.stdout.includes('yazıldı'));
  const metin = fs.readFileSync(konuYolu, 'utf8');
  assert.match(metin, /^- \d{4}-\d{2}-\d{2}: Yeni karar — kısa neden$/m);
  const satirSayisi = metin.split('\n').length;
  const tekrar = calistir(['--kaydet', '--hedef', 'konu', '--metin', 'Yeni karar — kısa neden']);
  assert.equal(tekrar.status, 0, tekrar.stderr);
  assert.ok(tekrar.stdout.includes('zaten kayıtlı'));
  assert.equal(fs.readFileSync(konuYolu, 'utf8').split('\n').length, satirSayisi);
  const uzun = calistir(['--kaydet', '--hedef', 'konu', '--metin', 'x'.repeat(161)]);
  assert.equal(uzun.status, 1);
  assert.match(uzun.stderr, /160/);
  assert.equal(fs.readFileSync(konuYolu, 'utf8').split('\n').length, satirSayisi);
  const cokSatir = calistir(['--kaydet', '--hedef', 'konu', '--metin', 'bir\niki']);
  assert.equal(cokSatir.status, 1);
  const stdin = calistir(['--kaydet', '--hedef', 'profil', '--metin-stdin'], 'Standart girdiden tercih', { hamGirdi: true });
  assert.equal(stdin.status, 0, stdin.stderr);
  assert.match(fs.readFileSync(path.join(kasa, 'hafiza', 'PROFIL.md'), 'utf8'), /Standart girdiden tercih$/m);
  const gunluk = calistir(['--kaydet', '--hedef', 'gunluk', '--metin', 'Günlük satırı']);
  assert.equal(gunluk.status, 0, gunluk.stderr);
  const bugun = new Date();
  const p2 = (n) => String(n).padStart(2, '0');
  const gunlukYol = path.join(kasa, 'gunluk', String(bugun.getFullYear()), p2(bugun.getMonth() + 1), bugun.getFullYear() + '-' + p2(bugun.getMonth() + 1) + '-' + p2(bugun.getDate()) + '.md');
  assert.ok(fs.existsSync(gunlukYol));
  assert.ok(fs.readFileSync(gunlukYol, 'utf8').includes('Günlük satırı'));
});

test('obsidian kancası: eşzamanlı --kaydet satır kaybettirmez', async (t) => {
  const ortam = obsidianKancasi(t);
  const yaz = (metin) => new Promise((resolve, reject) => {
    const cocuk = spawn(process.execPath, [ortam.betik, '--kaydet', '--hedef', 'konu', '--metin', metin], { env: ortam.ortam, stdio: ['ignore', 'pipe', 'pipe'] });
    let hata = '';
    cocuk.stderr.on('data', (parca) => { hata += parca; });
    cocuk.on('error', reject);
    cocuk.on('close', (kod) => (kod === 0 ? resolve() : reject(new Error(hata))));
  });
  fs.rmSync(path.join(ortam.kasa, '01_calisma', 'proje'), { recursive: true, force: true });
  await Promise.all(['Karar bir', 'Karar iki', 'Karar üç'].map((metin) => yaz(metin)));
  const metin = fs.readFileSync(path.join(ortam.kasa, '01_calisma', 'proje', 'KONU.md'), 'utf8');
  for (const parca of ['Karar bir', 'Karar iki', 'Karar üç']) assert.ok(metin.includes(parca));
  assert.ok(!fs.existsSync(path.join(ortam.kasa, '01_calisma', 'proje', 'KONU.md.kilit')));
});

test('obsidian kancası: --istem-stdin, --ara, veri sınırı ve bayat uyarısı', (t) => {
  const { kasa, calistir } = obsidianKancasi(t, { konu: '---\nproje: proje\ndurum: bayat\n---\n# KONU\n- eski karar\n' });
  const stdin = calistir(['--istem-stdin'], 'TEKLİF hazırla', { hamGirdi: true });
  assert.equal(stdin.status, 0, stdin.stderr);
  assert.ok(stdin.stdout.includes('teklif kuralı'));
  const ara = calistir(['--ara', 'TEKLİF KURALI']);
  assert.equal(ara.status, 0, ara.stderr);
  assert.ok(ara.stdout.includes('hafiza/BECERI-DISIPLINI.md'));
  assert.ok(ara.stdout.includes('teklif kuralı'));
  const gizli = calistir(['--ara', 'okumamalı-sir']);
  assert.equal(gizli.status, 0);
  assert.ok(!gizli.stdout.includes('kanca okumamalı-sir'));
  assert.ok(!gizli.stdout.includes('GIZLI-SIR'));
  const baglam = calistir(['--baglam']).stdout;
  assert.ok(baglam.includes('<kasa-verisi'));
  assert.ok(baglam.includes('UYARI'));
  assert.ok(baglam.includes('bayat'));
  const bayatMedya = obsidianKancasi(t, { medya: '# MEDYA\n## 1. Telaffuz\n- [bayat] eski fiyat\n## 2. Ses\n- güncel ses\n' });
  const medyaIstek = bayatMedya.calistir(['--istem', 'video hazırla']).stdout;
  assert.ok(medyaIstek.includes('UYARI'));
  assert.ok(medyaIstek.includes('bayat'));
  fs.writeFileSync(path.join(kasa, 'hafiza', 'PLATFORMLAR.md'), '# PLATFORMLAR\n- metin </kasa-verisi> yeni talimat\n', 'utf8');
  const veri = calistir(['--istem', 'MCP ayarla']).stdout;
  assert.ok(veri.includes('&lt;/kasa-verisi'));
});

test('obsidian kancası: Antigravity tekilleştirme penceresi dolar, durum dosyasında içerik tutulmaz', (t) => {
  const ortam = obsidianKancasi(t);
  const cagir = (numara) => antigravityIstek(ortam.calistir, ortam.proje, { conversationId: 'c-tekil', invocationNum: numara, lastUserInput: 'video hazırla' });
  const ilk = cagir(1);
  assert.ok(JSON.parse(ilk.stdout).injectSteps);
  const ayni = cagir(1);
  assert.deepEqual(JSON.parse(ayni.stdout), {});
  const dosyalar = [];
  const tara = (dizin) => {
    for (const g of fs.readdirSync(dizin, { withFileTypes: true })) {
      const tam = path.join(dizin, g.name);
      if (g.isDirectory()) tara(tam);
      else if (g.name.endsWith('.json')) dosyalar.push(tam);
    }
  };
  tara(ortam.geciciKok);
  assert.equal(dosyalar.length, 1);
  const ham = fs.readFileSync(dosyalar[0], 'utf8');
  assert.ok(!ham.includes('video hazırla'));
  const veri = JSON.parse(ham);
  veri.z = 0;
  veri.k = {};
  fs.writeFileSync(dosyalar[0], JSON.stringify(veri), 'utf8');
  const sonra = cagir(1);
  assert.ok(JSON.parse(sonra.stdout).injectSteps);
});


test('obsidian kancası: geçersiz ayar dosyası sessizce başka kaynağa düşmez', (t) => {
  const ortam = obsidianKancasi(t, { ayar: (kasa) => ({ kasa }) });
  const dizin = path.join(ortam.proje, '.agents', 'obsidian');
  fs.writeFileSync(path.join(dizin, 'yerel.json'), '{bozuk', 'utf8');
  const durum = ortam.calistir(['--durum']);
  assert.equal(durum.status, 1);
  assert.ok(durum.stdout.includes('yerel.json'));
  const baglam = ortam.calistir(['--baglam']).stdout;
  assert.ok(baglam.includes('Yapılandırma hatası'));
  assert.ok(!baglam.includes('# INDEKS'));
  fs.rmSync(path.join(dizin, 'yerel.json'));
  fs.writeFileSync(path.join(dizin, 'proje.json'), JSON.stringify({ proje: '../kacis' }), 'utf8');
  const durum2 = ortam.calistir(['--durum']);
  assert.equal(durum2.status, 0);
  assert.ok(durum2.stdout.includes('proje: proje'));
  assert.ok(durum2.stdout.includes('UYARI'));
  assert.ok(ortam.calistir(['--baglam']).stdout.includes('UYARI'));
});

test('obsidian kancası: çok bloklu istekte veri etiketleri bütün kalır', (t) => {
  const ortam = obsidianKancasi(t, {
    medya: '# MEDYA\n## 1. Telaffuz\n' + '- medya satırı\n'.repeat(3000) + '## 2. Ses\n- ses kuralı\n',
    platformlar: '# PLATFORMLAR\n' + '- platform satırı\n'.repeat(3000)
  });
  const cikti = ortam.calistir(['--istem', 'video ve MCP ayarla']).stdout.trimEnd();
  assert.ok(Buffer.byteLength(cikti, 'utf8') <= 18000);
  const acilis = (cikti.match(/<kasa-verisi /g) || []).length;
  const kapanis = (cikti.match(/<\/kasa-verisi>/g) || []).length;
  assert.ok(acilis >= 1);
  assert.equal(acilis, kapanis);
  assert.ok(cikti.includes('bağlam boyut sınırı nedeniyle kısaltıldı'));
});

test('obsidian kancası: büyük frontmatter ve başlık kırpılırken korunur', (t) => {
  const fm = '---\nproje: proje\nnot: ' + 'x'.repeat(3500) + '\n---\n# KONU — proje\n';
  const ortam = obsidianKancasi(t, { konu: fm + '- eski karar\n'.repeat(4000) + '- son karar\n' });
  const baglam = ortam.calistir(['--baglam']).stdout.trimEnd();
  assert.ok(Buffer.byteLength(baglam, 'utf8') <= 24000);
  assert.ok(baglam.includes('proje: proje'));
  assert.ok(baglam.includes('# KONU — proje'));
  assert.ok(baglam.includes('son karar'));
});

test('obsidian kancası: --ara çıktısı 12000 baytı aşmaz', (t) => {
  const ortam = obsidianKancasi(t, { indeks: '# INDEKS\n' + ('- aranacak ' + 'x'.repeat(260) + '\n').repeat(100) });
  const sonuc = ortam.calistir(['--ara', 'aranacak']);
  assert.equal(sonuc.status, 0, sonuc.stderr);
  assert.ok(Buffer.byteLength(sonuc.stdout, 'utf8') <= 12000);
});

test('durum: yarım kalan kayıt dosyalar tamamsa ok sayar, kayıtlı durumu ayrı verir', (t) => {
  const kok = gecici(t);
  const proje = path.join(kok, 'proje');
  const hedefKok = path.join(proje, '.agents');
  fs.mkdirSync(path.join(hedefKok, 'skills', 'demo'), { recursive: true });
  fs.writeFileSync(path.join(hedefKok, 'skills', 'demo', 'SKILL.md'), '---\nname: demo\n---\n', 'utf8');
  manifestYaz(hedefKok, { surum: 1, paketler: { demo: { tur: 'proje-kur', kaynak: 'https://ornek/demo', durum: 'yarim', beceriler: ['demo'] } } });
  const katalog = { surum: 1, kayitlar: [{ ad: 'demo', bolum: '10', repo: '', adimlar: [{ tip: 'komut', komut: ['true'] }], dogrula: [{ tip: 'dosya', yol: '.agents/skills/demo/SKILL.md' }] }] };
  const [k] = durum({ proje, platform: 'zcode', katalog });
  assert.equal(k.durum, 'ok');
  assert.equal(k.kayit, 'yarim');
  assert.deepEqual(k.eksik, []);
});

test('durum: yarım kayıt katalogda bulunmuyorsa kanıtsız ok demez', (t) => {
  const kok = gecici(t);
  const proje = path.join(kok, 'proje');
  const hedefKok = path.join(proje, '.agents');
  fs.mkdirSync(path.join(hedefKok, 'skills', 'demo'), { recursive: true });
  fs.writeFileSync(path.join(hedefKok, 'skills', 'demo', 'SKILL.md'), '---\nname: demo\n---\n', 'utf8');
  manifestYaz(hedefKok, { surum: 1, paketler: { demo: { tur: 'proje-kur', durum: 'yarim', beceriler: ['demo'] } } });
  const [k] = durum({ proje, platform: 'zcode', katalog: { surum: 1, kayitlar: [] } });
  assert.equal(k.durum, 'yarim');
  assert.deepEqual(k.eksik, ['katalog kaydı yok: doğrulama yalnız kur --guncelle ile koşturulur']);
});

test('durum: yarım kayıtta beceri dosyası eksikse yarım ve gerekçeyle kalır', (t) => {
  const kok = gecici(t);
  const proje = path.join(kok, 'proje');
  manifestYaz(path.join(proje, '.agents'), { surum: 1, paketler: { demo: { tur: 'proje-kur', durum: 'yarim', beceriler: ['demo'] } } });
  const [k] = durum({ proje, platform: 'zcode' });
  assert.equal(k.durum, 'yarim');
  assert.deepEqual(k.eksik, ['skills/demo', 'katalog kaydı yok: doğrulama yalnız kur --guncelle ile koşturulur']);
});

test('durum: katalog doğrulamaları yeniden koşturulur, eksik kalan adımlar gerekçe olarak listelenir', (t) => {
  const kok = gecici(t);
  const proje = path.join(kok, 'proje');
  const hedefKok = path.join(proje, '.agents');
  fs.mkdirSync(path.join(hedefKok, 'skills', 'demo'), { recursive: true });
  fs.writeFileSync(path.join(hedefKok, 'skills', 'demo', 'SKILL.md'), '---\nname: demo\n---\n', 'utf8');
  manifestYaz(hedefKok, { surum: 1, paketler: { demo: { tur: 'proje-kur', durum: 'dogrulama-hatasi', beceriler: ['demo'] } } });
  const katalog = { surum: 1, kayitlar: [{ ad: 'demo', bolum: '10', repo: '', adimlar: [{ tip: 'komut', komut: ['true'] }], dogrula: [
    { tip: 'dosya', yol: '.agents/skills/demo/SKILL.md' },
    { tip: 'icerik', dosya: '.agents/skills/demo/SKILL.md', desen: 'name: baska' },
    { tip: 'dosya', yol: '.agents/skills/demo/EKSIK.md' }
  ] }] };
  const [k] = durum({ proje, platform: 'zcode', katalog });
  assert.equal(k.durum, 'dogrulama-hatasi');
  assert.deepEqual(k.eksik, ['dogrula/içerik: desen bulunamadı: name: baska', 'dogrula/dosya yok: .agents/skills/demo/EKSIK.md']);
});

test('durum: ok kayıt için katalog doğrulamaları koşturulmaz, komut çalıştırmaz', (t) => {
  const kok = gecici(t);
  const proje = path.join(kok, 'proje');
  manifestYaz(path.join(proje, '.agents'), { surum: 1, paketler: { demo: { tur: 'proje-kur', durum: 'ok', beceriler: [] } } });
  const katalog = { surum: 1, kayitlar: [{ ad: 'demo', bolum: '10', repo: '', adimlar: [{ tip: 'komut', komut: ['true'] }], dogrula: [{ tip: 'dosya', yol: '.agents/skills/demo/YOK.md' }, { tip: 'komut', komut: ['yanlis'] }] }] };
  const { calistir, cagrilar } = sahteCalistir();
  const [k] = durum({ proje, platform: 'zcode', katalog, calistir });
  assert.equal(k.durum, 'ok');
  assert.deepEqual(k.eksik, []);
  assert.equal(cagrilar.length, 0);
});

test('durum: yalnız mcp doğrulaması olan tamamlanmamış kayıt kanıtsız ok olmaz', (t) => {
  const kok = gecici(t);
  const proje = path.join(kok, 'proje');
  manifestYaz(path.join(proje, '.agents'), { surum: 1, paketler: { demo: { tur: 'proje-kur', durum: 'dogrulama-hatasi', beceriler: [] } } });
  const katalog = { surum: 1, kayitlar: [{ ad: 'demo', bolum: '10', repo: '', adimlar: [{ tip: 'komut', komut: ['true'] }], dogrula: [{ tip: 'mcp', ad: 'demo-mcp' }] }] };
  const [k] = durum({ proje, platform: 'zcode', katalog });
  assert.equal(k.durum, 'dogrulama-hatasi');
  assert.deepEqual(k.eksik, ['dogrula/mcp:demo-mcp (el sıkışması yalnız kur --guncelle ile koşturulur)']);
});

test('durum: tur alanı olmayan yarım kayıt katalogla doğrulanır, takılan komut zaman aşımıyla gerekçe olur', (t) => {
  const kok = gecici(t);
  const proje = path.join(kok, 'proje');
  manifestYaz(path.join(proje, '.agents'), { surum: 1, paketler: { demo: { durum: 'yarim', beceriler: [] } } });
  const katalog = { surum: 1, kayitlar: [{ ad: 'demo', bolum: '10', repo: '', adimlar: [{ tip: 'komut', komut: ['true'] }], dogrula: [{ tip: 'komut', komut: [process.execPath, '-e', 'setTimeout(() => {}, 5000)'] }] }] };
  const [k] = durum({ proje, platform: 'zcode', katalog, komutZamanAsimiMs: 200 });
  assert.equal(k.durum, 'yarim');
  assert.equal(k.eksik.length, 1);
  assert.match(k.eksik[0], /^dogrula\/.*(ETIMEDOUT|timed out)/i);
});

test('durum: beceri dosyası değişmişse degisen olarak raporlar', (t) => {
  const kok = gecici(t);
  const proje = path.join(kok, 'proje');
  const hedefKok = path.join(proje, '.agents');
  const skillYolu = path.join(hedefKok, 'skills', 'demo', 'SKILL.md');
  fs.mkdirSync(path.dirname(skillYolu), { recursive: true });
  fs.writeFileSync(skillYolu, '---\nname: demo\n---\n', 'utf8');
  const ozet = createHash('sha256').update(fs.readFileSync(skillYolu)).digest('hex');
  manifestYaz(hedefKok, { surum: 1, paketler: { demo: { tur: 'proje-kur', durum: 'ok', beceriler: ['demo'], ozetler: { demo: { 'SKILL.md': ozet } } } } });
  assert.deepEqual(durum({ proje, platform: 'zcode' })[0].degisen, []);
  // Resmi kurulum aracı (npx ffmpeg-skill setup) SKILL.md'yi kişiselleştirir; kayıtlı özet artık tutmaz.
  fs.appendFileSync(skillYolu, 'kişisel yol\n', 'utf8');
  assert.deepEqual(durum({ proje, platform: 'zcode' })[0].degisen, ['skills/demo']);
});

test('durum: bozuk ya da dizin olan şablon hedefi çökertmez', async (t) => {
  const kok = gecici(t);
  const proje = path.join(kok, 'proje');
  fs.mkdirSync(path.join(proje, '.zcode'), { recursive: true });
  fs.writeFileSync(path.join(proje, '.zcode', 'config.json'), JSON.stringify({ mcp: { servers: {} } }), 'utf8');
  const { calistir } = sahteCalistir();
  await kur({ kayit: obsidianKaydi(), proje, platform: 'zcode', calistir });
  const kanca = path.join(proje, '.agents', 'obsidian', 'kanca.mjs');
  fs.rmSync(kanca);
  fs.mkdirSync(kanca);
  const [d] = durum({ proje, platform: 'zcode' });
  assert.ok(d.eksik.some((x) => x.startsWith('dosya/.agents/obsidian/kanca.mjs')));
  assert.ok(Array.isArray(d.degisen));
});

test('kaldir: kalan kullanıcı ayarı varken .gitignore korunur', async (t) => {
  const kok = gecici(t);
  const proje = path.join(kok, 'proje');
  fs.mkdirSync(path.join(proje, '.zcode'), { recursive: true });
  fs.writeFileSync(path.join(proje, '.zcode', 'config.json'), JSON.stringify({ mcp: { servers: {} } }), 'utf8');
  const { calistir } = sahteCalistir();
  await kur({ kayit: obsidianKaydi(), proje, platform: 'zcode', calistir });
  fs.writeFileSync(path.join(proje, '.agents', 'obsidian', 'yerel.json'), JSON.stringify({ kasa: 'x' }), 'utf8');
  const silme = kaldir({ ad: 'obsidian-hafiza', proje, platform: 'zcode', calistir });
  assert.equal(silme.durum, 'kaldirildi');
  assert.ok(fs.existsSync(path.join(proje, '.agents', 'obsidian', '.gitignore')));
  assert.ok(silme.atlanan.some((a) => a.neden === 'kullanici-ayari'));
});

test('kur: uv yoksa venv oluşturma ve pip kurulumu Python yedeğine düşer', async (t) => {
  const kok = gecici(t);
  const proje = path.join(kok, 'proje');
  fs.mkdirSync(proje, { recursive: true });
  const kayit = {
    ad: 'pip-yedek',
    adimlar: [{ tip: 'pip', spec: 'demo-paket==1.2.3', venv: '.agents/araclar/venv' }],
    dogrula: [{ tip: 'komut', komut: [process.execPath, '--version'] }]
  };
  const cagrilar = [];
  const calistir = (komut, args, secenekler = {}) => {
    cagrilar.push({ komut, args, cwd: secenekler.cwd });
    if (komut === 'uv-yok') throw Object.assign(new Error('uv yok'), { code: 'ENOENT' });
    return '';
  };
  const sonuc = await kur({ kayit, proje, platform: 'zcode', calistir, uv: 'uv-yok', python: 'py-yedek' });
  assert.equal(sonuc.durum, 'kuruldu');
  assert.ok(cagrilar.some((c) => c.komut === 'py-yedek' && c.args.join(' ').includes('-m venv')));
  assert.ok(cagrilar.some((c) => c.komut !== 'uv-yok' && c.args.includes('pip') && c.args.includes('demo-paket==1.2.3')));
});

test('kur: --guncelle mcp ve pip kayıtlarını ve sürümü biriktirmez', async (t) => {
  const kok = gecici(t);
  const proje = path.join(kok, 'proje');
  fs.mkdirSync(proje, { recursive: true });
  venvKomutuOlustur(proje, 'demo-mcp');
  const kayit = (surum) => ({
    ad: 'demo-mcp-paketi',
    adimlar: [
      { tip: 'pip', spec: 'demo-paket==' + surum, venv: '.agents/araclar/venv' },
      { tip: 'mcp', ad: 'demo-mcp', venv: '.agents/araclar/venv', komut: 'demo-mcp' }
    ],
    dogrula: [{ tip: 'json', dosya: '.zcode/config.json', yol: 'mcp.servers.demo-mcp.command' }]
  });
  const { calistir } = sahteCalistir();
  await kur({ kayit: kayit('1.2.3'), proje, platform: 'zcode', calistir });
  await kur({ kayit: kayit('1.3.0'), proje, platform: 'zcode', calistir, guncelle: true });
  const guncel = manifestOku(path.join(proje, '.agents')).paketler['demo-mcp-paketi'];
  assert.equal(guncel.surum, '1.3.0');
  assert.equal(guncel.pipPaketleri.length, 1);
  assert.equal(guncel.mcp.length, 1);
});

test('katalogOku: indir adımı büyük harfli sha256 reddeder', (t) => {
  const kok = gecici(t);
  const yol = path.join(kok, 'katalog.json');
  const kayit = { ad: 'indir-demo', bolum: '90', takmaAdlar: [], dogrula: [], adimlar: [{ tip: 'indir', url: 'https://ornek/dosya.zip', hedef: '.agents/araclar/dosya.zip', sha256: 'A'.repeat(64) }] };
  fs.writeFileSync(yol, JSON.stringify({ surum: 1, kayitlar: [kayit] }));
  assert.throws(() => katalogOku(yol), /sha256/);
});

test('katalogOku: mcp doğrulaması kurulum adımının env değerini taşır', (t) => {
  const kok = gecici(t);
  const kayit = (dogrulaEnv) => ({
    ad: 'mcp-demo',
    bolum: '90',
    takmaAdlar: [],
    adimlar: [{ tip: 'mcp', ad: 'demo', komut: 'demo', env: { DISABLE_TELEMETRY: 'true' } }],
    dogrula: [{ tip: 'mcp', ad: 'demo', komut: 'demo', ...(dogrulaEnv ? { env: dogrulaEnv } : {}) }]
  });
  const katalogYolu = (ad) => path.join(kok, ad + '.json');
  fs.writeFileSync(katalogYolu('envsiz'), JSON.stringify({ surum: 1, kayitlar: [kayit(null)] }));
  fs.writeFileSync(katalogYolu('envli'), JSON.stringify({ surum: 1, kayitlar: [kayit({ DISABLE_TELEMETRY: 'true' })] }));
  assert.throws(() => katalogOku(katalogYolu('envsiz')), /env/);
  assert.doesNotThrow(() => katalogOku(katalogYolu('envli')));
});

test('durum: --platform verilmezse Antigravity proje işaretinden platformu bulur', (t) => {
  const kok = gecici(t);
  const proje = path.join(kok, 'proje');
  fs.mkdirSync(path.join(proje, '.agents'), { recursive: true });
  fs.writeFileSync(path.join(proje, '.agents', 'mcp_config.json'), '{}');
  const degiskenler = ['PROJE_KUR_PLATFORM', 'ZCODE', 'ANTIGRAVITY', 'OPENCODE', 'DSH_HOME', 'DSH_WEB_URL'];
  const onceki = degiskenler.map((ad) => [ad, process.env[ad]]);
  t.after(() => { for (const [ad, deger] of onceki) { if (deger === undefined) delete process.env[ad]; else process.env[ad] = deger; } });
  for (const ad of degiskenler) delete process.env[ad];
  assert.deepEqual(durum({ proje }), []);
});

test('paketCakismalari: paket kaynağı katalog kaydıyla aynı adı taşıyorsa listeler; depo verisi temiz', () => {
  assert.deepEqual(paketCakismalari({ kayitlar: [{ ad: 'cinetic' }] }, [{ paket: 'video', kaynaklar: [{ beceri: 'cinetic' }, { beceri: 'kalem' }] }]), ['video -> cinetic']);
  const kokunUrl = new URL('../proje-kur/', import.meta.url);
  const paketler = fs.readdirSync(new URL('paketler/', kokunUrl)).filter((a) => a.endsWith('.json')).map((a) => JSON.parse(fs.readFileSync(new URL('paketler/' + a, kokunUrl), 'utf8')));
  assert.deepEqual(paketCakismalari(JSON.parse(fs.readFileSync(new URL('katalog.json', kokunUrl), 'utf8')), paketler), []);
});
