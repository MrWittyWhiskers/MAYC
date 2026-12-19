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

  /* 1000001 -> 100-0001 ; full-width digits -> half-width */
  function formatZip(value) {
    var v = value.replace(/[０-９]/g, function (c) {
      return String.fromCharCode(c.charCodeAt(0) - 0xFEE0);
    }).replace(/[^0-9]/g, '');
    if (v.length === 7) return v.slice(0, 3) + '-' + v.slice(3);
    return value;
  }

  form.elements.zip.addEventListener('blur', function () {
    this.value = formatZip(this.value);
    updatePreview();
  });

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
    form.elements.zip.value = formatZip(form.elements.zip.value);
    var card = readForm();

    var bad = [];
    if (setError('name', !card.name)) bad.push('name');
    if (setError('company', !card.company)) bad.push('company');
    var emailBad = card.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(card.email);
    if (setError('email', !!emailBad)) bad.push('email');

    if (bad.length) {
      form.elements[bad[0]].focus();
      MAYC.toast('入力内容をご確認ください');
      return;
    }

    if (MAYC.saveMyCard(card)) location.href = 'index.html';
  });

  /* キャンセル / back arrow: ask first if something was changed */
  var original = JSON.stringify(readForm());
  document.querySelectorAll('a[href="index.html"]').forEach(function (link) {
    link.addEventListener('click', function (e) {
      if (JSON.stringify(readForm()) !== original &&
          !confirm('変更が保存されていません。破棄してもよろしいですか？')) {
        e.preventDefault();
      }
    });
  });

  updatePreview();
})();
