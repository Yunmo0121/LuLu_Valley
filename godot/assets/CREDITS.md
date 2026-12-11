# 第三方素材

这里的素材都来自 OpenGameArt 上的 **CC0**（公共领域贡献，可以随意使用、修改、商用，不要求署名）。这里还是照样写下来源，也是对作者的感谢。

原包不放在仓库里。要重新生成，把三个包解压到同一个文件夹，然后运行 `python3 -I godot/tools/import_assets.py <文件夹>`。

| 包 | 作者 | 地址 | 用了什么 | 放在哪 |
|---|---|---|---|---|
| 16x16 Food | AntumDeluge | https://opengameart.org/content/16x16-food | 水果、蔬菜、菜肴、甜点图标，共 75 个 | `items/food/` |
| Tiny Farm | Kenney（kenney.nl） | https://opengameart.org/content/tiny-farm | 浇水壶、铲子、斧头、镰刀、水桶，种子袋、牛奶、鸡蛋、干草、向日葵，鸡、牛、羊 | `items/tools/`、`items/farm/`、`animals/` |
| Idylwild's Foliage Pack | Idylwild | https://opengameart.org/content/idylwilds-foliage-pack | 10 种花丛，篝火（4 帧） | `nature/` |

## 改过什么

全部用 `godot/tools/restyle.py` 处理过：黑色描边换成从里面颜色推出来的暖棕色，暗处偏一点薰衣草紫，整体提亮，半透明的地影去掉。目的是和 Kristie 的柔和画风放在一起不突兀。

## 春天山谷（HD-2D 原型）

只用了上面 Idylwild 的花丛。其余都是 Kristie 的原画或我们用脚本画的，没有第三方模型，详见 `docs/HD2D.md`。

## 还没定的

- 三种动物（鸡、牛、羊）是占位，描边偏灰，也比两只噜小，等做牧场那一章再换。
- 工具图标 16×16，放进工具栏要不要放大，等做界面时再定。

## 看过但没收的

- Idylwild 的树和灌木、Overworld Grass Biome：质感太细太暗，和 Kristie 圆润的树不是一个画风。
- Kenney Tiny Creatures：黑粗描边、全是怪物。
- Pixel Fishes（240 种）：大多是海鱼，我们的是淡水湖，等老汤那一章再挑。
- Kenney Fish Pack、Melle 的 Farming Set：风格和我们的差得比较远。
