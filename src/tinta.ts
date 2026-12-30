import { flushSync } from "react-dom";

type Posisi = { x: number; y: number };

// Peta waktu kedatangan tinta. Frekuensi rendah membentuk cabang besar,
// oktaf yang lebih halus memecah tepi cabang menjadi percikan.
function aliran(w: number, h: number, asal: Posisi) {
  const benih = Float32Array.from({ length: 65536 }, () => Math.random() - 0.5);
  const sampel = (x: number, y: number) => benih[((y & 255) << 8) + (x & 255)];
  const halus = (v: number) => v * v * (3 - 2 * v);
  const campur = (a: number, b: number, t: number) => a + (b - a) * t;
  function derau(a: number, b: number) {
    const x = Math.floor(a),
      y = Math.floor(b),
      t = halus(a - x);
    return campur(
      campur(sampel(x, y), sampel(x + 1, y), t),
      campur(sampel(x, y + 1), sampel(x + 1, y + 1), t),
      halus(b - y),
    );
  }
  const jarak = Math.hypot(w, h);
  return Float32Array.from({ length: w * h }, (_, i) => {
    const x = i % w,
      y = Math.floor(i / w);
    const u = x / jarak,
      v = y / jarak;
    const a = u + derau(u * 8, v * 8) * 0.11;
    const b = v + derau(u * 7 + 20, v * 7) * 0.11;
    let riak = 0;
    for (let k = 5; k < 200; k *= 2) riak += derau(a * k, b * k) / k ** 0.78;
    return Math.hypot(x - asal.x * w, y - asal.y * h) / jarak + riak;
  });
}

export async function tuangTinta(ganti: () => void) {
  if (
    !document.startViewTransition ||
    matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    ganti();
    return;
  }
  const kanvas = document.createElement("canvas");
  const w = (kanvas.width = 320),
    h = (kanvas.height = Math.round((320 * innerHeight) / innerWidth));
  const konteks = kanvas.getContext("2d")!;
  const muka = konteks.createImageData(w, h);
  const waktu = aliran(w, h, { x: 0.95, y: 0.03 });
  const gaya = document.createElement("style");
  document.head.appendChild(gaya);
  function lukis(t: number) {
    for (let i = 0; i < waktu.length; i++)
      muka.data[i * 4 + 3] = (t - waktu[i]) * 12500;
    konteks.putImageData(muka, 0, 0);
    gaya.textContent =
      "::view-transition-new(root){mask:url(" +
      kanvas.toDataURL() +
      ") center / 100% 100% no-repeat}";
  }
  lukis(-1);
  const transisi = document.startViewTransition(() => flushSync(ganti));
  try {
    await transisi.ready;
    const mulai = performance.now();
    await new Promise<void>((selesai) => {
      function gerak(kini: number) {
        const t = (kini - mulai) / 1100;
        lukis(t * 1.66 - 0.31);
        if (t < 1) requestAnimationFrame(gerak);
        else selesai();
      }
      requestAnimationFrame(gerak);
    });
  } catch {
    // Peramban dapat melewati transisi saat tab disembunyikan.
  } finally {
    transisi.skipTransition();
    gaya.remove();
  }
}
