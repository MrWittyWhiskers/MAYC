/* home.js - shows your own card and the menu */
(function () {
  function render() {
    var card = MAYC.loadMyCard();
    MAYC.renderCard(card, document.getElementById('my-card'));

    var empty = MAYC.isCardEmpty(card);
    document.getElementById('edit-label').textContent = empty ? '名刺を作成' : '名刺を編集';
    document.getElementById('lead').textContent = empty
      ? 'まずはあなたの名刺を作成しましょう'
      : 'あなたの名刺';

    var n = MAYC.loadCollection().length;
    document.getElementById('count').textContent = n ? '（' + n + '枚）' : '';
  }

  render();

  /* coming back with the browser's back button can show an old copy of
     this page; draw it again so the card and count are up to date */
  window.addEventListener('pageshow', function (e) {
    if (e.persisted) render();
  });
})();
