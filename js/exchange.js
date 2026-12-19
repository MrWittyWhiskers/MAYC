/* exchange.js - show my card as a QR code, or scan a partner's QR code */
(function () {
  var tabShow = document.getElementById('tab-show');
  var tabScan = document.getElementById('tab-scan');
  var panelShow = document.getElementById('panel-show');
  var panelScan = document.getElementById('panel-scan');

  var video = document.getElementById('video');
  var camMsg = document.getElementById('cam-msg');
  var statusEl = document.getElementById('status');
  var work = document.getElementById('work');
  var workCtx = work.getContext('2d', { willReadFrequently: true });

  var stream = null;
  var starting = false;
  var scanning = false;
  var scannedCard = null;
  var lastBadAt = 0;

  /* ================= tabs ================= */

  function showTab(name) {
    var scan = name === 'scan';
    tabShow.setAttribute('aria-selected', String(!scan));
    tabScan.setAttribute('aria-selected', String(scan));
    panelShow.hidden = scan;
    panelScan.hidden = !scan;
    history.replaceState(null, '', '#' + name);
    if (scan) startScan(); else stopCamera();
  }

  tabShow.addEventListener('click', function () { showTab('show'); });
  tabScan.addEventListener('click', function () { showTab('scan'); });

  /* ================= my QR code ================= */

  function drawMyQR() {
    var card = MAYC.loadMyCard();
    if (MAYC.isCardEmpty(card)) {
      document.getElementById('show-empty').hidden = false;
      return;
    }
    document.getElementById('show-ready').hidden = false;
    document.getElementById('qr-name').textContent = card.company + '　' + card.name;

    /* QR code in UTF-8 so Japanese text survives. Error correction "L":
       a screen shows the code cleanly, and L keeps it smaller and easier to scan. */
    qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8'];
    var qr = qrcode(0, 'L');
    qr.addData(MAYC.encodeCard(card), 'Byte');
    qr.make();

    var count = qr.getModuleCount();
    var quiet = 4;                      /* white border around the code */
    var cell = Math.max(4, Math.floor(600 / (count + quiet * 2)));
    var size = (count + quiet * 2) * cell;
    var canvas = document.getElementById('qr');
    canvas.width = size;
    canvas.height = size;
    var ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = '#1a1416';
    for (var r = 0; r < count; r++) {
      for (var c = 0; c < count; c++) {
        if (qr.isDark(r, c)) ctx.fillRect((c + quiet) * cell, (r + quiet) * cell, cell, cell);
      }
    }
  }

  /* ================= reading QR codes ================= */

  /* jsQR gives the raw bytes; decode them as UTF-8 ourselves */
  function qrText(code) {
    try {
      return new TextDecoder('utf-8').decode(new Uint8Array(code.binaryData));
    } catch (e) {
      return code.data;
    }
  }

  /* look for a QR code in whatever is drawn on the work canvas */
  function findCard(width, height, tryInverted) {
    var img = workCtx.getImageData(0, 0, width, height);
    var code = jsQR(img.data, width, height, {
      inversionAttempts: tryInverted ? 'attemptBoth' : 'dontInvert'
    });
    if (!code) return { found: false };
    return { found: true, card: MAYC.decodeCard(qrText(code)) };
  }

  function setStatus(text, isError) {
    statusEl.textContent = text;
    statusEl.classList.toggle('error', !!isError);
  }

  /* ---------- camera ---------- */

  function startScan() {
    showResult(null);
    if (stream) {
      if (!scanning) { scanning = true; tick(); }
      return;
    }
    if (starting) return;

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      camMsg.textContent = 'このブラウザではカメラを使えません。「写真から読み取る」をご利用ください。';
      return;
    }
    camMsg.hidden = false;
    camMsg.textContent = 'カメラを起動しています…';
    starting = true;

    navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
      audio: false
    }).then(function (s) {
      starting = false;
      /* the user left the scan tab (or got a result) while the camera was starting */
      if (panelScan.hidden || scannedCard || document.hidden) {
        s.getTracks().forEach(function (t) { t.stop(); });
        return;
      }
      stream = s;
      video.srcObject = s;
      return video.play().then(function () {
        camMsg.hidden = true;
        scanning = true;
        tick();
      });
    }).catch(function (err) {
      starting = false;
      var denied = err && (err.name === 'NotAllowedError' || err.name === 'SecurityError');
      camMsg.hidden = false;
      camMsg.textContent = denied
        ? 'カメラの使用が許可されていません。ブラウザの設定でカメラを許可するか、「写真から読み取る」をご利用ください。'
        : 'カメラを起動できませんでした。「写真から読み取る」をご利用ください。';
    });
  }

  function stopCamera() {
    scanning = false;
    if (stream) {
      stream.getTracks().forEach(function (t) { t.stop(); });
      stream = null;
      video.srcObject = null;
    }
  }

  var lastScanAt = 0;

  function tick() {
    if (!scanning) return;
    var now = Date.now();
    /* about 8 checks per second is plenty, and saves battery */
    if (now - lastScanAt >= 120 && video.readyState >= 2 && video.videoWidth) {
      lastScanAt = now;
      /* scan a smaller copy of the frame: much faster on phones */
      var scale = Math.min(1, 640 / Math.max(video.videoWidth, video.videoHeight));
      var w = Math.round(video.videoWidth * scale);
      var h = Math.round(video.videoHeight * scale);
      if (work.width !== w || work.height !== h) { work.width = w; work.height = h; }
      workCtx.drawImage(video, 0, 0, w, h);
      var result = findCard(w, h, false);
      if (result.found) {
        if (result.card) {
          if (navigator.vibrate) navigator.vibrate(60);
          stopCamera();
          showResult(result.card);
          return;
        }
        lastBadAt = now;
        setStatus('MAYCの名刺QRコードではありません', true);
      } else if (lastBadAt && now - lastBadAt > 3000) {
        /* the wrong code is gone: back to the normal hint */
        lastBadAt = 0;
        setStatus('相手のQRコードを枠の中に写してください');
      }
    }
    requestAnimationFrame(tick);
  }

  /* ---------- from a photo ---------- */

  document.getElementById('file').addEventListener('change', function () {
    var file = this.files && this.files[0];
    this.value = '';
    if (!file) return;
    setStatus('画像を読み取っています…');
    var url = URL.createObjectURL(file);
    var img = new Image();
    img.onload = function () {
      URL.revokeObjectURL(url);
      var scale = Math.min(1, 1200 / Math.max(img.naturalWidth, img.naturalHeight));
      var w = Math.round(img.naturalWidth * scale);
      var h = Math.round(img.naturalHeight * scale);
      work.width = w;
      work.height = h;
      workCtx.drawImage(img, 0, 0, w, h);
      var result = findCard(w, h, true);
      if (result.card) {
        stopCamera();
        showResult(result.card);
      } else if (result.found) {
        setStatus('MAYCの名刺QRコードではありません', true);
      } else {
        setStatus('QRコードが見つかりませんでした', true);
      }
    };
    img.onerror = function () {
      URL.revokeObjectURL(url);
      setStatus('画像を開けませんでした', true);
    };
    img.src = url;
  });

  /* ---------- result ---------- */

  function showResult(card) {
    scannedCard = card;
    document.getElementById('scan-live').hidden = !!card;
    document.getElementById('scan-result').hidden = !card;
    if (!card) {
      setStatus('相手のQRコードを枠の中に写してください');
      return;
    }
    var known = MAYC.findInCollection(card);
    document.getElementById('result-lead').textContent = known
      ? 'この名刺はすでに名刺入れにあります。保存すると最新の内容に更新されます。'
      : '名刺を読み取りました';
    document.getElementById('save-btn').textContent = known ? '名刺を更新' : '名刺入れに保存';
    MAYC.renderCard(card, document.getElementById('result-card'));
    /* a card you already have stays in its wallet unless you pick another;
       a new card starts in the wallet you used last time */
    fillWalletSelect(known ? MAYC.walletOf(known) : MAYC.getLastWallet());
  }

  /* ---------- wallet picker ---------- */

  var walletSelect = document.getElementById('wallet-select');
  var NEW_WALLET = '__new__';

  function fillWalletSelect(selected) {
    walletSelect.textContent = '';
    MAYC.loadWallets().forEach(function (w) {
      var o = document.createElement('option');
      o.value = w.id;
      o.textContent = w.name;
      o.selected = w.id === selected;
      walletSelect.appendChild(o);
    });
    var add = document.createElement('option');
    add.value = NEW_WALLET;
    add.textContent = '＋ 新しいウォレットを作成…';
    walletSelect.appendChild(add);
    walletSelect.dataset.prev = walletSelect.value;
  }

  walletSelect.addEventListener('change', function () {
    if (walletSelect.value !== NEW_WALLET) {
      walletSelect.dataset.prev = walletSelect.value;
      return;
    }
    MAYC.newWalletDialog().then(function (w) {
      fillWalletSelect(w ? w.id : walletSelect.dataset.prev);   /* cancelled: back to the previous choice */
    });
  });

  document.getElementById('save-btn').addEventListener('click', function () {
    if (!scannedCard || walletSelect.value === NEW_WALLET) return;
    var walletId = walletSelect.value;
    var res = MAYC.addToCollection(scannedCard, walletId);
    MAYC.setLastWallet(walletId);
    location.href = 'wallet.html?id=' + encodeURIComponent(walletId) +
      '&new=' + encodeURIComponent(res.item.id);
  });

  document.getElementById('again-btn').addEventListener('click', startScan);

  /* release the camera when leaving the page */
  window.addEventListener('pagehide', stopCamera);
  /* back button can restore this page from memory with the camera off: restart it */
  window.addEventListener('pageshow', function (e) {
    if (e.persisted && !panelScan.hidden && !scannedCard) startScan();
  });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stopCamera();
    else if (!panelScan.hidden && !scannedCard) startScan();
  });

  /* ================= start ================= */

  drawMyQR();
  showTab(location.hash === '#scan' ? 'scan' : 'show');
})();
