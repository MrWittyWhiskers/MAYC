/* ==========================================================
   card.js - the business card data and how it is drawn
   Shared by every page.
   ========================================================== */

var MAYC = window.MAYC || {};
window.MAYC = MAYC;

(function () {

/* Every field of a card. "key" is the short name used inside the QR code
   (short keys keep the QR code small). "ascii" fields are converted from
   full-width characters (０９０－１２３４) to normal ones (090-1234).
   Retired keys - never reuse them, old QR codes may still contain them:
   z (postcode), a (address), x (FAX), w (website). */
MAYC.FIELDS = [
  { key: 'n', name: 'name',       label: '氏名',     max: 40 },
  { key: 'f', name: 'furigana',   label: 'ふりがな', max: 60 },
  { key: 'r', name: 'romaji',     label: 'ローマ字', max: 60 },
  { key: 'c', name: 'company',    label: '会社名',   max: 60 },
  { key: 'd', name: 'department', label: '部署',     max: 60 },
  { key: 't', name: 'title',      label: '役職',     max: 40 },
  { key: 'p', name: 'tel',        label: '電話',     max: 24,  ascii: true, dash: true },
  { key: 'm', name: 'mobile',     label: '携帯',     max: 24,  ascii: true, dash: true },
  { key: 'e', name: 'email',      label: 'メール',   max: 100, ascii: true }
];

MAYC.QR_VERSION = 1;

/* ０-９ Ａ-Ｚ ＠ etc. -> 0-9 A-Z @ ; full-width space -> space.
   With dashes = true (phone numbers only), long dashes and ー also become "-". */
MAYC.toHalfWidth = function (s, dashes) {
  s = s
    .replace(/[\uFF01-\uFF5E]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0xFEE0); })
    .replace(/\u3000/g, ' ');
  return dashes ? s.replace(/[ー－‐‑–—−]/g, '-') : s;
};

/* Invisible and text-direction characters: a scanned card could use them to make
   a name or number look different from what it really is. Line breaks -> space. */
var HIDDEN_CHARS = /[\u0000-\u0008\u000B-\u001F\u007F-\u009F\u00AD\u200B-\u200F\u2028-\u202E\u2060-\u2069\uFEFF]/g;

/* A plain email address: no spaces and none of ? & , ; : % < > " that could
   add hidden recipients or text to a mailto: link. */
MAYC.isValidEmail = function (s) {
  return /^[A-Za-z0-9.!#$'*+\/=^_`{|}~-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$/.test(s);
};

/* Cut to "max" characters without splitting an emoji or rare kanji in half */
function cut(s, max) {
  var chars = Array.from(s);
  return chars.length > max ? chars.slice(0, max).join('').trim() : s;
}

/* Make a clean card object: only known fields, trimmed, length-limited.
   An email that isn't a plain address is dropped. */
MAYC.cleanCard = function (data) {
  var card = {};
  MAYC.FIELDS.forEach(function (f) {
    var v = data && data[f.name];
    v = typeof v === 'string' ? v : '';
    v = v.replace(/[\t\n\r]+/g, ' ').replace(HIDDEN_CHARS, '');
    if (f.ascii) v = MAYC.toHalfWidth(v, f.dash);
    card[f.name] = cut(v.trim(), f.max);
  });
  if (card.email && !MAYC.isValidEmail(card.email)) card.email = '';
  return card;
};

/* nothing filled in at all */
MAYC.isCardEmpty = function (card) {
  return !card || (!card.name && !card.company);
};

/* has everything a QR code needs (other phones reject cards without both) */
MAYC.isCardComplete = function (card) {
  return !!(card && card.name && card.company);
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

/* Long text gets a smaller font so it stays on the card.
   Up to "fits" characters keep the normal size (in card units, 1 = 1% of the
   card width, see --u in style.css); longer text shrinks, never below "min". */
function fitText(node, text, fits, size, min) {
  var len = Array.from(text).length;
  if (len > fits) node.style.fontSize = 'calc(' + Math.max(min, size * fits / len).toFixed(2) + ' * var(--u))';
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
  var company = el('p', 'm-company', card.company);
  fitText(company, card.company, 14, 4, 2.8);
  org.appendChild(company);
  if (card.department) {
    var dept = el('p', 'm-dept', card.department);
    fitText(dept, card.department, 22, 2.7, 2.1);
    org.appendChild(dept);
  }
  body.appendChild(org);

  /* title, name (with furigana), romaji */
  var person = el('div', 'm-person');
  if (card.title) person.appendChild(el('p', 'm-title', card.title));
  var name = el('p', 'm-name');
  fitText(name, card.name, 6, 7.4, 3.6);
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

  /* contact block: TEL / 携帯 / Mail, one line each */
  var contact = el('div', 'm-contact');
  [['TEL', card.tel], ['携帯', card.mobile], ['Mail', card.email]].forEach(function (l) {
    if (!l[1]) return;
    var line = el('span');
    line.appendChild(el('b', null, l[0]));
    line.appendChild(document.createTextNode(l[1]));
    contact.appendChild(line);
  });
  if (contact.childNodes.length) body.appendChild(contact);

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
  }
  /* an open dialog sits above everything else, so the toast must go inside it */
  var host = document.querySelector('dialog[open]') || document.body;
  if (t.parentNode !== host) host.appendChild(t);
  t.textContent = message;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2200);
};
var toastTimer;

})();
