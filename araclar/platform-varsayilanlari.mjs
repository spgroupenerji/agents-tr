// Platform varsayılanı: şemayı her istekte tam gönderen platformda (DSH 0.1.2-rc.1)
// yalnız ortak payda açık gelir; şemayı erteleyen platformlarda kategori varsayılanı geçerlidir.
export const TAM_SEMA_PLATFORMLARI = Object.freeze(['dsh']);
export const DSH_MINIMAL = Object.freeze(['context7', 'yerel-araclar']);

export function varsayilanAktif(kategoriVarsayilani, platformAd, alias) {
  if (TAM_SEMA_PLATFORMLARI.includes(platformAd)) return DSH_MINIMAL.includes(alias);
  return kategoriVarsayilani !== 'pasif';
}
