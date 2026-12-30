'use strict';

const assert = require('assert');
const fs = require('fs');
const kit = require('../scanner.js');
const catalog = require('../products.js');

const map = JSON.parse(fs.readFileSync('products.json', 'utf8'));
const index = catalog.buildIndex(map);
const app = fs.readFileSync('app.js', 'utf8');

const misreads = [
  '1047166024999',
  '6034500109080',
  '515141910076',
  '171347',
  '100666000083',
  '122700000712',
  '04210702',
  '12420308',
  '02820217'
];

const validUpcs = {
  '042100024999': 'COUGAR FINE CUT NATURAL',
  '043300109080': 'LUCKY STRIKE GOLD BOX 100',
  '685141910076': '24/7 gold 100',
  '012300000239': 'CAMEL SNUS TIN CAN',
  '012300000888': 'CAMEL SNUS TIN CAN',
  '028200009623': 'MARLBORO 72 MENTHOL'
};

function cameraHit(code) {
  return kit.normalizeBarcode(code, '');
}

// Partial and non-retail camera reads never lock.
assert.strictEqual(cameraHit('171347'), null, '6-digit partial scan');
assert.strictEqual(kit.normalizeBarcode('171347', 'upc_e'), null, '6-digit partial UPC-E');
assert.strictEqual(kit.normalizeBarcode('HELLO123', 'code_128'), null);
assert.strictEqual(kit.normalizeBarcode('042100024998', 'upc_a'), null, 'bad UPC-A check digit');
assert.strictEqual(kit.normalizeBarcode('96385075', 'ean_8'), null, 'bad EAN-8 check digit');
assert.strictEqual(kit.normalizeBarcode('5901234123458', 'ean_13'), null, 'bad EAN-13 check digit');
assert.strictEqual(kit.interpretManual('171347').code, '017134000073', 'manual 6-digit UPC-E still expands');

// Glossy misreads from today must not match the real Modisoft items.
misreads.forEach(function (code) {
  assert.strictEqual(catalog.lookupName(index, code), '', 'misread is not a catalog hit ' + code);
  assert.notStrictEqual(code, '042100024999');
  assert.notStrictEqual(code, '043300109080');
  assert.notStrictEqual(code, '685141910076');
});
assert.strictEqual(catalog.lookupName(index, '1047166024999'), '');
assert.strictEqual(catalog.lookupName(index, '042100024999'), 'COUGAR FINE CUT NATURAL');
assert.strictEqual(catalog.lookupName(index, '6034500109080'), '');
assert.strictEqual(catalog.lookupName(index, '043300109080'), 'LUCKY STRIKE GOLD BOX 100');
assert.strictEqual(catalog.lookupName(index, '515141910076'), '');
assert.strictEqual(catalog.lookupName(index, '685141910076'), '24/7 gold 100');

Object.keys(validUpcs).forEach(function (code) {
  const hit = kit.normalizeBarcode(code, 'upc_a');
  assert.ok(hit, 'valid UPC-A ' + code);
  assert.strictEqual(hit.code, code);
  assert.strictEqual(hit.format, 'UPC_A');
  assert.strictEqual(catalog.lookupName(index, code), validUpcs[code], code);
  assert.ok(catalog.lookupItemInfo(index, hit), 'catalog camera match ' + code);
});

misreads.forEach(function (code) {
  const hit = cameraHit(code);
  if (hit) assert.strictEqual(catalog.lookupItemInfo(index, hit), null, 'misread camera hit is not in the store list ' + code);
});

const upce = kit.normalizeBarcode('02896223', 'upc_e');
assert.ok(upce && upce.upca === '028200009623');
assert.strictEqual(catalog.lookupItemInfo(index, upce).name, 'MARLBORO 72 MENTHOL');
assert.strictEqual(catalog.lookupName(index, '02896223'), 'MARLBORO 72 MENTHOL');

const ean = kit.normalizeBarcode('5901234123457', 'ean_13');
assert.ok(ean && ean.code === '5901234123457' && ean.format === 'EAN_13');
const ean8 = kit.normalizeBarcode('96385074', 'ean_8');
assert.ok(ean8 && ean8.code === '96385074' && (ean8.format === 'EAN_8' || ean8.format === 'UPC_E'));

const typedBad = kit.interpretManual('12345678');
assert.ok(typedBad && typedBad.code === '12345678' && typedBad.unverified, 'manual typing still accepts unverified codes');
assert.strictEqual(kit.interpretManual('028200009623').code, '028200009623');
assert.strictEqual(kit.interpretManual('289622').code, '028200009623');
assert.ok(kit.interpretManual('04210702'), 'manual typing still accepts an 8-digit code');

const confirmer = kit.createScanConfirmer(2);
assert.strictEqual(confirmer.push(kit.normalizeBarcode('042100024999', 'upc_a')), null, 'first frame does not lock');
const locked = confirmer.push(kit.normalizeBarcode('042100024999', 'upc_a'));
assert.ok(locked && locked.code === '042100024999', 'second matching frame locks');

confirmer.reset();
assert.strictEqual(confirmer.push(kit.normalizeBarcode('042100024999', 'upc_a')), null);
assert.strictEqual(confirmer.push(kit.normalizeBarcode('043300109080', 'upc_a')), null, 'different code resets streak');
assert.strictEqual(confirmer.push(null), null, 'miss resets streak');
assert.strictEqual(confirmer.push(kit.normalizeBarcode('043300109080', 'upc_a')), null);
assert.ok(confirmer.push(kit.normalizeBarcode('043300109080', 'upc_a')));

// A flickering run of today's misreads must not lock.
confirmer.reset();
misreads.forEach(function (code) {
  assert.strictEqual(confirmer.push(cameraHit(code) || { code: code, raw: code, format: 'OTHER' }), null, 'flicker ' + code);
});
assert.strictEqual(confirmer.push(cameraHit('171347')), null);

assert.ok(!/upcitemdb|openfoodfacts|go-upc|barcodelookup|ean-search/i.test(app));
assert.ok(app.includes('createScanConfirmer(3)'));
assert.ok(app.includes('catalogCameraMatch'));
assert.ok(app.includes('Not in the store list. Type the UPC printed under the barcode.'));
assert.ok(app.includes("want=['upc_e','upc_a','ean_13','ean_8']"));
assert.ok(!app.includes('code_128'));
assert.ok(app.includes('ProductCatalog.lookupItemInfo'));
assert.ok(app.includes('lookupPreviousScan'));
assert.ok(fs.readFileSync('products.js', 'utf8').includes("CACHE_NAME = 'count-products-v3'"));
assert.ok(!String(map['012300000239'].name).toLowerCase().includes('autograph'));
assert.ok(!String(map['012300000888'].name).toLowerCase().includes('autograph'));
assert.strictEqual(map['012300000239'].name, 'CAMEL SNUS TIN CAN');
assert.strictEqual(map['012300000888'].name, 'CAMEL SNUS TIN CAN');

console.log('camera validation rejects partial/invalid reads and keeps valid retail UPCs');
misreads.forEach(function (code) {
  const hit = cameraHit(code);
  console.log(code + ' camera=' + (hit ? hit.format + ' ' + hit.code : 'rejected') + ' catalog=' + (catalog.lookupName(index, code) || 'none'));
});
Object.keys(validUpcs).forEach(function (code) {
  console.log(code + ' -> ' + validUpcs[code]);
});
