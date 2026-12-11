# 素材来源

| 文件夹 | 内容 | 作者 / 来源 | 备注 |
|---|---|---|---|
| `assets/characters/` | 李耘噜：正面、三视图 + 侧面 4 帧走路、表情；叶炜噜：正面、侧面、背面 | Kristie | 高清原图，进游戏前要缩成统一尺寸的像素精灵 |
| `assets/crops/` | 十样作物，每张一排 4 个生长阶段 | Kristie | 带相框，要切成单独的 4 帧、去相框、透明底；有的已去黑底 |
| `assets/residents/` | 12 位居民（含团子出门装），透明底 | Kristie | 文件名用居民名 |
| `valley/src/assets/sprites/` | 山谷里用的小精灵：李耘噜、叶炜噜的正面、背面、侧面（72 像素高），李耘噜侧面走路 4 帧，西瓜、芒果各 4 个生长阶段（32×32 一格） | Kristie 原画（`li_turnaround_walk.png`、`ye_front.png`、`ye_side.png`、`ye_back.png` 和作物图），用 `valley/scripts/make_sprites.py` 切开、缩小、去底色和地上的影子 | 原画改了就重新跑 `npm run sprites` |
| `assets/concept/` | 噜噜家两版、小镇广场概念图 | Kristie | 只做参考，不直接进游戏 |
| `maps/valley/` | 山谷 Tiled 地图：草地、草坡、小路、河、桥、田、瀑布图块，小屋、树、风车、栅栏、路牌、石头、炊烟 | Kristie | 四周石墙改画成草坡（`cliffs.png`，形状没变，坡面明暗由 `valley/scripts/grass_banks.py` 画）；去掉了右边的小屋 |
| `maps/luhome/` | 噜家（帐篷里面）：整张室内原画、11 块遮挡图、预览图和原设计图；`maps/valley/assets/lu_home.png` 帐篷外观（「噜家」旗子） | LuHome_Tiled_V2 包 | 原样使用，没有重画或缩放；只把地图里的对象类型改成游戏用的名字；房间外的背景色改成深暖色 |
| `maps/lulu_home/` | 一层 / 两层小屋的室内地图、房间地面格子 | 项目内生成 | 房间地面由代码按 `look.json` 画 |
| `maps/lulu_home/objects/` | 两层小屋、稻草人、鸭子；小屋室内家具 | `valley/scripts/draw_objects.py` 画的 | 跑 `npm run objects` 重新生成 |
| `arcade/` | 入口页的湖边和山谷全景 | 都是游戏画面截图：湖边是开始画面（黄昏），由 `valley/src/look/lake.ts` 用代码画 | 画面改了就重新截 |
| 开始画面的湖边 | 天空、远山、树林、湖、码头、草丛 | `valley/src/look/lake.ts` 用代码画，颜色在 `valley/src/data/lake.json`；构图的感觉参考了 Cast n Chill，没有用它的素材 | |
| 字体 | Pixelify Sans、站酷快乐体、霞鹜文楷 Screen | npm：`@fontsource/pixelify-sans`、`@fontsource/zcool-kuaile`（OFL）、`lxgw-wenkai-screen-webfont`（OFL） | 跟着山谷打包成 `valley/fonts.css` |
| 音乐和音效 | 背景音乐、脚步、种田、收获、开门 | `valley/src/sound.ts` 用 Web Audio 实时合成，没有音频文件 | |
| `godot/art/`、`godot/data/` | Godot 版用的地图、小图、字体和数据 | 全部是从 `maps/`、`valley/src/assets/sprites/`、`valley/src/data/`、`valley/src/i18n/text.json` 和字体 npm 包复制来的（`godot/tools/sync.py`），不是新素材 | 改原件，再同步 |
| `godot/assets/` | Godot 版用的第三方素材：食物图标、农具、动物、花丛、篝火 | OpenGameArt 上的 CC0 包，详见 `godot/assets/CREDITS.md` | 用 `godot/tools/import_assets.py` 筛选并调色（`restyle.py`），不是原样 |
| `maps/farm/` | Farm：底图（按钮和招牌画在里面）、12 块地的原状态和空田补丁、种子按钮、界面切片、Tiled 地图、预览图 | 你们给的 Farm_Pastel_Tiled 包（低饱和版），原样放进来 | `crops/` 是 `valley/scripts/make_farm_crops.py` 从这些原画里抠出来的生长帧 |
| `maps/windmill/` | 风车房：整张外观、一层工具间和二层仓库原画、拆好的家具和农具小图、Tiled 示例地图、原图 | 你们给的 Lulu_Valley_Windmill_Tiled_V2 包，原样放进来 | `Windmill1F.tmx`、`Windmill2F.tmx` 是我们按游戏写的室内地图（可走区域、楼梯、出口、工作台和货架） |
| `maps/wheat_shop/` | 小麦杂货铺：整张外观、室内原画和拆好的家具小图、Tiled 示例地图、原图 | 你们给的 Lulu_Valley_Wheat_Shop_Tiled 包，原样放进来 | `WheatShop.tmx` 是我们按游戏写的室内地图（可走区域、出口、柜台） |
| `maps/pond/` | 池塘：完整原画、水面、浮标动画、鱼、码头和植物小图、Tiled 示例地图 | 你们给的 Lulu_Valley_Pond_Tiled 包，原样放进来 | `pond_base.png` 是 `valley/scripts/make_pond_base.py` 去掉画上鱼线和浮标的底图，其余像素没动 |
| `maps/trees/` | 绿树和海棠树 | 你们给的图（`trees_original.webp`，原样保存） | `tree_green.png`、`tree_haitang.png` 是 `valley/scripts/make_trees.py` 按原图 8 像素的格子缩回原本像素大小切出来的，没有重画 |
| `maps/river/` | 河流和小桥：整张原画、桥的切图草稿、原图细节 | 你们给的 Lulu_Valley_River_Bridge_Tiled 包，原样放进来 | 山谷第二版只从原画里切出小桥（`maps/valley/v2/bridge*.png`，由 `valley/scripts/make_valley.py` 生成） |
| `maps/roads/` | 道路：泥巴路、石头路、木板路图块，草丛、小石头 | 你们给的 Valley_Roads_Tiled 包，原样放进来 | 山谷第二版的泥土路取的是 `dirt_ew.png` 的土色纹理（`maps/valley/v2/paths.png`） |
| `maps/kitchen/` | 噜噜餐厅：易拉罐餐厅外观、原图、Tiled 示例 | 你们给的 LuluKitchen_Tiled 包，原样放进来 | `restaurant_valley.png` 是 `valley/scripts/make_restaurant.py` 裁边缩小的版本 |
| `minigames/*` | 三个小游戏，角色精灵内嵌在文件里 | 项目内生成，角色画像来自 Kristie | |

所有原画只用于本项目，请勿另作他用。
| `maps/valley/v2/` | 山谷第二版的地面图：路、菜地、小溪和池塘、小桥 | 由 `valley/scripts/make_valley.py` 从上面几个包和 Kristie 的翻土图块生成，没有新画的东西 | 不要手改，改脚本里的形状再生成 |
| `maps/entrances/` | 橘子热气球旅行站、黄金矿洞两张入口原画 | 你们给的 Lulu_Adventure_Entrances_Godot 包（原画、去残影版、说明和预览） | `*_valley.png` 由 `valley/scripts/make_entrances.py` 裁边、缩小生成 |
