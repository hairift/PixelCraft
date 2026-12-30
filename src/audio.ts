export type Rekaman = {
  nama: string;
  data: string;
  offset: number;
  volume: number;
};
export function bacaAudio(v: unknown): Rekaman | undefined {
  const a = v as Rekaman;
  if (
    typeof a?.nama !== "string" ||
    typeof a.data !== "string" ||
    !/^data:audio\/[a-z0-9+.-]+;base64,/i.test(a.data) ||
    !Number.isFinite(a.offset) ||
    !Number.isFinite(a.volume) ||
    a.volume < 0 ||
    a.volume > 1
  )
    return;
  return a;
}
export function waktuAudio(durasi: number[], f: number, offset: number) {
  return (durasi.slice(0, f).reduce((a, b) => a + b, 0) - offset) / 1000;
}
export async function imporAudio(file: File): Promise<Rekaman> {
  if (file.size > 32 * 1024 * 1024) throw Error("32 MiB");
  const url = URL.createObjectURL(file);
  try {
    const el = new Audio();
    el.preload = "metadata";
    await new Promise<void>((selesai, gagal) => {
      el.onloadedmetadata = () => selesai();
      el.onerror = () => gagal(Error(file.name));
      el.src = url;
    });
    const data = await new Promise<string>((ok, gagal) => {
      const baca = new FileReader();
      baca.onerror = () => gagal(baca.error);
      baca.onload = () =>
        ok(
          String(baca.result).replace(
            /^data:[^;]*;/,
            file.type.startsWith("audio/")
              ? "data:" + file.type + ";"
              : "data:audio/wav;",
          ),
        );
      baca.readAsDataURL(file);
    });
    return { nama: file.name, data, offset: 0, volume: 1 };
  } finally {
    URL.revokeObjectURL(url);
  }
}
