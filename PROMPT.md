# MAYC — Rebuild Prompt Sheet

You are an expert front-end engineer. Build the complete web app described below, from scratch, as working production code. Every value in this sheet (sizes, colours, keys, Japanese text, limits) is exact: use it as written. Where the sheet is silent, choose the simplest robust option. Deliver every file in full. Do not leave placeholders, TODOs or "rest of code here".

---

## 1. What the app is

**MAYC** is a Japanese digital business card (名刺 / meishi) app for smartphones.

1. You fill in your own card once.
2. When you meet someone, one person opens 「自分のQR」. That shows their card as a QR code.
3. The other person opens 「読み取る」 and scans it with the phone camera.
4. The scanned card is saved into the scanner's 名刺入れ (card holder). There it is filed into a ウォレット (wallet, i.e. a folder).
5. The two people then swap roles.

There is no server, account, sync or analytics. **All data stays on the phone, in `localStorage`.** Only the card data is exchanged, never any styling. Every card is drawn with the same design on every phone.

---

## 2. Hard rules

- **Languages:** HTML, CSS and plain JavaScript only.
  - No frameworks, no TypeScript, no build step, no package manager at runtime.
  - No backend.
  - It must run as static files (it is hosted on GitHub Pages).
- **Libraries:** exactly two third-party libraries. Download them and store them in `lib/`. Never load them from a CDN.
  - `lib/qrcode.js`: **qrcode-generator 1.4.4** by Kazuhiko Arase (MIT). Keep its licence header.
  - `lib/jsQR.js`: **jsQR 1.4.0** (Apache-2.0). Add the Apache licence header at the top.
- **No network requests of any kind.** Every HTML page has this exact meta tag:
  ```html
  <meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' blob: data:; media-src 'self' blob:; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'self';">
  ```
- **CSP consequences:**
  - No inline `<script>`, no `onclick=` attributes, no `style=""` attributes in HTML.
  - JavaScript may set `element.style.x` and CSS custom properties.
- **Never put card data or user text into `innerHTML`.** Always use `textContent`, `createElement` and `createTextNode`. Scanned QR data is untrusted input.
- **UI language:**
  - The UI is Japanese only, with `<html lang="ja">`.
  - Use the Japanese text from this sheet word for word.
  - Code comments are in simple English.
- **Target devices:** mobile first, portrait. iOS Safari 15+ and Android Chrome. Desktop must also work, centred.
- **Code style:**
  - ES5-style JavaScript (`var`, `function`).
  - Every script is wrapped in an IIFE.
  - Shared code lives on one global namespace object, `window.MAYC`, and nothing else leaks into the global scope.
- **Every page `<head>` contains:**
  ```html
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="theme-color" content="#fbf1f3">
  <meta name="color-scheme" content="only light">
  <meta name="format-detection" content="telephone=no, email=no, address=no">
  <!-- CSP meta from above -->
  <title>MAYC - …</title>
  <link rel="stylesheet" href="css/style.css">
  ```
  Page titles:
  - `MAYC - マイ名刺`
  - `MAYC - 名刺の作成・編集`
  - `MAYC - 名刺交換`
  - `MAYC - 名刺入れ`
  - `MAYC - {wallet name}` (wallet page, set by JS)

---

## 3. Files

```
index.html        home: your card + menu
edit.html         create / edit your card
exchange.html     名刺交換: tabs 「自分のQR」 / 「読み取る」
collection.html   名刺入れ: grid of wallets
wallet.html       one wallet: cards as a stack (+ details sheet)
css/style.css     the only stylesheet
js/card.js        fields, cleaning, QR payload, card drawing, toast   (all pages)
js/storage.js     localStorage: my card, collection, wallets           (all pages)
js/ui.js          text pop-up dialog, new-wallet dialog, scroll lock
js/home.js  js/edit.js  js/exchange.js  js/collection.js  js/wallet.js
lib/qrcode.js  lib/jsQR.js
```

Script order at the end of `<body>`:
- Every page loads `card.js`, then `storage.js`.
- Then add:
  - `ui.js`: collection and wallet pages.
  - `lib/qrcode.js` + `lib/jsQR.js`: exchange page (before `card.js`).
- The page's own script comes last.

---

## 4. Visual design

**Theme: white with a tint of reddish pink.** It should feel calm and refined, like Japanese stationery.

```css
:root {
  --paper: #ffffff;      /* card paper */
  --blush: #fbf1f3;      /* app background */
  --blush-2: #f5dfe4;    /* borders, soft fills */
  --rose: #c93b62;       /* main accent */
  --rose-dark: #9e2547;  /* pressed / strong accent text */
  --rose-soft: #f3c9d4;  /* wave lines, light accents */
  --ink: #2a2326;        /* main text */
  --ink-2: #6b5f63;      /* secondary text */
  --ink-3: #a3979b;      /* hints, placeholders */
  --font-ui: "Hiragino Sans", "Hiragino Kaku Gothic ProN", "Noto Sans JP", "Noto Sans CJK JP", "Yu Gothic", "Meiryo", system-ui, sans-serif;
  --font-card: "Hiragino Mincho ProN", "Hiragino Mincho Pro", "Yu Mincho", "YuMincho", "Noto Serif JP", "Noto Serif CJK JP", "MS PMincho", serif;
  --radius: 14px;
  --shadow-card: 0 1px 2px rgba(80,20,40,.08), 0 8px 24px rgba(80,20,40,.10);
}
```

**Global rules**
- `* { box-sizing: border-box }`
- `[hidden] { display: none !important }` (the hidden attribute must always win)
- `html { -webkit-text-size-adjust: 100% }`
- `html.no-scroll, html.no-scroll body { overflow: hidden }`
- Body:
  - background `--blush`, text colour `--ink`, font `--font-ui`, 16px, line-height 1.6
  - `min-height: 100dvh`
  - `-webkit-tap-highlight-color: transparent`

**Page frame**
- `.page`: max-width 480px, centred, side padding 18px.
- Top and bottom padding include `env(safe-area-inset-*)` + 8px (top) and + 28px (bottom).

**Top bar**
- `.topbar`: flex, min-height 56px.
- `h1`: 18px, bold, letter-spacing .08em, `flex:1; min-width:0; overflow-wrap:anywhere`.
- Back link `‹`: a 40px round button with a −8px left margin.
- The home page h1 is 「マイ名刺」, preceded by a 14px rose dot.
- A grey count like `（8枚）` can follow a title (`.count`, small, `--ink-3`).

**Buttons (`.btn`)**
- Base: flex, centred, gap 10px, full width, min-height 54px, radius 14px.
- Default: white background, 1.5px `--rose` border, `--rose-dark` text, bold.
- `.primary`: rose fill, white text; pressed state `--rose-dark`.
- `.ghost`: `--blush-2` border, `--ink-2` text.
- `.danger`: `#e3b5c0` border, `#b3263f` text.
- Optional leading `.icon` glyph.
- Layout helpers: `.btn-stack` (grid, gap 12px, margin-top 24px) and `.btn-row` (2 equal columns, gap 12px).

**Text and small components**
- `.lead`: secondary text above content.
- `.hint`: 13px, `--ink-3`, centred.
- `.section-title`: small bold label above a section.
- `.empty`: padding 36px 20px; 1.5px dashed `--rose-soft` border; radius 14px; centred `--ink-2` 14px text.
  - `.big` inside it: 16px bold `--ink`, on its own line.
- `.chip`: pill button; padding 7px 14px; 1px `--blush-2` border; white; 13px `--ink-2`.
  - `.chip.danger`: red text.

**Forms**
- `.form-group`: white rounded box (radius 14px, 1px `--blush-2` border, padding 6px 16px, margin-top 22px).
- Legend: rose, bold, small.
- `.field`: a label holding a small `.label` span (with an optional red-rose 「必須」 badge `.req`) and a borderless input with a bottom border.
- `.field.has-error`: the input's bottom border becomes `#d33a4f`, and the hidden `.error` text (12px, `#d33a4f`) shows.

**Select, info list, toast**
- `.select`: full-width rounded select, 16px font (prevents iOS zoom).
- `.info-list` (`<dl>`):
  - A white rounded box. Each row is a `div` with `dt` (13px `--ink-3`) and `dd` (`overflow-wrap:anywhere`).
  - Rows are separated by 1px `--blush-2` lines.
  - Links use `--rose-dark`.
- `.toast`:
  - fixed, centred horizontally, bottom = safe-area + 24px, z-index 50
  - pill shape, `--ink` background, white 14px text, padding 12px 20px
  - starts at opacity 0 and translateY 12px; `.show` fades it in
  - `pointer-events:none`

---

## 5. The business card drawing (most important visual)

The card is a horizontal Japanese 名刺, **91 × 55 mm** (`aspect-ratio: 91 / 55`). Everything inside scales with the card width.

**Card unit `--u` = 1% of the card width**
- `.card-wrap { container-type: inline-size; width:100% }`
- `:root { --u: 1cqw }`
- Write every size inside the card as `calc(N * var(--u))`.
- Fallback for browsers without container units (iOS ≤ 15). Every card is as wide as the page content, so:
  ```css
  @supports not (width: 1cqw) { :root { --u: calc(min(100vw - 36px, 444px) / 100); } }
  ```

**`.meishi`**
- `position:relative; isolation:isolate; overflow:hidden; width:100%; aspect-ratio:91/55`
- radius `1.4u`, white, `--shadow-card`, colour `--ink`, font `--font-card` (Mincho)
- `isolation:isolate` is required so stacked cards never show each other's text.

**Seigaiha (青海波) wave band**
- `.meishi::before`: absolute, at the bottom, full width, height 10%, opacity .9.
- `--w: var(--rose-soft); --p: var(--paper)`
- Background:
  ```css
  background-image:
    radial-gradient(circle at 50% 100%, var(--p) 0 calc(1.6*var(--u)), var(--w) calc(1.6*var(--u)) calc(1.9*var(--u)), var(--p) calc(1.9*var(--u)) calc(2.6*var(--u)), var(--w) calc(2.6*var(--u)) calc(2.9*var(--u)), var(--p) calc(2.9*var(--u)) calc(3.6*var(--u)), var(--w) calc(3.6*var(--u)) calc(3.9*var(--u)), transparent calc(3.9*var(--u))),
    (same gradient again);
  background-size: calc(7.8*var(--u)) calc(3.9*var(--u));
  background-position: 0 0, calc(3.9*var(--u)) calc(1.95*var(--u));
  ```

**Rising circle (日の丸-style motif)**
- `.meishi::after`: absolute; top `-9u`; right `-9u`; 26u × 26u.
- Round, `--rose` background, opacity .92.

**Text (`.m-body`)**
- absolute, `inset:0`, `z-index:1`, flex column, padding `5.4u 6.5u 8u`.
- **`.m-org`** (max-width 68%):
  - `.m-company`: 4u, weight 600, letter-spacing .06em, line-height 1.3. Clamped to 2 lines (`display:-webkit-box; -webkit-box-orient:vertical; -webkit-line-clamp:2; overflow:hidden`).
  - `.m-dept`: 2.7u, `--ink-2`, margin-top .8u, line-height 1.4, clamped to 2 lines.
- **`.m-person`** (margin-top 2.6u):
  - `.m-title` (役職): 2.7u, `--ink-2`, letter-spacing .1em.
  - `.m-name`: 7.4u, weight 600, letter-spacing .14em, line-height 1.25, `white-space:nowrap`.
    - If there is furigana, the name is `<ruby>name<rp>(</rp><rt>furigana</rt><rp>)</rp></ruby>`.
    - `rt` is 2.2u, `--ink-2`, weight 400.
  - `.m-romaji`:
    - font `--font-ui`, 2.5u, weight 600, `--rose`, letter-spacing .22em, uppercase.
    - flex with gap 1.6u, margin-top 1u, nowrap, overflow hidden.
    - `::before` is a 5u × .3u rose line.
- **`.m-contact`**:
  - `margin-top:auto` (sits at the bottom, above the waves); max-width 70%; padding-top 1.6u.
  - `--font-ui`, 2u, line-height 1.5.
  - One `<span>` line each for `TEL` (tel), `携帯` (mobile) and `Mail` (email), in that order. Only filled ones appear; if none are filled, omit the block.
  - Each line is single-line with an ellipsis.
  - The label is a `<b>`: rose, weight 600, inline-block, min-width 4.6u, margin-right 1u.

**Auto-shrink long text**
`fitText(node, text, fits, size, min)`:
- `len` = number of code points (`Array.from(text).length`).
- If `len > fits`, set `node.style.fontSize = 'calc(' + max(min, size*fits/len).toFixed(2) + ' * var(--u))'`.
- Use these values:
  - company: `(14, 4, 2.8)`
  - department: `(22, 2.7, 2.1)`
  - name: `(6, 7.4, 3.6)`

**Empty card** (no name and no company)
- `.meishi.is-empty`; the body is centred vertically with gap 2.2u.
- It contains 「名刺を作成しましょう」 (4.2u, `--ink-3`, letter-spacing .14em).
- Below that, three rounded `--blush` bars, 1.6u tall, at 60%, 40% and 30% width.
- aria-label 「まだ名刺がありません」.

**Accessibility:** a filled card has `aria-label="{company} {name} の名刺"`.

**`MAYC.renderCard(card, target)`** empties `target`, builds the card as above, appends it, and returns the `.meishi` element.

---

## 6. Card data (`js/card.js`)

### 6.1 Fields

`MAYC.FIELDS`, in this exact order. **key** is the short key used in the QR code.

| key | name | label | max | special |
|---|---|---|---|---|
| n | name | 氏名 | 40 | required |
| f | furigana | ふりがな | 60 | |
| r | romaji | ローマ字 | 60 | |
| c | company | 会社名 | 60 | required |
| d | department | 部署 | 60 | |
| t | title | 役職 | 40 | |
| p | tel | 電話 | 24 | ascii, dash |
| m | mobile | 携帯 | 24 | ascii, dash |
| e | email | メール | 100 | ascii |

The keys **z, a, x, w are retired forever** (old postcode, address, FAX and website fields). Never reuse them. If an old QR code contains them, ignore them.

`MAYC.QR_VERSION = 1`.

### 6.2 Cleaning: `MAYC.cleanCard(data)`

Returns an object with exactly the 9 field names and nothing else. For each field:
1. If the value is not a string, use `''`.
2. Replace runs of tab, newline and carriage return with a single space.
3. Remove invisible and direction-changing characters:
   `/[\u0000-\u0008\u000B-\u001F\u007F-\u009F\u00AD\u200B-\u200F\u2028-\u202E\u2060-\u2069\uFEFF]/g`
4. For `ascii` fields, convert with `toHalfWidth(v, field.dash)`.
5. Trim.
6. Cut to `max` **code points**, never splitting an emoji or surrogate pair (`Array.from`). Trim again after cutting.

Finally, if `email` is not empty and `isValidEmail(email)` is false, set `email = ''`.

**`MAYC.toHalfWidth(s, dashes)`**
- Convert U+FF01–U+FF5E to ASCII by subtracting 0xFEE0.
- Convert U+3000 (full-width space) to a normal space.
- Only when `dashes` is true (phone numbers): convert `ー－‐‑–—−` to `-`.
- Names and emails must keep `ー`.

**`MAYC.isValidEmail(s)`**
```js
/^[A-Za-z0-9.!#$'*+\/=^_`{|}~-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$/
```
This blocks spaces, `?`, `&`, `,`, `;`, `%`, `<`, `>` and `"`, so a scanned email can never add hidden recipients (`?bcc=`) to a `mailto:` link.

**Card state helpers**
- `MAYC.isCardEmpty(card)`: true when there is no card, or it has neither name nor company.
- `MAYC.isCardComplete(card)`: true when it has both name and company. This is required to show your QR code.

### 6.3 QR payload

**`MAYC.encodeCard(card)`** returns `JSON.stringify({v:1, …})` with only the non-empty fields, using their short keys. Example:
```json
{"v":1,"n":"山田 太郎","f":"やまだ たろう","r":"Taro Yamada","c":"株式会社サンプル商事","d":"営業本部 第一営業部","t":"課長","p":"03-1234-5678","m":"090-1234-5678","e":"taro.yamada@sample.co.jp"}
```

**`MAYC.decodeCard(text)`**
1. `JSON.parse` in a try/catch.
2. The result must be an object with `v === 1`.
3. Map the short keys to field names; unknown keys are ignored.
4. Run `cleanCard`.
5. Return `null` unless both name and company are present.

### 6.4 Helpers in card.js

**`MAYC.formatDate(iso)`**
- Returns `'2026年12月20日'`.
- Returns `''` for an invalid date.

**`MAYC.toast(message)`**
- Uses one shared `.toast` element (`role="status"`).
- It is appended to the currently open `<dialog>` if there is one (so it is visible above the modal); otherwise to `body`.
- It shows for 2.2 s, and each new toast restarts the timer.

---

## 7. Storage (`js/storage.js`)

### 7.1 Keys and constants

**localStorage keys**

| key | contents |
|---|---|
| `mayc.myCard` | your card (clean card object) |
| `mayc.collection` | array of received cards (items below) |
| `mayc.wallets` | array of `{ id, name, created }` (未分類 is built in, not stored) |
| `mayc.lastWallet` | id of the wallet used for the last save |
| `mayc.collection.bak` | copy of a damaged collection |

**Constants**
- `MAYC.UNSORTED = 'unsorted'` (the built-in wallet 「未分類」).
- `MAYC.WALLET_NAME_MAX = 30`.
- Define the constants at the top of the file, before anything runs.

**Collection item**
```
{ id, card, walletId, memo, received, updated }
```
- `id` = prefix + `Date.now().toString(36)` + 4 random base-36 characters.
  - The prefix is `c` for cards and `w` for wallets.
- `received` and `updated` are ISO strings.

### 7.2 Reading and writing

**`readJSON(key, fallback)`**
- Reads and parses the key.
- Returns `fallback` on any error or when the key is missing.

**`writeJSON(key, value)`**
- Calls `localStorage.setItem` and returns `true`.
- If it throws (storage full or private mode):
  - shows `alert('保存できませんでした。ブラウザの設定（プライベートモードなど）をご確認ください。')`
  - returns `false`
- **Every function that saves returns whether it worked, and callers must respect that.**

### 7.3 Your card and the collection

**My card**
- `loadMyCard()`: returns the cleaned card, or `null`.
- `saveMyCard(card)`: saves the cleaned card and returns the result.

**`loadCollection()`**
- If the stored value is not an array, return `[]`.
- Keep only items whose `id` is a string and that have a `card`.
- Clean each card.
- If `memo` is not a string, set it to `''`.
- If `walletId` is not a string, set it to `'unsorted'`.

**Saving the collection**
- Before writing, check whether the stored raw value fails to parse as an array.
- If it does (data is damaged), first copy the raw text to `mayc.collection.bak`.

**One-time cleanup when the file loads**
- If the stored card or any stored collection card has property names that are not in `FIELDS`, re-save the cleaned data.
- This permanently deletes the old FAX, website and address data.

### 7.4 Same person

`sameCard(a, b)` decides whether two cards belong to the same person.
- `norm(s)`: `s.normalize('NFKC')`, remove all whitespace, lowercase. This makes 山田 太郎 = 山田　太郎 = 山田太郎, ＡＢＣ = abc and ﾀﾅｶ = タナカ.
- The names must match after `norm`, and so must the companies.
- If either card has an email, the emails must match after `norm`.
- If neither has an email, compare digits only: the tel digits must match, and the mobile digits must match. Get the digits with `toHalfWidth(...).replace(/[^0-9]/g,'')`.
- This way, two different people with the same name at the same company stay separate.

### 7.5 Card functions

**`addToCollection(card, walletId)`**
- If the wallet doesn't exist, use 未分類.
- If a `sameCard` match exists, update that item:
  - replace its card, set its wallet and set `updated` = now
  - **move it to the front of the array**
- Otherwise, add a new item at the front with `memo:''` and `received = updated = now`.
- Returns `{ item, updated: true|false }`, or **`null` if the save failed**.

**Other card functions**
- `findInCollection(card)`.
- `updateMemo(id, memo)`: memo is cut to 500 characters; returns whether it saved.
- `removeFromCollection(id)`: returns whether it saved.

### 7.6 Wallet functions

- `loadWallets()`: `[{id:'unsorted', name:'未分類', fixed:true}]` followed by the stored wallets in creation order.
  - Ignore stored entries without a string `id` and `name`.
- `walletExists(id)` and `getWallet(id)`.
- `createWallet(name)`:
  - Collapse whitespace, trim, cut to 30 characters.
  - Returns `null` if the name is empty or the save failed; otherwise returns the wallet.
- `renameWallet(id, name)`: same cleaning; 未分類 cannot be renamed.
- **`deleteWallet(id)`**:
  - 未分類 cannot be deleted.
  - **First** move this wallet's cards to 未分類 and save the collection; return false if that fails.
  - **Then** remove the wallet from the list; return false if that fails.
  - If it was `lastWallet`, set `lastWallet` to 未分類.
  - Return true.
- `walletOf(item)`: the item's wallet if it exists, otherwise 未分類.
- **`cardsByWallet()`**:
  - Reads the collection **once**.
  - Returns `{ walletId: [items] }`. Cards with an unknown or missing wallet go to 未分類.
  - Each group is sorted newest first by `max(Date.parse(updated)||0, Date.parse(received)||0)`, so a missing or bad date counts as oldest. The sort is stable.
- `cardsInWallet(id)`: `cardsByWallet()[id] || []`.
- `moveCard(itemId, walletId)`.
- `getLastWallet()`: returns the stored id if that wallet still exists, otherwise `'unsorted'`.
- `setLastWallet(id)`.

---

## 8. Shared pop-ups (`js/ui.js`)

**`MAYC.lockScroll(on)`** toggles the class `no-scroll` on `<html>`. Use it whenever a modal is open.

**`MAYC.askText({title, value, placeholder, okLabel})`** returns a Promise that resolves to the trimmed text, or `null`.
- **Markup:** build one `<dialog class="ask">` lazily. Its fixed markup (no user text in innerHTML) is:
  `<form class="ask-form">` with
  - `<p class="ask-title">`
  - `<input class="ask-input" autocomplete="off" enterkeyhint="done" maxlength=30>`
  - a `.btn-row` containing 「キャンセル」 (`type="button"`, `.btn.ghost`) and OK (`type="submit"`, `.btn.primary`, text = okLabel or 「OK」).
- **Confirming:** the form's `submit` (OK button **or the keyboard's Return/Done key**) calls `preventDefault` and resolves with the value, or null if it is empty.
  - Bug to avoid: Return must never trigger キャンセル.
- **Cancelling:** resolves null in these cases:
  - キャンセル is clicked
  - `cancel` event (Esc / Android back): call preventDefault, then resolve null
  - a click whose `e.target === dialog` (the backdrop)
- **Padding:** the dialog itself has **padding 0**; the padding (20px 18px 18px) is on the form. Otherwise a tap on the padding would count as a backdrop tap.
- **Style:**
  - width `calc(100% - 36px)`, max-width 400px
  - radius 18px, white
  - backdrop `rgba(42,20,28,.45)`
  - the input is 17px with a 1.5px `--blush-2` border and radius 12px; when focused the border is rose
- **Behaviour:**
  - On open: `showModal()`, lock scroll, focus and select the input.
  - Only one prompt can be open at a time: a new call cancels the old one.
  - If `HTMLDialogElement` doesn't exist, fall back to `window.prompt`.

**`MAYC.newWalletDialog()`**
- Calls `askText` with title 「新しいウォレット」, placeholder 「例：株式会社サンプル」 and okLabel 「作成」.
- Creates the wallet, shows the toast 「「{name}」を作成しました」 and resolves with the wallet (or null).

---

## 9. Pages

### 9.1 Home: `index.html` + `home.js`

Layout, top to bottom:
- **Top bar:** dot + 「マイ名刺」.
- **Lead line** `#lead`:
  - 「まずはあなたの名刺を作成しましょう」 if the card is empty
  - 「名刺交換には氏名と会社名が必要です」 if only one of name/company is filled
  - 「あなたの名刺」 otherwise
- **Your card**, drawn full width.
- **Menu buttons** in a `.btn-stack`:
  - Primary 「✎ 名刺を作成」 / 「✎ 名刺を編集」 (depends on whether a card exists) → edit.html.
  - 「⇄ 名刺交換」 → exchange.html.
  - 「▤ 名刺入れ」 + count `（N枚）` → collection.html.
- **Footer hint:** 「データはこの端末の中だけに保存されます」.

Redraw on `pageshow` when `e.persisted` (back/forward cache). Do this on every page that shows stored data.

### 9.2 Edit: `edit.html` + `edit.js`

- **Top bar:** back `‹` → index.html; title 「名刺の作成・編集」.
- **Live preview card** in `.preview-sticky`:
  - Sticky at the top with a `--blush` gradient fade below it; margin 0 −18px; padding 10px 18px 14px.
  - On short screens (`@media (max-height:600px)`) it becomes `position:static`.
- **Form** `#card-form` (`novalidate`), three fieldsets. Each field has its `maxlength` from the table.
  - **お名前**
    - 氏名 「必須」: `autocomplete=name`, placeholder 「山田 太郎」, error 「氏名を入力してください」
    - ふりがな: 「やまだ たろう」
    - ローマ字: 「Taro Yamada」, `autocapitalize=characters`
  - **所属**
    - 会社名 「必須」: `autocomplete=organization`, placeholder 「株式会社サンプル」, error 「会社名を入力してください」
    - 部署: 「営業部 第一営業課」
    - 役職: 「課長」, `autocomplete=organization-title`
  - **連絡先**
    - 電話: `type=tel inputmode=tel`, 「03-1234-5678」
    - 携帯: `type=tel`, 「090-1234-5678」
    - メール: `type=email inputmode=email autocapitalize=off`, 「taro@example.co.jp」, error 「メールアドレスの形式が正しくありません」
- **Sticky bottom bar** `.form-actions`: 「キャンセル」 (ghost link → index.html) and 「保存」 (primary submit), with a fade background.

Behaviour:
- **Loading:** the form is filled from the saved card.
- **Typing:** each input event redraws the preview from `cleanCard(form)` and clears that field's error.
- **Submit:**
  - Mark errors for a missing name or company.
  - **Validate the email as typed** (`toHalfWidth(raw).trim()`, then `isValidEmail`). Do not validate the cleaned value, because cleanCard silently drops invalid emails.
  - If anything is wrong, focus the first bad field and toast 「入力内容をご確認ください」.
  - Otherwise `saveMyCard`, and go to index.html only if it saved.
- **Unsaved changes:**
  - If the form differs from how it was loaded, clicking キャンセル or the back arrow asks `confirm('変更が保存されていません。破棄してもよろしいですか？')`.
  - Also use `beforeunload` (reload or tab close) while there are changes, except right after a successful save.

### 9.3 Exchange: `exchange.html` + `exchange.js`

- **Top bar:** back → index.html; title 「名刺交換」.
- **Tabs:**
  - Two-column segmented control (`role=tablist`), on a `--blush-2` track with radius 14px and padding 4px.
  - The selected tab is white with rose-dark text.
  - Tabs: 「自分のQR」 (`#tab-show`) and 「読み取る」 (`#tab-scan`), using `aria-selected`.
  - The URL hash `#show` / `#scan` picks the tab on load; switching tabs updates it with `history.replaceState`.

**Tab 自分のQR**
- If `isCardComplete(myCard)` is false, show the empty box:
  - big text 「名刺がまだありません」
  - 「QRコードを表示するには、氏名と会社名を入れた名刺を作成してください。」
  - button 「名刺を作成」 → edit.html
- Otherwise show:
  - lead 「相手にこのQRコードを読み取ってもらってください。」
  - a white `.qr-box` (radius 20px, padding 22px, card shadow) with the `<canvas id="qr">` and, under it, 「{company}　{name}」
  - hint 「読み取りにくい場合は、画面を明るくしてください」
- QR generation:
  - `qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8']`
  - `qrcode(0, 'L')`, `addData(encodeCard(card), 'Byte')`, `make()`
- Canvas drawing:
  - quiet zone 4 modules
  - cell = `max(4, floor(600 / (count + 8)))` px
  - white `#ffffff` background, modules `#1a1416`
  - shown with CSS at max 100% width (crisp `image-rendering: pixelated` is fine)

**Tab 読み取る: live camera**
- **Camera box** `.camera`:
  - aspect 3/4, radius 20px, background `#1d1518`, `isolation:isolate`
  - `<video playsinline muted>` fills it (`object-fit:cover`)
  - a `.frame` guide: inset 18%, 3px white border, radius 18px, `box-shadow: 0 0 0 999px rgba(0,0,0,.35)`
  - a centred white `.cam-msg` overlay with a text span and a hidden retry button 「カメラを再開」
- **Status line** under the box (`role=status`): 「相手のQRコードを枠の中に写してください」.
- **Photo fallback:** button-styled `<label>` 「🖼 写真から読み取る」 for `<input type=file accept="image/*">`.
  - The input is **visually hidden** (1px, clipped, opacity 0), **not** `display:none`, because some phones won't open it otherwise.
- **Camera start:** `getUserMedia({video:{facingMode:'environment', width:{ideal:1280}, height:{ideal:720}}, audio:false})`, with a `starting` flag to stop double starts.
  - While starting, show 「カメラを起動しています…」.
  - If the user left the tab, already has a result, or the page is hidden when the stream arrives, stop its tracks at once.
  - If `video.play()` **fails**: stop the stream (never leave the camera on unused) and show 「カメラの映像を表示できませんでした。」 with the retry button.
  - If a video track fires `ended` (phone call, another app): stop and show 「カメラが停止しました。」 with retry.
  - Errors:
    - `NotAllowedError` / `SecurityError`: 「カメラの使用が許可されていません。ブラウザの設定でカメラを許可するか、「写真から読み取る」をご利用ください。」
    - Other errors: 「カメラを起動できませんでした。「写真から読み取る」をご利用ください。」 + retry
    - No `mediaDevices`: 「このブラウザではカメラを使えません。「写真から読み取る」をご利用ください。」
- **Scan loop:**
  - Exactly one `requestAnimationFrame` loop; keep the rAF id and never start a second one.
  - Scan at most every 120 ms, and only when `video.readyState >= 2`.
  - Draw the frame scaled so its longest side is ≤ 640 px onto a hidden work canvas (`getContext('2d', {willReadFrequently:true})`).
  - Run `jsQR(data, w, h, {inversionAttempts:'dontInvert'})`.
  - Decode the text as **UTF-8 from `code.binaryData`** with `TextDecoder` (fall back to `code.data`), then `decodeCard`.
  - Valid card: `navigator.vibrate(60)` if available, stop the camera, show the result.
  - A QR code that isn't a MAYC card: status 「MAYCの名刺QRコードではありません」 in red. Return to the normal status 3 s after it disappears.
- **Photo route:**
  - Load the image with an object URL (revoke it after).
  - Scale it so the longest side is ≤ 1200 px.
  - Run jsQR with `'attemptBoth'`.
  - Messages: 「画像を読み取っています…」, 「QRコードが見つかりませんでした」, 「画像を開けませんでした」, or the not-MAYC message.
- **Stopping the camera:** stop all tracks, cancel the rAF and clear `srcObject` when any of these happens:
  - switching to 自分のQR
  - `pagehide`
  - `visibilitychange` to hidden
- **Restarting:** when the page becomes visible again or is restored from bfcache on the scan tab, restart the camera **only if no unsaved result is showing**.
  - Switching back to 読み取る must **not** discard an unsaved result.

**Scan result** (replaces the live view)
- Lead text:
  - New card: 「名刺を読み取りました」.
  - Already saved (`findInCollection`): 「この名刺はすでに名刺入れにあります。保存すると最新の内容に更新されます。」
- The scanned card, drawn.
- **Change list** (only when updating a known card and something differs):
  - A white box titled 「保存すると、次の内容が変わります」 (rose-dark, 13px bold).
  - A `<dl>` row per changed field: label = field label, value = `<s>old</s> → <span>new</span>`. Use 「（なし）」 for empty values.
  - This stops a re-scanned card from silently overwriting saved phone numbers.
- **Wallet picker:**
  - Field 「保存先のウォレット」 with a `<select>` listing every wallet, plus the last option 「＋ 新しいウォレットを作成…」 (value `__new__`).
  - Pre-selected: the known card's current wallet, otherwise `getLastWallet()`.
  - Choosing `__new__` opens `newWalletDialog()`. Afterwards, select the new wallet, or the previous choice if cancelled (remember it in `dataset.prev`).
- **Buttons:**
  - Primary 「名刺入れに保存」 (or 「名刺を更新」 for a known card).
  - Ghost 「もう一度読み取る」 restarts scanning.
- **On save:**
  - `addToCollection(card, selected)`.
  - **If it returns null, stay on the page** (the alert already explained why).
  - Otherwise `setLastWallet(res.item.walletId)` (the actual wallet, because the chosen one may have been deleted in another tab).
  - Then go to `wallet.html?id={walletId}&new={itemId}`.
- **bfcache restore with a result showing:** run showResult again, because the wallets may have changed.

### 9.4 Collection (名刺入れ): `collection.html` + `collection.js`

- **Top bar:** back → index.html; 「名刺入れ」 + total `（N枚）`.
- **Toolbar** `.btn-row`: primary 「⌖ QRを読み取る」 → `exchange.html#scan`; 「▦ 自分のQR」 → `exchange.html#show`.
- **Section title:** 「ウォレット」.
- **`.wallet-grid`:** 2 columns, gap 12px. One `<a class="wallet-tile">` per wallet → `wallet.html?id=…`.
  - Tile: white; 1px `--blush-2` border with a **5px rose top border**; radius 14px; min-height 108px; padding 16px 16px 14px.
  - Name: 15px bold, wraps anywhere.
  - Count 「N枚」 underneath.
  - The 未分類 tile's top border is `--rose-soft`.
  - Pressing scales the tile down slightly.
- **Last tile:** a `<button>` 「＋ 新しいウォレット」. Dashed 1.5px `--rose-soft` border, transparent, centred rose-dark text, big ＋. It calls `newWalletDialog()` and redraws.
- Use `cardsByWallet()` once for all counts. Do not read storage once per wallet.

### 9.5 Wallet (stacked cards): `wallet.html` + `wallet.js`

**Page structure**
- **Top bar:** back → collection.html; wallet name + `（N枚）`. Set `document.title` to `MAYC - {name}`.
- **Actions** (hidden for 未分類): chips 「名前を変更」 and 「ウォレットを削除」 (danger).
- **Search** `<input type=search aria-label="名刺を検索" placeholder="名前・会社名で検索">`:
  - Shown only when the wallet has ≥ 4 cards.
  - Filters on name, furigana, romaji, company, department, title and memo (case-insensitive contains).
  - No match: an empty box saying 「「{query}」に一致する名刺はありません」.
- **Empty wallet box:**
  - 「このウォレットは空です」
  - 「名刺交換で読み取った名刺を このウォレットに保存できます。」
  - button 「QRを読み取る」
- **Invalid id:** if the `id` query parameter is unknown, `location.replace('collection.html')`.

**The stack** (like a hand of playing cards seen from the side)
- `cardsInWallet` gives newest first. Reverse it, so `shown[0]` is the **oldest, at the back/top of the screen** and the last item is the **newest, at the front/bottom, fully visible**.
- `.stack-wrap` is a container (`container-type:inline-size; position:relative`).
- `.stack` variables:
  - `--strip: calc(12*var(--u))` (visible top strip of each card behind)
  - `--card-h: calc(60.44*var(--u))` (= 55/91 of the width)
  - `--reveal: calc(22*var(--u))`
  - `--n` = number of cards
  - `height: calc((var(--n) - 1) * var(--strip) + var(--card-h) + var(--reveal) + 8px)`
- **Each `.stack-card`:**
  - `position:absolute; left:0; right:0; top: calc(var(--reveal) + var(--i) * var(--strip))`, where `--i` is its index.
  - Behind cards show only their top strip: company name and the edge of the circle.
  - `touch-action: pan-y` (the page can still scroll over the stack).
  - No text selection; `tabindex=0`; `role=button`; `aria-label="{company} {name}"`.
  - `transition: transform .34s cubic-bezier(.2,.8,.2,1)`.
  - Its `.meishi` gets an extra upward shadow `0 -1px 0 rgba(80,20,40,.06), 0 -3px 8px rgba(80,20,40,.07)`, so the strips read as separate cards.
- **Hint:** 「タップで上半分を表示 ・ 上にスワイプで全体表示」 sits absolutely at top 8u, in the empty `--reveal` space above the stack. It is shown only with ≥ 2 cards.
- **Peek** (`.peek`):
  - `transform: translateY(calc(var(--reveal) * -1 + var(--drag, 0px)))` slides the card up so its upper part, down to the name, shows. Set `touch-action:none` while peeked.
  - Only one card peeks at a time.
  - After the slide (~360 ms), `scrollIntoView({block:'nearest', behavior:'smooth'})` if it is still peeked.
- **`.dragging`:** `transition:none`.
- **`.is-lifted`:** `visibility:hidden`.

**Gestures** (pointer events; one helper `bindGestures(el, {canDrag, onDrag, onTap, onUp, onDown})`)
- **pointerdown:**
  - Ignore non-primary buttons, and **ignore a second finger while one is active**.
  - Record the start point.
  - If `canDrag()`, call `setPointerCapture` and add `.dragging`.
- **pointermove** (while dragging): `onDrag(dy)`.
- **pointerup:**
  - |dx| and |dy| < 10 → tap.
  - dy < −40 and vertical → swipe up.
  - dy > 40 and vertical → swipe down.
  - **pointercancel** means the browser scrolled: do nothing.
  - On a swipe, the card animates on from where the finger left it. Otherwise reset the drag (`onDrag(0)`).
- **Stack card rules:**
  - Tap on a behind card → peek it.
  - Tap on the front card, or on the card already peeked → lift.
  - Peeked card: drag follows the finger (`--drag`, max +80px); swipe up → lift; swipe down → un-peek.
- **Keyboard:** Enter/Space acts like a tap; Esc un-peeks.

**Lift** (full card view)
- **Layer:** a fixed full-screen `.lift-layer` (z-index 40, flex centred, padding 24px 18px, `touch-action:none`).
  - Its background fades from transparent to `rgba(42,20,28,.55)` when `.open`.
  - It holds `.lift-card` (width 100%, max 444px, `transform-origin:0 0`, `transition: transform .32s cubic-bezier(.2,.8,.2,1)`, with a big shadow `0 18px 50px rgba(20,5,10,.35)`).
  - Under it, the white hint 「タップで詳細 ・ 下にスワイプで戻す」 (opacity .85 when open).
- **FLIP animation, in:**
  1. Draw the card into the lift card.
  2. Show the layer.
  3. Measure the source card's rect.
  4. Set the lift card's transform (no transition) to `translate(dx,dy) scale(w ratio)` so it sits exactly over the source.
  5. Hide the source (`.is-lifted`), force a reflow, then remove the transform with the transition on.
  - Measure the lift card's **resting rect** with its transform temporarily set to `none` (and the transition off), then restore. Never measure while it is dragged or mid-animation.
- **On the lifted card:**
  - Tap → details sheet.
  - Drag follows the finger down (upward drag is resisted: dy/4).
  - Swipe down → put back.
  - Swipe up → spring back.
  - Tap on the dark background or the hint → put back.
  - Esc → put back.
  - Enter/Space → details.
- **Put back (`unlift`):**
  1. Un-peek.
  2. Measure where the source card rests (`transition:none` while measuring).
  3. Animate the lift card's transform to that rect, and fade the background.
  4. After 320 ms, hide the layer and show the source card again.
  5. Return keyboard focus to the source card.
  - `unlift(true)` does this instantly and also finishes any pending put-back.
  - **`render()` must call `unlift(true)` first**, so the layer never gets stuck, e.g. after bfcache.
- **Ghost click:** after a tap opens the lift layer or the details sheet, the browser fires a `click` at the same spot. **Ignore clicks on the lift backdrop and the sheet backdrop for 400 ms** after a gesture opens something.
- **New card highlight:** `?new={id}` (coming from a save):
  - Remove the parameter with `replaceState`.
  - If that card is the front card, play `.is-new`: a 0.9 s animation sliding it down 14px into place with a 4px `--rose-soft` ring. Then scroll it to the centre.
  - Otherwise peek it.

**Details sheet** (`<dialog class="sheet" id="detail">`)
- **Shape:** a bottom sheet. Full width up to 480px; max-height 92dvh; `margin:auto auto 0`; top corners radius 20px; `--blush` background; `overscroll-behavior:contain`.
- **Contents:** a grip bar (40×5px, `--rose-soft`), then the card drawn, then an info list with these rows (empty ones skipped):
  - 氏名 (as 「name（furigana）」)
  - ローマ字
  - 会社名
  - 部署
  - 役職
  - 電話 and 携帯 (links `tel:` + digits and `+` only, after toHalfWidth)
  - メール (`mailto:` + the validated email)
  - 交換日 (formatDate received)
  - 更新日 (only if it differs from 交換日)
- **Wallet `<select>`** (label 「ウォレット」): changing it moves the card; toast 「「{name}」に移動しました」, or 「移動できませんでした」 and reset.
- **Memo `<textarea maxlength=500>`:** label 「メモ（どこで会ったか など）」, placeholder 「例：12月の展示会で名刺交換」.
- **Buttons:** primary 「メモを保存」; then a row of danger 「削除」 and ghost 「閉じる」.
- **Behaviour:**
  - Open with `showModal()`, lock scroll, and scroll to the top.
  - **However the sheet closes** (button, backdrop, Esc): unlock scroll, autosave a changed memo (toast 「メモを保存しました」), and redraw the stack if anything changed.
  - 「メモを保存」 toasts only on real success. If the card is gone, toast 「この名刺は見つかりませんでした」.
  - 削除 asks `confirm('この名刺を削除しますか？\nこの操作は取り消せません。')`, closes only if the delete saved, then toasts 「名刺を削除しました」.

**Wallet actions**
- **Rename:** `askText` with title 「ウォレット名を変更」, value = current name, okLabel 「変更」. On success, redraw and toast 「名前を変更しました」.
- **Delete:** `confirm('「{name}」を削除しますか？' + (n ? '\n中の名刺（n枚）は「未分類」に移動します。' : ''))`.
  - Go to collection.html only if `deleteWallet` returned true; otherwise redraw.
- If the wallet no longer exists when a button is pressed (deleted in another tab), go to collection.html.

---

## 10. Things that must NOT happen (regression checklist)

1. **Data loss**
   - A failed save (storage full or private mode) navigates away or pretends it worked.
   - A damaged collection is overwritten without a `.bak` copy.
2. **Wallet deletion order:** deleting a wallet removes it before its cards are moved.
3. **Duplicates and sorting**
   - Two different people with the same name and company and no email get merged.
   - Spacing, letter case or full-width/half-width differences create duplicates.
   - A re-scanned card stays buried in the stack instead of coming to the front.
4. **Scanned data**
   - A scanned email such as `a@b.jp?bcc=x@y.com` ends up in a `mailto:` link.
   - Invisible or right-to-left characters survive in card text.
   - Cutting to a length splits an emoji.
   - `ー` in a name or email becomes `-`.
5. **Return key:** Return in the wallet-name box cancels instead of confirming.
6. **Camera**
   - It stays on after `video.play()` fails, after leaving the tab, or after the page is hidden.
   - Two scan loops run at once.
   - Switching tabs discards an unsaved result.
7. **Stack and sheet**
   - A tap falls through and immediately closes the sheet or the lift layer it just opened.
   - The lift layer gets stuck visible after back/forward navigation.
   - The put-back animation lands in the wrong place after a drag.
8. **Old iPhones:** cards break on iOS 15 (no container query units).
9. **Long text:** a very long company name pushes the contact lines off the card.
10. **Toasts:** a toast is hidden behind an open dialog.
11. **Scrolling:** the page scrolls behind an open dialog.
12. **Phone links:** iOS auto-links phone numbers as blue text inside the card.
13. **Long titles:** a long wallet name pushes the top bar off screen.

---

## 11. Acceptance tests

**Logic and storage**
- **QR round trip:**
  - A full Japanese card survives encode → QR → jsQR → `TextDecoder` → decode exactly.
  - So does a card with every field at its maximum length (about 1,270 bytes, QR version ~30).
- **decodeCard rejects** non-JSON, `v ≠ 1`, and a missing name or company.
- **Drawing is safe:** a name like `<img src=x onerror=…>` is drawn as plain text.
- **Matching:**
  - Adding the same card twice gives 1 item (`updated:true`).
  - 山田 太郎 / 山田　太郎 and Taro@A.jp / taro@a.jp match.
  - ﾀﾅｶ / タナカ match.
- **Wallets:**
  - Creating, renaming, moving and deleting work.
  - After deleting a wallet, its cards are in 未分類.
  - 未分類 can be neither renamed nor deleted.
  - The last wallet is remembered.
- **Simulated failures:** with `setItem` throwing, `addToCollection` returns null and `deleteWallet` returns false (the wallet still exists).

**Pages**
- **Headless screenshots at 390px width:** home, edit, collection, wallet stack, peek, lift, details sheet, exchange QR, scan result with the change list. Nothing overlaps or overflows.
- **Phone:**
  - Scanning a QR shown on another screen saves the card into the chosen wallet and lands on the wallet page with the new card highlighted.
  - Swiping and tapping feel natural, and the page still scrolls when you drag over the stack.

---

## 12. Deliverable

Output every file listed in section 3 in full: HTML, the complete `css/style.css`, and all JavaScript. For the two libraries, say exactly which npm version to download into `lib/`. The app must work by opening it from any static server, including GitHub Pages under a sub-path (use relative links only).
