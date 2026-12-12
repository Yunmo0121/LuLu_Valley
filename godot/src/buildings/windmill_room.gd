extends WorldScene
## Inside the windmill house: the painted tool room downstairs and storage upstairs.
## The stairs go between them, the door goes back out. E at the workbench or the
## shelves opens the board for taking things out and putting them back.

@export var floor := "1f"
var _text: Dictionary
var _font: Font
var _prompt: Label
var _panel: StorePanel
# walking to the workbench or the shelves after a tap on them, to open them on arrival
var _heading := false


func _ready() -> void:
	var m := TmxMap.open("res://art/maps/windmill/Windmill%s.tmx" % floor.to_upper())
	map = m
	var from := Game.entry if Game.entry != "" else "outside"
	var at := Vector2.ZERO
	for a in m.areas:
		if a.type == "spawn" and a.props.get("from", "") == from:
			at = spot(a.name)
	start(m, at)
	camera.position_smoothing_enabled = false
	RenderingServer.set_default_clear_color(m.background)
	party.stepped.connect(func(_f): Sound.footstep())
	_text = JSON.parse_string(FileAccess.get_file_as_string("res://data/text.json"))
	_font = load("res://art/fonts/zcool-kuaile-chinese-simplified-400-normal.woff2")
	var layer := CanvasLayer.new()
	add_child(layer)
	_prompt = Label.new()
	_prompt.add_theme_font_override("font", _font)
	_prompt.add_theme_font_size_override("font_size", 18)
	_prompt.add_theme_color_override("font_color", Color("fff7e6"))
	_prompt.add_theme_color_override("font_outline_color", Color("6b4a5a"))
	_prompt.add_theme_constant_override("outline_size", 6)
	_prompt.text = _text["store.hintBench" if floor == "1f" else "store.hintStorage"]
	_prompt.position = Vector2(18, 14)
	layer.add_child(_prompt)


func _process(_dt: float) -> void:
	camera.global_position = map.pixel_size() / 2.0
	if _heading and near():
		_heading = false
		open_store()


func _front() -> Vector2:
	return spot("BenchFront" if floor == "1f" else "ShelfFront")


func near() -> bool:
	return party.lead().position.distance_to(_front()) < 26.0


func _unhandled_input(e: InputEvent) -> void:
	if e.is_action_pressed("act") and near():
		open_store()
		return
	if e is InputEventMouseButton and e.pressed and e.button_index == MOUSE_BUTTON_LEFT:
		tap(get_global_mouse_position())
		return
	super._unhandled_input(e)


## a tap on the workbench or the shelves walks over and opens them; anywhere else walks
func tap(at: Vector2) -> void:
	var a := map.area("Workbench" if floor == "1f" else "Shelves and crates")
	_heading = false
	if Rect2(a.x, a.y, a.width, a.height).has_point(at):
		if near():
			open_store()
		elif party.go_to(_front()):
			_heading = true
		return
	if party.go_to(at):
		_ring(at)


func open_store() -> void:
	if is_instance_valid(_panel):
		return
	_panel = StorePanel.make(floor, Game.active, _text, _font)
	var layer := CanvasLayer.new()
	add_child(layer)
	layer.add_child(_panel)


func on_area(a: Dictionary) -> void:
	if is_instance_valid(_panel):
		_panel.queue_free()
	if a.type == "exit":
		Game.go_to(Game.came_from, "windmill")
	elif a.type == "stairs":
		Game.go_to("windmill_" + str(a.props.to), floor)
