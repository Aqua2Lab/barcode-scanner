'use strict';

const assert = require('assert');
const fs = require('fs');
const vm = require('vm');

function loadItemPhoto() {
  const sandbox = {
    console: console,
    document: {
      readyState: 'complete',
      body: {
        insertAdjacentHTML() {},
        setAttribute() {}
      },
      getElementById() { return null; },
      querySelectorAll() { return []; },
      addEventListener() {},
      createElement() { return { style: {} }; },
      head: { appendChild() {} }
    },
    location: { search: '' },
    localStorage: {
      data: {},
      getItem(key) { return Object.prototype.hasOwnProperty.call(this.data, key) ? this.data[key] : null; },
      setItem(key, value) { this.data[key] = String(value); },
      removeItem(key) { delete this.data[key]; }
    }
  };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(fs.readFileSync('item-photo.js', 'utf8'), sandbox, { filename: 'item-photo.js' });
  return sandbox;
}

const page = fs.readFileSync('item-photo.html', 'utf8');
const css = fs.readFileSync('app.css', 'utf8');
const js = fs.readFileSync('item-photo.js', 'utf8');
const gs = fs.readFileSync('Code.gs', 'utf8');
const app = fs.readFileSync('app.js', 'utf8');
const hotspot = fs.readFileSync('hotspot-app.js', 'utf8');
const photo = loadItemPhoto();

assert.ok(page.includes('href="app.css"'));
assert.ok(page.includes('src="item-photo.js"'));
assert.ok(page.includes("navigator.serviceWorker.register('item-photo-sw.js')"));
assert.ok(fs.existsSync('item-photo-sw.js'));
assert.ok(!page.includes('item-photo.css'));
assert.ok(!fs.existsSync('item-photo.css'));
assert.ok(js.includes('id="storeChevron"'));
assert.ok(js.includes('Thomasville Chevron'));
assert.ok(js.includes('Thomasville Outrun'));
assert.ok(js.includes('Counted by'));
assert.ok(js.includes('Location (optional)'));
assert.ok(js.includes('Back room'));
assert.ok(js.includes('Cooler'));
assert.ok(js.includes('Shelf/Aisle'));
assert.ok(js.includes('Counter'));
assert.ok(js.includes('Next →'));
assert.ok(js.includes('← Back'));
assert.ok(js.includes('Discard unsaved photos?'));
assert.ok(js.includes('popstate'));
assert.ok(js.includes('Take Photo'));
assert.ok(js.includes('Add another photo'));
assert.ok(js.includes('accept="image/*"'));
assert.ok(js.includes('capture="environment"'));
assert.ok(js.includes('id="thumbs"'));
assert.ok(js.includes('MAX_PHOTOS = 6'));
assert.ok(!js.includes('scanner.js'));
assert.ok(!js.includes('zxing'));
assert.ok(!js.includes('id="cam"'));
assert.ok(js.includes('There is no barcode scan on this page.'));
assert.ok(css.includes('.page.on{display:flex}'));
assert.ok(css.includes('.thumb-x'));
assert.ok(css.includes('[hidden]{display:none !important}'));

assert.ok(js.includes("SHEET_URL = 'https://script.google.com/macros/s/AKfycbzBJ1M9Cu3l9e_PhcxyTLBwOdkX5-cwsnXQ-Z8P-ZX9c_gDtYJ0LoM-pIS6VtvDzL0/exec'"));
assert.ok(app.includes('https://script.google.com/macros/s/AKfycbzBJ1M9Cu3l9e_PhcxyTLBwOdkX5-cwsnXQ-Z8P-ZX9c_gDtYJ0LoM-pIS6VtvDzL0/exec'));
assert.ok(js.includes('MAX_SIDE = 1280'));
assert.ok(js.includes('JPEG_QUALITY = 0.7'));
assert.strictEqual(photo.pickStore('?store=outrun', 'Thomasville Chevron'), 'Thomasville Outrun');
assert.strictEqual(photo.pickStore('?store=Chevron', 'Thomasville Outrun'), 'Thomasville Chevron');
assert.strictEqual(photo.pickStore('', 'Thomasville Outrun'), 'Thomasville Outrun');
assert.strictEqual(photo.pickStore('', ''), '');
assert.strictEqual(photo.pickCountedBy('?counter=Ava&store=chevron', 'Sam'), 'Ava');
assert.strictEqual(photo.pickCountedBy('?store=outrun', 'Sam'), 'Sam');
assert.strictEqual(photo.pickCountedBy('?counter=Porshia%20Robinson', ''), 'Porshia Robinson');
assert.strictEqual(photo.counterFromQuery('?counter=+'), '');
assert.strictEqual(photo.qtyValue(''), 1);
assert.strictEqual(photo.qtyValue('0'), 0);
assert.strictEqual(photo.qtyValue(0), 0);
assert.strictEqual(photo.qtyValue('4'), 4);
assert.ok(js.includes('min="0"'));
assert.ok(js.includes('Completely out of stock? Take the photo/details from the BTC catalog and enter 0 count.'));
assert.ok(js.includes('id="comment"'));
assert.ok(js.includes('Comment / Note (optional)'));
assert.ok(js.includes('comment: entry.comment'));
assert.strictEqual(photo.qtyEntered(''), null);
assert.strictEqual(photo.qtyEntered('0'), 0);
assert.strictEqual(photo.qtyEntered(0), 0);
assert.strictEqual(photo.qtyEntered('4'), 4);
assert.strictEqual(photo.qtyEntered('-1'), null);

assert.ok(js.includes('indexedDB.open'));
assert.ok(js.includes('waiting to sync'));
assert.ok(js.includes('Sync now'));
assert.ok(js.includes("addEventListener('online'"));
assert.ok(js.includes('SYNC_EVERY_MS'));
assert.ok(js.includes('queueDelete'));
assert.ok(js.includes('savedAt'));
assert.ok(fs.readFileSync('item-photo-sw.js', 'utf8').includes('item-photo.html'));
assert.ok(js.includes("kind: 'itemPhoto'"));
assert.ok(js.includes("mode: 'no-cors'"));
assert.ok(js.includes('photos: entry.photos'));
assert.ok(js.includes("SCANNER_NAME_KEY = 'barcodeScannerCashier'"));
assert.ok(app.includes("item-photo.html?store='+store.label") || app.includes('item-photo.html?store='));
assert.ok(app.includes('Thomasville Chevron'));
assert.ok(app.includes('Thomasville Outrun'));
assert.ok(hotspot.includes('item-photo.html'));
assert.ok(hotspot.includes('Photo an item'));
assert.ok(hotspot.includes("if(!cashierName()){$('p1st').textContent='Enter your name first'"));

assert.ok(gs.includes("if (d && d.kind === 'itemPhoto')"));
assert.ok(gs.includes('findItemPhoto_'));
assert.ok(gs.includes('duplicate: true'));
assert.ok(gs.includes("['Timestamp', 'Store', 'Location', 'Counted by', 'Item Name', 'Qty', 'Photo Link', 'Entry ID', 'Comment']"));
assert.ok(gs.includes('qty < 0'));
assert.ok(!gs.includes('qty < 1'));
assert.ok(gs.includes("d.qty === '' || d.qty == null"));
assert.ok(gs.includes('sheet.getRange(2, 1, 1, 9).setValues'));
assert.ok(gs.includes("sheet.getRange(1, 9).setValue('Comment')"));
assert.ok(gs.includes('value.comment'));
assert.ok(gs.includes("links.join('\\n')"));
assert.ok(gs.includes('photos.length > 6'));
assert.ok(gs.includes('itemPhotoStamp_'));
assert.ok(gs.includes('d.savedAt') || gs.includes('d && d.savedAt'));
assert.ok(gs.includes("Utilities.formatDate(new Date(), 'America/Chicago', 'MM/dd/yyyy hh:mm:ss a')"));
assert.ok(gs.includes('d.code'));
assert.ok(gs.includes("countSet_(row, cols, 'Barcode'"));
assert.ok(gs.includes('DriveApp.getFoldersByName(ITEM_PHOTO_FOLDER)'));
assert.ok(gs.includes('insertSheet(ITEM_PHOTO_TAB)'));
assert.ok(gs.includes('SpreadsheetApp.getActiveSpreadsheet().getSheets()[0]'));
assert.ok(gs.indexOf("d.kind === 'itemPhoto'") < gs.indexOf('saveCount_(d)'));
assert.ok(gs.includes("if (sh.getName() === ITEM_PHOTO_TAB)"));

console.log('item photo page uses counting look, setup then photos, and sheet wiring');
