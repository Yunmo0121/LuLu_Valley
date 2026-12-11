# 噜噜山谷 · 两个小游戏入口

Godot 4.x 2D 素材与场景。将本文件夹内容复制到项目 res://lulu_entrances/（目录名称必须一致）。实例化 orange_adventure.tscn 或 gold_mining.tscn。原画 1536×1024 RGBA，assets 仅将 alpha<16 的外围残影设为透明；未重绘。默认显示宽128逻辑像素，可整体缩放。

将玩家加入 player 组，确保玩家碰撞层包含 layer 1；根据项目调整碰撞层。把入口节点置于启用 y_sort_enabled 的地图父节点下，与玩家同级排序。碰撞矩形、入口及返回点为建议坐标，需实际检查。靠近后按 ui_accept 发出 enter_requested 信号，连接到现有场景管理器；触屏可调用 request_enter()。不包含小游戏代码，不自动切换场景。若为3D项目，直接复用 PNG，改用 Sprite3D、StaticBody3D、Area3D。

未在 Godot 编辑器运行测试。原始 PNG 在 originals 中。
