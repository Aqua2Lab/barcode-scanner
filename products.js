// Product lookup for the Varsa Group count page.
// products.json maps a Modisoft scan code to a name plus Chevron and Outrun retail prices.
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.ProductCatalog = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var CACHE_NAME = 'count-products-v3';
  var CACHE_URL = 'products.json';
  var memory = null;
  var loading = null;

  function digitsOnly(value) {
    return String(value == null ? '' : value).replace(/\D/g, '');
  }

  function stripZeros(digits) {
    var text = String(digits || '').replace(/^0+/, '');
    return text || (digits ? '0' : '');
  }

  function checkDigit(body) {
    var sum = 0, i, alt = 0, d;
    for (i = body.length - 1; i >= 0; i--, alt++) {
      d = body.charCodeAt(i) - 48;
      if (d < 0 || d > 9) return -1;
      sum += d * (alt % 2 === 0 ? 3 : 1);
    }
    return (10 - (sum % 10)) % 10;
  }

  function expandUpcE(input) {
    var d = digitsOnly(input);
    if (d.length === 6) d = '0' + d;
    if (d.length !== 7 && d.length !== 8) return null;
    var ns = d.charAt(0);
    if (ns !== '0' && ns !== '1') return null;
    var x = d.slice(1, 7);
    var last = x.charAt(5);
    var body;
    if (last === '0' || last === '1' || last === '2') body = ns + x.charAt(0) + x.charAt(1) + last + '0000' + x.charAt(2) + x.charAt(3) + x.charAt(4);
    else if (last === '3') body = ns + x.charAt(0) + x.charAt(1) + x.charAt(2) + '00000' + x.charAt(3) + x.charAt(4);
    else if (last === '4') body = ns + x.charAt(0) + x.charAt(1) + x.charAt(2) + x.charAt(3) + '00000' + x.charAt(4);
    else body = ns + x.slice(0, 5) + '0000' + last;
    if (body.length !== 11) return null;
    var cd = checkDigit(body);
    if (cd < 0) return null;
    return { upce: ns + x + String(cd), upca: body + String(cd) };
  }

  function addKey(list, value) {
    var text = String(value == null ? '' : value).trim();
    if (text && list.indexOf(text) < 0) list.push(text);
  }

  function candidateKeys(code) {
    var keys = [];
    var raw = String(code == null ? '' : code).trim();
    var digits = digitsOnly(raw);
    var stripped, padded, body, cd, ex, i;
    addKey(keys, raw);
    addKey(keys, digits);
    if (!digits) return keys;
    stripped = stripZeros(digits);
    addKey(keys, stripped);
    if (digits.length < 12) addKey(keys, digits.padStart(12, '0'));
    if (stripped.length < 12) addKey(keys, stripped.padStart(12, '0'));
    if (digits.length < 13) addKey(keys, digits.padStart(13, '0'));
    if (digits.length === 8 || digits.length === 12 || digits.length === 13) {
      body = digits.slice(0, -1);
      addKey(keys, body);
      addKey(keys, stripZeros(body));
    }
    if (digits.length === 7 || digits.length === 11 || digits.length === 12) {
      cd = checkDigit(digits.length === 12 ? digits.slice(0, -1) : digits);
      if (cd >= 0 && digits.length !== 12) addKey(keys, digits + String(cd));
    }
    if (digits.length === 11) {
      cd = checkDigit(digits);
      if (cd >= 0) addKey(keys, digits + String(cd));
      addKey(keys, digits.padStart(12, '0'));
    }
    if (digits.length === 6 || digits.length === 7 || digits.length === 8) {
      ex = expandUpcE(digits);
      if (ex) {
        addKey(keys, ex.upca);
        addKey(keys, ex.upce);
        addKey(keys, stripZeros(ex.upca));
      }
    }
    // Also try dropping a leading 0 from a 13-digit EAN that is really UPC-A.
    if (digits.length === 13 && digits.charAt(0) === '0') addKey(keys, digits.slice(1));
    for (i = 0; i < keys.length; i++) {
      if (/^\d+$/.test(keys[i]) && keys[i].length < 12) addKey(keys, keys[i].padStart(12, '0'));
    }
    return keys;
  }

  function itemRecord(value) {
    if (value && typeof value === 'object') {
      return {
        name: String(value.name == null ? '' : value.name).trim(),
        chevron: priceNumber(value.chevron),
        outrun: priceNumber(value.outrun)
      };
    }
    return { name: String(value == null ? '' : value).trim(), chevron: null, outrun: null };
  }

  function priceNumber(value) {
    if (value == null || value === '') return null;
    var n = Number(value);
    return isFinite(n) ? n : null;
  }

  function buildIndex(map) {
    var exact = {};
    var loose = {};
    var code, item, keys, i;
    map = map || {};
    for (code in map) {
      if (!Object.prototype.hasOwnProperty.call(map, code)) continue;
      item = itemRecord(map[code]);
      if (!item.name) continue;
      exact[code] = item;
      keys = candidateKeys(code);
      for (i = 0; i < keys.length; i++) {
        if (!loose[keys[i]]) loose[keys[i]] = item;
      }
    }
    return { exact: exact, loose: loose, size: Object.keys(exact).length };
  }

  function lookupItem(index, code) {
    var keys, i, digits;
    if (!index || !code) return null;
    if (index.exact[code]) return index.exact[code];
    digits = digitsOnly(code);
    if (digits && index.exact[digits]) return index.exact[digits];
    keys = candidateKeys(code);
    for (i = 0; i < keys.length; i++) {
      if (index.exact[keys[i]]) return index.exact[keys[i]];
    }
    for (i = 0; i < keys.length; i++) {
      if (index.loose[keys[i]]) return index.loose[keys[i]];
    }
    return null;
  }

  function lookupName(index, code) {
    var item = lookupItem(index, code);
    return item ? item.name : '';
  }

  function lookupInfo(index, info) {
    var item = lookupItemInfo(index, info);
    return item ? item.name : '';
  }

  function lookupItemInfo(index, info) {
    var codes = [], i, item;
    if (!info) return null;
    if (typeof info === 'string') return lookupItem(index, info);
    if (info.code) codes.push(info.code);
    if (info.upca) codes.push(info.upca);
    if (info.upce) codes.push(info.upce);
    if (info.raw) codes.push(info.raw);
    for (i = 0; i < codes.length; i++) {
      item = lookupItem(index, codes[i]);
      if (item) return item;
    }
    return null;
  }

  function storePrice(item, store) {
    if (!item) return null;
    if (store === 'Outrun' || store === 'Thomasville Outrun') return item.outrun;
    if (store === 'Chevron' || store === 'Thomasville Chevron') return item.chevron;
    return null;
  }

  function formatPrice(value) {
    var n = priceNumber(value);
    if (n == null) return '';
    return '$' + n.toFixed(2);
  }

  function readCache() {
    if (typeof caches === 'undefined') return Promise.resolve(null);
    return caches.open(CACHE_NAME).then(function (cache) {
      return cache.match(CACHE_URL);
    }).then(function (hit) {
      return hit ? hit.json() : null;
    }).catch(function () { return null; });
  }

  function writeCache(response) {
    if (typeof caches === 'undefined' || !response) return Promise.resolve();
    return caches.open(CACHE_NAME).then(function (cache) {
      return cache.put(CACHE_URL, response);
    }).catch(function () {});
  }

  function loadCatalog() {
    if (memory) return Promise.resolve(memory);
    if (loading) return loading;
    loading = readCache().then(function (cached) {
      if (cached) return cached;
      return fetch(CACHE_URL, { cache: 'no-cache' }).then(function (res) {
        if (!res || !res.ok) throw new Error('products');
        writeCache(res.clone());
        return res.json();
      });
    }).then(function (map) {
      memory = buildIndex(map);
      return memory;
    }).catch(function (err) {
      loading = null;
      throw err;
    });
    return loading;
  }

  function currentIndex() {
    return memory;
  }

  return {
    digitsOnly: digitsOnly,
    candidateKeys: candidateKeys,
    expandUpcE: expandUpcE,
    buildIndex: buildIndex,
    lookupName: lookupName,
    lookupInfo: lookupInfo,
    lookupItem: lookupItem,
    lookupItemInfo: lookupItemInfo,
    storePrice: storePrice,
    formatPrice: formatPrice,
    loadCatalog: loadCatalog,
    currentIndex: currentIndex
  };
});
