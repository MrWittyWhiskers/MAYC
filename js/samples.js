/* ==========================================================
   samples.js - 20 fictional cards for testing (samples.html)
   All people and companies are made up. Emails use example.* domains,
   which are reserved for examples and never belong to anyone.
   "note" says what each card tests; it is not part of the card.
   ========================================================== */
(function () {

var SAMPLES = [
  { note: '標準的な名刺（全項目あり）',
    name: '佐藤 健一', furigana: 'さとう けんいち', romaji: 'Kenichi Sato',
    company: '株式会社青葉システムズ', department: '営業本部 第二営業部', title: '部長',
    tel: '03-5201-1001', mobile: '090-4101-2001', email: 'k.sato@example.co.jp' },
  { note: '部署なし・携帯のみ',
    name: '鈴木 美穂', furigana: 'すずき みほ', romaji: 'Miho Suzuki',
    company: '桜井デザイン事務所', title: 'グラフィックデザイナー',
    mobile: '080-4102-2002', email: 'miho@example.jp' },
  { note: 'メールなし・電話のみ',
    name: '高橋 誠', furigana: 'たかはし まこと',
    company: '東和精機株式会社', department: '製造本部 品質管理課', title: '課長',
    tel: '052-301-1003' },
  { note: 'とても長い名前・会社名・部署（文字が小さくなる・2行まで）',
    name: 'ウィルソン・エリザベス・キャサリン', furigana: 'うぃるそん えりざべす きゃさりん', romaji: 'Elizabeth Catherine Wilson',
    company: '株式会社グローバルトレーディングパートナーズジャパンホールディングス',
    department: '海外事業開発本部 アジア太平洋地域統括グループ 戦略企画チーム', title: 'シニアマネージャー',
    tel: '03-5201-1004', mobile: '090-4101-2004', email: 'elizabeth.catherine.wilson@example.com' },
  { note: '最小限（氏名と会社名だけ）',
    name: '田中 一郎', company: '田中商店' },
  { note: '全角で入力された電話番号・メール（半角に直る）',
    name: '伊藤 さくら', furigana: 'いとう さくら',
    company: '株式会社みなと不動産', department: '賃貸管理部', title: '主任',
    tel: '０３－５２０１－１００６', mobile: '０９０ー４１０１ー２００６', email: 'ＳＡＫＵＲＡ．ＩＴＯ＠ｅｘａｍｐｌｅ．ｊｐ' },
  { note: '同姓同名テスト①（メールなし・電話が違う → 別人として2枚になる）',
    name: '渡辺 翔', furigana: 'わたなべ しょう',
    company: '北斗物流株式会社', department: '東京営業所', title: '所長',
    tel: '03-5201-1007' },
  { note: '同姓同名テスト②（①と同じ名前・会社、電話が違う）',
    name: '渡辺 翔', furigana: 'わたなべ しょう',
    company: '北斗物流株式会社', department: '大阪営業所', title: '係長',
    tel: '06-6301-1008' },
  { note: '半角カナを含む会社名',
    name: '中村 優', furigana: 'なかむら ゆう', romaji: 'Yu Nakamura',
    company: 'ﾐﾄﾞﾘ電機株式会社', department: '技術開発部', title: 'エンジニア',
    tel: '045-201-1009', email: 'yu.nakamura@example.co.jp' },
  { note: '英語名の名刺',
    name: 'John Smith', furigana: 'ジョン スミス', romaji: 'John Smith',
    company: 'Northwind Consulting K.K.', department: 'Strategy Division', title: 'Managing Director',
    tel: '03-5201-1010', email: 'john.smith@example.com' },
  { note: '一文字の姓・長い役職',
    name: '林 葵', furigana: 'はやし あおい',
    company: '株式会社つばさ出版', department: '編集部', title: '編集長 兼 デジタルコンテンツ推進室長',
    tel: '03-5201-1011', email: 'aoi.hayashi@example.jp' },
  { note: '医療機関',
    name: '小林 直樹', furigana: 'こばやし なおき',
    company: '医療法人社団 健生会 みなみクリニック', title: '院長',
    tel: '092-301-1012' },
  { note: '大学',
    name: '加藤 由紀', furigana: 'かとう ゆき', romaji: 'Yuki Kato',
    company: '学校法人 東都学園 東都大学', department: '工学部 情報工学科', title: '准教授',
    tel: '03-5201-1013', email: 'kato@example.ac.jp' },
  { note: '自治体（架空の市）',
    name: '吉田 浩二', furigana: 'よしだ こうじ',
    company: '青葉ヶ丘市役所', department: '市民協働推進課', title: '主査',
    tel: '0120-000-014' },
  { note: 'スタートアップ・英字の役職',
    name: '山口 莉子', furigana: 'やまぐち りこ', romaji: 'Riko Yamaguchi',
    company: '合同会社ネクストリンク', title: 'CEO / Founder',
    mobile: '070-4101-2015', email: 'riko@example.com' },
  { note: '飲食店',
    name: '松本 大地', furigana: 'まつもと だいち',
    company: '和食処 まつもと', title: '店主',
    tel: '075-301-1016' },
  { note: 'フリーランス',
    name: '井上 楓', furigana: 'いのうえ かえで', romaji: 'Kaede Inoue',
    company: '井上楓写真事務所', title: 'フォトグラファー',
    mobile: '080-4102-2017', email: 'kaede.photo@example.jp' },
  { note: '絵文字を含む会社名',
    name: '木村 ひかり', furigana: 'きむら ひかり',
    company: '株式会社ハッピー🌸フラワー', department: '店舗運営部', title: 'ストアマネージャー',
    tel: '03-5201-1018', email: 'hikari@example.co.jp' },
  { note: '長い日本人名・代表取締役',
    name: '長谷川 光太郎', furigana: 'はせがわ こうたろう', romaji: 'Kotaro Hasegawa',
    company: '長谷川建設株式会社', title: '代表取締役社長',
    tel: '011-201-1019', mobile: '090-4101-2019', email: 'president@example.co.jp' },
  { note: 'メールのみ（電話なし）',
    name: '清水 彩', furigana: 'しみず あや',
    company: '株式会社ソラノテ', department: '人事部 採用チーム', title: 'リクルーター',
    email: 'aya.shimizu@example.jp' }
];

/* where each sample goes when added: 1-10 取引先, 11-17 展示会, 18-20 未分類 */
function walletFor(i) {
  if (i < 10) return 'clients';
  if (i < 17) return 'expo';
  return null;
}
var WALLET_NAMES = { clients: 'サンプル：取引先', expo: 'サンプル：展示会' };

/* what this page added, so it can be removed again without touching real cards */
var KEY = 'mayc.samples';

function loadRecord() {
  try {
    var r = JSON.parse(localStorage.getItem(KEY));
    if (r && Array.isArray(r.ids) && r.wallets) return r;
  } catch (e) { /* no record */ }
  return { ids: [], wallets: {} };
}

function saveRecord(r) {
  try { localStorage.setItem(KEY, JSON.stringify(r)); } catch (e) { /* storage blocked */ }
}

var statusEl = document.getElementById('sample-status');

function showStatus() {
  var r = loadRecord();
  var have = MAYC.loadCollection().filter(function (i) { return r.ids.indexOf(i.id) !== -1; }).length;
  statusEl.textContent = have ? '名刺入れにサンプルが' + have + '枚あります' : '名刺入れにサンプルはありません';
  document.getElementById('remove-all').disabled = !have && !Object.keys(r.wallets).length;
}

document.getElementById('add-all').addEventListener('click', function () {
  var r = loadRecord();
  /* make the two sample wallets (or reuse them if they still exist) */
  Object.keys(WALLET_NAMES).forEach(function (k) {
    if (!r.wallets[k] || !MAYC.walletExists(r.wallets[k])) {
      var w = MAYC.createWallet(WALLET_NAMES[k]);
      if (w) r.wallets[k] = w.id;
    }
  });
  var added = 0;
  SAMPLES.forEach(function (s, i) {
    var key = walletFor(i);
    var res = MAYC.addToCollection(MAYC.cleanCard(s), key ? r.wallets[key] : MAYC.UNSORTED);
    if (!res) return;
    if (r.ids.indexOf(res.item.id) === -1) r.ids.push(res.item.id);
    added++;
  });
  saveRecord(r);
  showStatus();
  MAYC.toast(added + '枚を追加しました');
});

document.getElementById('remove-all').addEventListener('click', function () {
  if (!confirm('サンプル名刺とサンプル用ウォレットを削除しますか？\nご自分で追加した名刺は削除されません。')) return;
  var r = loadRecord();
  r.ids.forEach(function (id) { MAYC.removeFromCollection(id); });
  Object.keys(r.wallets).forEach(function (k) {
    if (MAYC.walletExists(r.wallets[k])) MAYC.deleteWallet(r.wallets[k]);
  });
  try { localStorage.removeItem(KEY); } catch (e) { /* storage blocked */ }
  showStatus();
  MAYC.toast('サンプルを削除しました');
});

/* ---------- the list, each card with its own QR code ---------- */

function drawQR(card, canvas) {
  qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8'];
  var qr = qrcode(0, 'L');
  qr.addData(MAYC.encodeCard(card), 'Byte');
  qr.make();
  var count = qr.getModuleCount(), quiet = 4;
  var cell = Math.max(4, Math.floor(480 / (count + quiet * 2)));
  var size = (count + quiet * 2) * cell;
  canvas.width = canvas.height = size;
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

var list = document.getElementById('sample-list');
SAMPLES.forEach(function (s, i) {
  var card = MAYC.cleanCard(s);
  var li = document.createElement('li');
  li.className = 'sample-item';

  var note = document.createElement('p');
  note.className = 'sample-note';
  note.textContent = (i + 1) + '. ' + s.note;
  li.appendChild(note);

  var wrap = document.createElement('div');
  wrap.className = 'card-wrap';
  MAYC.renderCard(card, wrap);
  li.appendChild(wrap);

  var btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'btn ghost sample-qr-btn';
  btn.textContent = 'QRコードを表示';
  var box = document.createElement('div');
  box.className = 'qr-box';
  box.hidden = true;
  var canvas = document.createElement('canvas');
  canvas.setAttribute('aria-label', card.name + ' のQRコード');
  box.appendChild(canvas);
  var drawn = false;
  btn.addEventListener('click', function () {
    if (!drawn) { drawQR(card, canvas); drawn = true; }
    box.hidden = !box.hidden;
    btn.textContent = box.hidden ? 'QRコードを表示' : 'QRコードを隠す';
  });
  li.appendChild(btn);
  li.appendChild(box);
  list.appendChild(li);
});

showStatus();
window.addEventListener('pageshow', function (e) { if (e.persisted) showStatus(); });

})();
