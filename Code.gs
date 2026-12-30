function doGet(e) {
  var action = itemPhotoParam_(e, 'action');
  var payload;
  if (!action) {
    payload = { ok: true, itemPhoto: true, message: 'Barcode Scanner Inventory endpoint is running.' };
  } else if (action === 'ping') {
    payload = { ok: true, itemPhoto: true };
  } else if (action === 'lookup') {
    payload = lookupItemPhoto_(itemPhotoParam_(e, 'id'));
  } else if (action === 'lastScan' || action === 'current') {
    payload = lookupLastScan_(itemPhotoParam_(e, 'store'), itemPhotoParam_(e, 'code'));
  } else {
    payload = { ok: false, error: 'unknown action' };
  }
  return itemPhotoOut_(e, payload);
}

function doPost(e) {
  var d = JSON.parse(e.postData.contents);
  if (d && d.kind === 'itemPhoto') {
    return itemPhotoJson_(saveItemPhoto_(d));
  }
  if (d && (d.noBarcode || d.photo || d.kind === 'count')) {
    return itemPhotoJson_(saveCount_(d));
  }
  saveCount_(d);
  return ContentService.createTextOutput('ok');
}

// Fresh count sheet after backupAndReset. Order Qty sits with the other counts.
var COUNT_HEADERS = ['Timestamp', 'Barcode', 'Product', 'Shelf Qty', 'Stock Qty', 'Order Qty', 'Comment', 'Store', 'Cashier', 'Flag', 'Photo Link'];
var CURRENT_COUNT_TAB = 'Current Count';
var CURRENT_COUNT_HEADERS = ['Barcode', 'Product', 'Store', 'Shelf Qty', 'Stock Qty', 'Order Qty', 'Last Cashier', 'Last Updated'];
var NO_BARCODE_TAB = 'No Barcode';
var NO_BARCODE_HEADERS = ['Timestamp', 'Photo Link', 'Product', 'Shelf Qty', 'Stock Qty', 'Order Qty', 'Store', 'Cashier', 'Entry ID', 'Flag'];
var COUNT_PHOTO_FOLDER = 'Count Photos';

// Run once from the Apps Script editor. Never call this from doGet or doPost.
function backupAndReset() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheets()[0];
  if (!sh) throw new Error('No count sheet');
  if (sh.getName() === ITEM_PHOTO_TAB) {
    throw new Error('The first tab is Item Photos. Leave the count sheet as the first tab.');
  }
  var header = sh.getLastRow() === 0 ? '' : String(sh.getRange(1, 1).getValue() || '');
  if (header && header !== 'Timestamp') {
    throw new Error('The first tab does not look like the count sheet.');
  }
  var countId = sh.getSheetId();
  var backup = sh.copyTo(ss);
  backup.setName(uniqueBackupName_(ss, 'Backup ' + Utilities.formatDate(new Date(), 'America/Chicago', 'yyyy-MM-dd')));
  sh = countSheetById_(ss, countId);
  ss.setActiveSheet(sh);
  ss.moveActiveSheet(1);
  sh.clear();
  sh.getRange(1, 1, 1, COUNT_HEADERS.length).setValues([COUNT_HEADERS]);
  sh.getRange(1, 1, 1, COUNT_HEADERS.length).setFontWeight('bold');
  sh.setFrozenRows(1);
  resetCurrentCountSheet_(ss);
  ss.setActiveSheet(sh);
  ss.moveActiveSheet(1);
  return backup.getName();
}

function uniqueBackupName_(ss, base) {
  if (!ss.getSheetByName(base)) return base;
  var n = 2;
  while (ss.getSheetByName(base + ' ' + n)) n++;
  return base + ' ' + n;
}

function countSheetById_(ss, id) {
  var sheets = ss.getSheets();
  for (var i = 0; i < sheets.length; i++) {
    if (sheets[i].getSheetId() === id) return sheets[i];
  }
  throw new Error('Count sheet missing after backup');
}

function countSheet_() {
  return SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
}

function saveCount_(d) {
  d = d || {};
  var noBarcode = !!(d.noBarcode || d.flag === 'NO BARCODE');
  var photo = itemPhotoTrim_(d.photo);
  if (noBarcode && !photo) return { ok: false, error: 'photo' };
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var sh = countSheet_();
    ensureCountHeaders_(sh);
    var cols = countHeaderMap_(sh);
    var shelf = countQty_(d.shelf);
    var stock = countQty_(d.stock);
    var order = countQty_(d.order != null ? d.order : d.orderQty);
    if (shelf === null || stock === null || order === null) return { ok: false, error: 'qty' };
    var stamp = Utilities.formatDate(new Date(), 'America/Chicago', 'MM/dd/yyyy hh:mm:ss a');
    var flag = noBarcode ? 'NO BARCODE' : itemPhotoTrim_(d.flag);
    var entryId = itemPhotoTrim_(d.id);
    var barcode = noBarcode ? 'NO BARCODE' : (d.code == null ? '' : d.code);
    var photoUrl = '';
    if (photo) photoUrl = saveCountPhoto_(photo, entryId || barcode || 'count');
    var width = Math.max(sh.getLastColumn(), COUNT_HEADERS.length);
    var row = [];
    for (var i = 0; i < width; i++) row.push('');
    countSet_(row, cols, 'Timestamp', stamp);
    countSet_(row, cols, 'Barcode', "'" + barcode);
    countSet_(row, cols, 'Product', d.name || '');
    countSet_(row, cols, 'Shelf Qty', shelf);
    countSet_(row, cols, 'Stock Qty', stock);
    countSet_(row, cols, 'Order Qty', order);
    countSet_(row, cols, 'Comment', d.comment || '');
    countSet_(row, cols, 'Store', d.store || '');
    countSet_(row, cols, 'Cashier', d.cashier || '');
    countSet_(row, cols, 'Flag', flag);
    countSet_(row, cols, 'Photo Link', photoUrl);
    sh.insertRowBefore(2);
    sh.getRange(2, 1, 1, row.length).setValues([row]);
    if (photoUrl && cols['Photo Link'] != null) sh.getRange(2, cols['Photo Link'] + 1).setWrap(true);
    if (noBarcode) {
      appendNoBarcodeRow_({
        timestamp: stamp,
        photoUrl: photoUrl,
        product: d.name || '',
        shelf: shelf,
        stock: stock,
        order: order,
        store: d.store || '',
        cashier: d.cashier || '',
        id: entryId
      });
    } else {
      upsertCurrentCount_({
        barcode: d.code,
        product: d.name || '',
        store: d.store || '',
        shelf: shelf,
        stock: stock,
        order: order,
        cashier: d.cashier || '',
        timestamp: stamp
      });
    }
    return { ok: true, flag: flag, photoUrl: photoUrl, id: entryId };
  } catch (err) {
    return { ok: false, error: 'save failed' };
  } finally {
    lock.releaseLock();
  }
}

function ensureCountHeaders_(sh) {
  if (sh.getLastRow() === 0) {
    sh.getRange(1, 1, 1, COUNT_HEADERS.length).setValues([COUNT_HEADERS]);
    sh.getRange(1, 1, 1, COUNT_HEADERS.length).setFontWeight('bold');
    sh.setFrozenRows(1);
    return;
  }
  if (String(sh.getRange(1, 1).getValue()) !== 'Timestamp') return;
  if (!sh.getRange(1, 7).getValue()) {
    // Add the header in column G only. Columns A-F stay where they are.
    sh.getRange(1, 7).setValue('Store');
  }
  if (!sh.getRange(1, 8).getValue()) {
    // Add the header in column H only. Columns A-G stay where they are.
    sh.getRange(1, 8).setValue('Cashier');
  }
  if (countHeaderMap_(sh)['Order Qty'] == null) {
    // Existing rows stay put. Append Order Qty after the last used header.
    var lastCol = Math.max(sh.getLastColumn(), 8);
    sh.getRange(1, lastCol + 1).setValue('Order Qty');
    sh.getRange(1, lastCol + 1).setFontWeight('bold');
  }
  ensureCountColumn_(sh, 'Flag');
  ensureCountColumn_(sh, 'Photo Link');
}

function ensureCountColumn_(sh, name) {
  if (countHeaderMap_(sh)[name] != null) return;
  var lastCol = Math.max(sh.getLastColumn(), 1);
  sh.getRange(1, lastCol + 1).setValue(name);
  sh.getRange(1, lastCol + 1).setFontWeight('bold');
}

function noBarcodeSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(NO_BARCODE_TAB);
  if (!sheet) sheet = ss.insertSheet(NO_BARCODE_TAB);
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, NO_BARCODE_HEADERS.length).setValues([NO_BARCODE_HEADERS]);
    sheet.getRange(1, 1, 1, NO_BARCODE_HEADERS.length).setFontWeight('bold');
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function appendNoBarcodeRow_(row) {
  var sheet = noBarcodeSheet_();
  sheet.insertRowBefore(2);
  sheet.getRange(2, 1, 1, NO_BARCODE_HEADERS.length).setValues([[
    row.timestamp || '',
    row.photoUrl || '',
    row.product || '',
    row.shelf === '' ? '' : row.shelf,
    row.stock === '' ? '' : row.stock,
    row.order === '' ? '' : row.order,
    row.store || '',
    row.cashier || '',
    row.id || '',
    'NO BARCODE'
  ]]);
  sheet.getRange(2, 2).setWrap(true);
}

function countPhotoFolder_() {
  var found = DriveApp.getFoldersByName(COUNT_PHOTO_FOLDER);
  if (found.hasNext()) return found.next();
  return DriveApp.createFolder(COUNT_PHOTO_FOLDER);
}

function saveCountPhoto_(photo, nameHint) {
  var folder = countPhotoFolder_();
  var safe = String(nameHint || 'count').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40) || 'count';
  var name = safe + '-' + Utilities.formatDate(new Date(), 'America/Chicago', 'yyyyMMdd-HHmmss') + '.jpg';
  var bytes = Utilities.base64Decode(photo);
  if (!bytes || bytes.length < 4 || bytes[0] !== -1 || bytes[1] !== -40) {
    throw new Error('photo');
  }
  if (bytes.length > 2500000) throw new Error('photo too large');
  return folder.createFile(Utilities.newBlob(bytes, 'image/jpeg', name)).getUrl();
}

function countHeaderMap_(sh) {
  var lastCol = Math.max(sh.getLastColumn(), 1);
  var headers = sh.getRange(1, 1, 1, lastCol).getDisplayValues()[0];
  var map = {};
  for (var i = 0; i < headers.length; i++) {
    var name = itemPhotoTrim_(headers[i]);
    if (name && map[name] == null) map[name] = i;
  }
  return map;
}

function countSet_(row, cols, name, value) {
  if (cols[name] == null) return;
  row[cols[name]] = value;
}

function countQty_(value) {
  if (value === '' || value == null) return '';
  var n = Number(value);
  if (!isFinite(n) || n < 0 || Math.floor(n) !== n) return null;
  return n;
}

function lookupLastScan_(store, code) {
  store = countStore_(store);
  code = countBarcode_(code);
  var payload = {
    ok: true,
    lastScan: true,
    current: true,
    found: false,
    store: store,
    code: code,
    shelf: '',
    stock: '',
    order: '',
    cashier: '',
    timestamp: '',
    product: '',
    last: null
  };
  if (!store) return { ok: false, lastScan: true, current: true, error: 'store' };
  if (!code) return { ok: false, lastScan: true, current: true, error: 'code' };
  var current = readCurrentCount_(store, code);
  if (current) return currentCountPayload_(payload, current);
  var sh = countSheet_();
  var lastRow = sh.getLastRow();
  if (lastRow < 2) return payload;
  var cols = countHeaderMap_(sh);
  if (cols['Barcode'] == null || cols['Store'] == null) return payload;
  var width = Math.max(sh.getLastColumn(), 1);
  var values = sh.getRange(2, 1, lastRow - 1, width).getDisplayValues();
  for (var i = 0; i < values.length; i++) {
    var row = values[i];
    if (countBarcode_(countCell_(row, cols, 'Barcode')) !== code) continue;
    if (countStore_(countCell_(row, cols, 'Store')) !== store) continue;
    return currentCountPayload_(payload, {
      timestamp: countCell_(row, cols, 'Timestamp'),
      cashier: countCell_(row, cols, 'Cashier'),
      product: countCell_(row, cols, 'Product'),
      shelf: countQtyNumber_(countCell_(row, cols, 'Shelf Qty')),
      stock: countQtyNumber_(countCell_(row, cols, 'Stock Qty')),
      order: countQtyNumber_(countCell_(row, cols, 'Order Qty'))
    });
  }
  return payload;
}

function currentCountPayload_(payload, row) {
  payload.found = true;
  payload.shelf = row.shelf;
  payload.stock = row.stock;
  payload.order = row.order;
  payload.cashier = row.cashier || '';
  payload.timestamp = row.timestamp || '';
  payload.product = row.product || '';
  payload.last = {
    timestamp: payload.timestamp,
    cashier: payload.cashier,
    product: payload.product,
    shelf: payload.shelf,
    stock: payload.stock,
    order: payload.order
  };
  return payload;
}

function currentCountSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(CURRENT_COUNT_TAB);
  if (!sheet) sheet = ss.insertSheet(CURRENT_COUNT_TAB);
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, CURRENT_COUNT_HEADERS.length).setValues([CURRENT_COUNT_HEADERS]);
    sheet.getRange(1, 1, 1, CURRENT_COUNT_HEADERS.length).setFontWeight('bold');
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function resetCurrentCountSheet_(ss) {
  var sheet = ss.getSheetByName(CURRENT_COUNT_TAB);
  if (!sheet) sheet = ss.insertSheet(CURRENT_COUNT_TAB);
  sheet.clear();
  sheet.getRange(1, 1, 1, CURRENT_COUNT_HEADERS.length).setValues([CURRENT_COUNT_HEADERS]);
  sheet.getRange(1, 1, 1, CURRENT_COUNT_HEADERS.length).setFontWeight('bold');
  sheet.setFrozenRows(1);
  return sheet;
}

function readCurrentCount_(store, code) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(CURRENT_COUNT_TAB);
  if (!sheet || sheet.getLastRow() < 2) return null;
  var values = sheet.getRange(2, 1, sheet.getLastRow() - 1, CURRENT_COUNT_HEADERS.length).getDisplayValues();
  for (var i = 0; i < values.length; i++) {
    if (countBarcode_(values[i][0]) !== code) continue;
    if (countStore_(values[i][2]) !== store) continue;
    return {
      product: values[i][1],
      shelf: countQtyNumber_(values[i][3]),
      stock: countQtyNumber_(values[i][4]),
      order: countQtyNumber_(values[i][5]),
      cashier: values[i][6],
      timestamp: values[i][7]
    };
  }
  return null;
}

function upsertCurrentCount_(row) {
  var store = countStore_(row.store);
  var code = countBarcode_(row.barcode);
  if (!store || !code) return;
  var sheet = currentCountSheet_();
  var last = sheet.getLastRow();
  var target = 0;
  if (last >= 2) {
    var values = sheet.getRange(2, 1, last - 1, 3).getDisplayValues();
    for (var i = 0; i < values.length; i++) {
      if (countBarcode_(values[i][0]) === code && countStore_(values[i][2]) === store) {
        target = i + 2;
        break;
      }
    }
  }
  if (!target) {
    target = Math.max(last, 1) + 1;
  }
  sheet.getRange(target, 1, 1, CURRENT_COUNT_HEADERS.length).setValues([[
    "'" + code,
    row.product || '',
    store,
    row.shelf === '' ? '' : row.shelf,
    row.stock === '' ? '' : row.stock,
    row.order === '' ? '' : row.order,
    row.cashier || '',
    row.timestamp || ''
  ]]);
}

// Rebuild Current Count from the count sheet. Newest matching row wins.
function rebuildCurrentCount() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = countSheet_();
  if (!sh || sh.getName() === ITEM_PHOTO_TAB || sh.getName() === CURRENT_COUNT_TAB) {
    throw new Error('The first tab must stay the count sheet.');
  }
  var sheet = resetCurrentCountSheet_(ss);
  var lastRow = sh.getLastRow();
  if (lastRow < 2) return 0;
  var cols = countHeaderMap_(sh);
  var width = Math.max(sh.getLastColumn(), 1);
  var values = sh.getRange(2, 1, lastRow - 1, width).getDisplayValues();
  var seen = {};
  var out = [];
  for (var i = 0; i < values.length; i++) {
    var row = values[i];
    var code = countBarcode_(countCell_(row, cols, 'Barcode'));
    var store = countStore_(countCell_(row, cols, 'Store'));
    if (!code || !store) continue;
    if (code === 'NO BARCODE' || code.indexOf('NOBARCODE') === 0) continue;
    var key = store + '\t' + code;
    if (seen[key]) continue;
    seen[key] = true;
    out.push([
      "'" + code,
      countCell_(row, cols, 'Product'),
      store,
      countCell_(row, cols, 'Shelf Qty'),
      countCell_(row, cols, 'Stock Qty'),
      countCell_(row, cols, 'Order Qty'),
      countCell_(row, cols, 'Cashier'),
      countCell_(row, cols, 'Timestamp')
    ]);
  }
  if (out.length) sheet.getRange(2, 1, out.length, CURRENT_COUNT_HEADERS.length).setValues(out);
  return out.length;
}

function countCell_(row, cols, name) {
  if (cols[name] == null) return '';
  return row[cols[name]];
}

function countBarcode_(value) {
  var text = itemPhotoTrim_(value);
  if (text.charAt(0) === "'") text = text.slice(1);
  return text.replace(/\s+/g, '');
}

function countStore_(value) {
  var text = itemPhotoTrim_(value).toLowerCase();
  if (text === 'outrun' || text === 'thomasville outrun') return 'Outrun';
  if (text === 'chevron' || text === 'thomasville chevron') return 'Chevron';
  return itemPhotoTrim_(value);
}

function countQtyNumber_(value) {
  var n = Number(String(value == null ? '' : value).replace(/,/g, ''));
  return isFinite(n) ? n : 0;
}

var ITEM_PHOTO_HEADERS = ['Timestamp', 'Store', 'Location', 'Counted by', 'Item Name', 'Qty', 'Photo Link', 'Entry ID', 'Comment'];
var ITEM_PHOTO_STORES = ['Thomasville Chevron', 'Thomasville Outrun'];
var ITEM_PHOTO_FOLDER = 'Item Photos';
var ITEM_PHOTO_TAB = 'Item Photos';

function saveItemPhoto_(d) {
  var check = validateItemPhoto_(d);
  if (!check.ok) return check;
  var value = check.value;
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var existing = findItemPhoto_(value.id);
    if (existing) return { ok: true, id: value.id, photoUrl: existing.photoUrl, duplicate: true };
    var photoUrl = saveItemPhotoFiles_(value);
    var sheet = itemPhotoSheet_();
    sheet.insertRowBefore(2);
    sheet.getRange(2, 1, 1, 9).setValues([[
      itemPhotoStamp_(d),
      value.store,
      itemPhotoPlain_(value.location),
      itemPhotoPlain_(value.countedBy),
      itemPhotoPlain_(value.name),
      value.qty,
      photoUrl,
      value.id,
      itemPhotoPlain_(value.comment)
    ]]);
    sheet.getRange(2, 7).setWrap(true);
    return { ok: true, id: value.id, photoUrl: photoUrl };
  } catch (err) {
    return { ok: false, error: 'save failed' };
  } finally {
    lock.releaseLock();
  }
}

function validateItemPhoto_(d) {
  if (!d || d.kind !== 'itemPhoto') return { ok: false, error: 'not item photo' };
  var id = itemPhotoTrim_(d.id);
  var store = itemPhotoStore_(d.store);
  var location = itemPhotoTrim_(d.location);
  var countedBy = itemPhotoTrim_(d.countedBy);
  var name = itemPhotoTrim_(d.name);
  var comment = itemPhotoTrim_(d.comment);
  if (d.qty === '' || d.qty == null) return { ok: false, error: 'qty' };
  var qty = Number(d.qty);
  if (!/^[A-Za-z0-9_-]{8,80}$/.test(id)) return { ok: false, error: 'id' };
  if (ITEM_PHOTO_STORES.indexOf(store) < 0) return { ok: false, error: 'store' };
  if (location.length > 80) return { ok: false, error: 'location' };
  if (!countedBy || countedBy.length > 80) return { ok: false, error: 'counted by' };
  if (!name || name.length > 120) return { ok: false, error: 'name' };
  if (!isFinite(qty) || qty < 0 || Math.floor(qty) !== qty || qty > 99999) return { ok: false, error: 'qty' };
  if (comment.length > 200) return { ok: false, error: 'comment' };
  var photos = itemPhotoList_(d);
  if (!photos.length || photos.length > 6) return { ok: false, error: 'photo' };
  return { ok: true, value: { id: id, store: store, location: location, countedBy: countedBy, name: name, qty: qty, comment: comment, photos: photos } };
}

function itemPhotoList_(d) {
  var raw = [];
  if (d && d.photos && d.photos.length) {
    for (var i = 0; i < d.photos.length; i++) raw.push(itemPhotoTrim_(d.photos[i]));
  } else if (d && d.photo) {
    raw.push(itemPhotoTrim_(d.photo));
  }
  var photos = [];
  for (var j = 0; j < raw.length; j++) {
    if (raw[j]) photos.push(raw[j]);
  }
  return photos;
}

function saveItemPhotoFiles_(value) {
  var folder = itemPhotoFolder_();
  var links = [];
  for (var i = 0; i < value.photos.length; i++) {
    var name = value.id + '-' + (i + 1) + '.jpg';
    var existing = folder.getFilesByName(name);
    if (existing.hasNext()) {
      links.push(existing.next().getUrl());
      continue;
    }
    var bytes = Utilities.base64Decode(value.photos[i]);
    if (!bytes || bytes.length < 4 || bytes[0] !== -1 || bytes[1] !== -40) {
      throw new Error('photo');
    }
    if (bytes.length > 2500000) throw new Error('photo too large');
    var blob = Utilities.newBlob(bytes, 'image/jpeg', name);
    links.push(folder.createFile(blob).getUrl());
  }
  return links.join('\n');
}

function lookupItemPhoto_(id) {
  id = itemPhotoTrim_(id);
  if (!/^[A-Za-z0-9_-]{8,80}$/.test(id)) return { ok: false, error: 'id' };
  var found = findItemPhoto_(id);
  if (!found) return { ok: true, found: false };
  return { ok: true, found: true, id: id, photoUrl: found.photoUrl };
}

function findItemPhoto_(id) {
  var sheet = itemPhotoSheet_();
  var last = sheet.getLastRow();
  if (last < 2) return null;
  var values = sheet.getRange(2, 7, last - 1, 2).getDisplayValues();
  for (var i = 0; i < values.length; i++) {
    if (itemPhotoTrim_(values[i][1]) === id) {
      return { photoUrl: itemPhotoTrim_(values[i][0]) };
    }
  }
  return null;
}

function itemPhotoSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(ITEM_PHOTO_TAB);
  if (!sheet) sheet = ss.insertSheet(ITEM_PHOTO_TAB);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(ITEM_PHOTO_HEADERS);
    sheet.getRange(1, 1, 1, ITEM_PHOTO_HEADERS.length).setFontWeight('bold');
    sheet.setFrozenRows(1);
  } else if (String(sheet.getRange(1, 1).getValue()) === 'Timestamp' && !sheet.getRange(1, 9).getValue()) {
    // Keep Entry ID in column H. Add Comment in column I only.
    sheet.getRange(1, 9).setValue('Comment');
    sheet.getRange(1, 9).setFontWeight('bold');
  }
  return sheet;
}

function itemPhotoFolder_() {
  var found = DriveApp.getFoldersByName(ITEM_PHOTO_FOLDER);
  if (found.hasNext()) return found.next();
  return DriveApp.createFolder(ITEM_PHOTO_FOLDER);
}

function itemPhotoParam_(e, name) {
  if (!e || !e.parameter || e.parameter[name] == null) return '';
  return itemPhotoTrim_(e.parameter[name]);
}

function itemPhotoStore_(value) {
  var text = itemPhotoTrim_(value).toLowerCase();
  if (text === 'outrun' || text === 'thomasville outrun') return 'Thomasville Outrun';
  if (text === 'chevron' || text === 'thomasville chevron') return 'Thomasville Chevron';
  return itemPhotoTrim_(value);
}

function itemPhotoStamp_(d) {
  var raw = itemPhotoTrim_(d && d.savedAt);
  var date = raw ? new Date(raw) : new Date();
  if (isNaN(date.getTime())) date = new Date();
  return Utilities.formatDate(date, 'America/Chicago', 'MM/dd/yyyy hh:mm:ss a');
}

function itemPhotoTrim_(value) {
  return String(value == null ? '' : value).trim();
}

function itemPhotoPlain_(value) {
  var text = String(value == null ? '' : value);
  if (/^[=+\-@]/.test(text)) return "'" + text;
  return text;
}

function itemPhotoJson_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function itemPhotoOut_(e, obj) {
  var json = JSON.stringify(obj);
  var cb = itemPhotoParam_(e, 'callback');
  if (cb && /^[A-Za-z_][A-Za-z0-9_]*$/.test(cb)) {
    return ContentService.createTextOutput(cb + '(' + json + ')').setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService.createTextOutput(json).setMimeType(ContentService.MimeType.JSON);
}
