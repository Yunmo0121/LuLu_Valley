# 噜噜山谷小游戏 × 山谷钱包 — 接入说明

> 给 Claude Code / Codex：开发噜噜山谷时，按这份说明接入捞金子小游戏的金币。

## 1. 文件放哪里

- 小游戏是一个独立文件：`minigames/gold-rush/index.html`、`minigames/adventure/index.html`
- 必须和山谷放在**同一个 GitHub Pages 网站**下（同一个 origin），这样两边能读到同一份 `localStorage`。

## 2. 山谷钱包（Valley Wallet）

| 项 | 值 |
|---|---|
| 存储位置 | `localStorage` |
| Key | `luluValley:wallet:<玩家名>` |
| 玩家名 | `李耘噜`、`叶炜噜` |
| Value | 整数金币，字符串形式存储，例如 `"1350"` |

- 每个小游戏每局结束时：`wallet += 本局金币`（游戏内已实现）。
- 山谷里花钱（买种子、盖房子等）时：读出余额 → 检查够不够 → 写回 `余额 - 花费`。
- 读写都要包在 `try/catch` 里，读不到就当作 `0`。

```js
const WKEY = p => 'luluValley:wallet:' + p;
function getWallet(p){ try { return +localStorage.getItem(WKEY(p)) || 0 } catch(e){ return 0 } }
function spend(p, cost){
  const now = getWallet(p);
  if (now < cost) return false;          // 钱不够
  try { localStorage.setItem(WKEY(p), now - cost) } catch(e){ return false }
  return true;
}
```

> 山谷以后自己的金币（卖菜、卖动物产品）也统一存到这个 key，不要另开一套钱。

## 3. 用 iframe 嵌入时的实时通知

如果山谷用 `<iframe>` 打开小游戏，每局结束时游戏会发一条消息：

```js
{ source: 'lulu-gold-rush' 或 'lulu-adventure', type: 'deposit',
  player: '李耘噜', coins: 1350, level: 3, wallet: 4200 }
```

山谷监听它来刷新钱包显示、播放入账动画：

```js
window.addEventListener('message', e => {
  const d = e.data;
  if (d && (d.source === 'lulu-gold-rush' || d.source === 'lulu-adventure') && d.type === 'deposit') {
    refreshWalletUI(d.player, d.wallet);   // 钱已经存好了，这里只更新界面
  }
});
```

**注意：** 钱包已经由小游戏写入，收到消息后**不要再加一次**，否则金币会翻倍。

## 4. 小游戏里的其他本地数据

- `luluGold:<玩家名>`：捞金子的最高分，只属于小游戏，山谷不需要动。
