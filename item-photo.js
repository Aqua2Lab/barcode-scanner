// Item photo UI. Same first-screen-then-Next flow as the counting pages.
// Page 2 takes photos of the item. There is no barcode scan on this page.
// Saves to the same Apps Script web app and Barcode Scanner Inventory sheet.
const SHEET_URL = 'https://script.google.com/macros/s/AKfycbzBJ1M9Cu3l9e_PhcxyTLBwOdkX5-cwsnXQ-Z8P-ZX9c_gDtYJ0LoM-pIS6VtvDzL0/exec';
const STORE_KEY = 'itemPhotoStore';
const COUNTED_BY_KEY = 'itemPhotoCountedBy';
const SCANNER_NAME_KEY = 'barcodeScannerCashier';
const LOCATION_KEY = 'itemPhotoLocation';
const TODAY_KEY = 'itemPhotoToday';
const PENDING_KEY = 'itemPhotoPending';
const QUEUE_DB = 'itemPhotoQueue';
const QUEUE_STORE = 'entries';
const SYNC_EVERY_MS = 30000;
const MAX_SIDE = 1280;
const JPEG_QUALITY = 0.7;
const MAX_PHOTOS = 6;
const $ = id => document.getElementById(id);

(function () {
  if (!document.body || !document.body.insertAdjacentHTML) return;
  document.title = 'Item Photo';
  document.body.insertAdjacentHTML('afterbegin',
    '<section id="p1" class="page on">' +
      '<div class="brand"><span class="badge" id="storeBadge">Store</span><span class="brandname" id="storeBrand">Item Photo</span></div>' +
      '<div class="logo">📷</div>' +
      '<div class="sync-bar" id="syncBar1" hidden><span id="syncBadge1"></span><button type="button" class="btn reset sync-now" onclick="syncNow()">Sync now</button></div>' +
      '<h1>Item Photo</h1>' +
      '<p>Pick the store, enter who is counting, then tap Next.</p>' +
      '<label>Store</label>' +
      '<div class="store-picks" role="group" aria-label="Store">' +
        '<button type="button" class="btn reset store-pick" id="storeChevron" data-store="Thomasville Chevron">Thomasville Chevron</button>' +
        '<button type="button" class="btn reset store-pick" id="storeOutrun" data-store="Thomasville Outrun">Thomasville Outrun</button>' +
      '</div>' +
      '<label for="countedBy">Counted by</label>' +
      '<input id="countedBy" type="text" autocomplete="name" maxlength="80" placeholder="Name of person counting">' +
      '<label for="location">Location (optional)</label>' +
      '<div class="loc-picks" role="group" aria-label="Location">' +
        '<button type="button" class="btn reset loc-pick" data-location="Back room">Back room</button>' +
        '<button type="button" class="btn reset loc-pick" data-location="Cooler">Cooler</button>' +
        '<button type="button" class="btn reset loc-pick" data-location="Shelf/Aisle">Shelf/Aisle</button>' +
        '<button type="button" class="btn reset loc-pick" data-location="Counter">Counter</button>' +
      '</div>' +
      '<input id="location" type="text" autocomplete="off" maxlength="80" placeholder="Or type a location">' +
      '<div id="p1st"></div>' +
      '<p style="text-align:center;margin-top:18px">👉 Click <strong>Next</strong> to photograph items</p>' +
      '<button class="btn go" id="nextBtn" type="button" onclick="start()">Next →</button>' +
    '</section>' +
    '<section id="p2" class="page">' +
      '<button type="button" class="btn reset back-btn" id="backBtn" onclick="goBack()">← Back</button>' +
      '<div class="sync-bar" id="syncBar2" hidden><span id="syncBadge2"></span><button type="button" class="btn reset sync-now" onclick="syncNow()">Sync now</button></div>' +
      '<div class="brand"><span class="badge" id="capBadge">Store</span><span class="brandname" id="capBrand">Item Photo</span></div>' +
      '<div class="card session-card">' +
        '<div><b id="sessionStore"></b><div id="sessionMeta"></div></div>' +
      '</div>' +
      '<p class="qty-note">Take a photo of the item. You can add up to 6 photos.</p>' +
      '<input id="photoInput" type="file" accept="image/*" capture="environment">' +
      '<button class="btn go photo-btn" id="takePhoto" type="button" onclick="takePhoto()">Take Photo</button>' +
      '<div id="thumbs" class="thumbs"></div>' +
      '<button class="btn reset" id="addPhoto" type="button" onclick="takePhoto()" hidden>Add another photo</button>' +
      '<div class="card" style="margin-top:10px">' +
        '<label for="itemName">Item Name</label>' +
        '<input id="itemName" placeholder="e.g. Coke 20 oz" autocomplete="off">' +
        '<label for="qty">Qty</label>' +
        '<div class="qty-step">' +
          '<button type="button" class="btn reset step" id="qtyMinus" aria-label="Decrease quantity" onclick="bumpQty(-1)">−</button>' +
          '<input id="qty" type="number" inputmode="numeric" min="0" step="1" value="1">' +
          '<button type="button" class="btn reset step" id="qtyPlus" aria-label="Increase quantity" onclick="bumpQty(1)">+</button>' +
        '</div>' +
        '<p class="qty-note" id="zeroNote">Completely out of stock? Take the photo/details from the BTC catalog and enter 0 count.</p>' +
        '<label for="comment">Comment / Note (optional)</label>' +
        '<textarea id="comment" maxlength="200" rows="2" placeholder="e.g. completely out of stock, low on shelf, damaged"></textarea>' +
        '<button class="btn save" id="saveBtn" type="button" onclick="save()">Save ✓</button>' +
        '<div id="st"></div>' +
      '</div>' +
      '<div class="card today-card">' +
        '<b>Today on this phone</b>' +
        '<ul id="todayList"></ul>' +
        '<p id="todayEmpty">No items saved from this phone yet today.</p>' +
      '</div>' +
    '</section>'
  );
})();

var photoState = { store: '', location: '', countedBy: '', photos: [], pendingId: '', saving: false, syncing: false };

function normalizeStore(value) {
  var text = String(value == null ? '' : value).trim().toLowerCase();
  if (text === 'outrun' || text === 'thomasville outrun') return 'Thomasville Outrun';
  if (text === 'chevron' || text === 'thomasville chevron') return 'Thomasville Chevron';
  return '';
}
function storeFromQuery(search) {
  var query = String(search == null ? '' : search);
  if (query.charAt(0) === '?') query = query.slice(1);
  var parts = query.split('&');
  for (var i = 0; i < parts.length; i++) {
    var pair = parts[i].split('=');
    if (decodeURIComponent(pair[0] || '') === 'store') {
      return normalizeStore(decodeURIComponent((pair[1] || '').replace(/\+/g, ' ')));
    }
  }
  return '';
}
function pickStore(search, saved) {
  return storeFromQuery(search) || normalizeStore(saved) || '';
}
function queryValue(search, key) {
  var query = String(search == null ? '' : search);
  if (query.charAt(0) === '?') query = query.slice(1);
  var parts = query.split('&');
  for (var i = 0; i < parts.length; i++) {
    var pair = parts[i].split('=');
    if (decodeURIComponent(pair[0] || '') === key) {
      return decodeURIComponent((pair[1] || '').replace(/\+/g, ' ')).trim();
    }
  }
  return '';
}
function counterFromQuery(search) {
  return queryValue(search, 'counter').slice(0, 80);
}
function pickCountedBy(search, saved) {
  return counterFromQuery(search) || String(saved == null ? '' : saved).trim();
}
function storeShort(store) {
  return store === 'Thomasville Outrun' ? 'Outrun' : (store === 'Thomasville Chevron' ? 'Chevron' : 'Store');
}
function newId() {
  if (window.crypto && crypto.randomUUID) return crypto.randomUUID().replace(/-/g, '');
  var text = '';
  for (var i = 0; i < 32; i++) text += Math.floor(Math.random() * 16).toString(16);
  return text;
}
function chicagoDay(date) {
  try {
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago', year: 'numeric', month: '2-digit', day: '2-digit' }).format(date || new Date());
  } catch (err) {
    var d = date || new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
}
function chicagoTime(date) {
  try {
    return new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', hour: 'numeric', minute: '2-digit' }).format(date || new Date());
  } catch (err) {
    return (date || new Date()).toLocaleTimeString();
  }
}
function readJson(key, fallback) {
  try {
    var raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (err) { return fallback; }
}
function writeJson(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch (err) {}
}
function qtyValue(raw) {
  var text = String(raw == null ? '' : raw).trim();
  if (!text) return 1;
  var n = Number(text);
  if (!isFinite(n)) return 1;
  n = Math.floor(n);
  if (n < 0) return 0;
  if (n > 99999) return 99999;
  return n;
}
function qtyEntered(raw) {
  var text = String(raw == null ? '' : raw).trim();
  if (!text) return null;
  var n = Number(text);
  if (!isFinite(n) || Math.floor(n) !== n || n < 0 || n > 99999) return null;
  return n;
}
function commentName() {
  var el = $('comment');
  return el && el.value ? String(el.value).trim() : '';
}
function countedByName() {
  var el = $('countedBy');
  return el && el.value ? String(el.value).trim() : '';
}
function locationName() {
  var el = $('location');
  return el && el.value ? String(el.value).trim() : '';
}
function rememberCountedBy() {
  try { localStorage.setItem(COUNTED_BY_KEY, countedByName()); } catch (err) {}
}
function rememberLocation() {
  try { localStorage.setItem(LOCATION_KEY, locationName()); } catch (err) {}
}
function applyStore(store) {
  photoState.store = normalizeStore(store);
  if (document.body) document.body.setAttribute('data-label', storeShort(photoState.store));
  var shortName = storeShort(photoState.store);
  var full = photoState.store || 'Item Photo';
  if ($('storeBadge')) $('storeBadge').textContent = shortName;
  if ($('storeBrand')) $('storeBrand').textContent = full;
  if ($('capBadge')) $('capBadge').textContent = shortName;
  if ($('capBrand')) $('capBrand').textContent = full;
  document.querySelectorAll('.store-pick').forEach(function (btn) {
    btn.classList.toggle('on', btn.getAttribute('data-store') === photoState.store);
  });
  if (photoState.store) {
    try { localStorage.setItem(STORE_KEY, photoState.store); } catch (err) {}
  }
}
function applyLocation(value) {
  var text = String(value == null ? '' : value).trim();
  photoState.location = text;
  if ($('location') && $('location').value !== text) $('location').value = text;
  document.querySelectorAll('.loc-pick').forEach(function (btn) {
    btn.classList.toggle('on', btn.getAttribute('data-location') === text);
  });
  rememberLocation();
}
function renderSession() {
  if ($('sessionStore')) $('sessionStore').textContent = photoState.store;
  if ($('sessionMeta')) {
    var bits = [];
    if (photoState.location) bits.push(photoState.location);
    bits.push('Counted by ' + photoState.countedBy);
    $('sessionMeta').textContent = bits.join(' · ');
  }
}
function showPage(which) {
  if ($('p1')) $('p1').classList.toggle('on', which === 'p1');
  if ($('p2')) $('p2').classList.toggle('on', which === 'p2');
}
function start() {
  applyLocation(locationName());
  rememberCountedBy();
  photoState.countedBy = countedByName();
  photoState.location = locationName();
  if (!photoState.store) { $('p1st').textContent = 'Pick a store first'; return; }
  if (!photoState.countedBy) { $('p1st').textContent = 'Enter the name of the person counting'; $('countedBy').focus(); return; }
  $('p1st').textContent = '';
  renderSession();
  enterCapture();
}
function enterCapture() {
  showPage('p2');
  if (!history.state || history.state.itemPhoto !== 'capture') {
    history.pushState({ itemPhoto: 'capture' }, '');
  }
}
function fillSetup() {
  if (photoState.store) applyStore(photoState.store);
  if ($('countedBy')) $('countedBy').value = photoState.countedBy || countedByName();
  applyLocation(photoState.location || locationName());
  if ($('p1st')) $('p1st').textContent = '';
}
function unsavedPhotos() {
  return photoState.photos.length > 0;
}
function confirmDiscardPhotos() {
  if (!unsavedPhotos()) return true;
  return window.confirm('Discard unsaved photos?');
}
function discardCaptureDraft() {
  clearPhotos();
  clearPending();
  if ($('st')) $('st').textContent = '';
  if ($('photoInput')) $('photoInput').value = '';
}
function showSetup() {
  fillSetup();
  showPage('p1');
}
function goBack() {
  if ($('p2') && $('p2').classList.contains('on') && history.state && history.state.itemPhoto === 'capture') {
    history.back();
    return;
  }
  if (!confirmDiscardPhotos()) return;
  if (unsavedPhotos()) discardCaptureDraft();
  showSetup();
}
function onHistoryBack() {
  if (!$('p2') || !$('p2').classList.contains('on')) return;
  if (!confirmDiscardPhotos()) {
    history.pushState({ itemPhoto: 'capture' }, '');
    return;
  }
  if (unsavedPhotos()) discardCaptureDraft();
  showSetup();
}
function takePhoto() {
  if (photoState.photos.length >= MAX_PHOTOS) {
    $('st').textContent = 'You can add up to 6 photos.';
    return;
  }
  $('photoInput').click();
}
function bumpQty(delta) { $('qty').value = String(qtyValue(Number($('qty').value) + delta)); }
function renderThumbs() {
  var box = $('thumbs');
  if (!box) return;
  box.innerHTML = '';
  photoState.photos.forEach(function (photo, index) {
    var wrap = document.createElement('div');
    wrap.className = 'thumb';
    var img = document.createElement('img');
    img.src = photo.dataUrl;
    img.alt = 'Photo ' + (index + 1);
    var remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'thumb-x';
    remove.setAttribute('aria-label', 'Remove photo ' + (index + 1));
    remove.textContent = '×';
    remove.addEventListener('click', function () { removePhoto(index); });
    wrap.appendChild(img);
    wrap.appendChild(remove);
    box.appendChild(wrap);
  });
  var take = $('takePhoto');
  var add = $('addPhoto');
  if (take) take.hidden = photoState.photos.length > 0;
  if (add) add.hidden = photoState.photos.length === 0 || photoState.photos.length >= MAX_PHOTOS;
}
function removePhoto(index) {
  photoState.photos.splice(index, 1);
  photoState.pendingId = '';
  renderThumbs();
}
function clearPhotos() {
  photoState.photos = [];
  renderThumbs();
}
function compressFile(file) {
  return new Promise(function (resolve, reject) {
    if (!file || (file.type && !/^image\//.test(file.type))) { reject(new Error('image')); return; }
    var url = URL.createObjectURL(file);
    var image = new Image();
    image.onload = function () {
      URL.revokeObjectURL(url);
      var scale = Math.min(1, MAX_SIDE / Math.max(image.width, image.height, 1));
      var canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
      var dataUrl = canvas.toDataURL('image/jpeg', JPEG_QUALITY);
      resolve({ dataUrl: dataUrl, data: dataUrl.split(',')[1] || '', width: canvas.width, height: canvas.height });
    };
    image.onerror = function () { URL.revokeObjectURL(url); reject(new Error('image')); };
    image.src = url;
  });
}
function onFile(file) {
  if (!file) return;
  if (photoState.photos.length >= MAX_PHOTOS) {
    $('st').textContent = 'You can add up to 6 photos.';
    return;
  }
  $('st').textContent = 'Preparing photo…';
  compressFile(file).then(function (photo) {
    photoState.photos.push(photo);
    photoState.pendingId = '';
    renderThumbs();
    $('st').textContent = '';
    $('photoInput').value = '';
  }).catch(function () {
    $('st').textContent = 'Could not read that photo. Take it again.';
  });
}
function todayEntries() {
  var day = chicagoDay();
  var rows = readJson(TODAY_KEY, []);
  if (!Array.isArray(rows)) return [];
  return rows.filter(function (row) { return row && row.day === day; });
}
function rememberToday(entry) {
  var rows = todayEntries();
  rows.unshift(entry);
  writeJson(TODAY_KEY, rows.slice(0, 40));
}
function renderToday() {
  var list = $('todayList');
  var empty = $('todayEmpty');
  if (!list || !empty) return;
  var rows = todayEntries();
  list.innerHTML = '';
  empty.hidden = rows.length > 0;
  rows.forEach(function (row) {
    var li = document.createElement('li');
    var bits = [row.time, row.store];
    if (row.location) bits.push(row.location);
    if (row.countedBy) bits.push(row.countedBy);
    if (row.comment) bits.push(row.comment);
    li.textContent = row.name + ' ×' + row.qty + ' · ' + bits.join(' · ');
    list.appendChild(li);
  });
}
function jsonp(url) {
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
function ping() {
  return jsonp(SHEET_URL + '?action=ping').then(function (data) {
    return !!(data && data.ok && data.itemPhoto);
  }).catch(function () { return false; });
}
function lookup(id) {
  return jsonp(SHEET_URL + '?action=lookup&id=' + encodeURIComponent(id));
}
function postSave(payload) {
  var body = JSON.stringify(payload);
  return fetch(SHEET_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: body
  }).then(function (res) {
    return res.text().then(function (text) {
      try { return JSON.parse(text); } catch (err) { return { ok: false, opaque: true }; }
    });
  }).catch(function () {
    return fetch(SHEET_URL, {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'text/plain' },
      body: body
    }).then(function () { return { ok: false, opaque: true }; });
  });
}
function confirmSaved(id, postResult) {
  if (postResult && postResult.ok && postResult.id === id) return Promise.resolve(postResult);
  return lookup(id).then(function (data) {
    if (data && data.ok && data.found) return { ok: true, id: id, photoUrl: data.photoUrl };
    return { ok: false };
  }).catch(function () { return { ok: false }; });
}
function resetCapture() {
  clearPhotos();
  $('itemName').value = '';
  $('qty').value = '1';
  if ($('comment')) $('comment').value = '';
  $('photoInput').value = '';
}
function photoPayload() {
  return photoState.photos.map(function (photo) { return photo.data; });
}
function savePending(id, payload) {
  writeJson(PENDING_KEY, {
    id: id,
    store: payload.store,
    location: payload.location,
    countedBy: payload.countedBy,
    name: payload.name,
    qty: payload.qty,
    comment: payload.comment || '',
    photos: photoState.photos
  });
}
function clearPending() {
  photoState.pendingId = '';
  try { localStorage.removeItem(PENDING_KEY); } catch (err) {}
}
function restorePending() {
  var pending = readJson(PENDING_KEY, null);
  if (!pending || !pending.id || !pending.photos || !pending.photos.length) return false;
  photoState.pendingId = pending.id;
  if (pending.store) applyStore(pending.store);
  applyLocation(pending.location || '');
  if (pending.countedBy) $('countedBy').value = pending.countedBy;
  rememberCountedBy();
  photoState.countedBy = countedByName();
  photoState.location = locationName();
  $('itemName').value = pending.name || '';
  $('qty').value = String(qtyValue(pending.qty));
  if ($('comment')) $('comment').value = pending.comment || '';
  photoState.photos = pending.photos.slice(0, MAX_PHOTOS);
  renderThumbs();
  renderSession();
  enterCapture();
  $('st').textContent = 'Save did not finish. Tap Save to try again.';
  return true;
}
function queueLabel(count) {
  return count + ' waiting to sync';
}
function openQueue() {
  return new Promise(function (resolve, reject) {
    if (!window.indexedDB) { reject(new Error('no idb')); return; }
    var req = indexedDB.open(QUEUE_DB, 1);
    req.onupgradeneeded = function () {
      var db = req.result;
      if (!db.objectStoreNames.contains(QUEUE_STORE)) db.createObjectStore(QUEUE_STORE, { keyPath: 'id' });
    };
    req.onsuccess = function () { resolve(req.result); };
    req.onerror = function () { reject(req.error || new Error('idb')); };
  });
}
function queueTx(mode, run) {
  return openQueue().then(function (db) {
    return new Promise(function (resolve, reject) {
      var tx = db.transaction(QUEUE_STORE, mode);
      var store = tx.objectStore(QUEUE_STORE);
      var req = run(store);
      tx.oncomplete = function () { resolve(req && req.result); db.close(); };
      tx.onerror = function () { reject(tx.error || new Error('idb')); db.close(); };
    });
  });
}
function queuePut(entry) {
  return queueTx('readwrite', function (store) { return store.put(entry); });
}
function queueDelete(id) {
  return queueTx('readwrite', function (store) { return store.delete(id); });
}
function queueAll() {
  return openQueue().then(function (db) {
    return new Promise(function (resolve, reject) {
      var tx = db.transaction(QUEUE_STORE, 'readonly');
      var req = tx.objectStore(QUEUE_STORE).getAll();
      req.onsuccess = function () { resolve(req.result || []); db.close(); };
      req.onerror = function () { reject(req.error || new Error('idb')); db.close(); };
    });
  });
}
function renderSyncBadge(count) {
  var text = queueLabel(count);
  ['syncBar1', 'syncBar2'].forEach(function (id) {
    var bar = $(id);
    if (bar) bar.hidden = count < 1;
  });
  if ($('syncBadge1')) $('syncBadge1').textContent = text;
  if ($('syncBadge2')) $('syncBadge2').textContent = text;
}
function refreshSyncBadge() {
  return queueAll().then(function (rows) {
    renderSyncBadge(rows.length);
    return rows.length;
  }).catch(function () {
    renderSyncBadge(0);
    return 0;
  });
}
function uploadEntry(entry) {
  return ping().then(function (connected) {
    if (!connected) throw new Error('not connected');
    return postSave({
      kind: 'itemPhoto',
      id: entry.id,
      store: entry.store,
      location: entry.location,
      countedBy: entry.countedBy,
      name: entry.name,
      qty: entry.qty,
      comment: entry.comment || '',
      photos: entry.photos,
      savedAt: entry.savedAt
    });
  }).then(function (postResult) {
    return confirmSaved(entry.id, postResult);
  }).then(function (result) {
    if (!result || !result.ok) throw new Error('save failed');
    return queueDelete(entry.id);
  });
}
function syncQueue() {
  if (photoState.syncing) return Promise.resolve();
  photoState.syncing = true;
  return queueAll().then(function (rows) {
    rows.sort(function (a, b) { return String(a.savedAt).localeCompare(String(b.savedAt)); });
    var chain = Promise.resolve();
    rows.forEach(function (entry) {
      chain = chain.then(function () {
        return uploadEntry(entry).catch(function () {});
      });
    });
    return chain;
  }).catch(function () {}).then(function () {
    photoState.syncing = false;
    return refreshSyncBadge();
  });
}
function syncNow() {
  $('st') && ($('st').textContent = 'Syncing…');
  return syncQueue().then(function (left) {
    if ($('st') && $('p2') && $('p2').classList.contains('on')) {
      $('st').textContent = left ? queueLabel(left) : 'All saved items are synced.';
    }
  });
}
function save() {
  if (photoState.saving) return;
  if (!photoState.store || !photoState.countedBy) { showSetup(); start(); return; }
  if (!photoState.photos.length) { $('st').textContent = 'Take a photo of the item.'; return; }
  var name = String($('itemName').value || '').trim();
  if (!name) { $('st').textContent = 'Type the item name.'; $('itemName').focus(); return; }
  var qtyRaw = String($('qty').value == null ? '' : $('qty').value).trim();
  var qty = qtyEntered(qtyRaw);
  if (qty == null) { $('st').textContent = 'Enter a quantity.'; $('qty').focus(); return; }
  var id = photoState.pendingId || newId();
  var entry = {
    id: id,
    store: photoState.store,
    location: photoState.location,
    countedBy: photoState.countedBy,
    name: name,
    qty: qty,
    comment: commentName(),
    photos: photoPayload(),
    savedAt: new Date().toISOString()
  };
  photoState.pendingId = id;
  photoState.saving = true;
  $('saveBtn').disabled = true;
  $('st').textContent = 'Saving on this phone…';
  queuePut(entry).then(function () {
    rememberToday({
      day: chicagoDay(new Date(entry.savedAt)),
      time: chicagoTime(new Date(entry.savedAt)),
      store: entry.store,
      location: entry.location,
      countedBy: entry.countedBy,
      name: entry.name,
      qty: entry.qty,
      comment: entry.comment
    });
    clearPending();
    resetCapture();
    renderToday();
    showPage('p2');
    return refreshSyncBadge();
  }).then(function () {
    $('st').textContent = 'Saved on this phone. Syncing…';
    return syncQueue();
  }).then(function (left) {
    if (left) $('st').textContent = 'Saved on this phone. ' + queueLabel(left) + '.';
    else if ($('st').textContent.indexOf('Syncing') >= 0 || $('st').textContent.indexOf('waiting to sync') >= 0 || $('st').textContent.indexOf('Saved on this phone') >= 0) {
      $('st').textContent = '✅ Saved ' + entry.name + ' ×' + entry.qty;
    }
  }).catch(function () {
    $('st').textContent = 'Could not save this item on the phone. Try Save again.';
  }).then(function () {
    photoState.saving = false;
    $('saveBtn').disabled = false;
  });
}

(function bind() {
  if (!$('countedBy') || !$('photoInput')) return;
  var savedStore = '';
  var savedLocation = '';
  var savedName = '';
  try { savedStore = localStorage.getItem(STORE_KEY) || ''; } catch (err) {}
  try { savedLocation = localStorage.getItem(LOCATION_KEY) || ''; } catch (err) {}
  try { savedName = localStorage.getItem(COUNTED_BY_KEY) || localStorage.getItem(SCANNER_NAME_KEY) || ''; } catch (err) {}
  applyStore(pickStore(location.search, savedStore));
  var countedBy = pickCountedBy(location.search, savedName);
  if (countedBy) $('countedBy').value = countedBy;
  if (counterFromQuery(location.search)) rememberCountedBy();
  applyLocation(savedLocation);
  renderThumbs();
  renderToday();
  document.querySelectorAll('.store-pick').forEach(function (btn) {
    btn.addEventListener('click', function () { applyStore(btn.getAttribute('data-store')); });
  });
  document.querySelectorAll('.loc-pick').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var next = btn.getAttribute('data-location');
      applyLocation(locationName() === next ? '' : next);
    });
  });
  $('countedBy').addEventListener('input', function () { rememberCountedBy(); if ($('p1st')) $('p1st').textContent = ''; });
  $('countedBy').addEventListener('change', rememberCountedBy);
  $('location').addEventListener('input', function () { applyLocation(locationName()); });
  $('photoInput').addEventListener('change', function () {
    onFile($('photoInput').files && $('photoInput').files[0]);
  });
  $('qty').addEventListener('change', function () { $('qty').value = String(qtyValue($('qty').value)); });
  window.addEventListener('popstate', onHistoryBack);
  window.addEventListener('online', function () { syncQueue(); });
  setInterval(function () { syncQueue(); }, SYNC_EVERY_MS);
  refreshSyncBadge().then(function () { return syncQueue(); });
  if (!restorePending()) showPage('p1');
  var queryCounter = counterFromQuery(location.search);
  if (queryCounter && $('countedBy')) {
    $('countedBy').value = queryCounter;
    rememberCountedBy();
    photoState.countedBy = queryCounter;
    if ($('p2') && $('p2').classList.contains('on')) renderSession();
  }
})();
