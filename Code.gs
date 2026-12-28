function doGet(e) {
  var action = itemPhotoParam_(e, 'action');
  var payload;
  if (!action) {
    payload = { ok: true, itemPhoto: true, message: 'Barcode Scanner Inventory endpoint is running.' };
  } else if (action === 'ping') {
    payload = { ok: true, itemPhoto: true };
  } else if (action === 'lookup') {
    payload = lookupItemPhoto_(itemPhotoParam_(e, 'id'));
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
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
  var headers = ['Timestamp','Barcode','Product','Shelf Qty','Stock Qty','Comment','Store','Cashier'];
  if (sh.getLastRow() === 0) {
    sh.appendRow(headers);
  } else if (String(sh.getRange(1, 1).getValue()) === 'Timestamp') {
    if (!sh.getRange(1, 7).getValue()) {
      // Add the header in column G only. Columns A-F stay where they are.
      sh.getRange(1, 7).setValue('Store');
    }
    if (!sh.getRange(1, 8).getValue()) {
      // Add the header in column H only. Columns A-G stay where they are.
      sh.getRange(1, 8).setValue('Cashier');
    }
  }
  sh.insertRowBefore(2);
  sh.getRange(2, 1, 1, 8).setValues([[
    Utilities.formatDate(new Date(), 'America/Chicago', 'MM/dd/yyyy hh:mm:ss a'),
    "'" + d.code,
    d.name,
    d.shelf,
    d.stock,
    d.comment || '',
    d.store || '',
    d.cashier || ''
  ]]);
  return ContentService.createTextOutput('ok');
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
