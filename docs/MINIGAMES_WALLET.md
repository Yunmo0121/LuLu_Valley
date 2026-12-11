# 噜噜山谷小游戏 × 山谷钱包 — 接入说明

> 开发噜噜山谷时，按这份说明接入三个小游戏的金币。

## 1. 文件放哪里

- 每个小游戏是一个独立文件：`minigames/gold-rush/index.html`（捞金子）、`minigames/adventure/index.html`（橘子炮大冒险）、`minigames/kitchen/index.html`（噜闹厨房）
- 必须和山谷放在**同一个 GitHub Pages 网站**下（同一个 origin），这样两边能读到同一份 `localStorage`。

## 2. 山谷钱包（Valley Wallet）

| 项 | 值 |
|---|---|
| 存储位置 | `localStorage` |
| Key | `luluValley:wallet:<玩家名>` |
| 玩家名 | `李耘噜`、`叶炜噜` |
| Value | 整数金币，字符串形式存储，例如 `"1350"` |

- 每个小游戏每局结束时：`wallet += 本局金币`（游戏内已实现）。
- 噜闹厨房双人模式：当天金币两个噜平分，各自存进自己的钱包。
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

> 山谷以后自己的金币（卖菜、卖动物产品）也统一存到这个 key，不要另开一套钱。Farm买种子、卖菜、领任务奖励就是这样做的（`valley/src/scenes/FarmScene.ts`）。

## 3. 用 iframe 嵌入时的实时通知

如果山谷用 `<iframe>` 打开小游戏，每局结束时游戏会发一条消息：

```js
{ source: 'lulu-gold-rush' | 'lulu-adventure' | 'lulu-kitchen', type: 'deposit',
  player: '李耘噜', coins: 1350, level: 3, mode: 'solo', wallet: 4200 }
```

| source | 游戏 | `coins` | `level` | `mode` |
|---|---|---|---|---|
| `lulu-gold-rush` | 捞金子 | 本局分数 | 第几关 | `solo` / `versus` |
| `lulu-adventure` | 橘子炮大冒险 | 本局捡到的金币 | 第几关 | `solo` / `coop` |
| `lulu-kitchen` | 噜闹厨房 | 本人分到的金币（双人时是一半） | 第几天 | `solo` / `coop` |

双人模式下，每个玩家各发一条消息。

山谷监听它来刷新钱包显示、播放入账动画：

```js
window.addEventListener('message', e => {
  const d = e.data;
  const SOURCES = ['lulu-gold-rush', 'lulu-adventure', 'lulu-kitchen'];
  if (d && SOURCES.includes(d.source) && d.type === 'deposit') {
    refreshWalletUI(d.player, d.wallet);   // 钱已经存好了，这里只更新界面
  }
});
```

**注意：** 钱包已经由小游戏写入，收到消息后**不要再加一次**，否则金币会翻倍。

## 4. 小游戏里的其他本地数据

这些 key 只属于各自的小游戏，山谷不需要动：

- `luluGold:<玩家名>`：捞金子的最高分。
- `luluAdv:<玩家名>`：橘子炮大冒险的最高分。
- `luluKitchen:best:<第几天>`：噜闹厨房每一天的最高分。
