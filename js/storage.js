/* ==========================================================
   storage.js - saves everything on this phone (localStorage)
   mayc.myCard      your own card
   mayc.collection  cards you received: [{ id, card, walletId, memo, received, updated }]
   mayc.wallets / mayc.lastWallet  see "Wallets" below
   ========================================================== */

var MAYC = window.MAYC || {};
window.MAYC = MAYC;

(function () {

MAYC.KEYS = {
  myCard: 'mayc.myCard',
  collection: 'mayc.collection',
  wallets: 'mayc.wallets',
  lastWallet: 'mayc.lastWallet'
};
MAYC.UNSORTED = 'unsorted';
MAYC.WALLET_NAME_MAX = 30;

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
    .filter(function (item) { return item && typeof item.id === 'string' && item.card; })
    .map(function (item) {
      item.card = MAYC.cleanCard(item.card);
      item.memo = typeof item.memo === 'string' ? item.memo : '';
      if (typeof item.walletId !== 'string') item.walletId = MAYC.UNSORTED;
      return item;
    });
};

/* If the saved collection can't be read (damaged), keep a copy of it before
   anything is written over it, so it could still be recovered. */
function backupIfDamaged() {
  var raw;
  try { raw = localStorage.getItem(MAYC.KEYS.collection); } catch (e) { return; }
  if (!raw) return;
  var ok = false;
  try { ok = Array.isArray(JSON.parse(raw)); } catch (e) { ok = false; }
  if (!ok) {
    try { localStorage.setItem(MAYC.KEYS.collection + '.bak', raw); } catch (e) { /* nothing more we can do */ }
  }
}

function saveCollection(list) {
  backupIfDamaged();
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
   ignoring spaces (山田 太郎 = 山田　太郎 = 山田太郎), upper/lower case and
   full-width / half-width forms (ＡＢＣ = ABC, ﾀﾅｶ = タナカ).
   When neither card has an email, the phone numbers must match too, so two
   different people with the same name at the same company are not merged. */
function norm(s) {
  s = s || '';
  if (s.normalize) s = s.normalize('NFKC');
  return s.replace(/\s+/g, '').toLowerCase();
}

function digits(s) {
  return MAYC.toHalfWidth(s || '').replace(/[^0-9]/g, '');
}

function sameCard(a, b) {
  if (norm(a.name) !== norm(b.name) || norm(a.company) !== norm(b.company)) return false;
  if (a.email || b.email) return norm(a.email) === norm(b.email);
  return digits(a.tel) === digits(b.tel) && digits(a.mobile) === digits(b.mobile);
}

/* Add a received card to a wallet. If it is already there, update it instead
   (and move it to the chosen wallet; it counts as just exchanged again).
   Returns { item, updated } where updated = true means it replaced an old copy,
   or null if it could not be saved. */
MAYC.addToCollection = function (card, walletId) {
  var list = MAYC.loadCollection();
  var now = new Date().toISOString();
  var wallet = MAYC.walletExists(walletId) ? walletId : MAYC.UNSORTED;
  var existing = list.find(function (item) { return sameCard(item.card, card); });
  if (existing) {
    existing.card = MAYC.cleanCard(card);
    existing.walletId = wallet;
    existing.updated = now;
    list.splice(list.indexOf(existing), 1);
    list.unshift(existing);                         /* newest first, like a new card */
    return saveCollection(list) ? { item: existing, updated: true } : null;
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
  return saveCollection(list) ? { item: item, updated: false } : null;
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

/* Deletes the wallet; its cards are kept and move to 未分類.
   Cards are moved first, so a failure never leaves cards pointing nowhere
   while the wallet still exists. Returns false if anything failed. */
MAYC.deleteWallet = function (id) {
  if (id === MAYC.UNSORTED) return false;
  var list = MAYC.loadCollection();
  list.forEach(function (item) { if (item.walletId === id) item.walletId = MAYC.UNSORTED; });
  if (!saveCollection(list)) return false;
  if (!writeJSON(MAYC.KEYS.wallets, storedWallets().filter(function (w) { return w.id !== id; }))) return false;
  if (readJSON(MAYC.KEYS.lastWallet, null) === id) MAYC.setLastWallet(MAYC.UNSORTED);
  return true;
};

/* the wallet a card is in (unknown / missing -> 未分類) */
MAYC.walletOf = function (item) {
  return item.walletId && MAYC.walletExists(item.walletId) ? item.walletId : MAYC.UNSORTED;
};

/* newest exchange (or re-exchange) first; missing / bad dates count as oldest */
function exchangedAt(item) {
  return Math.max(Date.parse(item.updated) || 0, Date.parse(item.received) || 0);
}

/* All cards grouped by wallet in one pass: { walletId: [items, newest first] } */
MAYC.cardsByWallet = function () {
  var groups = {};
  MAYC.loadWallets().forEach(function (w) { groups[w.id] = []; });
  MAYC.loadCollection().forEach(function (item) {
    (groups[item.walletId] || groups[MAYC.UNSORTED]).push(item);
  });
  Object.keys(groups).forEach(function (k) {
    groups[k].sort(function (a, b) { return exchangedAt(b) - exchangedAt(a); });
  });
  return groups;
};

/* cards in one wallet, newest exchange first */
MAYC.cardsInWallet = function (walletId) {
  return MAYC.cardsByWallet()[walletId] || [];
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
  return writeJSON(MAYC.KEYS.lastWallet, id);
};

})();
