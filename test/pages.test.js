'use strict';

const assert = require('assert');
const fs = require('fs');
const vm = require('vm');

function stub() {
  return {
    style: {},
    classList: {
      names: {},
      add(name) { this.names[name] = true; },
      remove(name) { delete this.names[name]; },
      contains(name) { return !!this.names[name]; },
      toggle(name, force) {
        if (force === true) this.names[name] = true;
        else if (force === false) delete this.names[name];
        else if (this.names[name]) delete this.names[name];
        else this.names[name] = true;
        return !!this.names[name];
      }
    },
    addEventListener() {},
    focus() {},
    value: '',
    textContent: '',
    innerHTML: '',
    href: '',
    hidden: false,
    className: '',
    attrs: {},
    getAttribute(name) { return Object.prototype.hasOwnProperty.call(this.attrs, name) ? this.attrs[name] : null; },
    setAttribute(name, value) { this.attrs[name] = String(value); },
    appendChild() {},
    getContext() { return {}; }
  };
}

function page(file) {
  return fs.readFileSync(file, 'utf8');
}

function memoryStorage(initial) {
  const data = Object.assign({}, initial);
  return {
    getItem(key) { return Object.prototype.hasOwnProperty.call(data, key) ? data[key] : null; },
    setItem(key, value) { data[key] = String(value); },
    data
  };
}

function loadApp(storage) {
  const els = {};
  const storeButtons = [];
  function el(id) {
    if (!els[id]) {
      const node = stub();
      node.listeners = {};
      node.addEventListener = function (type, fn) {
        (node.listeners[type] || (node.listeners[type] = [])).push(fn);
      };
      els[id] = node;
    }
    return els[id];
  }
  function makeStoreButton(id, store) {
    const node = el(id);
    node.attrs['data-store'] = store;
    node.attrs['aria-pressed'] = 'false';
    storeButtons.push(node);
    return node;
  }
  const inserted = [];
  const bodyAttrs = {};
  const sandbox = {
    console, setTimeout, clearTimeout,
    performance: { now() { return 0; } },
    fetch() { return Promise.resolve(); },
    navigator: {},
    localStorage: storage || memoryStorage(),
    document: {
      title: '',
      body: {
        getAttribute(attr) { return Object.prototype.hasOwnProperty.call(bodyAttrs, attr) ? bodyAttrs[attr] : null; },
        setAttribute(attr, value) { bodyAttrs[attr] = String(value); },
        removeAttribute(attr) { delete bodyAttrs[attr]; },
        insertAdjacentHTML(where, html) {
          inserted.push(html);
          makeStoreButton('storeChevron', 'Chevron');
          makeStoreButton('storeOutrun', 'Outrun');
        }
      },
      getElementById(id) { return el(id); },
      createElement() { return stub(); },
      querySelector() { return stub(); },
      querySelectorAll(sel) { return sel === '.count-store' ? storeButtons : []; }
    }
  };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(fs.readFileSync('app.js', 'utf8'), sandbox, { filename: 'app.js' });
  return { sandbox, els, inserted, bodyAttrs, storeButtons };
}

const countPage = page('index.html');
const outrunPage = page('outrun.html');
const app = fs.readFileSync('app.js', 'utf8');
const css = fs.readFileSync('app.css', 'utf8');

assert.ok(!fs.existsSync('chevron.html'), 'root stays the unified scanner; no chevron.html');
assert.ok(countPage.includes('class="count-app"'));
assert.ok(countPage.includes('Varsa Group Inventory Count'));
assert.ok(countPage.includes('src="app.js"'));
assert.ok(countPage.includes('src="scanner.js"'));
assert.ok(!countPage.includes('data-label="Chevron"'));
assert.ok(!countPage.includes('data-name="Thomasville Chevron"'));
assert.ok(!/choose a store|chevron\.html/i.test(countPage));

assert.ok(outrunPage.includes('url=./?store=outrun') || outrunPage.includes("url=./?store=outrun"));
assert.ok(outrunPage.includes("location.replace('./?store=outrun')"));
assert.ok(!outrunPage.includes('src="app.js"'));
assert.ok(!outrunPage.includes('src="scanner.js"'));
assert.ok(outrunPage.includes('Thomasville Outrun'));

const loaded = loadApp();
const html = loaded.inserted.join('\n');
assert.strictEqual(loaded.sandbox.STORE_LABEL, '');
assert.strictEqual(loaded.sandbox.document.title, 'Varsa Group Inventory Count');
assert.ok(html.includes('Varsa Group'));
assert.ok(html.includes('Thomasville Chevron'));
assert.ok(html.includes('Thomasville Outrun'));
assert.ok(html.includes('Which store are you counting for?'));
assert.ok(html.includes('id="storeChevron"'));
assert.ok(html.includes('id="storeOutrun"'));
assert.ok(html.includes('id="cashier"'));
assert.ok(html.includes('Type UPC instead'));
assert.ok(html.includes('No barcode'));
assert.ok(html.includes('id="noBarcodeBtn"'));
assert.ok(html.includes('id="countPhotoInput"'));
assert.ok(html.includes('id="newItemNote"'));
assert.ok(html.includes('Count items, not cartons. A carton of 10 = 10.'));
assert.ok(html.includes('id="micBtn"'));
assert.ok(html.includes('id="lastCount"'));
assert.ok(!html.includes('negative number'));
assert.ok(countPage.includes('src="products.js"'));
assert.ok(html.indexOf('qty-note') < html.indexOf('id="shelf"'));
assert.ok(html.includes('id="p1"'));
assert.ok(html.indexOf('id="p1"') < html.indexOf('id="storeChevron"'));
assert.ok(html.indexOf('id="storeChevron"') < html.indexOf('id="cashier"'));
assert.ok(html.indexOf('id="cashier"') < html.indexOf('id="p2"'));
assert.ok(html.includes('id="manualUpc"'));
assert.ok(html.includes('id="storeBanner"'));
assert.ok(html.includes('Change store'));
assert.ok(html.includes('href="item-photo.html"'));
assert.ok(html.includes('Photo an item'));
assert.ok(html.includes('href="training.html"'));
assert.ok(html.includes('id="helpLink"'));
assert.ok(html.includes('id="helpLinkCount"'));
assert.ok(html.includes('id="trainingLink"'));
assert.ok(html.includes('>Help</a>'));
assert.ok(html.indexOf('id="helpLink"') < html.indexOf('id="storeChevron"'));
assert.ok(html.indexOf('id="helpLinkCount"') > html.indexOf('id="storeBanner"'));
assert.ok(html.indexOf('id="helpLinkCount"') < html.indexOf('Change store'));
assert.ok((html.match(/href="training.html"/g) || []).length >= 3);
assert.ok(!html.includes('Sunshine'));
assert.ok(app.includes('You are counting for Thomasville Chevron'));
assert.ok(app.includes('You are counting for Thomasville Outrun'));
assert.ok(css.includes('.store-banner-text'));
assert.ok(css.includes('.count-app .store-banner-text{flex:1;min-width:0;font-size:12px'));
assert.ok(css.includes('.count-app .store-banner.chevron,.count-app .store-banner.outrun{background:#b91c1c'));
assert.ok(css.includes('.count-store'));
assert.ok(css.includes('.help-link'));
assert.ok(css.includes('.help-link-banner'));

loaded.sandbox.start();
assert.strictEqual(loaded.els.p1st.textContent, 'Pick Thomasville Chevron or Thomasville Outrun first');
assert.strictEqual(loaded.sandbox.STORE_LABEL, '');

loaded.sandbox.pickCountStore('Chevron');
assert.strictEqual(loaded.sandbox.STORE_LABEL, 'Chevron');
assert.strictEqual(loaded.sandbox.STORE_NAME, 'Thomasville Chevron');
assert.strictEqual(loaded.sandbox.document.title, 'Thomasville Chevron');
assert.strictEqual(loaded.bodyAttrs['data-label'], 'Chevron');
assert.strictEqual(loaded.els.storeBannerText.textContent, 'You are counting for Thomasville Chevron');
assert.strictEqual(loaded.els.storeBanner.hidden, false);
assert.ok(loaded.els.storeBanner.className.includes('chevron'));
assert.strictEqual(loaded.els.photoLink.href, 'item-photo.html?store=Chevron');
assert.strictEqual(loaded.els.storeChevron.attrs['aria-pressed'], 'true');
assert.strictEqual(loaded.els.storeOutrun.attrs['aria-pressed'], 'false');

loaded.sandbox.pickCountStore('Outrun');
assert.strictEqual(loaded.sandbox.STORE_LABEL, 'Outrun');
assert.strictEqual(loaded.sandbox.STORE_NAME, 'Thomasville Outrun');
assert.strictEqual(loaded.els.storeBannerText.textContent, 'You are counting for Thomasville Outrun');
assert.ok(loaded.els.storeBanner.className.includes('outrun'));
assert.strictEqual(loaded.els.photoLink.href, 'item-photo.html?store=Outrun');
assert.strictEqual(loaded.els.storeChevron.attrs['aria-pressed'], 'false');
assert.strictEqual(loaded.els.storeOutrun.attrs['aria-pressed'], 'true');

assert.ok(html.includes('id="order"'));
assert.ok(html.includes('Order qty'));
assert.ok(!html.includes('id="dupBox"'));
assert.ok(!html.includes('Additional Shelf Qty'));
assert.ok(app.includes("order:hasQty(orderRaw)?qtyNumber(orderRaw):''"));
assert.ok(app.includes('ScannerKit'));
assert.ok(app.includes('window.scrollTo(0,0)'));
assert.ok(app.includes('action=lastScan'));
assert.ok(app.includes('Last count:'));
assert.ok(!/localStorage\.setItem\([^)]*store/i.test(app));

const gs = fs.readFileSync('Code.gs', 'utf8');
assert.ok(gs.includes("['Timestamp', 'Barcode', 'Product', 'Shelf Qty', 'Stock Qty', 'Order Qty', 'Comment', 'Store', 'Cashier', 'Flag', 'Photo Link']"));
assert.ok(gs.includes("NO_BARCODE_TAB = 'No Barcode'"));
assert.ok(gs.includes('function appendNoBarcodeRow_'));
assert.ok(gs.includes("ensureCountColumn_(sh, 'Flag')"));
assert.ok(gs.includes("ensureCountColumn_(sh, 'Photo Link')"));
assert.ok(gs.includes("countSet_(row, cols, 'Order Qty'"));
assert.ok(gs.includes("d.store || ''"));
assert.ok(gs.includes("d.cashier || ''"));
assert.ok(gs.includes("sh.getRange(1, 7).setValue('Store')"));
assert.ok(gs.includes("sh.getRange(1, 8).setValue('Cashier')"));
assert.ok(!/insertColumn|moveColumns|deleteColumn/.test(gs));
assert.ok(gs.includes("d.kind === 'itemPhoto'"));
assert.ok(gs.includes("getSheetByName(ITEM_PHOTO_TAB)") || gs.includes("getSheetByName('Item Photos')"));
assert.ok(gs.includes("ITEM_PHOTO_TAB = 'Item Photos'"));
assert.ok(gs.includes("ITEM_PHOTO_FOLDER = 'Item Photos'"));
assert.ok(gs.includes('function backupAndReset()'));
assert.ok(gs.includes("action === 'lastScan'"));
assert.ok(gs.includes('function lookupLastScan_'));
assert.ok(!/function doGet[\s\S]*backupAndReset\(/.test(gs.split('function doPost')[0]));
assert.ok(!/function doPost[\s\S]*backupAndReset\(/.test(gs.split('function backupAndReset')[0]));
assert.ok(gs.includes('SpreadsheetApp.getActiveSpreadsheet().getSheets()[0]'));

const cashierStore = memoryStorage({ barcodeScannerCashier: 'Ava' });
const firstVisit = loadApp(cashierStore);
assert.strictEqual(firstVisit.els.cashier.value, 'Ava');
firstVisit.els.cashier.value = '  Sam ';
firstVisit.els.cashier.listeners.input.forEach(fn => fn());
assert.strictEqual(cashierStore.data.barcodeScannerCashier, 'Sam');
const laterVisit = loadApp(cashierStore);
assert.strictEqual(laterVisit.els.cashier.value, 'Sam');
laterVisit.els.cashier.value = '   ';
laterVisit.els.cashier.listeners.change.forEach(fn => fn());
assert.strictEqual(cashierStore.data.barcodeScannerCashier, '');
const clearedVisit = loadApp(cashierStore);
assert.strictEqual(clearedVisit.els.cashier.value, '');

const qtyLoaded = loadApp();
assert.strictEqual(qtyLoaded.sandbox.hasQty('0'), true);
assert.strictEqual(qtyLoaded.sandbox.hasQty(0), true);
assert.strictEqual(qtyLoaded.sandbox.hasQty(''), false);
assert.strictEqual(qtyLoaded.sandbox.hasQty('   '), false);
assert.strictEqual(qtyLoaded.sandbox.hasQty('\n'), false);
assert.strictEqual(qtyLoaded.sandbox.hasQty('4'), true);
assert.strictEqual(qtyLoaded.sandbox.hasQty('-2'), true);
assert.strictEqual(qtyLoaded.sandbox.qtyNumber('-2'), null);
assert.strictEqual(qtyLoaded.sandbox.qtyNumber('0'), 0);
assert.strictEqual(qtyLoaded.sandbox.qtyNumber('1.5'), null);
assert.ok(fs.readFileSync('app.js', 'utf8').includes("Enter shelf, stock, or order quantity before saving"));
assert.ok(fs.readFileSync('app.js', 'utf8').includes("$('shelf').focus()"));

console.log('unified count page requires a store and keeps one scanner');
