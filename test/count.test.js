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
    parentNode: null,
    getAttribute(name) { return Object.prototype.hasOwnProperty.call(this.attrs, name) ? this.attrs[name] : null; },
    setAttribute(name, value) { this.attrs[name] = String(value); },
    appendChild() {},
    getContext() { return {}; }
  };
}

function loadApp() {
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
  const sandbox = {
    console,
    setTimeout,
    clearTimeout,
    performance: { now() { return 0; } },
    fetch() { return Promise.resolve(); },
    navigator: {},
    localStorage: {
      data: {},
      getItem(key) { return Object.prototype.hasOwnProperty.call(this.data, key) ? this.data[key] : null; },
      setItem(key, value) { this.data[key] = String(value); }
    },
    document: {
      title: '',
      body: {
        getAttribute() { return null; },
        setAttribute() {},
        removeAttribute() {},
        insertAdjacentHTML() {
          makeStoreButton('storeChevron', 'Chevron');
          makeStoreButton('storeOutrun', 'Outrun');
        },
        appendChild() {}
      },
      head: { appendChild() {} },
      documentElement: { appendChild() {} },
      getElementById(id) { return el(id); },
      createElement() { return stub(); },
      querySelector() { return stub(); },
      querySelectorAll(sel) { return sel === '.count-store' ? storeButtons : []; }
    }
  };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(fs.readFileSync('app.js', 'utf8'), sandbox, { filename: 'app.js' });
  return { sandbox, els };
}

const loaded = loadApp();
const app = loaded.sandbox;
const gs = fs.readFileSync('Code.gs', 'utf8');
const hotspot = fs.readFileSync('hotspot-app.js', 'utf8');

assert.strictEqual(app.formatScanWhen('12/29/2026 03:10:22 PM'), '12/29 3:10 PM');
assert.strictEqual(app.formatScanWhen('12/29/2026 3:10 PM'), '12/29 3:10 PM');
assert.strictEqual(
  app.formatLastCount({
    last: { cashier: 'Maya', timestamp: '12/29/2026 01:45:22 PM', shelf: 4, stock: 10, order: 6 }
  }),
  'Last count: Maya, 12/29 1:45 PM'
);

assert.strictEqual(app.isLastScanPayload({ ok: true, itemPhoto: true, message: 'Barcode Scanner Inventory endpoint is running.' }), false);
assert.strictEqual(app.isLastScanPayload({ ok: false, error: 'unknown action' }), false);
assert.strictEqual(app.isLastScanPayload({ ok: true, lastScan: true, found: false }), true);
assert.strictEqual(app.isLastScanPayload({ ok: true, current: true, found: false }), true);
assert.strictEqual(app.qtyNumber('-2'), null);
assert.strictEqual(app.qtyNumber('0'), 0);
assert.strictEqual(app.qtyNumber('6'), 6);

app.applyCurrentCount({
  found: true,
  last: { cashier: 'Maya', timestamp: '12/29/2026 01:45:22 PM', shelf: 4, stock: 10, order: 6, product: 'MARLBORO 72 RED' }
});
assert.strictEqual(loaded.els.lastCount.hidden, false);
assert.strictEqual(loaded.els.lastCount.textContent, 'Last count: Maya, 12/29 1:45 PM');
assert.strictEqual(loaded.els.shelf.value, '4');
assert.strictEqual(loaded.els.stock.value, '10');
assert.strictEqual(loaded.els.order.value, '6');
assert.ok(fs.readFileSync('app.js', 'utf8').includes('Shelf qty'));
assert.ok(!fs.readFileSync('app.js', 'utf8').includes('Additional Shelf Qty'));

app.resetCurrentUi();
assert.strictEqual(loaded.els.lastCount.hidden, true);

assert.ok(gs.includes('function backupAndReset()'));
assert.ok(gs.includes('sh.copyTo(ss)'));
assert.ok(gs.includes("ITEM_PHOTO_TAB"));
assert.ok(gs.includes("sh.clear()"));
assert.ok(gs.includes("action === 'lastScan'"));
assert.ok(gs.includes('itemPhotoOut_(e, payload)'));
assert.ok(gs.includes("countStore_(countCell_(row, cols, 'Store')) !== store"));
assert.ok(gs.includes('function countQty_'));
assert.ok(gs.includes('n < 0'));
assert.ok(gs.includes("CURRENT_COUNT_TAB = 'Current Count'"));
assert.ok(gs.includes('function upsertCurrentCount_'));
assert.ok(gs.includes('function rebuildCurrentCount()'));
assert.ok(gs.includes('function resetCurrentCountSheet_'));
assert.ok(gs.includes("action === 'lastScan' || action === 'current'"));
assert.ok(!gs.includes('Addition'));
assert.ok(hotspot.includes('Shelf qty'));
assert.ok(!hotspot.includes('Order qty'));
assert.ok(!hotspot.includes('lastScan'));
assert.ok(!hotspot.includes('id="order"'));
assert.ok(!fs.readFileSync('app.js', 'utf8').includes('Additional Shelf Qty'));
assert.ok(!fs.readFileSync('app.js', 'utf8').includes('negative number'));
assert.ok(fs.readFileSync('app.js', 'utf8').includes('webkitSpeechRecognition'));
assert.ok(fs.readFileSync('app.js', 'utf8').includes("rec.lang='en-US'") || fs.readFileSync('app.js', 'utf8').includes("micRec.lang='en-US'"));
assert.ok(fs.readFileSync('app.js', 'utf8').includes('Found in Modisoft:'));
assert.ok(fs.readFileSync('app.js', 'utf8').includes('storeFromQuery'));

console.log('count page prefills the latest count and rejects negative quantities');
