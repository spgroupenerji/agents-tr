import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { kararVer, raporDenetle, saySatir, sonRaporuBul, tabloDenetle, turAracSayisiBul } from '../kapanis-denetle.mjs';

const UYUMLU = [
  '| Araç | Çağrı | Tespit |',
  '| --- | --- | --- |',
  '| Bash | 3 | — |',
  '**Toplam:** 3 araç çağrısı | 1 turn | 2 model isteği | 1,00M girdi (%90 cache) | 0 compaction',
  '- **Araç/kurulum:** Test araçları ve yapılandırması',
  '- **Nasıl geldim?** Testler ve ölçüm geçti.',
  '- **Ters giden:** Yok',
  '- **Hedef bitti mi?** Evet',
  '- **Sizden beklenen:** Yok'
].join('\n');

const UYUMLU_EN = [
  '**How I got here:** Tests passed.',
  '**What went wrong:** None',
  '**Goal met?** Yes',
  '**What I need from you:** None'
].join('\n');

const UYUMSUZ = [
  'İstenen tüm kurulumlar tamamlanıp push edildi.',
  'Web tasarım ve mimari dosyaları güncellendi; şablonlar Tailwind ölçeğine geçirildi.',
  'Kapsam dışı beceriler korundu; görsel tedarik akışı sadeleştirildi.',
  'Katalog ve makine kopyaları eşitlendi; doğrulama arka planda çalıştı.',
  'GitNexus, trail check ve trail build sonuçları alındı.',
  'Frontmatter, LF ve diff kontrolleri temiz çıktı.',
  'Etiketler yerelde hazır; API üzerinden oluşturulamadı.',
  'Commit ve tag push edildi; çıkış kodları sıfır.',
  'Fırsat: üç açıklama alanı 480 karakter önerisinin üzerinde.',
  '**Senden gereken:** GitHub üzerindeki 4 triage etiketini oluşturmak için PAT 403 döndü.',
  '**Hedef karşılandı mı?** Evet (etiketlerin API üzerinden oluşturulması dışında).',
  '**Nasıl ulaştım:** test_gorsel_tedarik.py 31/31, GitNexus ve trail çıktıları, git push.',
  '**Fırsat notu:** Üç açıklama alanı 480 karakter önerisinin üzerinde; sonraki bakımda kısaltılabilir.',
  '📝 Saved just for you · stays on this machine, out of the repo'
].join('\n');

test('raporDenetle: dört bölüm, tablo ve toplam satırı geçer', () => {
  const sonuc = raporDenetle(UYUMLU);
  assert.equal(sonuc.gecerli, true, sonuc.nedenler.join('; '));
  assert.equal(sonuc.tablo.var, true);
  assert.equal(sonuc.tablo.toplam, true);
  assert.equal(sonuc.tablo.satir, 1);
  assert.ok(sonuc.satir <= 12);
});

test('raporDenetle: İngilizce etiketler reddedilir', () => {
  const sonuc = raporDenetle(UYUMLU_EN);
  assert.equal(sonuc.gecerli, false);
  assert.ok(sonuc.nedenler.includes('eksik bölüm: nasıl geldim'));
});

test('raporDenetle: madde imli dört bölüm satırı geçer', () => {
  const madde = [
    '| Araç | Çağrı | Tespit |',
    '| --- | --- | --- |',
    '| Bash | 3 | — |',
    '**Toplam:** 3 araç çağrısı',
    '- **Araç/kurulum:** Test',
    '- **Nasıl geldim?** Testler ve ölçüm geçti.',
    '- **Ters giden:** Yok',
    '- **Hedef bitti mi?** Evet',
    '- **Sizden beklenen:** Yok'
  ].join('\n');
  const sonuc = raporDenetle(madde);
  assert.equal(sonuc.gecerli, true, sonuc.nedenler.join('; '));
  assert.equal(sonuc.satir, 5);
});

test('raporDenetle: Antigravity özeti bölüm adları ve satır sınırından düşer', () => {
  const sonuc = raporDenetle(UYUMSUZ);
  assert.equal(sonuc.gecerli, false);
  assert.ok(sonuc.nedenler.includes('eksik bölüm: sizden beklenen'));
  assert.ok(sonuc.nedenler.includes('eksik bölüm: ters giden'));
  assert.ok(sonuc.nedenler.some((n) => n.startsWith('tablo dışı ')));
});

test('raporDenetle: satır içi başlıklar reddedilir', () => {
  const satirIci = 'Rapor: **Nasıl geldim?** Testler geçti. **Ters giden:** Yok. **Hedef bitti mi?** Evet. **Sizden beklenen:** Yok.';
  const sonuc = raporDenetle(satirIci);
  assert.equal(sonuc.gecerli, false);
  assert.equal(sonuc.nedenler.filter((n) => n.startsWith('bölüm başlığı satır başında değil')).length, 4);
});

test('raporDenetle: bölüm sırası ve tablo toplamı denetlenir', () => {
  const sirasiz = [
    '**Ters giden:** Yok',
    '**Nasıl geldim?** Testler geçti.',
    '**Hedef bitti mi?** Evet',
    '**Sizden beklenen:** Yok'
  ].join('\n');
  assert.ok(raporDenetle(sirasiz).nedenler.includes('bölüm sırası yanlış'));
  const toplamsiz = UYUMLU.replace('**Toplam:** 3 araç çağrısı | 1 turn | 2 model isteği | 1,00M girdi (%90 cache) | 0 compaction', '');
  assert.ok(raporDenetle(toplamsiz).nedenler.includes('ölçüm tablosunda toplam satırı yok'));
  const govdedeAnilan = [
    '- **Araç/kurulum:** Test',
    '- **Nasıl geldim?** Testler geçti; hedef bitti mi sorusu ayrı yanıtlandı.',
    '- **Ters giden:** Yok',
    '- **Hedef bitti mi?** Evet',
    '- **Sizden beklenen:** Yok'
  ].join('\n');
  assert.equal(raporDenetle(govdedeAnilan).gecerli, true, raporDenetle(govdedeAnilan).nedenler.join('; '));
});

test('tabloDenetle: tek boş satır sonrası toplam kabul edilir, iki boş satır ve ara metin reddedilir', () => {
  const tekBos = UYUMLU.replace('\n**Toplam:**', '\n\n**Toplam:**');
  const tekBosSonuc = raporDenetle(tekBos);
  assert.equal(tekBosSonuc.gecerli, true, tekBosSonuc.nedenler.join('; '));
  assert.equal(tekBosSonuc.tablo.toplam, true);
  const ikiBos = UYUMLU.replace('\n**Toplam:**', '\n\n\n**Toplam:**');
  assert.ok(raporDenetle(ikiBos).nedenler.includes('ölçüm tablosunda toplam satırı yok'));
  const araMetin = UYUMLU.replace('\n**Toplam:**', '\nara not\n**Toplam:**');
  assert.ok(raporDenetle(araMetin).nedenler.includes('ölçüm tablosunda toplam satırı yok'));
});

test('tabloDenetle: sekizden fazla veri satırı sınırı aşar', () => {
  const satirlar = ['| Araç | Çağrı | Tespit |', '| --- | --- | --- |'];
  for (let i = 0; i < 9; i++) satirlar.push('| araç' + i + ' | 1 | — |');
  satirlar.push('**Toplam:** 9');
  const sonuc = tabloDenetle(satirlar.join('\n'));
  assert.equal(sonuc.var, true);
  assert.equal(sonuc.toplam, true);
  assert.equal(sonuc.satir, 9);
});


test('tabloDenetle: başlığı ölçüm başlığı olmayan tablo da sayılır ve başlık hatası verir', () => {
  const satirlar = ['| A | B | C |', '| --- | --- | --- |'];
  for (let i = 0; i < 9; i++) satirlar.push('| x' + i + ' | 1 | — |');
  satirlar.push('**Toplam:** 9');
  const sonuc = tabloDenetle(satirlar.join('\n'));
  assert.equal(sonuc.var, true);
  assert.equal(sonuc.satir, 9);
  assert.equal(sonuc.toplam, true);
  assert.equal(sonuc.baslik, false);
  const rapor = [...satirlar, '- **Araç/kurulum:** Test', '- **Nasıl geldim?** Ölçüldü.', '- **Ters giden:** Yok', '- **Hedef bitti mi?** Evet', '- **Sizden beklenen:** Yok'].join('\n');
  const nedenler = raporDenetle(rapor).nedenler;
  assert.ok(nedenler.includes('ölçüm tablosu başlığı "Araç | Çağrı | Tespit" değil'));
  assert.ok(nedenler.includes('ölçüm tablosu 8 satırı aşıyor'));
});

test('raporDenetle: veri satırındaki toplam sözcüğü toplam satırı sayılmaz', () => {
  const satirlar = ['| Araç | Çağrı | Tespit |', '| --- | --- | --- |'];
  for (let i = 0; i < 10; i++) satirlar.push('| araç' + i + ' | 1 | ' + (i === 2 ? 'toplam eşleşme' : '—') + ' |');
  satirlar.push('**Toplam:** 10 araç çağrısı', '- **Araç/kurulum:** Test', '- **Nasıl geldim?** Ölçüldü.', '- **Ters giden:** Yok', '- **Hedef bitti mi?** Evet', '- **Sizden beklenen:** Yok');
  const sonuc = raporDenetle(satirlar.join('\n'));
  assert.ok(sonuc.nedenler.includes('ölçüm tablosu 8 satırı aşıyor'));
});

test('raporDenetle: hedef yanıtı Evet, Kısmen ya da Hayır olmalı', () => {
  const belirsiz = UYUMLU.replace('**Hedef bitti mi?** Evet', '**Hedef bitti mi?** sanırım bitti');
  assert.ok(raporDenetle(belirsiz).nedenler.includes('hedef yanıtı Evet, Kısmen ya da Hayır olmalı'));
  for (const yanit of ['Evet', 'Kısmen', 'Hayır']) {
    const metin = UYUMLU.replace('**Hedef bitti mi?** Evet', '**Hedef bitti mi?** ' + yanit);
    assert.equal(raporDenetle(metin).gecerli, true, yanit);
  }
});

test('raporDenetle: satır içi başlıkta bölüm sırası yanlış denmez', () => {
  const karisik = ['**Nasıl geldim?** Ölçüldü.', '**Ters giden:** Yok; **Hedef bitti mi?** Evet', '**Sizden beklenen:** Yok'].join('\n');
  const nedenler = raporDenetle(karisik).nedenler;
  assert.ok(nedenler.includes('bölüm başlığı satır başında değil: hedef bitti mi'));
  assert.ok(!nedenler.includes('bölüm sırası yanlış'));
});

test('saySatir: tablo ve toplam satırı sayılmaz', () => {
  assert.equal(saySatir(UYUMLU), 5);
});

test('raporDenetle: araç/kurulum bölümü zorunlu ve nasıl geldim öncesinde olmalı', () => {
  const eksik = UYUMLU.replace('- **Araç/kurulum:** Test araçları ve yapılandırması\n', '');
  assert.ok(raporDenetle(eksik).nedenler.includes('eksik bölüm: araç/kurulum'));
  const sonra = eksik.replace('- **Ters giden:** Yok', '- **Ters giden:** Yok\n- **Araç/kurulum:** Test');
  assert.ok(raporDenetle(sonra).nedenler.includes('bölüm sırası yanlış: araç/kurulum nasıl geldim öncesinde olmalı'));
});

test('raporDenetle: ölçüm tablosu ilk satırda olmalı', () => {
  const satirSonra = [
    '- **Araç/kurulum:** Test',
    '- **Nasıl geldim?** Testler geçti.',
    '| Araç | Çağrı | Tespit |',
    '| --- | --- | --- |',
    '| Bash | 3 | — |',
    '**Toplam:** 3 araç çağrısı',
    '- **Ters giden:** Yok',
    '- **Hedef bitti mi?** Evet',
    '- **Sizden beklenen:** Yok'
  ].join('\n');
  assert.ok(raporDenetle(satirSonra).nedenler.includes('ölçüm tablosu raporun ilk satırı değil'));
});

test('raporDenetle: tablo satır toplamı Toplam satırıyla eşit olmalı', () => {
  const uyusmaz = UYUMLU.replace('| Bash | 3 | — |', '| Bash | 4 | — |');
  assert.ok(raporDenetle(uyusmaz).nedenler.includes('ölçüm tablosu satır toplamı 4, Toplam 3 uyuşmuyor'));
  const coklu = [
    '| Araç | Çağrı | Tespit |',
    '| --- | --- | --- |',
    '| Bash | 10 | — |',
    '| Read / Edit / Write | 2 / 1 / 0 | — |',
    '**Toplam:** 13 araç çağrısı | 1 turn',
    '- **Araç/kurulum:** Test',
    '- **Nasıl geldim?** Testler geçti.',
    '- **Ters giden:** Yok',
    '- **Hedef bitti mi?** Evet',
    '- **Sizden beklenen:** Yok'
  ].join('\n');
  const sonuc = raporDenetle(coklu);
  assert.equal(sonuc.gecerli, true, sonuc.nedenler.join('; '));
});

test('raporDenetle: Diğer satırı dökümü satır çağrısıyla eşleşmeli', () => {
  const diger = [
    '| Araç | Çağrı | Tespit |',
    '| --- | --- | --- |',
    '| Diğer | 5 | a 2, b 2 |',
    '**Toplam:** 5 araç çağrısı',
    '- **Araç/kurulum:** Test',
    '- **Nasıl geldim?** Testler geçti.',
    '- **Ters giden:** Yok',
    '- **Hedef bitti mi?** Evet',
    '- **Sizden beklenen:** Yok'
  ].join('\n');
  assert.ok(raporDenetle(diger).nedenler.includes('Diğer satırı toplamı 4, satır çağrısı 5 uyuşmuyor'));
  const uyumlu = diger.replace('a 2, b 2', 'a 2, b 3');
  const sonuc = raporDenetle(uyumlu);
  assert.equal(sonuc.gecerli, true, sonuc.nedenler.join('; '));
});

test('raporDenetle: fırsat satırları sizden beklenen sonrasında olmalı', () => {
  const ustte = UYUMLU.replace('- **Sizden beklenen:** Yok', '- **Fırsat:** x\n- **Sizden beklenen:** Yok');
  assert.ok(raporDenetle(ustte).nedenler.includes('bölüm sırası yanlış: fırsat satırları sizden beklenen sonrasında olmalı'));
  const altta = UYUMLU + '\n- **Fırsat:** x\n- **Fırsat:** y';
  const sonuc = raporDenetle(altta);
  assert.equal(sonuc.gecerli, true, sonuc.nedenler.join('; '));
});

test('raporDenetle: madde imli Toplam ve araya giren Uyarı satırı tabloyu denetim dışı bırakmaz', () => {
  const maddeToplam = UYUMLU.replace('**Toplam:** 3 araç çağrısı', '- **Toplam:** 3 araç çağrısı');
  const s1 = raporDenetle(maddeToplam);
  assert.equal(s1.tablo.var, true);
  assert.equal(s1.gecerli, true, s1.nedenler.join('; '));
  const uyarili = UYUMLU.replace('**Toplam:** 3 araç çağrısı | 1 turn | 2 model isteği | 1,00M girdi (%90 cache) | 0 compaction', '**Toplam:** 3 araç çağrısı | 1 turn | 2 model isteği | 1,00M girdi (%90 cache) | 0 compaction\nUyarı: deneme');
  const s2 = raporDenetle(uyarili);
  assert.equal(s2.tablo.var, true);
  assert.equal(s2.gecerli, true, s2.nedenler.join('; '));
});

test('raporDenetle: ölçümsüz raporda önceki analiz tablosu denetime sızmaz', () => {
  const govde = ['| Olgu | Not |', '| --- | --- |', '| x | y |'].join('\n');
  const rapor = [
    '- **Araç/kurulum:** Test',
    '- **Nasıl geldim?** Testler geçti.',
    '- **Ters giden:** Yok',
    '- **Hedef bitti mi?** Evet',
    '- **Sizden beklenen:** Yok'
  ].join('\n');
  const sonuc = raporDenetle(govde + '\n\n' + rapor);
  assert.equal(sonuc.gecerli, true, sonuc.nedenler.join('; '));
  assert.equal(sonuc.tablo.var, false);
});

test('raporDenetle: Diğer dökümü yoksa reddedilir, farklı ayırıcılar kabul edilir', () => {
  const temel = (tespit) => [
    '| Araç | Çağrı | Tespit |',
    '| --- | --- | --- |',
    '| Diğer | 5 | ' + tespit + ' |',
    '**Toplam:** 5 araç çağrısı',
    '- **Araç/kurulum:** Test',
    '- **Nasıl geldim?** Testler geçti.',
    '- **Ters giden:** Yok',
    '- **Hedef bitti mi?** Evet',
    '- **Sizden beklenen:** Yok'
  ].join('\n');
  assert.ok(raporDenetle(temel('—')).nedenler.includes('Diğer satırı araç dökümü yok'));
  const parantezli = raporDenetle(temel('a (2), b (3)'));
  assert.equal(parantezli.gecerli, true, parantezli.nedenler.join('; '));
  const noktaliVirgul = raporDenetle(temel('a 2; b 3'));
  assert.equal(noktaliVirgul.gecerli, true, noktaliVirgul.nedenler.join('; '));
  assert.ok(raporDenetle(temel('a 2, b 2')).nedenler.includes('Diğer satırı toplamı 4, satır çağrısı 5 uyuşmuyor'));
});

test('raporDenetle: önceki analiz gövdesi ve tablosu kapanış denetimine girmez', () => {
  const govde = ['## Analiz', '| Olgu | Not |', '| --- | --- |', ...Array.from({ length: 12 }, (_, i) => '| satır' + i + ' | açıklama |'), 'Ayrıntı gövdesi'].join('\n');
  const sonuc = raporDenetle(govde + '\n\n' + UYUMLU);
  assert.equal(sonuc.gecerli, true, sonuc.nedenler.join('; '));
  assert.equal(sonuc.satir, 5);
  assert.equal(sonuc.tablo.satir, 1);
  const kotuBaslik = govde + '\n\n' + UYUMLU.replace('| Araç | Çağrı | Tespit |', '| A | B | C |');
  assert.ok(raporDenetle(kotuBaslik).nedenler.includes('ölçüm tablosu başlığı "Araç | Çağrı | Tespit" değil'));
  const sahteBaslik = 'Analiz gövdesi\n**Nasıl geldim?** sahte kapanış\n' + UYUMSUZ;
  assert.equal(raporDenetle(sahteBaslik).gecerli, false);
  const govdedenBaslik = ['Analiz gövdesi', '**Nasıl geldim?** gövdeden başlık', 'bu satır kapanışa ait değil', '**Ters giden:** Yok', '**Hedef bitti mi?** Evet', '**Sizden beklenen:** Yok'].join('\n');
  const govdeSonuc = raporDenetle(govdedenBaslik);
  assert.equal(govdeSonuc.gecerli, false);
  assert.ok(govdeSonuc.nedenler.includes('eksik bölüm: nasıl geldim'));
});

test('sonRaporuBul: son boş olmayan PLANNER_RESPONSE okunur', (t) => {
  const dizin = fs.mkdtempSync(path.join(os.tmpdir(), 'kapanis-'));
  t.after(() => fs.rmSync(dizin, { recursive: true, force: true }));
  const dosya = path.join(dizin, 'transcript.jsonl');
  fs.writeFileSync(dosya, [
    JSON.stringify({ type: 'GENERIC', source: 'MODEL', content: 'araç çıktısı' }),
    JSON.stringify({ type: 'PLANNER_RESPONSE', source: 'MODEL', content: '' }),
    JSON.stringify({ type: 'PLANNER_RESPONSE', source: 'MODEL', content: 'son rapor' })
  ].join('\n'));
  assert.equal(sonRaporuBul(dosya), 'son rapor');
  assert.equal(sonRaporuBul(path.join(dizin, 'yok.jsonl')), null);
});

test('kararVer: basit oturum ve devam eden tur durdurulmaz', () => {
  const girdi = { hookEventName: 'Stop', executionNum: 50, continuationActive: false };
  assert.equal(kararVer({ ...girdi, executionNum: 3 }, { oku: () => UYUMSUZ }).karar, 'allow');
  assert.equal(kararVer({ ...girdi, continuationActive: true }, { oku: () => UYUMSUZ }).karar, 'allow');
  assert.equal(kararVer(girdi, { oku: () => null }).karar, 'allow');
});

test('sonRaporuBul: en yeni PLANNER_RESPONSE boşsa eski rapora düşülmez', (t) => {
  const dizin = fs.mkdtempSync(path.join(os.tmpdir(), 'kapanis-'));
  t.after(() => fs.rmSync(dizin, { recursive: true, force: true }));
  const dosya = path.join(dizin, 'transcript.jsonl');
  fs.writeFileSync(dosya, [
    JSON.stringify({ type: 'PLANNER_RESPONSE', source: 'MODEL', content: 'eski rapor' }),
    JSON.stringify({ type: 'PLANNER_RESPONSE', source: 'MODEL', content: '   ' })
  ].join('\n'));
  assert.equal(sonRaporuBul(dosya), null);
});

test('kararVer: continue üst sınırına ulaşınca bırakılır, geçerli rapor sayacı sıfırlar', (t) => {
  const dizin = fs.mkdtempSync(path.join(os.tmpdir(), 'kapanis-'));
  t.after(() => fs.rmSync(dizin, { recursive: true, force: true }));
  const durumYolu = path.join(dizin, 'durum.json');
  const girdi = { hookEventName: 'Stop', executionNum: 50, conversationId: 'oturum-1' };
  const secenek = { oku: () => UYUMSUZ, durumYolu };
  assert.equal(kararVer(girdi, secenek).karar, 'continue');
  assert.equal(kararVer(girdi, secenek).karar, 'continue');
  assert.equal(kararVer(girdi, secenek).karar, 'allow');
  // Sınırda bırakma sayacı temizler: sonraki turda yeniden iki itme hakkı doğar.
  assert.equal(kararVer(girdi, secenek).karar, 'continue');
  assert.equal(kararVer(girdi, { oku: () => UYUMLU, durumYolu }).karar, 'allow');
  assert.equal(kararVer(girdi, secenek).karar, 'continue');
});

test('kararVer: karmaşık oturumda uyumsuz raporu en fazla iki kez geri iter', () => {
  const girdi = { hookEventName: 'Stop', executionNum: 50, continuationActive: false };
  const kotu = kararVer(girdi, { oku: () => UYUMSUZ });
  assert.equal(kotu.karar, 'continue');
  assert.match(kotu.reason, /§2\.8/);
  assert.match(kotu.reason, /Kısmen/);
  assert.equal(kararVer(girdi, { oku: () => UYUMLU }).karar, 'allow');
});

test('kararVer: ZCode Stop girdisi toolCallCount eşiğinde denetlenir, block sinyali ve durum sayacı kullanılır', (t) => {
  const dizin = fs.mkdtempSync(path.join(os.tmpdir(), 'kapanis-zcode-'));
  t.after(() => fs.rmSync(dizin, { recursive: true, force: true }));
  const durumYolu = path.join(dizin, 'durum.json');
  const girdi = { hook_event_name: 'Stop', toolCallCount: 12, session_id: 'z-1', last_assistant_message: UYUMSUZ };
  const secenek = { durumYolu };
  const ilk = kararVer(girdi, secenek);
  assert.equal(ilk.karar, 'continue');
  assert.equal(ilk.platform, 'zcode');
  assert.equal(kararVer(girdi, secenek).karar, 'continue');
  assert.equal(kararVer(girdi, secenek).karar, 'allow');
  assert.equal(kararVer({ ...girdi, toolCallCount: 3 }, secenek).karar, 'allow');
  assert.equal(kararVer({ ...girdi, last_assistant_message: UYUMLU }, secenek).karar, 'allow');
});

test('sonRaporuBul: ZCode transcript jsonl son assistant mesajını okur', (t) => {
  const dizin = fs.mkdtempSync(path.join(os.tmpdir(), 'kapanis-zcode-jsonl-'));
  t.after(() => fs.rmSync(dizin, { recursive: true, force: true }));
  const dosya = path.join(dizin, 'transcript.jsonl');
  fs.writeFileSync(dosya, JSON.stringify({ message: { role: 'assistant', content: [{ type: 'text', text: 'zcode raporu' }] } }) + '\n');
  assert.equal(sonRaporuBul(dosya), 'zcode raporu');
});

test('turAracSayisiBul ve kararVer: Antigravity executionNum 0 iken son tur tool_calls sayılır', (t) => {
  const dizin = fs.mkdtempSync(path.join(os.tmpdir(), 'kapanis-ag-tur-'));
  t.after(() => fs.rmSync(dizin, { recursive: true, force: true }));
  const durumYolu = path.join(dizin, 'durum.json');
  const dosya = path.join(dizin, 'transcript.jsonl');
  const kayitlar = [
    { type: 'USER_INPUT', content: 'eski' },
    { type: 'PLANNER_RESPONSE', source: 'MODEL', tool_calls: Array.from({ length: 12 }, () => ({ name: 'read_file' })) },
    { type: 'USER_INPUT', content: 'yeni' },
    { type: 'PLANNER_RESPONSE', source: 'MODEL', tool_calls: Array.from({ length: 6 }, () => ({ name: 'read_file' })) },
    { type: 'PLANNER_RESPONSE', source: 'MODEL', tool_calls: Array.from({ length: 4 }, () => ({ name: 'edit_file' })), content: UYUMSUZ }
  ];
  fs.writeFileSync(dosya, kayitlar.map((k) => JSON.stringify(k)).join('\n') + '\n');
  assert.equal(turAracSayisiBul(dosya), 10);
  const sonuc = kararVer({ hookEventName: 'Stop', executionNum: 0, continuationActive: false, transcriptPath: dosya, conversationId: 'ag-1' }, { durumYolu });
  assert.equal(sonuc.karar, 'continue');
  assert.equal(sonuc.turAracSayisi, 10);
  assert.equal(kararVer({ hookEventName: 'Stop', executionNum: 0, continuationActive: true, transcriptPath: dosya, conversationId: 'ag-1' }, { durumYolu }).karar, 'allow');

  const kisa = path.join(dizin, 'kisa.jsonl');
  fs.writeFileSync(kisa, [
    { type: 'USER_INPUT', content: 'kisa' },
    { type: 'PLANNER_RESPONSE', source: 'MODEL', tool_calls: [{ name: 'read_file' }], content: UYUMSUZ }
  ].map((k) => JSON.stringify(k)).join('\n') + '\n');
  assert.equal(turAracSayisiBul(kisa), 1);
  assert.equal(kararVer({ hookEventName: 'Stop', executionNum: 0, continuationActive: false, transcriptPath: kisa, conversationId: 'ag-2' }, { durumYolu }).karar, 'allow');
});
