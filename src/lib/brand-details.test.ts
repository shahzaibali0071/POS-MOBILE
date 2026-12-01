import assert from "node:assert/strict";
import { test } from "node:test";
import { mergeSpecs, parseBrandDetails, toText } from "./brand-details";

test("table rows become specs", () => {
  const d = parseBrandDetails(`<table><tr><td>Bluetooth Version</td><td>5.4</td></tr><tr><th>Battery</th><td>400mAh &amp; 15 hrs</td></tr><tr><td colspan="2">Notes</td></tr></table>`);
  assert.deepEqual(d.specs, [["Bluetooth Version", "5.4"], ["Battery", "400mAh & 15 hrs"]]);
});

test("label: value lines, strong labels and plain bullets", () => {
  const d = parseBrandDetails(`
    <p>The SOVO earbuds are designed for users who demand premium sound. Enjoy it every day.</p>
    <p><strong>Output:</strong> 20W PD</p>
    <p><b>Cable Length</b> 1m</p>
    Driver: 13mm<br>Charging Port: Type-C<br>
    <ul><li>Deep bass with HD stereo</li><li>Bluetooth: 5.3</li><li>Auto pairing &amp; voice assistant</li><li>Free delivery all over Pakistan</li></ul>`);
  assert.deepEqual(d.specs, [["Output", "20W PD"], ["Cable Length", "1m"], ["Driver", "13mm"], ["Charging Port", "Type-C"], ["Bluetooth", "5.3"]]);
  assert.deepEqual(d.features, ["Deep bass with HD stereo", "Auto pairing & voice assistant"]);
});

test("sentences with colons are not specs; empty input is safe", () => {
  const d = parseBrandDetails("<p>Note: this product is engineered for every beat and inspired by the studio sound you love.</p>");
  assert.deepEqual(d.specs, []);
  assert.deepEqual(parseBrandDetails(null), { specs: [], features: [] });
  assert.equal(toText("A&nbsp;&#8211;&#x2013; <i>B</i>"), "A –– B");
});

test("POS specs win over official ones with the same label", () => {
  assert.deepEqual(
    mergeSpecs([["Brand", "Space"], ["Model", "CE-71"]], [["model", "CE71"], ["Length", "1m"]]),
    [["Brand", "Space"], ["Model", "CE-71"], ["Length", "1m"]],
  );
});

test("selling points, header rows and unfilled template text", () => {
  const d = parseBrandDetails(`<table><tr><td>Feature</td><td>Details</td></tr><tr><td>Power Output</td><td>67.5W</td></tr></table>
    <ul><li><strong>Dual Interface:</strong> Compatible with both Micro USB and USB Type-C devices</li>
    <li>Charging Speed: Fast charging support (mention specific amps if available)</li>
    <li>Bluetooth Version: Bluetooth 5.4 stable link</li></ul>`);
  assert.deepEqual(d.specs, [["Power Output", "67.5W"], ["Bluetooth Version", "Bluetooth 5.4 stable link"]]);
  assert.deepEqual(d.features, ["Dual Interface: Compatible with both Micro USB and USB Type-C devices"]);
});
