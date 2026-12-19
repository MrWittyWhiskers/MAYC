/* ==========================================================
   card.js - the business card data and how it is drawn
   Shared by every page.
   ========================================================== */

var MAYC = window.MAYC || {};
window.MAYC = MAYC;

/* Every field of a card. "key" is the short name used inside the QR code
   (short keys keep the QR code small). */
MAYC.FIELDS = [
  { key: 'n', name: 'name',       label: '氏名',         max: 40 },
  { key: 'f', name: 'furigana',   label: 'ふりがな',     max: 60 },
  { key: 'r', name: 'romaji',     label: 'ローマ字',     max: 60 },
  { key: 'c', name: 'company',    label: '会社名',       max: 60 },
  { key: 'd', name: 'department', label: '部署',         max: 60 },
  { key: 't', name: 'title',      label: '役職',         max: 40 },
  { key: 'z', name: 'zip',        label: '郵便番号',     max: 10 },
  { key: 'a', name: 'address',    label: '住所',         max: 120 },
  { key: 'p', name: 'tel',        label: '電話',         max: 24 },
  { key: 'm', name: 'mobile',     label: '携帯',         max: 24 },
  { key: 'x', name: 'fax',        label: 'FAX',          max: 24 },
  { key: 'e', name: 'email',      label: 'メール',       max: 100 },
  { key: 'w', name: 'web',        label: 'ウェブサイト', max: 120 }
];

MAYC.QR_VERSION = 1;

/* Make a clean card object: only known fields, trimmed, length-limited. */
MAYC.cleanCard = function (data) {
  var card = {};
  MAYC.FIELDS.forEach(function (f) {
    var v = data && data[f.name];
    card[f.name] = (typeof v === 'string' ? v : '').trim().slice(0, f.max);
  });
  return card;
};

MAYC.isCardEmpty = function (card) {
  return !card || (!card.name && !card.company);
};

/* ---------- QR payload: card data <-> short JSON text ---------- */

MAYC.encodeCard = function (card) {
  var out = { v: MAYC.QR_VERSION };
  MAYC.FIELDS.forEach(function (f) {
    if (card[f.name]) out[f.key] = card[f.name];
  });
  return JSON.stringify(out);
};

/* Returns a clean card, or null if the text is not a MAYC card. */
MAYC.decodeCard = function (text) {
  var obj;
  try { obj = JSON.parse(text); } catch (e) { return null; }
  if (!obj || typeof obj !== 'object' || obj.v !== MAYC.QR_VERSION) return null;
  var data = {};
  MAYC.FIELDS.forEach(function (f) { data[f.name] = obj[f.key]; });
  var card = MAYC.cleanCard(data);
  if (!card.name || !card.company) return null;
  return card;
};

/* ---------- drawing the card ---------- */

/* Small helper: create an element with a class and text.
   Text is always set with textContent, so scanned data can never inject HTML. */
function el(tag, className, text) {
  var node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

/* Draw a card into "target" (a .card-wrap element). */
MAYC.renderCard = function (card, target) {
  target.textContent = '';
  var meishi = el('div', 'meishi');
  var body = el('div', 'm-body');
  meishi.appendChild(body);
  target.appendChild(meishi);

  if (MAYC.isCardEmpty(card)) {
    meishi.classList.add('is-empty');
    meishi.setAttribute('aria-label', 'まだ名刺がありません');
    body.appendChild(el('p', 'm-placeholder', '名刺を作成しましょう'));
    body.appendChild(el('div', 'm-line w60'));
    body.appendChild(el('div', 'm-line w40'));
    body.appendChild(el('div', 'm-line w30'));
    return meishi;
  }

  /* company + department */
  var org = el('div', 'm-org');
  org.appendChild(el('p', 'm-company', card.company));
  if (card.department) org.appendChild(el('p', 'm-dept', card.department));
  body.appendChild(org);

  /* title, name (with furigana), romaji */
  var person = el('div', 'm-person');
  if (card.title) person.appendChild(el('p', 'm-title', card.title));
  var name = el('p', 'm-name');
  if (card.furigana) {
    var ruby = document.createElement('ruby');
    ruby.appendChild(document.createTextNode(card.name));
    ruby.appendChild(el('rp', null, '('));
    ruby.appendChild(el('rt', null, card.furigana));
    ruby.appendChild(el('rp', null, ')'));
    name.appendChild(ruby);
  } else {
    name.textContent = card.name;
  }
  person.appendChild(name);
  if (card.romaji) person.appendChild(el('p', 'm-romaji', card.romaji));
  body.appendChild(person);

  /* contact block: left = address + web, right = phone numbers + mail */
  function contactLine(label, value) {
    var line = el('span');
    line.appendChild(el('b', null, label));
    line.appendChild(document.createTextNode(value));
    return line;
  }

  var left = el('div', 'addr');
  if (card.zip || card.address) {
    left.appendChild(el('span', 'addr-text', (card.zip ? '〒' + card.zip + ' ' : '') + card.address));
  }
  if (card.web) left.appendChild(contactLine('Web', card.web));

  var right = el('div', 'nums');
  [['TEL', card.tel], ['携帯', card.mobile], ['FAX', card.fax], ['Mail', card.email]]
    .forEach(function (l) { if (l[1]) right.appendChild(contactLine(l[0], l[1])); });

  var columns = [left, right].filter(function (c) { return c.childNodes.length; });
  if (columns.length) {
    var contact = el('div', 'm-contact');
    columns.forEach(function (c) { contact.appendChild(c); });
    if (columns.length === 1) contact.classList.add('single');
    body.appendChild(contact);
  }

  meishi.setAttribute('aria-label', card.company + ' ' + card.name + ' の名刺');
  return meishi;
};

/* ---------- small shared helpers ---------- */

MAYC.formatDate = function (iso) {
  var d = new Date(iso);
  if (isNaN(d)) return '';
  return d.getFullYear() + '年' + (d.getMonth() + 1) + '月' + d.getDate() + '日';
};

MAYC.toast = function (message) {
  var t = document.querySelector('.toast');
  if (!t) {
    t = el('div', 'toast');
    t.setAttribute('role', 'status');
    document.body.appendChild(t);
  }
  t.textContent = message;
  t.classList.add('show');
  clearTimeout(MAYC._toastTimer);
  MAYC._toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2200);
};
