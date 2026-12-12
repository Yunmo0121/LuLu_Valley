# 模块索引

按玩法找代码。只列已经有的模块；采矿、NPC 等以后真的开始做时再加。

| 模块 | 网页版 `valley/src/` | Godot 版 `godot/` | 测试 |
|---|---|---|---|
| core 启动、存档、时间 | `main.ts`、`logic/storage.ts`、`logic/clock.ts` | `src/core/game.gd` | `logic/*.test.ts`、`tests/test_logic.gd` |
| world 地图、走路、天气光照（HD-2D 草地：`src/world/hd2d/meadow.gd`） | `map/`、`scenes/WalkScene.ts`、`scenes/ValleyScene.ts`、`scenes/light.ts`、`scenes/weather.ts`、`scenes/ambient.ts`、`look/` | `src/world/`（含 `map/`、`hd2d/`）、`src/scenes/` | `map/*.test.ts`、`tests/test_map.gd`、`tests/test_hd2d.gd` |
| player 两只噜 | `sprites.ts`、`scenes/WalkScene.ts`（跟随、领路） | `src/player/` | `walk.test.ts` |
| farming 山谷田地、Farm | `logic/farm.ts`、`logic/crops.ts`、`farm/`、`scenes/FarmScene.ts` | `src/farming/garden.gd`、`src/farming/farm_save.gd` | `logic/*.test.ts`、`farm/logic.test.ts` |
| fishing 钓鱼 | `scenes/fishing.ts`、`map/pond.ts` | `src/fishing/fishing3d.gd` | `map/pond.test.ts` |
| buildings 家、杂货铺、风车房、餐厅 | `map/home.ts`、`map/wheatShop.ts`、`map/windmill.ts`、`map/restaurant.ts`、`scenes/HouseScene.ts` 等室内场景、`windmill/` | `src/scenes/tent.*`、`src/buildings/windmill_room.gd`、`src/buildings/shop_room.gd`、`src/scenes/windmill_*.tscn`、`src/scenes/shop.tscn` | 对应 `map/*.test.ts` |
| minigames 小游戏 | `kitchen.ts`（打开三个小游戏）、`map/entrances.ts`（气球站、矿洞） | — | — |
| inventory 背包、钱包、仓库 | `hud.ts`、`farm/trade.ts`、`windmill/` | `src/inventory/`（存档、钱包、风车房存取，和网页共用） | `windmill/store.test.ts`、`tests/test_windmill.gd`、`tests/test_garden.gd` |
| ui 界面 | `hud.ts`、`farm/ui.ts`、`style.css`、`i18n/` | `src/ui/store_panel.gd`、`src/ui/shop_panel.gd` | — |
| audio 声音 | `sound.ts` | `src/audio/sound.gd` | — |
| assets 素材 | `../maps/`、`../assets/`、`valley/scripts/`（生成） | `art/`、`assets/`、`tools/` | — |
| docs | `../docs/` | `README.md` | — |

文件路径以仓库为准；新增文件时顺手更新这张表。
