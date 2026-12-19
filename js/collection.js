/* collection.js - 名刺入れ: the cards you have received */
(function () {
  var listEl = document.getElementById('list');
  var emptyEl = document.getElementById('empty');
  var countEl = document.getElementById('count');
  var searchEl = document.getElementById('search');

  var dialog = document.getElementById('detail');
  var detailCard = document.getElementById('detail-card');
  var detailInfo = document.getElementById('detail-info');
  var detailMemo = document.getElementById('detail-memo');
  var currentId = null;

  function matches(item, q) {
    if (!q) return true;
    var c = item.card;
    var text = [c.name, c.furigana, c.romaji, c.company, c.department, item.memo].join(' ').toLowerCase();
    return text.indexOf(q.toLowerCase()) !== -1;
  }

  function renderList() {
    var all = MAYC.loadCollection();

    /* the search box only appears from 4 cards; when it hides, clear its filter too */
    searchEl.hidden = all.length < 4;
    if (searchEl.hidden) searchEl.value = '';

    var q = searchEl.value.trim();
    var items = all.filter(function (i) { return matches(i, q); });

    countEl.textContent = all.length ? '（' + all.length + '枚）' : '';
    emptyEl.hidden = all.length > 0;
    listEl.textContent = '';

    items.forEach(function (item) {
      var li = document.createElement('li');
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'card-item';

      var wrap = document.createElement('div');
      wrap.className = 'card-wrap';
      MAYC.renderCard(item.card, wrap);
      btn.appendChild(wrap);

      var meta = document.createElement('div');
      meta.className = 'meta';
      var date = document.createElement('span');
      date.textContent = '交換日 ' + MAYC.formatDate(item.received);
      var memo = document.createElement('span');
      memo.textContent = item.memo ? '📝 メモあり' : '';
      meta.appendChild(date);
      meta.appendChild(memo);
      btn.appendChild(meta);

      btn.addEventListener('click', function () { openDetail(item.id); });
      li.appendChild(btn);
      listEl.appendChild(li);
    });

    if (all.length && !items.length) {
      var none = document.createElement('li');
      none.className = 'empty';
      none.textContent = '「' + q + '」に一致する名刺はありません';
      listEl.appendChild(none);
    }
  }

  /* one row of the detail list; href makes the value a tappable link */
  function infoRow(label, value, href) {
    if (!value) return;
    var row = document.createElement('div');
    var dt = document.createElement('dt');
    dt.textContent = label;
    var dd = document.createElement('dd');
    if (href) {
      var a = document.createElement('a');
      a.href = href;
      a.textContent = value;
      if (href.indexOf('http') === 0) { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
      dd.appendChild(a);
    } else {
      dd.textContent = value;
    }
    row.appendChild(dt);
    row.appendChild(dd);
    detailInfo.appendChild(row);
  }

  function telHref(v) { return 'tel:' + MAYC.toHalfWidth(v).replace(/[^0-9+]/g, ''); }

  function webHref(v) {
    if (/^https?:\/\//i.test(v)) return v;
    if (/^[\w.-]+\.[a-z]{2,}(\/.*)?$/i.test(v)) return 'https://' + v;
    return null; /* not a normal web address: show as plain text */
  }

  function openDetail(id) {
    var item = MAYC.loadCollection().find(function (i) { return i.id === id; });
    if (!item) return;
    currentId = id;
    var c = item.card;

    MAYC.renderCard(c, detailCard);
    detailInfo.textContent = '';
    infoRow('氏名', c.furigana ? c.name + '（' + c.furigana + '）' : c.name);
    infoRow('ローマ字', c.romaji);
    infoRow('会社名', c.company);
    infoRow('部署', c.department);
    infoRow('役職', c.title);
    infoRow('電話', c.tel, c.tel && telHref(c.tel));
    infoRow('携帯', c.mobile, c.mobile && telHref(c.mobile));
    infoRow('FAX', c.fax);
    infoRow('メール', c.email, c.email && 'mailto:' + c.email);
    infoRow('ウェブ', c.web, c.web && webHref(c.web));
    infoRow('住所', (c.zip ? '〒' + c.zip + ' ' : '') + c.address);
    infoRow('交換日', MAYC.formatDate(item.received));
    detailMemo.value = item.memo || '';

    dialog.showModal();
    dialog.scrollTop = 0;
  }

  /* save the memo if it changed; returns true when something was saved */
  function saveMemo() {
    if (!currentId) return false;
    var item = MAYC.loadCollection().find(function (i) { return i.id === currentId; });
    var memo = detailMemo.value.trim();
    if (!item || (item.memo || '') === memo) return false;
    return MAYC.updateMemo(currentId, memo);
  }

  function closeDetail() {
    dialog.close();
  }

  /* runs however the sheet closes (閉じる, backdrop, Esc / back gesture):
     the memo is saved automatically, so it can't be lost */
  dialog.addEventListener('close', function () {
    if (saveMemo()) {
      MAYC.toast('メモを保存しました');
      renderList();
    }
    currentId = null;
  });

  document.getElementById('detail-close').addEventListener('click', closeDetail);

  /* tap on the dark backdrop closes the sheet */
  dialog.addEventListener('click', function (e) {
    if (e.target === dialog) closeDetail();
  });

  document.getElementById('detail-save').addEventListener('click', function () {
    if (saveMemo()) renderList();
    MAYC.toast('メモを保存しました');
  });

  document.getElementById('detail-delete').addEventListener('click', function () {
    if (!currentId) return;
    if (!confirm('この名刺を削除しますか？\nこの操作は取り消せません。')) return;
    MAYC.removeFromCollection(currentId);
    currentId = null;            /* nothing left to save on close */
    closeDetail();
    renderList();
    MAYC.toast('名刺を削除しました');
  });

  searchEl.addEventListener('input', renderList);

  renderList();

  /* back button can show an old copy of this page: redraw it */
  window.addEventListener('pageshow', function (e) {
    if (e.persisted) renderList();
  });

  /* exchange.html sends us here with ?new=<id> right after saving a card */
  var newId = new URLSearchParams(location.search).get('new');
  if (newId) {
    history.replaceState(null, '', 'collection.html');
    openDetail(newId);
  }
})();
