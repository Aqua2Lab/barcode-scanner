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
    placeholder: '',
    attrs: {},
    parentNode: null,
    srcObject: null,
    files: [],
    getAttribute(name) { return Object.prototype.hasOwnProperty.call(this.attrs, name) ? this.attrs[name] : null; },
    setAttribute(name, value) { this.attrs[name] = String(value); },
    appendChild() {},
    click() {},
    getContext() { return { drawImage() {} }; },
    toDataURL() { return 'data:image/jpeg;base64,/9j/photo'; }
  };
}

function loadApp() {
  const els = {};
  const storeButtons = [];
  const posts = [];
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
    fetch(url, opts) {
      posts.push({ url, opts });
      return Promise.resolve({ text() { return Promise.resolve('{"ok":true}'); } });
    },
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
  return { sandbox, els, posts };
}

const loaded = loadApp();
const app = loaded.sandbox;
const html = fs.readFileSync('app.js', 'utf8');
const gs = fs.readFileSync('Code.gs', 'utf8');

assert.ok(html.includes('No barcode'));
assert.ok(html.includes('startNoBarcode'));
assert.ok(html.includes('Take one photo of the product'));
assert.ok(html.includes('Product name (optional)'));
assert.ok(html.includes('NEW ITEM'));
assert.ok(html.includes('Add a photo (optional)'));
assert.ok(gs.includes("if (noBarcode && !photo) return { ok: false, error: 'photo' }"));
assert.ok(gs.includes("COUNT_PHOTO_FOLDER = 'Count Photos'"));
assert.ok(gs.includes("flag = noBarcode ? 'NO BARCODE'"));

app.pickCountStore('Chevron');
loaded.els.cashier.value = 'Maya';
app.startNoBarcode();
assert.strictEqual(app.noBarcodeOn, true);
assert.strictEqual(loaded.els.noBarcodeNote.hidden, false);
assert.strictEqual(loaded.els.nameLabel.textContent, 'Product name (optional)');
assert.strictEqual(loaded.els.comment.hidden, true);

app.save();
assert.strictEqual(loaded.els.st.textContent, 'Take one photo of the product');
assert.strictEqual(loaded.posts.length, 0);

app.countPhoto = { dataUrl: 'data:image/jpeg;base64,/9j/photo', data: '/9j/photo' };
loaded.els.shelf.value = '2';
loaded.els.stock.value = '1';
loaded.els.order.value = '0';
loaded.els.name.value = '';
app.save();
assert.strictEqual(loaded.posts.length, 1);
const body = JSON.parse(loaded.posts[0].opts.body);
assert.strictEqual(body.noBarcode, true);
assert.strictEqual(body.flag, 'NO BARCODE');
assert.strictEqual(body.code, 'NO BARCODE');
assert.strictEqual(body.photo, '/9j/photo');
assert.strictEqual(body.name, '');
assert.strictEqual(body.shelf, 2);
assert.strictEqual(body.comment, 'NO BARCODE');
assert.strictEqual(body.store, 'Chevron');

const found = loadApp();
found.sandbox.pickCountStore('Outrun');
found.sandbox.productIndex = { size: 1 };
found.sandbox.ProductCatalog = {
  lookupItemInfo() { return null; },
  storePrice() { return null; },
  formatPrice() { return ''; },
  loadCatalog() { return Promise.resolve(found.sandbox.productIndex); }
};
found.sandbox.lockCode({ code: '000000000001' });
assert.strictEqual(found.sandbox.newItemOn, true);
assert.strictEqual(found.els.newItemNote.hidden, false);
assert.strictEqual(found.els.comment.value, 'NEW ITEM');
assert.strictEqual(found.els.optionalPhotoBtn.hidden, false);
found.sandbox.document.getElementById('name').value = 'Store candy';
found.sandbox.document.getElementById('shelf').value = '3';
found.sandbox.save();
assert.strictEqual(found.posts.length, 1);
const newBody = JSON.parse(found.posts[0].opts.body);
assert.strictEqual(newBody.flag, 'NEW ITEM');
assert.strictEqual(newBody.comment, 'NEW ITEM');
assert.strictEqual(newBody.code, '000000000001');
assert.ok(!newBody.noBarcode);

console.log('no-barcode photo is required and unknown products are flagged NEW ITEM');
