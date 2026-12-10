# 噜噜山谷开发日志 Devlog

每个阶段做完写一篇，记录这一步**加了什么、数据怎么流动、为什么这样设计**。
阶段的划分见 [`../ROADMAP.md`](../ROADMAP.md)。

| 阶段 | 一句话 | 日志 |
|---|---|---|
| 0 | 三个单文件小游戏 + 入口页上线，共用一个浏览器本地钱包 | [stage-0.md](stage-0.md) |
| 1 | Phaser 山谷雏形：读 Tiled 地图、走路找路、按真实时间给对方种西瓜和芒果 | [stage-1.md](stage-1.md) |
| 1.5 | 画面：换成斜上方俯视，按参考图重摆地图，逐像素画地面，重画物件，加动态效果，只做电脑版 | [stage-1.5.md](stage-1.5.md) |
| 1.6 | 家和室内：帐篷 → 一层小屋 → 两层小屋，进屋、上下楼，室内外共用一套走路逻辑 | [stage-1.6.md](stage-1.6.md) |
| 1.7 | 换成 Kristie 画的 Tiled 山谷：图块地面、碰撞图层、动画，三块大田，石墙换草坡 | [stage-1.7.md](stage-1.7.md) |
| 1.8 | 噜家：帐篷里面用整张原画，4:1 像素比例，遮挡、多边形可走范围，和预览逐像素一致 | [stage-1.8.md](stage-1.8.md) |
| 1.9 | 走路更自然：转身和走路帧、起步停下的缓冲、跟随、走直线、镜头平滑、点击小圈、土尘 | [stage-1.9.md](stage-1.9.md) |
| 1.10 | 画面和氛围：字体、界面、天色、帐篷灯光、草坡、转场、音乐音效、入口页 | [stage-1.10.md](stage-1.10.md) |
| 1.11 | 标志画面：湖边开始画面、入口页、山谷调色、雨和雾 | [stage-1.11.md](stage-1.11.md) |
| G1 | Godot 实验 Demo：读同一份地图，三种视角，灯光、倒影、天气、转场，网页导出 | [stage-g1.md](stage-g1.md) |

## 现在的整体结构

```mermaid
flowchart LR
  subgraph site["GitHub Pages：yunmo0121.github.io/LuLu_Valley/（同一个 origin）"]
    arcade["index.html<br/>入口页 · 小游戏机"]
    gr["minigames/gold-rush/<br/>捞金子"]
    adv["minigames/adventure/<br/>橘子炮大冒险"]
    kit["minigames/kitchen/<br/>噜闹厨房"]
    valley["valley/<br/>山谷本体（Phaser）"]
  end
  ls[("浏览器 localStorage<br/>luluValley:wallet:李耘噜<br/>luluValley:wallet:叶炜噜")]
  arcade --> gr & adv & kit
  arcade --> valley
  gr & adv & kit -- "每局结束 +金币" --> ls
  valley -- "读余额" --> ls
  valley -- "田和背包" --> save[("localStorage<br/>luluValley:save")]
  tiled["maps/lulu_home/<br/>Tiled 地图"] --> valley
```

## 每篇的格式

1. **目标**：这个阶段要做到什么，对应 ROADMAP 哪几条。
2. **文件清单**：新增 / 修改了哪些文件，每个文件管什么。
3. **数据怎么流动**：一张 Mermaid 图，再按顺序用几句话讲一遍。
4. **为什么这样设计**：每个决定写成「选了什么 / 还考虑过什么 / 为什么选这个 / 代价是什么」。
5. **怎么验证的**：跑了哪些测试、手动检查了什么；没做的也照实写。
6. **还欠着的事**：已知的问题和以后要改的地方。
