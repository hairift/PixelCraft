import { test } from "node:test";
import assert from "node:assert/strict";
import {
  banjir,
  poligon,
  potong,
  tempel,
  campur,
  ubahTepi,
} from "../src/piksel.ts";

const pola = ["", "#000000", "#000000", ""];

test("Isian hanya melewati diagonal bila diaktifkan", () => {
  assert.equal(banjir(pola, 2, 2, 0, 0, false, false, 0).size, 1);
  assert.equal(banjir(pola, 2, 2, 0, 0, true, false, 0).size, 2);
});

test("Gradasi membulatkan nilai tengah setiap kanal", () => {
  assert.equal(campur("#ffffff", "#000000", 0.5), "#808080");
});

test("Bagian transparan stempel mempertahankan warna tujuan", () => {
  const hasil = ["", "", "#ff0000", ""];
  tempel(hasil, 2, 2, potong(pola, 2, 2, new Set([1, 3])), 0, 0);
  assert.equal(hasil[0], "#000000");
  assert.equal(hasil[2], "#ff0000");
});

test("Laso mencakup tepi kanvas dan dapat diperkecil satu piksel", () => {
  const pilihan = poligon(
    [
      { x: 0, y: 0 },
      { x: 3, y: 0 },
      { x: 3, y: 3 },
      { x: 0, y: 3 },
    ],
    4,
    4,
  );
  assert.equal(pilihan.size, 16);
  assert.deepEqual(ubahTepi(pilihan, 4, 4, -1), new Set([5, 6, 9, 10]));
});
