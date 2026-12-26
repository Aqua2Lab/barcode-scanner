'use strict';

const assert = require('assert');
const fs = require('fs');
const vm = require('vm');

function loadItemPhoto() {
  const sandbox = {
    console: console,
    document: {
      readyState: 'complete',
      getElementById() { return null; },
      querySelectorAll() { return []; },
      addEventListener() {},
      body: { setAttribute() {} },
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
const css = fs.readFileSync('item-photo.css', 'utf8');
const js = fs.readFileSync('item-photo.js', 'utf8');
const gs = fs.readFileSync('Code.gs', 'utf8');
const app = fs.readFileSync('app.js', 'utf8');
const photo = loadItemPhoto();

assert.ok(page.includes('id="storeChevron"'));
assert.ok(page.includes('id="storeOutrun"'));
assert.ok(page.includes('id="cashier"'));
assert.ok(page.includes('id="takePhoto"'));
assert.ok(page.includes('Take Photo'));
assert.ok(page.includes('accept="image/*"'));
assert.ok(page.includes('capture="environment"'));
assert.ok(page.includes('id="preview"'));
assert.ok(page.includes('id="retakePhoto"'));
assert.ok(page.includes('id="itemName"'));
assert.ok(page.includes('id="qty"'));
assert.ok(page.includes('id="qtyMinus"'));
assert.ok(page.includes('id="qtyPlus"'));
assert.ok(page.includes('id="saveBtn"'));
assert.ok(page.includes('id="todayList"'));
assert.ok(page.includes('src="item-photo.js"'));
assert.ok(css.includes('min-height:64px'));
assert.ok(css.includes('.step{height:64px'));
assert.ok(css.includes('[hidden]{display:none !important}'));

assert.strictEqual(photo.ITEM_PHOTO_SHEET_URL, 'https://script.google.com/macros/s/AKfycbzBJ1M9Cu3l9e_PhcxyTLBwOdkX5-cwsnXQ-Z8P-ZX9c_gDtYJ0LoM-pIS6VtvDzL0/exec');
assert.ok(app.includes(photo.ITEM_PHOTO_SHEET_URL));
assert.strictEqual(photo.ITEM_PHOTO_MAX_SIDE, 1280);
assert.strictEqual(photo.ITEM_PHOTO_JPEG_QUALITY, 0.7);
assert.strictEqual(photo.itemPhotoPickStore('?store=outrun', 'Chevron'), 'Outrun');
assert.strictEqual(photo.itemPhotoPickStore('?store=Chevron', 'Outrun'), 'Chevron');
assert.strictEqual(photo.itemPhotoPickStore('', 'Outrun'), 'Outrun');
assert.strictEqual(photo.itemPhotoPickStore('', ''), 'Chevron');
assert.strictEqual(photo.itemPhotoQtyValue(''), 1);
assert.strictEqual(photo.itemPhotoQtyValue('0'), 1);
assert.strictEqual(photo.itemPhotoQtyValue('4'), 4);
assert.strictEqual(photo.itemPhotoScannerHref('Outrun'), 'outrun.html');
assert.strictEqual(photo.itemPhotoScannerHref('Chevron'), 'index.html');

assert.ok(js.includes("kind: 'itemPhoto'"));
assert.ok(js.includes("mode: 'no-cors'"));
assert.ok(js.includes('itemPhotoLookup'));
assert.ok(js.includes('itemPhotoClearPending'));
assert.ok(js.includes("ITEM_PHOTO_CASHIER_KEY = 'barcodeScannerCashier'"));

assert.ok(gs.includes("if (d && d.kind === 'itemPhoto')"));
assert.ok(gs.includes('findItemPhoto_'));
assert.ok(gs.includes('duplicate: true'));
assert.ok(gs.includes("['Timestamp', 'Store', 'Cashier', 'Item Name', 'Qty', 'Photo Link', 'Entry ID']"));
assert.ok(gs.includes("Utilities.formatDate(new Date(), 'America/Chicago', 'MM/dd/yyyy hh:mm:ss a')"));
assert.ok(gs.includes('d.code'));
assert.ok(gs.includes('sh.getRange(2, 1, 1, 8).setValues'));
assert.ok(gs.includes('DriveApp.getFoldersByName(ITEM_PHOTO_FOLDER)'));
assert.ok(gs.includes('insertSheet(ITEM_PHOTO_TAB)'));
assert.ok(gs.includes('SpreadsheetApp.getActiveSpreadsheet().getSheets()[0]'));
assert.ok(gs.indexOf("d.kind === 'itemPhoto'") < gs.indexOf('getSheets()[0]'));

console.log('item photo page stores, camera, qty, and sheet wiring');
