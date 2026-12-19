/* ==========================================================
   storage.js - saves everything on this phone (localStorage)
   mayc.myCard      your own card
   mayc.collection  cards you received: [{ id, card, memo, received, updated }]
   ========================================================== */

var MAYC = window.MAYC || {};
window.MAYC = MAYC;

(function () {

MAYC.KEYS = { myCard: 'mayc.myCard', collection: 'mayc.collection' };

function readJSON(key, fallback) {
  try {
    var raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (e) {
    return fallback;
  }
}

function writeJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (e) {
    alert('保存できませんでした。ブラウザの設定（プライベートモードなど）をご確認ください。');
    return false;
  }
}

/* ---------- my card ---------- */

MAYC.loadMyCard = function () {
  var data = readJSON(MAYC.KEYS.myCard, null);
  return data ? MAYC.cleanCard(data) : null;
};

MAYC.saveMyCard = function (card) {
  return writeJSON(MAYC.KEYS.myCard, MAYC.cleanCard(card));
};

/* ---------- collection ---------- */

MAYC.loadCollection = function () {
  var list = readJSON(MAYC.KEYS.collection, []);
  if (!Array.isArray(list)) return [];
  return list
    .filter(function (item) { return item && item.id && item.card; })
    .map(function (item) { item.card = MAYC.cleanCard(item.card); return item; });
};

function saveCollection(list) {
  return writeJSON(MAYC.KEYS.collection, list);
}

/* One-time cleanup: fields that no longer exist (FAX, website, postcode,
   address) are deleted from storage, not just hidden. Only writes if needed. */
function hasOldFields(card) {
  return card && Object.keys(card).some(function (k) {
    return !MAYC.FIELDS.some(function (f) { return f.name === k; });
  });
}

(function cleanOldFields() {
  var mine = readJSON(MAYC.KEYS.myCard, null);
  if (hasOldFields(mine)) writeJSON(MAYC.KEYS.myCard, MAYC.cleanCard(mine));

  var raw = readJSON(MAYC.KEYS.collection, []);
  if (Array.isArray(raw) && raw.some(function (i) { return i && hasOldFields(i.card); })) {
    saveCollection(MAYC.loadCollection());
  }
})();

/* Two cards are "the same person" if name, company and email match,
   ignoring spaces (山田 太郎 = 山田　太郎 = 山田太郎) and upper/lower case. */
function norm(s) {
  return (s || '').replace(/[\s\u3000]+/g, '').toLowerCase();
}

function sameCard(a, b) {
  return norm(a.name) === norm(b.name) &&
         norm(a.company) === norm(b.company) &&
         norm(a.email) === norm(b.email);
}

/* Add a received card. If it is already there, update it instead.
   Returns { item, updated } where updated = true means it replaced an old copy. */
MAYC.addToCollection = function (card) {
  var list = MAYC.loadCollection();
  var now = new Date().toISOString();
  var existing = list.find(function (item) { return sameCard(item.card, card); });
  if (existing) {
    existing.card = MAYC.cleanCard(card);
    existing.updated = now;
    saveCollection(list);
    return { item: existing, updated: true };
  }
  var item = {
    id: 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    card: MAYC.cleanCard(card),
    memo: '',
    received: now,
    updated: now
  };
  list.unshift(item);
  saveCollection(list);
  return { item: item, updated: false };
};

MAYC.findInCollection = function (card) {
  return MAYC.loadCollection().find(function (item) { return sameCard(item.card, card); }) || null;
};

MAYC.updateMemo = function (id, memo) {
  var list = MAYC.loadCollection();
  var item = list.find(function (i) { return i.id === id; });
  if (!item) return false;
  item.memo = String(memo).slice(0, 500);
  return saveCollection(list);
};

MAYC.removeFromCollection = function (id) {
  var list = MAYC.loadCollection().filter(function (i) { return i.id !== id; });
  return saveCollection(list);
};

})();
