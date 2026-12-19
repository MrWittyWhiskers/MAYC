/* ==========================================================
   ui.js - small shared pop-ups
   MAYC.askText({ title, value, placeholder, okLabel }) -> Promise<string|null>
   MAYC.newWalletDialog() -> Promise<wallet|null>
   ========================================================== */

var MAYC = window.MAYC || {};
window.MAYC = MAYC;

(function () {

var dialog, titleEl, input;

function build() {
  dialog = document.createElement('dialog');
  dialog.className = 'ask';
  dialog.innerHTML =
    '<form method="dialog">' +
      '<p class="ask-title"></p>' +
      '<input class="ask-input" autocomplete="off">' +
      '<div class="btn-row">' +
        '<button class="btn ghost" value="cancel" type="submit" formnovalidate>キャンセル</button>' +
        '<button class="btn primary ask-ok" value="ok" type="submit">OK</button>' +
      '</div>' +
    '</form>';
  document.body.appendChild(dialog);
  titleEl = dialog.querySelector('.ask-title');
  input = dialog.querySelector('.ask-input');
  input.maxLength = MAYC.WALLET_NAME_MAX || 30;
  /* tap on the backdrop = cancel */
  dialog.addEventListener('click', function (e) { if (e.target === dialog) dialog.close('cancel'); });
}

MAYC.askText = function (opts) {
  if (!dialog) build();
  titleEl.textContent = opts.title;
  input.value = opts.value || '';
  input.placeholder = opts.placeholder || '';
  dialog.querySelector('.ask-ok').textContent = opts.okLabel || 'OK';
  dialog.returnValue = '';
  dialog.showModal();
  input.focus();
  input.select();
  return new Promise(function (resolve) {
    dialog.addEventListener('close', function done() {
      dialog.removeEventListener('close', done);
      var v = input.value.trim();
      resolve(dialog.returnValue === 'ok' && v ? v : null);
    });
  });
};

MAYC.newWalletDialog = function () {
  return MAYC.askText({
    title: '新しいウォレット',
    placeholder: '例：株式会社サンプル',
    okLabel: '作成'
  }).then(function (name) {
    if (!name) return null;
    var wallet = MAYC.createWallet(name);
    if (wallet) MAYC.toast('「' + wallet.name + '」を作成しました');
    return wallet;
  });
};

})();
