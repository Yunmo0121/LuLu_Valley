class_name MapView
extends Node2D

const WATER := "Water"
const FALLS := "Waterfall"
# no blob shadow under these
const NO_SHADOW := ["lu_home", "house", "cottage", "windmill", "smoke", "fence", "sign"]
const SWAY := ["tree", "pink_tree"]
# trees throw a long shadow instead of a blob
const TALL := ["tree", "pink_tree"]

var map: TmxMap
var world: Node2D
var water_mask: Texture2D
var _shadow_tex: Texture2D


func build(m: TmxMap, no_shadow: Array = NO_SHADOW) -> void:
	map = m
	_shadow_tex = _ellipse()
	var under := Node2D.new()
	under.z_index = -10
	add_child(under)
	for p in m.pictures:
		var s := Sprite2D.new()
		s.texture = load(p.image)
		s.centered = false
		s.position = Vector2(p.x, p.y)
		s.scale = Vector2.ONE / m.scale
		under.add_child(s)
	_bake_layers(under)
	for d in m.decor:
		under.add_child(_thing(d, false))
	world = Node2D.new()
	world.y_sort_enabled = true
	add_child(world)
	for o in m.objects:
		var shaded: bool = not o.props.has("overlayOnly") and not no_shadow.any(func(n): return o.name.begins_with(n))
		world.add_child(_thing(o, shaded))


func _bake_layers(parent: Node2D) -> void:
	var size := Vector2i(m_size())
	var below := Image.create(size.x, size.y, false, Image.FORMAT_RGBA8)
	var water := Image.create(size.x, size.y, false, Image.FORMAT_RGBA8)
	var falls := Image.create(size.x, size.y, false, Image.FORMAT_RGBA8)
	var above := Image.create(size.x, size.y, false, Image.FORMAT_RGBA8)
	var target := below
	for l in map.layers:
		if not l.visible or l.name.begins_with("Collision") or l.name == "Ground" and map.pictures:
			continue
		var into := target
		if l.name == WATER:
			into = water
			target = above
		elif l.name == FALLS:
			into = falls
		_draw_layer(l.data, into)
	parent.add_child(_sprite(below))
	if not water.is_invisible():
		water_mask = ImageTexture.create_from_image(water)
		var w := _sprite(water)
		w.material = _shader("res://src/world/water.gdshader")
		parent.add_child(w)
	if not falls.is_invisible():
		var f := _sprite(falls)
		f.material = _shader("res://src/world/falls.gdshader")
		parent.add_child(f)
	parent.add_child(_sprite(above))


func m_size() -> Vector2:
	return map.pixel_size()


func _draw_layer(data: PackedInt32Array, into: Image) -> void:
	var sheets := {}
	for i in data.size():
		var gid := data[i]
		if gid == 0:
			continue
		var sheet := _sheet_of(gid)
		if sheet.is_empty():
			continue
		if not sheets.has(sheet.image):
			sheets[sheet.image] = (load(sheet.image) as Texture2D).get_image()
			sheets[sheet.image].convert(Image.FORMAT_RGBA8)
		var n: int = gid - sheet.firstgid
		var src := Rect2i((n % sheet.columns) * sheet.tile_width, (n / sheet.columns) * sheet.tile_height, sheet.tile_width, sheet.tile_height)
		var at := Vector2i((i % map.width) * int(map.tile_width), (i / map.width) * int(map.tile_height))
		into.blend_rect(sheets[sheet.image], src, at)


func _sheet_of(gid: int) -> Dictionary:
	for s in map.sheets:
		if gid >= s.firstgid and gid < s.firstgid + s.count:
			return s
	return {}


func _sprite(img: Image) -> Sprite2D:
	var s := Sprite2D.new()
	s.texture = ImageTexture.create_from_image(img)
	s.centered = false
	return s


func _shader(path: String) -> ShaderMaterial:
	var m := ShaderMaterial.new()
	m.shader = load(path)
	return m


# node sits on the sort line, sprite hangs from its bottom centre
func _thing(o: Dictionary, shaded: bool) -> Node2D:
	var tile: Dictionary = map.tiles[o.gid]
	var tex: Texture2D = load(tile.image)
	var sort_y: float = float(o.props.sortY) / map.scale if o.props.has("sortY") else o.y
	var node := Node2D.new()
	node.name = o.name
	node.position = Vector2(o.x, sort_y)
	var s := Sprite2D.new()
	s.texture = tex
	s.centered = false
	s.scale = Vector2(o.width, o.height) / tex.get_size()
	s.position = Vector2(-o.width / 2.0, o.y - sort_y - o.height)
	if SWAY.any(func(n): return o.name.begins_with(n)):
		s.material = _shader("res://src/world/sway.gdshader")
		(s.material as ShaderMaterial).set_shader_parameter("phase", o.x * 0.05)
	if map.anims.has(o.gid):
		_animate(s, map.anims[o.gid])
	if shaded and TALL.any(func(n): return o.name.begins_with(n)):
		node.add_child(_long_shadow(tex, s, o, sort_y))
	elif shaded:
		var pad := tex.get_height() - tex.get_image().get_used_rect().end.y
		var shadow := Sprite2D.new()
		shadow.texture = _shadow_tex
		shadow.modulate = Color(0.18, 0.3, 0.32, 0.22)
		shadow.scale = Vector2(o.width * 0.6, o.width * 0.2) / 16.0
		shadow.position = Vector2(0, o.y - sort_y - pad * s.scale.y - 1)
		shadow.z_index = -1
		node.add_child(shadow)
	node.add_child(s)
	return node


# The sprite flattened and sheared along the ground, away from the sun at the top left.
func _long_shadow(tex: Texture2D, s: Sprite2D, o: Dictionary, sort_y: float) -> Sprite2D:
	var pad := tex.get_height() - tex.get_image().get_used_rect().end.y
	var shadow := Sprite2D.new()
	shadow.texture = tex
	shadow.centered = false
	shadow.offset = Vector2(-tex.get_width() / 2.0, -(tex.get_height() - pad))
	shadow.scale = Vector2(s.scale.x, -s.scale.y * 0.4)
	shadow.skew = -0.8
	shadow.modulate = Color(0.14, 0.22, 0.34, 0.2)
	shadow.position = Vector2(0, o.y - sort_y - pad * s.scale.y)
	shadow.z_index = -1
	return shadow


func _animate(s: Sprite2D, anim: Dictionary) -> void:
	var frames: Array = anim.frames.map(func(g): return load(map.tiles[g].image))
	var t := Timer.new()
	t.wait_time = anim.ms / 1000.0
	t.autostart = true
	var i := [0]
	t.timeout.connect(func():
		i[0] = (i[0] + 1) % frames.size()
		s.texture = frames[i[0]])
	s.add_child(t)


func _ellipse() -> Texture2D:
	var img := Image.create(16, 16, false, Image.FORMAT_RGBA8)
	for y in 16:
		for x in 16:
			if Vector2((x - 7.5) / 8.0, (y - 7.5) / 8.0).length() < 1.0:
				img.set_pixel(x, y, Color.WHITE)
	return ImageTexture.create_from_image(img)
