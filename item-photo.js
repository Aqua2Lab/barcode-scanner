// Item photo page for Thomasville Chevron and Thomasville Outrun.
// Posts to the same Apps Script web app as the inventory scanner (SHEET_URL in app.js).
var ITEM_PHOTO_SHEET_URL = 'https://script.google.com/macros/s/AKfycbzBJ1M9Cu3l9e_PhcxyTLBwOdkX5-cwsnXQ-Z8P-ZX9c_gDtYJ0LoM-pIS6VtvDzL0/exec';
var ITEM_PHOTO_STORE_KEY = 'itemPhotoStore';
var ITEM_PHOTO_CASHIER_KEY = 'barcodeScannerCashier';
var ITEM_PHOTO_TODAY_KEY = 'itemPhotoToday';
var ITEM_PHOTO_PENDING_KEY = 'itemPhotoPending';
var ITEM_PHOTO_MAX_SIDE = 1280;
var ITEM_PHOTO_JPEG_QUALITY = 0.7;

var itemPhotoState = {
  store: 'Chevron',
  photoData: '',
  previewUrl: '',
  pendingId: '',
  saving: false,
  connected: false
};

function itemPhoto$(id) {
  return document.getElementById(id);
}

function itemPhotoNormalizeStore(value) {
  var text = String(value == null ? '' : value).trim().toLowerCase();
  if (text === 'outrun' || text === 'thomasville outrun') return 'Outrun';
  if (text === 'chevron' || text === 'thomasville chevron') return 'Chevron';
  return '';
}

function itemPhotoStoreFromQuery(search) {
  var query = String(search == null ? '' : search);
  if (query.charAt(0) === '?') query = query.slice(1);
  var parts = query.split('&');
  for (var i = 0; i < parts.length; i++) {
    var pair = parts[i].split('=');
    if (decodeURIComponent(pair[0] || '') === 'store') {
      return itemPhotoNormalizeStore(decodeURIComponent((pair[1] || '').replace(/\+/g, ' ')));
    }
  }
  return '';
}

function itemPhotoPickStore(search, saved) {
  return itemPhotoStoreFromQuery(search) || itemPhotoNormalizeStore(saved) || 'Chevron';
}

function itemPhotoStoreName(store) {
  return store === 'Outrun' ? 'Thomasville Outrun' : 'Thomasville Chevron';
}

function itemPhotoScannerHref(store) {
  return store === 'Outrun' ? 'outrun.html' : 'index.html';
}

function itemPhotoNewId() {
  if (window.crypto && crypto.randomUUID) return crypto.randomUUID().replace(/-/g, '');
  var text = '';
  for (var i = 0; i < 32; i++) text += Math.floor(Math.random() * 16).toString(16);
  return text;
}

function itemPhotoChicagoDay(date) {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Chicago',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).format(date || new Date());
  } catch (err) {
    var d = date || new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
}

function itemPhotoChicagoTime(date) {
  try {
    return new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Chicago',
      hour: 'numeric',
      minute: '2-digit'
    }).format(date || new Date());
  } catch (err) {
    return (date || new Date()).toLocaleTimeString();
  }
}

function itemPhotoReadJson(key, fallback) {
  try {
    var raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch (err) {
    return fallback;
  }
}

function itemPhotoWriteJson(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch (err) {}
}

function itemPhotoTodayEntries() {
  var day = itemPhotoChicagoDay();
  var rows = itemPhotoReadJson(ITEM_PHOTO_TODAY_KEY, []);
  if (!Array.isArray(rows)) return [];
  return rows.filter(function (row) { return row && row.day === day; });
}

function itemPhotoRememberToday(entry) {
  var rows = itemPhotoTodayEntries();
  rows.unshift(entry);
  itemPhotoWriteJson(ITEM_PHOTO_TODAY_KEY, rows.slice(0, 40));
}

function itemPhotoQtyValue(raw) {
  var n = Number(raw);
  if (!isFinite(n)) return 1;
  n = Math.floor(n);
  if (n < 1) return 1;
  if (n > 99999) return 99999;
  return n;
}

function itemPhotoSetStatus(text, kind) {
  var el = itemPhoto$('status');
  if (!el) return;
  el.textContent = text || '';
  el.className = kind || '';
}

function itemPhotoApplyStore(store) {
  itemPhotoState.store = store;
  document.body.setAttribute('data-store', store);
  document.title = itemPhotoStoreName(store) + ' Item Photo';
  var name = itemPhoto$('storeName');
  if (name) name.textContent = itemPhotoStoreName(store);
  var buttons = document.querySelectorAll('.store');
  for (var i = 0; i < buttons.length; i++) {
    buttons[i].setAttribute('aria-pressed', buttons[i].getAttribute('data-store') === store ? 'true' : 'false');
  }
  var back = itemPhoto$('backLink');
  if (back) back.href = itemPhotoScannerHref(store);
  try { localStorage.setItem(ITEM_PHOTO_STORE_KEY, store); } catch (err) {}
}

function itemPhotoLoadCashier() {
  var el = itemPhoto$('cashier');
  if (!el) return;
  try {
    var saved = localStorage.getItem(ITEM_PHOTO_CASHIER_KEY);
    if (saved) el.value = saved;
  } catch (err) {}
}

function itemPhotoRememberCashier() {
  var el = itemPhoto$('cashier');
  if (!el) return;
  try { localStorage.setItem(ITEM_PHOTO_CASHIER_KEY, String(el.value || '').trim()); } catch (err) {}
}

function itemPhotoClearPreview() {
  if (itemPhotoState.previewUrl) {
    try { URL.revokeObjectURL(itemPhotoState.previewUrl); } catch (err) {}
  }
  itemPhotoState.previewUrl = '';
  itemPhotoState.photoData = '';
  var box = itemPhoto$('previewBox');
  var img = itemPhoto$('preview');
  if (img) img.removeAttribute('src');
  if (box) box.hidden = true;
  var take = itemPhoto$('takePhoto');
  if (take) take.hidden = false;
}

function itemPhotoShowPreview(dataUrl) {
  var box = itemPhoto$('previewBox');
  var img = itemPhoto$('preview');
  var take = itemPhoto$('takePhoto');
  if (img) img.src = dataUrl;
  if (box) box.hidden = false;
  if (take) take.hidden = true;
}

function itemPhotoCompressFile(file) {
  return new Promise(function (resolve, reject) {
    if (!file || (file.type && !/^image\//.test(file.type))) {
      reject(new Error('image'));
      return;
    }
    var url = URL.createObjectURL(file);
    var image = new Image();
    image.onload = function () {
      URL.revokeObjectURL(url);
      var scale = Math.min(1, ITEM_PHOTO_MAX_SIDE / Math.max(image.width, image.height, 1));
      var canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
      var dataUrl = canvas.toDataURL('image/jpeg', ITEM_PHOTO_JPEG_QUALITY);
      resolve({
        dataUrl: dataUrl,
        data: dataUrl.split(',')[1] || '',
        width: canvas.width,
        height: canvas.height
      });
    };
    image.onerror = function () {
      URL.revokeObjectURL(url);
      reject(new Error('image'));
    };
    image.src = url;
  });
}

function itemPhotoRenderToday() {
  var list = itemPhoto$('todayList');
  var empty = itemPhoto$('todayEmpty');
  if (!list || !empty) return;
  var rows = itemPhotoTodayEntries();
  list.innerHTML = '';
  empty.hidden = rows.length > 0;
  rows.forEach(function (row) {
    var li = document.createElement('li');
    var left = document.createElement('div');
    var title = document.createElement('div');
    title.textContent = row.name;
    var meta = document.createElement('div');
    meta.className = 'meta';
    meta.textContent = row.time + ' · ' + row.store + (row.cashier ? ' · ' + row.cashier : '');
    left.appendChild(title);
    left.appendChild(meta);
    var qty = document.createElement('strong');
    qty.textContent = '×' + row.qty;
    li.appendChild(left);
    li.appendChild(qty);
    list.appendChild(li);
  });
}

function itemPhotoJsonp(url) {
  return new Promise(function (resolve, reject) {
    var cb = 'itemPhotoCb' + Date.now() + Math.floor(Math.random() * 1000);
    var timer = setTimeout(function () { cleanup(); reject(new Error('timeout')); }, 12000);
    function cleanup() {
      clearTimeout(timer);
      try { delete window[cb]; } catch (err) { window[cb] = undefined; }
      if (script.parentNode) script.parentNode.removeChild(script);
    }
    window[cb] = function (data) { cleanup(); resolve(data); };
    var script = document.createElement('script');
    script.src = url + (url.indexOf('?') >= 0 ? '&' : '?') + 'callback=' + cb;
    script.onerror = function () { cleanup(); reject(new Error('jsonp')); };
    document.head.appendChild(script);
  });
}

function itemPhotoPing() {
  return itemPhotoJsonp(ITEM_PHOTO_SHEET_URL + '?action=ping').then(function (data) {
    itemPhotoState.connected = !!(data && data.ok && data.itemPhoto);
    return itemPhotoState.connected;
  }).catch(function () {
    itemPhotoState.connected = false;
    return false;
  });
}

function itemPhotoLookup(id) {
  return itemPhotoJsonp(ITEM_PHOTO_SHEET_URL + '?action=lookup&id=' + encodeURIComponent(id));
}

function itemPhotoPost(payload) {
  var body = JSON.stringify(payload);
  return fetch(ITEM_PHOTO_SHEET_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: body
  }).then(function (res) {
    return res.text().then(function (text) {
      try { return JSON.parse(text); } catch (err) { return { ok: false, opaque: true }; }
    });
  }).catch(function () {
    return fetch(ITEM_PHOTO_SHEET_URL, {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'text/plain' },
      body: body
    }).then(function () {
      return { ok: false, opaque: true };
    });
  });
}

function itemPhotoConfirmSaved(id, postResult) {
  if (postResult && postResult.ok && postResult.id === id) return Promise.resolve(postResult);
  return itemPhotoLookup(id).then(function (data) {
    if (data && data.ok && data.found) return { ok: true, id: id, photoUrl: data.photoUrl };
    return { ok: false };
  }).catch(function () {
    return { ok: false };
  });
}

function itemPhotoPendingPayload() {
  return {
    store: itemPhotoState.store,
    cashier: String(itemPhoto$('cashier').value || '').trim(),
    name: String(itemPhoto$('itemName').value || '').trim(),
    qty: itemPhotoQtyValue(itemPhoto$('qty').value),
    photo: itemPhotoState.photoData,
    preview: itemPhoto$('preview') ? itemPhoto$('preview').src : ''
  };
}

function itemPhotoSavePending(id, payload) {
  itemPhotoWriteJson(ITEM_PHOTO_PENDING_KEY, {
    id: id,
    store: payload.store,
    cashier: payload.cashier,
    name: payload.name,
    qty: payload.qty,
    photo: payload.photo,
    preview: payload.preview
  });
}

function itemPhotoClearPending() {
  itemPhotoState.pendingId = '';
  try { localStorage.removeItem(ITEM_PHOTO_PENDING_KEY); } catch (err) {}
}

function itemPhotoRestorePending() {
  var pending = itemPhotoReadJson(ITEM_PHOTO_PENDING_KEY, null);
  if (!pending || !pending.id || !pending.photo) return;
  itemPhotoState.pendingId = pending.id;
  if (pending.store) itemPhotoApplyStore(itemPhotoNormalizeStore(pending.store) || itemPhotoState.store);
  if (pending.cashier && itemPhoto$('cashier') && !itemPhoto$('cashier').value) itemPhoto$('cashier').value = pending.cashier;
  if (itemPhoto$('itemName')) itemPhoto$('itemName').value = pending.name || '';
  if (itemPhoto$('qty')) itemPhoto$('qty').value = String(itemPhotoQtyValue(pending.qty));
  itemPhotoState.photoData = pending.photo;
  itemPhotoShowPreview(pending.preview || ('data:image/jpeg;base64,' + pending.photo));
  itemPhotoSetStatus('Save did not finish. Tap Save to try again.', 'err');
}

function itemPhotoResetForm() {
  itemPhotoClearPreview();
  if (itemPhoto$('itemName')) itemPhoto$('itemName').value = '';
  if (itemPhoto$('qty')) itemPhoto$('qty').value = '1';
  var input = itemPhoto$('photoInput');
  if (input) input.value = '';
}

function itemPhotoValidate() {
  var cashier = String(itemPhoto$('cashier').value || '').trim();
  var name = String(itemPhoto$('itemName').value || '').trim();
  var qtyRaw = String(itemPhoto$('qty').value || '').trim();
  if (!cashier) return 'Enter your cashier name.';
  if (!itemPhotoState.photoData) return 'Take a photo of the item.';
  if (!name) return 'Type the item name.';
  if (!qtyRaw || itemPhotoQtyValue(qtyRaw) < 1) return 'Enter a quantity.';
  return '';
}

function itemPhotoSave() {
  if (itemPhotoState.saving) return;
  itemPhotoRememberCashier();
  var problem = itemPhotoValidate();
  if (problem) {
    itemPhotoSetStatus(problem, 'err');
    return;
  }
  var payload = itemPhotoPendingPayload();
  var id = itemPhotoState.pendingId || itemPhotoNewId();
  itemPhotoState.pendingId = id;
  itemPhotoSavePending(id, payload);
  itemPhotoState.saving = true;
  var btn = itemPhoto$('saveBtn');
  if (btn) { btn.disabled = true; btn.textContent = 'Saving…'; }
  itemPhotoSetStatus('Saving…', '');

  itemPhotoPing().then(function (connected) {
    if (!connected) {
      throw new Error('not connected');
    }
    return itemPhotoPost({
      kind: 'itemPhoto',
      id: id,
      store: payload.store,
      cashier: payload.cashier,
      name: payload.name,
      qty: payload.qty,
      photo: payload.photo
    });
  }).then(function (postResult) {
    return itemPhotoConfirmSaved(id, postResult);
  }).then(function (result) {
    if (!result || !result.ok) throw new Error('save failed');
    itemPhotoRememberToday({
      day: itemPhotoChicagoDay(),
      time: itemPhotoChicagoTime(),
      store: payload.store,
      cashier: payload.cashier,
      name: payload.name,
      qty: payload.qty
    });
    itemPhotoClearPending();
    itemPhotoResetForm();
    itemPhotoRenderToday();
    itemPhotoSetStatus('Saved ' + payload.name + ' ×' + payload.qty + '.', 'ok');
  }).catch(function (err) {
    var message = err && err.message === 'not connected'
      ? 'Could not save. Ask the owner to update the inventory Apps Script, then tap Save again.'
      : 'Could not save. Check the internet and tap Save to try again.';
    itemPhotoSetStatus(message, 'err');
  }).then(function () {
    itemPhotoState.saving = false;
    if (btn) { btn.disabled = false; btn.textContent = 'Save'; }
  });
}

function itemPhotoOnFile(file) {
  if (!file) return;
  itemPhotoSetStatus('Preparing photo…', '');
  itemPhotoCompressFile(file).then(function (photo) {
    itemPhotoState.photoData = photo.data;
    itemPhotoState.pendingId = '';
    itemPhotoShowPreview(photo.dataUrl);
    itemPhotoSetStatus('', '');
  }).catch(function () {
    itemPhotoSetStatus('Could not read that photo. Take it again.', 'err');
  });
}

function itemPhotoBind() {
  if (!itemPhoto$('saveBtn')) return;
  var savedStore = '';
  try { savedStore = localStorage.getItem(ITEM_PHOTO_STORE_KEY) || ''; } catch (err) {}
  itemPhotoApplyStore(itemPhotoPickStore(location.search, savedStore));
  itemPhotoLoadCashier();
  itemPhotoRenderToday();
  itemPhotoRestorePending();

  document.querySelectorAll('.store').forEach(function (btn) {
    btn.addEventListener('click', function () {
      itemPhotoApplyStore(btn.getAttribute('data-store'));
    });
  });
  itemPhoto$('cashier').addEventListener('input', itemPhotoRememberCashier);
  itemPhoto$('cashier').addEventListener('change', itemPhotoRememberCashier);
  itemPhoto$('takePhoto').addEventListener('click', function () { itemPhoto$('photoInput').click(); });
  itemPhoto$('retakePhoto').addEventListener('click', function () { itemPhoto$('photoInput').click(); });
  itemPhoto$('photoInput').addEventListener('change', function () {
    itemPhotoOnFile(itemPhoto$('photoInput').files && itemPhoto$('photoInput').files[0]);
  });
  itemPhoto$('qtyMinus').addEventListener('click', function () {
    itemPhoto$('qty').value = String(itemPhotoQtyValue(Number(itemPhoto$('qty').value) - 1));
  });
  itemPhoto$('qtyPlus').addEventListener('click', function () {
    itemPhoto$('qty').value = String(itemPhotoQtyValue(Number(itemPhoto$('qty').value) + 1));
  });
  itemPhoto$('qty').addEventListener('change', function () {
    itemPhoto$('qty').value = String(itemPhotoQtyValue(itemPhoto$('qty').value));
  });
  itemPhoto$('saveBtn').addEventListener('click', itemPhotoSave);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', itemPhotoBind);
} else {
  itemPhotoBind();
}
