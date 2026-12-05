import { formatAspResponse } from '@/lib/aspFormatter';

const UNLOCK_DEFINITIONS = Array.of(
  Array.of(11, 0, 'Chsht_protecta', 'Protecta shotgun with slugs'),
  Array.of(22, 1, 'Usrif_g3a3', 'H&K G3'),
  Array.of(33, 2, 'USSHT_Jackhammer', 'Jackhammer shotgun'),
  Array.of(44, 3, 'Usrif_sa80', 'SA-80'),
  Array.of(55, 4, 'Usrif_g36c', 'G36C'),
  Array.of(66, 5, 'RULMG_PKM', 'PKM'),
  Array.of(77, 6, 'USSNI_M95_Barret', 'Barret M82A2 (.50 cal rifle)'),
  Array.of(88, 1, 'sasrif_fn2000', 'FN2000'),
  Array.of(99, 2, 'sasrif_mp7', 'MP-7'),
  Array.of(111, 3, 'sasrif_g36e', 'G36E'),
  Array.of(222, 4, 'usrif_fnscarl', 'FN SCAR - L'),
  Array.of(333, 5, 'sasrif_mg36', 'MG36'),
  Array.of(444, 0, 'eurif_fnp90', 'P90'),
  Array.of(555, 6, 'gbrif_l96a1', 'L96A1')
);

export async function GET(request) {
  console.log('ASP getbackendinfo hit:', request.url);
  const now = Math.floor(Date.now() / 1000);

  return formatAspResponse(
    Array.of(
      {
        headers: Array.of('ver', 'now'),
        rows: Array.of(Array.of('0.1', now)),
      },
      {
        headers: Array.of('id', 'kit', 'name', 'descr'),
        rows: UNLOCK_DEFINITIONS,
      }
    )
  );
}
