/* ==========================================================
   ui.js - small shared pop-ups
   MAYC.askText({ title, value, placeholder, okLabel }) -> Promise<string|null>
   MAYC.newWalletDialog() -> Promise<wallet|null>
   ========================================================== */

var MAYC = window.MAYC || {};
window.MAYC = MAYC;

(function () {

var dialog, form, titleEl, input, okBtn, resolveCurrent;

/* while any dialog is open, the page behind it must not scroll */
MAYC.lockScroll = function (on) {
  document.documentElement.classList.toggle('no-scroll', !!on);
};

function build() {
  dialog = document.createElement('dialog');
  dialog.className = 'ask';
  /* fixed markup only - no user text goes through innerHTML */
  dialog.innerHTML =
    '<form class="ask-form">' +
      '<p class="ask-title"></p>' +
      '<input class="ask-input" autocomplete="off" enterkeyhint="done">' +
      '<div class="btn-row">' +
        '<button class="btn ghost ask-cancel" type="button">キャンセル</button>' +
        '<button class="btn primary ask-ok" type="submit">OK</button>' +
      '</div>' +
    '</form>';
  document.body.appendChild(dialog);
  form = dialog.querySelector('form');
  titleEl = dialog.querySelector('.ask-title');
  input = dialog.querySelector('.ask-input');
  okBtn = dialog.querySelector('.ask-ok');
  input.maxLength = MAYC.WALLET_NAME_MAX || 30;

  /* OK button or the keyboard's Return/Done key */
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    finish(input.value.trim() || null);
  });
  dialog.querySelector('.ask-cancel').addEventListener('click', function () { finish(null); });
  /* Esc / Android back */
  dialog.addEventListener('cancel', function (e) { e.preventDefault(); finish(null); });
  /* tap on the dark backdrop (the dialog has no padding, so only the backdrop hits it) */
  dialog.addEventListener('click', function (e) { if (e.target === dialog) finish(null); });
}

function finish(value) {
  if (dialog.open) dialog.close();
  MAYC.lockScroll(false);
  var r = resolveCurrent;
  resolveCurrent = null;
  if (r) r(value);
}

MAYC.askText = function (opts) {
  /* very old browsers without <dialog>: fall back to the built-in prompt */
  if (typeof HTMLDialogElement === 'undefined') {
    var v = window.prompt(opts.title, opts.value || '');
    return Promise.resolve(v && v.trim() ? v.trim() : null);
  }
  if (!dialog) build();
  if (resolveCurrent) finish(null);              /* never two at once */
  titleEl.textContent = opts.title;
  input.value = opts.value || '';
  input.placeholder = opts.placeholder || '';
  okBtn.textContent = opts.okLabel || 'OK';
  dialog.showModal();
  MAYC.lockScroll(true);
  input.focus();
  input.select();
  return new Promise(function (resolve) { resolveCurrent = resolve; });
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
