噜噜家 · 室内地图和我们自己画的物件

山谷外面的地图在 maps/valley/（Kristie 画的）。这里放的是：

- tent.tmx             帐篷里面，9×7 格，每格 32×32
- house_1f.tmx / house_2f.tmx  小屋的一楼客厅、二楼卧室，16×11 格
- room.tsx/.png        房间地面格子：地板 floor、后墙 wall、侧墙和前墙 edge、帐篷布 canvas、草编地垫 mat
                       （后墙、侧墙、帐篷布不能走；游戏里的房间是代码按这些格子画出来的）
- lulu_objects.tsx     我们画的物件：帐篷、两层小屋、稻草人、鸭子、全部家具
- objects/             物件图片，由 valley/scripts/draw_objects.py 生成；改了画法跑 npm run objects

房间的 Logic 图层
- exit                 一楼门口 / 帐篷门口，走进去回到山谷
- stairs               楼梯，属性 to=1f / 2f
- spawn                进房间时站的位置，属性 from=outside / 1f / 2f（从哪里来）
- block                床、楼梯这些大家具占的地

物件和 Logic 区域可以加属性 home=tent / cottage / house（多个用逗号隔开），
游戏只显示和现在的家对得上的那些；没有这个属性的一直都在。
