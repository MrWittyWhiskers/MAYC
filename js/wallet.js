/* ==========================================================
   wallet.js - one wallet: its cards as a stack
   Back of the stack = oldest card (top of the screen, only the top strip shows)
   Front of the stack = newest card (bottom, fully visible)
   Tap a strip      -> that card slides up and shows its upper half (peek)
   Swipe up / tap   -> the card lifts out at full size
   Tap lifted card  -> details (memo, wallet, delete)
   Swipe down       -> back into the stack
   ========================================================== */
(function () {
  var params = new URLSearchParams(location.search);
  var walletId = params.get('id') || MAYC.UNSORTED;
  if (!MAYC.walletExists(walletId)) { location.replace('collection.html'); return; }

  var stackEl = document.getElementById('stack');
  var searchEl = document.getElementById('search');
  var emptyEl = document.getElementById('empty');
  var noMatchEl = document.getElementById('no-match');
  var hintEl = document.getElementById('stack-hint');

  var liftLayer = document.getElementById('lift');
  var liftCard = document.getElementById('lift-card');
  var liftWrap = document.getElementById('lift-wrap');

  var shown = [];        /* items in stack order: index 0 = back (oldest) */
  var cardEls = [];
  var peekIndex = -1;
  var liftedIndex = -1;
  /* the "click" a browser fires after a tap must not also hit what the tap
     just opened (lift layer, details sheet) - clicks are ignored until then */
  var ignoreClicksUntil = 0;
  function guardClicks() { ignoreClicksUntil = Date.now() + 400; }
  function clickIgnored() { return Date.now() < ignoreClicksUntil; }

  /* ================= drawing ================= */

  function render() {
    unlift(true);
    var wallet = MAYC.getWallet(walletId);
    if (!wallet) { location.replace('collection.html'); return; }
    document.getElementById('wallet-name').textContent = wallet.name;
    document.title = 'MAYC - ' + wallet.name;
    document.getElementById('wallet-actions').hidden = !!wallet.fixed;

    var all = MAYC.cardsInWallet(walletId);           /* newest first */
    document.getElementById('count').textContent = '（' + all.length + '枚）';

    searchEl.hidden = all.length < 4;
    if (searchEl.hidden) searchEl.value = '';
    var q = searchEl.value.trim().toLowerCase();
    var items = all.filter(function (item) {
      if (!q) return true;
      var c = item.card;
      return [c.name, c.furigana, c.romaji, c.company, c.department, c.title, item.memo]
        .join(' ').toLowerCase().indexOf(q) !== -1;
    });

    shown = items.slice().reverse();                   /* oldest at the back */
    emptyEl.hidden = all.length > 0;
    noMatchEl.hidden = !(all.length && !items.length);
    noMatchEl.textContent = '「' + searchEl.value.trim() + '」に一致する名刺はありません';
    hintEl.hidden = shown.length < 2;

    peekIndex = -1;
    liftedIndex = -1;
    cardEls = [];
    stackEl.textContent = '';
    stackEl.style.setProperty('--n', String(shown.length));
    stackEl.hidden = !shown.length;

    shown.forEach(function (item, i) {
      var el = document.createElement('div');
      el.className = 'stack-card' + (i === shown.length - 1 ? ' is-front' : '');
      el.style.setProperty('--i', String(i));
      el.tabIndex = 0;
      el.setAttribute('role', 'button');
      el.setAttribute('aria-label', item.card.company + ' ' + item.card.name);
      var wrap = document.createElement('div');
      wrap.className = 'card-wrap';
      MAYC.renderCard(item.card, wrap);
      el.appendChild(wrap);

      bindGestures(el, {
        canDrag: function () { return peekIndex === i; },
        onDrag: function (dy) { el.style.setProperty('--drag', Math.min(dy, 80) + 'px'); },
        onTap: function () { tapCard(i); },
        onUp: function () { if (peekIndex === i) lift(i); },
        onDown: function () { if (peekIndex === i) setPeek(-1); }
      });
      el.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tapCard(i); }
        if (e.key === 'Escape') setPeek(-1);
      });

      stackEl.appendChild(el);
      cardEls.push(el);
    });
  }

  /* ================= peek (upper half) ================= */

  function tapCard(i) {
    var isFront = i === shown.length - 1;
    if (isFront || peekIndex === i) lift(i);           /* already visible enough: lift it */
    else setPeek(i);
  }

  function setPeek(i) {
    if (peekIndex >= 0 && cardEls[peekIndex]) {
      cardEls[peekIndex].classList.remove('peek');
      cardEls[peekIndex].style.removeProperty('--drag');
    }
    peekIndex = i;
    if (i < 0) return;
    var el = cardEls[i];
    el.classList.add('peek');
    /* make sure the revealed half is on screen (after the slide, ~0.3s) */
    setTimeout(function () {
      if (peekIndex === i && el.isConnected) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }, 360);
  }

  /* ================= lift (full card) ================= */

  /* where the lifted card rests, ignoring any drag or animation on it */
  function restingRect() {
    var t = liftCard.style.transform, tr = liftCard.style.transition;
    liftCard.style.transition = 'none';
    liftCard.style.transform = 'none';
    var r = liftCard.getBoundingClientRect();
    liftCard.style.transform = t;
    void liftCard.offsetWidth;
    liftCard.style.transition = tr;
    return r;
  }

  /* transform that makes the lifted card sit exactly over rect "r" */
  function transformTo(r) {
    var to = restingRect();
    return 'translate(' + (r.left - to.left) + 'px,' + (r.top - to.top) + 'px) scale(' + (r.width / to.width) + ')';
  }

  function lift(i) {
    var src = cardEls[i];
    if (!src || liftedIndex >= 0) return;
    clearTimeout(finishTimer);
    finishPending();
    guardClicks();
    liftedIndex = i;
    MAYC.renderCard(shown[i].card, liftWrap);
    liftLayer.hidden = false;

    var from = src.getBoundingClientRect();
    liftCard.style.transition = 'none';
    liftCard.style.transform = transformTo(from);
    src.classList.add('is-lifted');
    void liftCard.offsetWidth;                         /* apply the start position */
    liftCard.style.transition = '';
    liftCard.style.transform = '';
    liftLayer.classList.add('open');
    liftCard.focus({ preventScroll: true });
  }

  /* put the lifted card back into the stack (animated unless "instant") */
  var finishTimer, finishPending = function () {};
  function unlift(instant) {
    if (liftedIndex < 0) {
      if (instant) { clearTimeout(finishTimer); finishPending(); }
      return;
    }
    var src = cardEls[liftedIndex];
    liftedIndex = -1;
    setPeek(-1);

    function finish() {
      finishPending = function () {};
      liftLayer.hidden = true;
      liftLayer.classList.remove('open');
      liftCard.style.transition = '';
      liftCard.style.transform = '';
      src.classList.remove('is-lifted');
      /* keyboard users continue from the card they opened */
      if (document.activeElement === liftCard || document.activeElement === document.body) {
        if (src.isConnected) src.focus({ preventScroll: true });
      }
    }
    if (instant) { finish(); return; }

    /* measure where the card rests in the stack, without its slide animation */
    src.style.transition = 'none';
    var target = src.getBoundingClientRect();
    void src.offsetWidth;
    src.style.transition = '';

    liftLayer.classList.remove('open');
    var to = transformTo(target);
    liftCard.style.transition = '';
    liftCard.style.transform = to;
    finishPending = finish;
    finishTimer = setTimeout(finish, 320);
  }

  bindGestures(liftCard, {
    canDrag: function () { return true; },
    onDrag: function (dy) {
      liftCard.style.transition = dy ? 'none' : '';
      /* follows the finger downwards, resists upwards */
      liftCard.style.transform = dy ? 'translateY(' + (dy > 0 ? dy : dy / 4) + 'px)' : '';
    },
    onTap: function () { guardClicks(); openDetail(shown[liftedIndex]); },
    onDown: function () { unlift(false); },
    onUp: function () { liftCard.style.transition = ''; liftCard.style.transform = ''; }
  });

  liftCard.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openDetail(shown[liftedIndex]); }
  });

  liftLayer.addEventListener('click', function (e) {
    if (clickIgnored()) return;
    if (e.target === liftLayer || e.target.classList.contains('lift-hint')) unlift(false);
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && liftedIndex >= 0 && !detail.open) unlift(false);
  });

  /* ================= swipe / tap detection ================= */

  function bindGestures(el, h) {
    var id = null, startX = 0, startY = 0, dragging = false;

    el.addEventListener('pointerdown', function (e) {
      if (e.button > 0 || id !== null) return;        /* one finger at a time */
      id = e.pointerId;
      startX = e.clientX;
      startY = e.clientY;
      dragging = h.canDrag();
      if (dragging) {
        el.setPointerCapture(id);
        el.classList.add('dragging');
      }
    });

    el.addEventListener('pointermove', function (e) {
      if (e.pointerId !== id || !dragging) return;
      h.onDrag(e.clientY - startY);
    });

    function end(e, cancelled) {
      if (e.pointerId !== id) return;
      id = null;
      var dx = e.clientX - startX, dy = e.clientY - startY;
      var wasDragging = dragging;
      dragging = false;
      if (wasDragging) el.classList.remove('dragging');
      var action = null;
      if (!cancelled) {                               /* cancelled = the page scrolled instead */
        if (Math.abs(dx) < 10 && Math.abs(dy) < 10) action = h.onTap;
        else if (dy < -40 && Math.abs(dy) > Math.abs(dx)) action = h.onUp;
        else if (dy > 40 && Math.abs(dy) > Math.abs(dx)) action = h.onDown;
      }
      /* a swipe animates on from where the finger let go; anything else springs back */
      if (wasDragging && !(action && action !== h.onTap)) h.onDrag(0);
      if (action) action();
    }

    el.addEventListener('pointerup', function (e) { end(e, false); });
    el.addEventListener('pointercancel', function (e) { end(e, true); });
  }

  /* ================= details sheet ================= */

  var detail = document.getElementById('detail');
  var detailCard = document.getElementById('detail-card');
  var detailInfo = document.getElementById('detail-info');
  var detailMemo = document.getElementById('detail-memo');
  var detailWallet = document.getElementById('detail-wallet');
  var currentId = null;
  var changed = false;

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
      dd.appendChild(a);
    } else {
      dd.textContent = value;
    }
    row.appendChild(dt);
    row.appendChild(dd);
    detailInfo.appendChild(row);
  }

  function telHref(v) { return 'tel:' + MAYC.toHalfWidth(v).replace(/[^0-9+]/g, ''); }

  function fillWalletSelect(selected) {
    detailWallet.textContent = '';
    MAYC.loadWallets().forEach(function (w) {
      var o = document.createElement('option');
      o.value = w.id;
      o.textContent = w.name;
      o.selected = w.id === selected;
      detailWallet.appendChild(o);
    });
  }

  function openDetail(item) {
    if (!item) return;
    unlift(true);
    currentId = item.id;
    changed = false;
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
    infoRow('メール', c.email, c.email && 'mailto:' + c.email);
    infoRow('交換日', MAYC.formatDate(item.received));
    if (item.updated && MAYC.formatDate(item.updated) !== MAYC.formatDate(item.received)) {
      infoRow('更新日', MAYC.formatDate(item.updated));
    }
    fillWalletSelect(MAYC.walletOf(item));
    detailMemo.value = item.memo || '';

    detail.showModal();
    MAYC.lockScroll(true);
    detail.scrollTop = 0;
  }

  function saveMemo() {
    if (!currentId) return false;
    var item = MAYC.loadCollection().find(function (i) { return i.id === currentId; });
    var memo = detailMemo.value.trim();
    if (!item || (item.memo || '') === memo) return false;
    return MAYC.updateMemo(currentId, memo);
  }

  detailWallet.addEventListener('change', function () {
    if (!currentId) return;
    var w = MAYC.getWallet(detailWallet.value);
    if (w && MAYC.moveCard(currentId, w.id)) {
      changed = true;
      MAYC.toast('「' + w.name + '」に移動しました');
    } else {
      MAYC.toast('移動できませんでした');
      fillWalletSelect(walletId);
    }
  });

  /* however the sheet closes, the memo is saved and the stack redrawn if needed */
  detail.addEventListener('close', function () {
    MAYC.lockScroll(false);
    if (saveMemo()) { MAYC.toast('メモを保存しました'); changed = true; }
    currentId = null;
    if (changed) render();
  });

  document.getElementById('detail-close').addEventListener('click', function () { detail.close(); });
  detail.addEventListener('click', function (e) {
    if (e.target === detail && !clickIgnored()) detail.close();
  });

  document.getElementById('detail-save').addEventListener('click', function () {
    var item = MAYC.loadCollection().find(function (i) { return i.id === currentId; });
    if (!item) { MAYC.toast('この名刺は見つかりませんでした'); return; }
    if ((item.memo || '') === detailMemo.value.trim()) { MAYC.toast('メモを保存しました'); return; }
    if (saveMemo()) { changed = true; MAYC.toast('メモを保存しました'); }
  });

  document.getElementById('detail-delete').addEventListener('click', function () {
    if (!currentId) return;
    if (!confirm('この名刺を削除しますか？\nこの操作は取り消せません。')) return;
    if (!MAYC.removeFromCollection(currentId)) return;
    currentId = null;
    changed = true;
    detail.close();
    MAYC.toast('名刺を削除しました');
  });

  /* ================= wallet actions ================= */

  document.getElementById('rename-btn').addEventListener('click', function () {
    var w = MAYC.getWallet(walletId);
    if (!w) { location.replace('collection.html'); return; }
    MAYC.askText({ title: 'ウォレット名を変更', value: w.name, okLabel: '変更' }).then(function (name) {
      if (name && MAYC.renameWallet(walletId, name)) { render(); MAYC.toast('名前を変更しました'); }
    });
  });

  document.getElementById('delete-btn').addEventListener('click', function () {
    var w = MAYC.getWallet(walletId);
    if (!w) { location.replace('collection.html'); return; }
    var n = MAYC.cardsInWallet(walletId).length;
    var msg = '「' + w.name + '」を削除しますか？' +
      (n ? '\n中の名刺（' + n + '枚）は「未分類」に移動します。' : '');
    if (!confirm(msg)) return;
    if (MAYC.deleteWallet(walletId)) location.replace('collection.html');
    else render();
  });

  searchEl.addEventListener('input', render);

  /* ================= start ================= */

  render();

  /* exchange.html sends us here with &new=<card id> right after saving */
  var newId = params.get('new');
  if (newId) {
    history.replaceState(null, '', 'wallet.html?id=' + encodeURIComponent(walletId));
    var idx = shown.findIndex(function (item) { return item.id === newId; });
    if (idx >= 0) {
      var el = cardEls[idx];
      if (idx === shown.length - 1) {
        el.classList.add('is-new');
        setTimeout(function () { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, 100);
      } else {
        setPeek(idx);
      }
    }
  }

  window.addEventListener('pageshow', function (e) {
    if (e.persisted) render();
  });
})();
