# 素材来源

| 文件夹 | 内容 | 作者 / 来源 | 备注 |
|---|---|---|---|
| `assets/characters/` | 李耘噜：正面、三视图 + 侧面 4 帧走路、表情；叶炜噜：正面、侧面、背面 | Kristie | 高清原图，进游戏前要缩成统一尺寸的像素精灵 |
| `assets/crops/` | 十样作物，每张一排 4 个生长阶段 | Kristie | 带相框，要切成单独的 4 帧、去相框、透明底；有的已去黑底 |
| `assets/residents/` | 12 位居民（含团子出门装），透明底 | Kristie | 文件名用居民名 |
| `valley/src/assets/sprites/` | 山谷里用的小精灵：李耘噜、叶炜噜（72 像素高），西瓜、芒果各 4 个生长阶段（48×48 一格） | Kristie 原画，用 `valley/scripts/make_sprites.py` 缩小、去相框、去底色 | 原画改了就重新跑 `npm run sprites` |
| `assets/concept/` | 噜噜家两版、小镇广场概念图 | Kristie | 只做参考，不直接进游戏 |
| `maps/lulu_home/` | 噜噜家 Tiled 地图、地面图块 | 项目内生成 | 游戏里的地面由代码按 `look.json` 重新画，地面图块只在 Tiled 里看位置用 |
| `maps/lulu_home/objects/` | 室内家具（窗帘窗户、圆窗、挂衣架、画、壁炉、楼梯、地毯、圆桌、书柜、洗衣篮、坐墩、盆栽、地垫、双人床、床头柜、衣柜）；小屋、风车（塔身和叶片）、稻草人、温室、路灯、路牌、信箱、野餐垫和篮子、码头、拱桥、瀑布、荷叶、鸭子、栅栏、各种树、灌木、石头、花丛 | `valley/scripts/draw_objects.py` 画的 | 跑 `npm run objects` 重新生成；田边两块木牌还是早期占位图。以后可以换成 Kristie 画的同名图片 |
| `minigames/*` | 三个小游戏，角色精灵内嵌在文件里 | 项目内生成，角色画像来自 Kristie | |

所有原画只用于本项目，请勿另作他用。
