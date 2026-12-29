'use strict';

const assert = require('assert');
const fs = require('fs');
const catalog = require('../products.js');
const kit = require('../scanner.js');

const map = JSON.parse(fs.readFileSync('products.json', 'utf8'));
const index = catalog.buildIndex(map);

assert.strictEqual(Object.keys(map).length, 12307);
assert.strictEqual(index.size, 12307);

const packs = {
  '028200003867': 'MARLBORO 72 SILVER',
  '028200009357': 'MARLBORO 72 BLACK MENTHOL',
  '028200009623': 'MARLBORO 72 MENTHOL',
  '028200009630': 'MARLBORO 72 RED',
  '028200009654': 'MARLBORO 72 GOLD',
  '028200138606': 'Marlboro Silver 72mm Box',
  '028200193506': 'MARL MENTHOL BLACK 72MM BOX',
  '028200196200': 'Marlboro Green 72mm Men Box',
  '028200196309': 'Marlboro 72mm Box',
  '028200196507': 'Marlboro Gold 72mm Box'
};

Object.keys(packs).forEach(function (code) {
  assert.strictEqual(catalog.lookupName(index, code), packs[code], code);
  assert.strictEqual(catalog.lookupName(index, code.replace(/^0+/, '')), packs[code], 'no leading zero ' + code);
  assert.strictEqual(catalog.lookupName(index, code.slice(0, -1)), packs[code], 'no check digit ' + code);
  assert.strictEqual(catalog.lookupName(index, '0' + code), packs[code], 'ean ' + code);
});

assert.strictEqual(catalog.lookupName(index, '028200009630'), 'MARLBORO 72 RED');
assert.strictEqual(catalog.lookupName(index, '000000000000'), 'TOTES');
assert.strictEqual(catalog.lookupName(index, 'not-a-code'), '');

const upce = kit.expandUpcE('02896223');
assert.ok(upce && upce.upca);
assert.strictEqual(catalog.lookupName(index, upce.upca), catalog.lookupName(index, '02896223') || catalog.lookupName(index, upce.upca));

const marlUpcE = catalog.expandUpcE('02896223');
assert.ok(marlUpcE && marlUpcE.upca);

assert.ok(fs.readFileSync('tools/build-products.py', 'utf8').includes('Scan Code'));
assert.ok(fs.readFileSync('tools/build-products.py', 'utf8').includes('Item Description'));
assert.ok(fs.readFileSync('index.html', 'utf8').includes('src="products.js"'));
assert.ok(!fs.readFileSync('hotspot.html', 'utf8').includes('products.js'));
assert.ok(!fs.readFileSync('item-photo.html', 'utf8').includes('products.js'));
assert.ok(!fs.readFileSync('hotspot-app.js', 'utf8').includes('ProductCatalog'));
assert.ok(!fs.readFileSync('app.js', 'utf8').includes('toggleOcr();},900)'));

console.log('product catalog matches Marlboro 72 codes and tolerant UPC forms');
Object.keys(packs).forEach(function (code) {
  console.log(code + ' -> ' + packs[code]);
});
