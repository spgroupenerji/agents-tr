// Code-mode modülü: `ctx_execute` ya da Node betiği içinde yerel araçları fonksiyon olarak çağırır; çıktı betik içinde filtrelenir, modele yalnız özet döner.
import { RIPWIRE_EYLEMLERI, TRAIL_EYLEMLERI, yerelAraclar } from './yerel-cekirdek.mjs';

const araclar = yerelAraclar();
const eylem = (arac, ad) => (secenek = {}) => araclar[arac]({ ...secenek, eylem: ad });

/** Köprünün durumu: ripwire ve trail bulunuyor mu, sürümleri ne. */
export const durum = () => araclar.durum();
/** Code-mode eylemleri: `kodAra`, `etki`, `testSec`, `kapi`, `duzenKontrol`, `kaliteKapi`, `silmeKontrol`, `oneri`, `kontrol`, `notYaz`, `oku`, `harita`, `ara`, `hepsi`, `sembol`, `cagri`. */
export const [kodAra, etki, testSec, kapi, duzenKontrol, kaliteKapi, silmeKontrol, oneri] = RIPWIRE_EYLEMLERI.map((ad) => eylem('ripwire', ad));
export const [kontrol, notYaz, oku, harita, ara, hepsi, sembol, cagri] = TRAIL_EYLEMLERI.map((ad) => eylem('trail', ad));
