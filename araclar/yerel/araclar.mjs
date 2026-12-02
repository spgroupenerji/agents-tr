// Code-mode modülü: `ctx_execute` ya da Node betiği içinde yerel araçları fonksiyon olarak çağırır; çıktı betik içinde filtrelenir, modele yalnız özet döner.
import { yerelAraclar } from './yerel-cekirdek.mjs';

const araclar = yerelAraclar();

/** Köprünün durumu: ripwire ve trail bulunuyor mu, sürümleri ne. */
export const durum = () => araclar.durum();
/** Kod değişikliğine başlamadan doğru dosyaları bul (ripwire --for). */
export const kodAra = (secenek = {}) => araclar.ripwire({ ...secenek, eylem: 'kod_ara' });
/** Değişikliğin ulaştığı her yeri gör (ripwire --impact). */
export const etki = (secenek = {}) => araclar.ripwire({ ...secenek, eylem: 'etki' });
/** Değişen dosyalara ulaşan test dosyalarını seç (ripwire --affected). */
export const testSec = (secenek = {}) => araclar.ripwire({ ...secenek, eylem: 'test_sec' });
/** Commit/PR öncesi test kapısı (ripwire --test-gate; çıkış 4 = kapsanmayan etki). */
export const kapi = (secenek = {}) => araclar.ripwire({ ...secenek, eylem: 'kapi' });
/** Hangi ripwire komutunun uygun olduğunu sor (--help-task). */
export const oneri = (secenek = {}) => araclar.ripwire({ ...secenek, eylem: 'oneri' });
/** Depo haritası (trail map --json; grafik yoksa bir kez inşa eder). */
export const harita = (secenek = {}) => araclar.trail({ ...secenek, eylem: 'harita' });
/** Bir sembolün çağıranları ya da çağırdıkları (trail callers). */
export const cagri = (secenek = {}) => araclar.trail({ ...secenek, eylem: 'cagri' });
/** Dal diff'ini öğrenmelere karşı denetle (trail check). */
export const kontrol = (secenek = {}) => araclar.trail({ ...secenek, eylem: 'kontrol' });
/** Karar anını learning olarak yaz (trail note). */
export const notYaz = (secenek = {}) => araclar.trail({ ...secenek, eylem: 'not' });
