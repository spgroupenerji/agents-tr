import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { gitDeposuMu, yerelAraclar } from '../yerel/yerel-cekirdek.mjs';
import { geciciDizin } from './yardimci.mjs';

// Sahte çalıştırıcı: çağrılan komutları kaydeder; kalite_kapi yetenek denetiminin --help yanıtı sabittir.
function sahte() {
  const komutlar = [];
  return {
    komutlar,
    bul: (ad) => ({ ad, komut: '/sahte/' + ad, on: [], yol: '/sahte/' + ad }),
    calistir: async (komut, argumanlar) => {
      komutlar.push([komut, ...argumanlar]);
      const cikti = argumanlar.includes('--help') ? '--for --impact --affected --test-gate --edit-check --quality-delta --safe-delete' : '';
      return { kod: 0, cikti };
    }
  };
}

function gitDizini(t, gitli) {
  const dizin = geciciDizin(t, 'kopru-gitdisi-');
  if (gitli) fs.mkdirSync(path.join(dizin, '.git'));
  return dizin;
}

test('gitDeposuMu: .git yukarı zincirde bulunur, git dışı dizinde false', (t) => {
  const dizin = gitDizini(t, true);
  const alt = path.join(dizin, 'alt', 'ic');
  fs.mkdirSync(alt, { recursive: true });
  assert.equal(gitDeposuMu(dizin), true);
  assert.equal(gitDeposuMu(alt), true);
  assert.equal(gitDeposuMu(gitDizini(t, false)), false);
});

test('git dışı kalite_kapi: ripwire koşmaz, açık uygulanamaz sonucu kapiya yönlendirir', async (t) => {
  const dizin = gitDizini(t, false);
  const s = sahte();
  const sonuc = await yerelAraclar(s).ripwire({ eylem: 'kalite_kapi', dizin });
  assert.equal(s.komutlar.length, 0);
  assert.equal(sonuc.kod, 0);
  assert.equal(sonuc.durum, 'uygulanamaz');
  assert.match(sonuc.cikti, /\[uygulanamaz\] git deposu değil/);
  assert.match(sonuc.cikti, /`kapi`/);
});

test('git dışı dosyasız kapi: ripwire koşmaz, dosya listesi istenir', async (t) => {
  const dizin = gitDizini(t, false);
  const s = sahte();
  const sonuc = await yerelAraclar(s).ripwire({ eylem: 'kapi', dizin });
  assert.equal(s.komutlar.length, 0);
  assert.equal(sonuc.durum, 'uygulanamaz');
  assert.match(sonuc.cikti, /dosya listesi gerekli/);
  assert.match(sonuc.cikti, /`dosyalar`/);
});

test('git dışı dosyalı kapi: ripwire --test-gate=liste ile normal akışta çalışır', async (t) => {
  const dizin = gitDizini(t, false);
  const s = sahte();
  const sonuc = await yerelAraclar(s).ripwire({ eylem: 'kapi', dosyalar: ['ornek.mjs'], dizin });
  assert.equal(sonuc.durum, undefined);
  assert.deepEqual(s.komutlar, [['/sahte/ripwire', dizin, '--test-gate=ornek.mjs']]);
});

test('gitli depoda davranış aynen kalır: dosyasız kapi ve kalite_kapi ripwire\'a gider', async (t) => {
  const dizin = gitDizini(t, true);
  const s = sahte();
  const araclar = yerelAraclar(s);
  const kapi = await araclar.ripwire({ eylem: 'kapi', dizin });
  const kalite = await araclar.ripwire({ eylem: 'kalite_kapi', dizin });
  assert.equal(kapi.durum, undefined);
  assert.equal(kalite.durum, undefined);
  assert.deepEqual(s.komutlar, [
    ['/sahte/ripwire', dizin, '--test-gate'],
    ['/sahte/ripwire', '--help'],
    ['/sahte/ripwire', dizin, '--quality-delta']
  ]);
});

test('gitli depoda dosyalı kapi aynen --test-gate=liste taşır', async (t) => {
  const dizin = gitDizini(t, true);
  const s = sahte();
  await yerelAraclar(s).ripwire({ eylem: 'kapi', dosyalar: ['a.js'], dizin });
  assert.deepEqual(s.komutlar, [['/sahte/ripwire', dizin, '--test-gate=a.js']]);
});

test('git dışı kalite_kapi: geçersiz taban uygulanamaz yerine doğrulama hatası verir', async (t) => {
  const dizin = gitDizini(t, false);
  const s = sahte();
  await assert.rejects(yerelAraclar(s).ripwire({ eylem: 'kalite_kapi', taban: '!!', dizin }), /geçersiz git ref/);
  assert.equal(s.komutlar.length, 0);
});
