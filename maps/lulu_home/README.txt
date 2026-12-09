噜噜家 Lulu Home · Tiled 地图

打开方法
1. 解压整个文件夹，保持里面的文件位置不变（.tmx、两个 .tsx、lulu_ground.png 和 objects 文件夹要放在一起）。
2. 用 Tiled 打开 lulu_home.tmx。

文件说明
- lulu_home.tmx        地图本体，30×30 格，2.5D 菱形格子，每格 64×32
- lulu_ground.tsx/.png 地面素材：草地、深色草地、带小花的草地、水、带波光的水、耕地、小路、山崖顶
- lulu_objects.tsx     物件素材（图片集合）：两栋房子、山坡上的小屋、樱花树和秋千、松树、圆树、灌木、石头、
                       踏脚石、小花、荷叶、栅栏、小羊、草棚、木桥、山崖、瀑布、信箱、胡萝卜木牌、小橘子木牌
- objects/             物件图片
- preview.png          整张地图的预览图

图层
- Ground   地面（Tile Layer），用 Stamp Brush 刷地面
- Decor    贴地的小东西：踏脚石、荷叶、小花
- Objects  房子、树、栅栏、小羊等，在 Tiled 里拖动就能换位置
- Logic    游戏逻辑（默认隐藏）：
           farm_li / farm_ye  两块田，属性 owner=li / ye，farmable=true
           door_home          小屋的门，target=house_interior
           pasture            牧场区域，unlock=chapter2
           spawn_li / spawn_ye 两只噜的出生点
           mailbox_home       信箱位置
           bridge             type=walkable：木桥下面的水格子可以走过去

注意
- 地面素材还没有设置 Terrain（Wang）过渡，水和草地之间是直接拼接的。
- 物件用的是图片集合（Collection of Images），对齐方式是 bottom：物件的落脚点在图片底部中间。
