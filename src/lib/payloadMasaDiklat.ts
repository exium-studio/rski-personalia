import formatDate from "./formatDate";

const keDetik = (jam?: number) => (jam ? jam * 3600 : undefined);

/** Dipakai tabel dan export agar isi keduanya selalu sama. */
export default function payloadMasaDiklat(filter: any) {
  return {
    search: filter?.search || undefined,
    unit_kerja: filter?.unit_kerja?.length
      ? filter.unit_kerja.map((u: any) => u.value)
      : undefined,
    tgl_mulai: formatDate(filter?.tgl_mulai, "short") || undefined,
    tgl_selesai: formatDate(filter?.tgl_selesai, "short") || undefined,
    more_than: keDetik(filter?.more_than),
    less_than: keDetik(filter?.less_than),
  };
}
