import test from "node:test";
import assert from "node:assert/strict";
import { lintasan, periksaKaki } from "../src/gerak.ts";

test("Lintasan memakai waktu tiap bingkai dan tidak mengubah sel asal", () => {
  const asal = ["#ffffff", "", "", ""];
  const p = {
    w: 4,
    h: 1,
    durasi: [100, 200, 100],
    lapis: [{ sel: [asal, asal, asal] }],
  };
  lintasan(p, 0, 0, 2, { x: 3, y: 0 }, 0, 0, false);
  assert.deepEqual(
    p.lapis[0].sel.map((a) => a.indexOf("#ffffff")),
    [0, 1, 3],
  );
});
test("Gerak kaki mengimbangi gerak mendatar", () => {
  const titik = (x) => [{ jenis: "Socket", nama: "kaki", x, y: 1 }];
  const p = {
    durasi: [100, 100],
    meta: { tanda0: titik(3), tanda1: titik(1) },
  };
  assert.equal(periksaKaki(p, "kaki", 0, 1, 20)[0].jarak, 0);
  assert.equal(periksaKaki(p, "kaki", 0, 1, 0)[0].jarak, 2);
});
