噜噜家 Lulu Home · Tiled 地图

打开方法
用 Tiled 打开 lulu_home.tmx。.tmx、两个 .tsx、lulu_ground.png 和 objects 文件夹要放在一起。

文件说明
- tent.tmx             帐篷里面，9×7 格
- house_1f.tmx / house_2f.tmx  小屋的一楼客厅、二楼卧室，16×11 格
- room.tsx/.png        房间地面格子：地板 floor、后墙 wall、侧墙和前墙 edge、帐篷布 canvas、草编地垫 mat

三种家
帐篷、一层小屋、两层小屋放在地图同一个位置。物件和 Logic 区域可以加属性 home=tent / cottage / house
（多个用逗号隔开，比如 cottage,house），游戏只显示和现在的家对得上的那些；没有这个属性的一直都在。
- lulu_home.tmx        地图本体，48×32 格，正交（斜上方俯视），每格 32×32
- lulu_ground.tsx/.png 地面格子：草地、带花草地、水、耕地、小路、山顶、草坡、远景、石崖
                       （游戏里的地面是代码按这些格子重新画的，这里的颜色只用来看位置）
- lulu_objects.tsx     物件图片集合，图片在 objects/，由 valley/scripts/draw_objects.py 生成

地面格子
- 山顶 hill、草坡 slope、石崖 cliff、远景 far、水 water：不能走
- 草坡和石崖都画在山顶下面，两格高最好看；石崖只用在一两处，其余用草坡
- 远景放在地图最上面，游戏里画成天空和远山

图层
- Ground   地面（Tile Layer）
- Decor    贴地的东西：花丛、荷叶、拱桥、码头、野餐垫（不挡路，总在角色下面）
- Objects  房子、树、风车、稻草人、温室、栅栏等（会挡住脚下那一小条地，按底边前后遮挡）
- Logic    游戏逻辑（默认隐藏）：
           farm_li / farm_ye  两块田，3×2 格，属性 owner=li / ye
           house、greenhouse  type=block：房子和温室占的地，不能走
           bridge、dock       type=walkable：桥和码头，水上也能走
           door_home          小屋的门，target=house_interior
           spawn_li / spawn_ye 两只噜的出生点
           mailbox_home       信箱位置
           ducks              鸭子一家绕着游的中心点
           pasture            牧场区域，unlock=chapter2（还没用）
           door_out           从屋里出来时站的位置

房间的 Logic 图层
- exit                 一楼门口，走进去回到山谷
- stairs               楼梯，属性 to=1f / 2f
- spawn                进房间时站的位置，属性 from=outside / 1f / 2f（从哪里来）
- block                床、楼梯这些大家具占的地

注意
- 物件的落脚点在图片底部中间（objectalignment=bottom）。
- 改了 objects/ 里的图，跑一次 npm run objects，图块集里的尺寸会自动同步。
