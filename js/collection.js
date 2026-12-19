/* collection.js - 名刺入れ: your wallets */
(function () {
  var grid = document.getElementById('wallets');
  var countEl = document.getElementById('count');

  function render() {
    var groups = MAYC.cardsByWallet();              /* one read for every wallet */
    var total = Object.keys(groups).reduce(function (sum, k) { return sum + groups[k].length; }, 0);
    countEl.textContent = total ? '（' + total + '枚）' : '';
    grid.textContent = '';

    MAYC.loadWallets().forEach(function (w) {
      var n = (groups[w.id] || []).length;
      var li = document.createElement('li');
      var a = document.createElement('a');
      a.className = 'wallet-tile' + (w.fixed ? ' is-unsorted' : '');
      a.href = 'wallet.html?id=' + encodeURIComponent(w.id);
      var name = document.createElement('span');
      name.className = 'wallet-name';
      name.textContent = w.name;
      var count = document.createElement('span');
      count.className = 'wallet-count';
      count.textContent = n + '枚';
      a.appendChild(name);
      a.appendChild(count);
      li.appendChild(a);
      grid.appendChild(li);
    });

    /* ＋ 新しいウォレット */
    var li = document.createElement('li');
    var add = document.createElement('button');
    add.type = 'button';
    add.className = 'wallet-tile is-new';
    var plus = document.createElement('span');
    plus.className = 'wallet-plus';
    plus.setAttribute('aria-hidden', 'true');
    plus.textContent = '＋';
    var label = document.createElement('span');
    label.className = 'wallet-name';
    label.textContent = '新しいウォレット';
    add.appendChild(plus);
    add.appendChild(label);
    add.addEventListener('click', function () {
      MAYC.newWalletDialog().then(function (w) { if (w) render(); });
    });
    li.appendChild(add);
    grid.appendChild(li);
  }

  render();

  /* back button can show an old copy of this page: redraw it */
  window.addEventListener('pageshow', function (e) {
    if (e.persisted) render();
  });
})();
