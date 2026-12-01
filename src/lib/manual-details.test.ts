import assert from "node:assert/strict";
import { test } from "node:test";
import { cleanDetails, displayDetails } from "./manual-details";

test("cleanDetails trims, drops blanks, unfilled fields and duplicate labels", () => {
  const r = cleanDetails([["  Length ", " 1  metre "], ["", ""], ["Weight", ""], ["length", "2m"], ["Output", "60W"]], [" Fast ", "", "Fast", "Braided"]);
  assert.deepEqual(r, { specs: [["Length", "1 metre"], ["Output", "60W"]], features: ["Fast", "Braided"] });
  assert.ok("error" in cleanDetails([["", "60W"]], []));
  assert.ok("error" in cleanDetails("nope", []));
  assert.ok("error" in cleanDetails([], Array.from({ length: 13 }, (_, i) => `f${i}`)));
});

test("displayDetails: POS rows stay first, admin list replaces official", () => {
  const p = { baseSpecs: [["Brand", "Space"]] as [string, string][], specs: [["Brand", "Space"], ["Length", "1m"]] as [string, string][], features: ["Official"] };
  assert.deepEqual(displayDetails(p, undefined), { specs: p.specs, features: ["Official"] });
  assert.deepEqual(displayDetails(p, { specs: [["brand", "X"], ["Output", "60W"]], features: [], updatedAt: "" }), {
    specs: [["Brand", "Space"], ["Output", "60W"]],
    features: [],
  });
});
