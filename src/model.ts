export type Lapis = {
  id?: string;
  nama: string;
  terlihat: boolean;
  kunci: boolean;
  opasitas: number;
  mode: GlobalCompositeOperation;
  sel: string[][];
  alfa?: boolean;
  grup?: string;
  klip?: boolean;
  garis?: string;
};
export type Proyek = {
  nama: string;
  w: number;
  h: number;
  lapis: Lapis[];
  durasi: number[];
  palet: string[];
  tag?: {
    nama: string;
    mulai: number;
    akhir: number;
    arah: string;
    ulang?: boolean;
  }[];
  meta?: Record<string, unknown>;
};
export type Studio = {
  p: Proyek;
  ubah: (aksi: (salin: Proyek) => void) => void;
  f: number;
  setF: (n: number) => void;
  l: number;
  setL: (n: number) => void;
  warna: string;
  setWarna: (s: string) => void;
  kedua: string;
  setKedua: (s: string) => void;
  t: (id: string, en: string) => string;
  bawang: boolean;
  setBawang: (v: boolean) => void;
  putar: boolean;
  setPutar: (v: boolean) => void;
};
// lapis 0 paling bawah, sel[indeksFrame][y*w+x] = '' atau '#rrggbb' atau '#rrggbbaa', opasitas 0..1
