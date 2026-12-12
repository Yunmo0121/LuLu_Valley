extends WorldScene
## Inside Xiaomai's general store: the painted shop, walk up to the counter and press E
## (or tap Xiaomai) to buy seeds and sell the harvest. The door goes back out.

var _text: Dictionary
var _font: Font
var _toast: Label
var _panel: ShopPanel
var _heading := false


func _ready() -> void:
	var m := TmxMap.open("res://art/maps/wheat_shop/WheatShop.tmx")
	map = m
	start(m, spot("EntranceSpawn"))
	camera.position_smoothing_enabled = false
	RenderingServer.set_default_clear_color(m.background)
	party.stepped.connect(func(_f): Sound.footstep())
	_text = JSON.parse_string(FileAccess.get_file_as_string("res://data/text.json"))
	_font = load("res://art/fonts/zcool-kuaile-chinese-simplified-400-normal.woff2")
	var layer := CanvasLayer.new()
	add_child(layer)
	_toast = Label.new()
	_toast.add_theme_font_override("font", _font)
	_toast.add_theme_font_size_override("font_size", 18)
	_toast.add_theme_color_override("font_color", Color("fff7e6"))
	_toast.add_theme_color_override("font_outline_color", Color("6b4a5a"))
	_toast.add_theme_constant_override("outline_size", 6)
	_toast.position = Vector2(18, 14)
	_toast.text = _text["shop.hint"]
	layer.add_child(_toast)


func _process(_dt: float) -> void:
	camera.global_position = map.pixel_size() / 2.0
	if _heading and near():
		_heading = false
		open_shop()


func near() -> bool:
	return party.lead().position.distance_to(spot("CounterFront")) < 24.0


func _unhandled_input(e: InputEvent) -> void:
	if e.is_action_pressed("act") and near():
		open_shop()
		return
	if e is InputEventMouseButton and e.pressed and e.button_index == MOUSE_BUTTON_LEFT:
		var at := get_global_mouse_position()
		var c := map.area("Xiaomai at the counter")
		if Rect2(c.x, c.y, c.width, c.height).has_point(at):
			if near():
				open_shop()
			elif party.go_to(spot("CounterFront")):
				_heading = true
			return
	super._unhandled_input(e)


func open_shop() -> void:
	if is_instance_valid(_panel):
		return
	_panel = ShopPanel.make(Game.active, _text, _font)
	_panel.said.connect(func(t): _toast.text = t)
	var layer := CanvasLayer.new()
	add_child(layer)
	layer.add_child(_panel)


func on_area(a: Dictionary) -> void:
	if a.type == "exit":
		if is_instance_valid(_panel):
			_panel.queue_free()
		Game.go_to(Game.came_from, "shop")
