/* edit.js - the form for creating / editing your own card */
(function () {
  var form = document.getElementById('card-form');
  var preview = document.getElementById('preview');

  /* fill the form with the saved card */
  var saved = MAYC.loadMyCard() || {};
  MAYC.FIELDS.forEach(function (f) {
    if (form.elements[f.name]) form.elements[f.name].value = saved[f.name] || '';
  });

  function readForm() {
    var data = {};
    MAYC.FIELDS.forEach(function (f) {
      data[f.name] = form.elements[f.name] ? form.elements[f.name].value : '';
    });
    return MAYC.cleanCard(data);
  }

  function updatePreview() {
    MAYC.renderCard(readForm(), preview);
  }

  form.addEventListener('input', function (e) {
    var field = e.target.closest('.field');
    if (field) field.classList.remove('has-error');
    updatePreview();
  });

  function setError(name, on) {
    var field = form.querySelector('[data-field="' + name + '"]');
    if (field) field.classList.toggle('has-error', on);
    return on;
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var card = readForm();

    var bad = [];
    if (setError('name', !card.name)) bad.push('name');
    if (setError('company', !card.company)) bad.push('company');
    /* check what was typed: a bad address is dropped by cleanCard, never saved */
    var typedEmail = MAYC.toHalfWidth(form.elements.email.value).trim();
    var emailBad = typedEmail && !MAYC.isValidEmail(typedEmail);
    if (setError('email', !!emailBad)) bad.push('email');

    if (bad.length) {
      form.elements[bad[0]].focus();
      MAYC.toast('入力内容をご確認ください');
      return;
    }

    if (MAYC.saveMyCard(card)) {
      leaving = true;
      location.href = 'index.html';
    }
  });

  /* キャンセル / back arrow: ask first if something was changed */
  var original = JSON.stringify(readForm());
  var leaving = false;
  function isDirty() { return !leaving && JSON.stringify(readForm()) !== original; }

  document.querySelectorAll('a[href="index.html"]').forEach(function (link) {
    link.addEventListener('click', function (e) {
      if (!isDirty()) return;
      if (confirm('変更が保存されていません。破棄してもよろしいですか？')) leaving = true;
      else e.preventDefault();
    });
  });

  /* closing the tab, the browser's back button, reloading */
  window.addEventListener('beforeunload', function (e) {
    if (isDirty()) { e.preventDefault(); e.returnValue = ''; }
  });

  updatePreview();
})();
