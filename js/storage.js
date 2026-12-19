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

/* Add a received card to a wallet. If it is already there, update it instead
   (and move it to the chosen wallet).
   Returns { item, updated } where updated = true means it replaced an old copy. */
MAYC.addToCollection = function (card, walletId) {
  var list = MAYC.loadCollection();
  var now = new Date().toISOString();
  var wallet = MAYC.walletExists(walletId) ? walletId : MAYC.UNSORTED;
  var existing = list.find(function (item) { return sameCard(item.card, card); });
  if (existing) {
    existing.card = MAYC.cleanCard(card);
    existing.walletId = wallet;
    existing.updated = now;
    saveCollection(list);
    return { item: existing, updated: true };
  }
  var item = {
    id: newId('c'),
    card: MAYC.cleanCard(card),
    walletId: wallet,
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

/* ==========================================================
   Wallets (ウォレット): folders that hold cards.
   mayc.wallets     [{ id, name, created }]  (未分類 is built in, not stored)
   mayc.lastWallet  the wallet chosen last time a card was saved
   A card's item.walletId says where it is; a missing or unknown
   walletId means 未分類.
   ========================================================== */

MAYC.KEYS.wallets = 'mayc.wallets';
MAYC.KEYS.lastWallet = 'mayc.lastWallet';
MAYC.UNSORTED = 'unsorted';
MAYC.WALLET_NAME_MAX = 30;

function newId(prefix) {
  return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

function storedWallets() {
  var list = readJSON(MAYC.KEYS.wallets, []);
  if (!Array.isArray(list)) return [];
  return list.filter(function (w) { return w && typeof w.id === 'string' && typeof w.name === 'string'; });
}

/* 未分類 first, then your wallets in the order you made them */
MAYC.loadWallets = function () {
  return [{ id: MAYC.UNSORTED, name: '未分類', fixed: true }].concat(storedWallets());
};

MAYC.walletExists = function (id) {
  return MAYC.loadWallets().some(function (w) { return w.id === id; });
};

MAYC.getWallet = function (id) {
  return MAYC.loadWallets().find(function (w) { return w.id === id; }) || null;
};

function cleanName(name) {
  return String(name || '').replace(/\s+/g, ' ').trim().slice(0, MAYC.WALLET_NAME_MAX);
}

/* returns the new wallet, or null if the name is empty */
MAYC.createWallet = function (name) {
  name = cleanName(name);
  if (!name) return null;
  var list = storedWallets();
  var wallet = { id: newId('w'), name: name, created: new Date().toISOString() };
  list.push(wallet);
  return writeJSON(MAYC.KEYS.wallets, list) ? wallet : null;
};

MAYC.renameWallet = function (id, name) {
  name = cleanName(name);
  if (!name || id === MAYC.UNSORTED) return false;
  var list = storedWallets();
  var w = list.find(function (x) { return x.id === id; });
  if (!w) return false;
  w.name = name;
  return writeJSON(MAYC.KEYS.wallets, list);
};

/* Deletes the wallet; its cards are kept and move to 未分類 */
MAYC.deleteWallet = function (id) {
  if (id === MAYC.UNSORTED) return false;
  writeJSON(MAYC.KEYS.wallets, storedWallets().filter(function (w) { return w.id !== id; }));
  var list = MAYC.loadCollection();
  list.forEach(function (item) { if (item.walletId === id) item.walletId = MAYC.UNSORTED; });
  saveCollection(list);
  if (MAYC.getLastWallet() === id) MAYC.setLastWallet(MAYC.UNSORTED);
  return true;
};

/* the wallet a card is in (unknown / missing -> 未分類) */
MAYC.walletOf = function (item) {
  return item.walletId && MAYC.walletExists(item.walletId) ? item.walletId : MAYC.UNSORTED;
};

/* cards in one wallet, newest exchange first */
MAYC.cardsInWallet = function (walletId) {
  var ids = {};
  MAYC.loadWallets().forEach(function (w) { ids[w.id] = true; });
  return MAYC.loadCollection()
    .filter(function (item) {
      var w = item.walletId && ids[item.walletId] ? item.walletId : MAYC.UNSORTED;
      return w === walletId;
    })
    .sort(function (a, b) { return String(b.received).localeCompare(String(a.received)); });
};

MAYC.moveCard = function (itemId, walletId) {
  if (!MAYC.walletExists(walletId)) return false;
  var list = MAYC.loadCollection();
  var item = list.find(function (i) { return i.id === itemId; });
  if (!item) return false;
  item.walletId = walletId;
  return saveCollection(list);
};

MAYC.getLastWallet = function () {
  var id = readJSON(MAYC.KEYS.lastWallet, null);
  return id && MAYC.walletExists(id) ? id : MAYC.UNSORTED;
};

MAYC.setLastWallet = function (id) {
  writeJSON(MAYC.KEYS.lastWallet, id);
};

})();
