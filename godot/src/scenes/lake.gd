extends Node2D
## The lakeside from the side, a cinematic view: the opening picture, and the
## place the capybaras sit when they walk to the pond's bank in the valley.

const CLOUDS := [[28, 40, 120], [34, 90, 60], [58, 260, 150], [64, 300, 80], [90, 20, 90], [46, 380, 70]]

var _palette: Dictionary
var _picture: Sprite2D
var _clouds: Array[ColorRect] = []
var _capys: Array[Sprite2D] = []
var _night: Array[CanvasItem] = []
var _lamp: Sprite2D
var _glitter: Array[ColorRect] = []
var _painted := -1
var _clock := 0.0
var _camera: Camera2D


func _ready() -> void:
	_picture = Sprite2D.new()
	_picture.centered = false
	add_child(_picture)
	_palette = LakePaint.palette(Game.hour())
	for c in CLOUDS:
		var r := ColorRect.new()
		r.position = Vector2(c[1], c[0])
		r.size = Vector2(c[2], 1)
		_clouds.append(r)
		add_child(r)
	_add_glints()
	_add_night()
	_add_capys()
	_repaint()
	_camera = Camera2D.new()
	add_child(_camera)
	_fit()
	get_viewport().size_changed.connect(_fit)
	_add_words()
	var t := Timer.new()
	t.wait_time = 30.0
	t.autostart = true
	t.timeout.connect(_repaint)
	add_child(t)
	var turn := Timer.new()
	turn.wait_time = 5.2
	turn.autostart = true
	turn.timeout.connect(_glance)
	add_child(turn)


# Fill the window at a whole-number zoom, cropping from the right and from the sky so
# the dock, the capybaras and the reeds stay in view.
func _fit() -> void:
	var screen := get_viewport_rect().size
	var zoom := ceilf(maxf(screen.x / LakePaint.W, screen.y / LakePaint.H))
	_camera.zoom = Vector2(zoom, zoom)
	var view := screen / zoom
	_camera.position = Vector2(minf(LakePaint.W / 2.0 + 40.0, LakePaint.W - view.x / 2.0), LakePaint.H - view.y / 2.0)


func _repaint() -> void:
	var minute := int(Game.hour() * 60)
	if minute == _painted:
		return
	_painted = minute
	_palette = LakePaint.palette(Game.hour())
	_picture.texture = ImageTexture.create_from_image(LakePaint.paint(_palette, Game.hour()))
	for r in _clouds:
		r.color = Color(_palette.cloud, 0.9)
	for c in _capys:
		c.modulate = _palette.capy
	for n in _night:
		n.visible = _palette.night > 0.4
	_lamp.visible = _palette.night > 0.4 or Daylight.phase(Game.hour()) == "dusk"


func _process(dt: float) -> void:
	_clock += dt
	for r in _clouds:
		r.position.x += dt * 2.0
		if r.position.x > LakePaint.W:
			r.position.x = -r.size.x
	# A little up-and-down every second or so, out of step between the two.
	for i in _capys.size():
		_capys[i].position.y = LakePaint.DOCK_Y + 3 - (1 if sin(_clock * 1.4 + i * 1.7) > 0.6 else 0)
	var sun := LakePaint.sky_light(Game.hour())
	for g in _glitter:
		if randf() < 0.06:
			g.position.x = sun.x + randf_range(-10, 10)
			g.modulate.a = randf()


func _add_glints() -> void:
	var sun := LakePaint.sky_light(Game.hour())
	for y in range(LakePaint.HORIZON + 2, LakePaint.H, 2):
		var g := ColorRect.new()
		g.position = Vector2(sun.x, y)
		g.size = Vector2(randi_range(2, 8), 1)
		g.color = Color(_palette.sun, 0.7)
		_glitter.append(g)
		add_child(g)
	for i in 40:
		var g := ColorRect.new()
		g.size = Vector2(randi_range(2, 6), 1)
		g.color = _palette.spark
		g.modulate.a = 0.0
		add_child(g)
		_twinkle(g)


func _twinkle(g: ColorRect) -> void:
	g.position = Vector2(randi_range(0, LakePaint.W), randi_range(LakePaint.HORIZON + 3, LakePaint.H))
	var tw := create_tween()
	tw.tween_interval(randf_range(0.0, 3.0))
	tw.tween_property(g, "modulate:a", 0.8, 0.7)
	tw.tween_property(g, "modulate:a", 0.0, 0.7)
	tw.tween_callback(_twinkle.bind(g))


func _add_night() -> void:
	_lamp = Sprite2D.new()
	_lamp.texture = Atmosphere.glow_texture(64)
	_lamp.material = Atmosphere.glowing()
	_lamp.modulate = Color("ffc66b", 0.6)
	_lamp.position = Vector2(LakePaint.LAMP)
	add_child(_lamp)
	var tw := create_tween().set_loops()
	tw.tween_property(_lamp, "modulate:a", 0.45, 0.9)
	tw.tween_property(_lamp, "modulate:a", 0.6, 0.9)
	for i in 14:
		var f := Sprite2D.new()
		f.texture = Atmosphere.glow_texture(4)
		f.material = Atmosphere.glowing()
		f.modulate = Color("e8ff9a")
		f.position = Vector2(randi_range(10, 200), randi_range(200, 255))
		add_child(f)
		_night.append(f)
		var drift := create_tween().set_loops()
		var home := f.position
		drift.tween_property(f, "position", home + Vector2(randf_range(-20, 20), randf_range(-14, 6)), randf_range(2.0, 4.0)).set_trans(Tween.TRANS_SINE)
		drift.tween_property(f, "position", home, randf_range(2.0, 4.0)).set_trans(Tween.TRANS_SINE)


# Seen from behind, sitting on the dock.
func _add_capys() -> void:
	for i in Game.PLAYERS.size():
		var s := Sprite2D.new()
		var id: String = Game.PLAYERS[i]
		s.texture = load("res://art/sprites/%s_back.png" % id)
		s.centered = false
		s.offset = Vector2(-s.texture.get_width() / 2.0, -s.texture.get_height())
		s.scale = Vector2(0.5, 0.5)
		s.position = Vector2(LakePaint.SEATS[i], LakePaint.DOCK_Y + 3)
		add_child(s)
		_capys.append(s)


# Now and then one turns to look at the other, and a small heart floats up between them.
func _glance() -> void:
	var i := randi_range(0, 1)
	var id: String = Game.PLAYERS[i]
	var c := _capys[i]
	c.texture = load("res://art/sprites/%s_side.png" % id)
	# The side art looks left, so the one on the left is mirrored to face the other.
	c.flip_h = i == 0
	var heart := Sprite2D.new()
	heart.texture = _heart()
	heart.position = Vector2((LakePaint.SEATS[0] + LakePaint.SEATS[1]) / 2.0, LakePaint.DOCK_Y - 34)
	add_child(heart)
	var tw := create_tween().set_parallel()
	tw.tween_property(heart, "position:y", heart.position.y - 10, 1.4).set_trans(Tween.TRANS_SINE)
	tw.tween_property(heart, "modulate:a", 0.0, 1.4)
	tw.chain().tween_callback(heart.queue_free)
	await get_tree().create_timer(1.6).timeout
	c.texture = load("res://art/sprites/%s_back.png" % id)
	c.flip_h = false


func _heart() -> Texture2D:
	var img := Image.create(7, 6, false, Image.FORMAT_RGBA8)
	for row in [[1, 0, 2], [4, 0, 2], [0, 1, 7], [0, 2, 7], [1, 3, 5], [2, 4, 3], [3, 5, 1]]:
		img.fill_rect(Rect2i(row[0], row[1], row[2], 1), Color("ff8fa3"))
	return ImageTexture.create_from_image(img)


# The title over the sky on first opening; a quiet hint when the capybaras came from the valley.
func _add_words() -> void:
	var text: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://data/text.json"))
	var layer := CanvasLayer.new()
	add_child(layer)
	var box := VBoxContainer.new()
	box.set_anchors_preset(Control.PRESET_TOP_WIDE)
	box.offset_top = 70
	box.alignment = BoxContainer.ALIGNMENT_CENTER
	box.add_theme_constant_override("separation", 10)
	layer.add_child(box)
	var titled := Game.entry == ""
	if titled:
		box.add_child(_label(text.title, "res://art/fonts/pixelify-sans-latin-700-normal.woff2", 84))
		box.add_child(_label(text.subtitle, "res://art/fonts/zcool-kuaile-chinese-simplified-400-normal.woff2", 34))
	box.add_child(_label(text.start if titled else text.backToValley, "res://art/fonts/zcool-kuaile-chinese-simplified-400-normal.woff2", 20))


func _label(words: String, font: String, size: int) -> Label:
	var l := Label.new()
	l.text = words
	l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	l.add_theme_font_override("font", load(font))
	l.add_theme_font_size_override("font_size", size)
	l.add_theme_color_override("font_color", Color("fff7e6"))
	l.add_theme_color_override("font_shadow_color", Color("8a5a7a"))
	l.add_theme_constant_override("shadow_offset_x", maxi(2, size / 20))
	l.add_theme_constant_override("shadow_offset_y", maxi(2, size / 20))
	return l


func _unhandled_input(e: InputEvent) -> void:
	var go: bool = (e is InputEventMouseButton and e.pressed) or (e is InputEventKey and e.pressed and not e.echo)
	if go:
		Game.go_to("valley", "from_lake" if Game.entry == "pond" else "")
