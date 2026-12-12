class_name StorePanel
extends PanelContainer
## The board for the workbench and the storage: what's in the backpack, what's kept
## here, and buttons to move things across. Like valley/src/windmill/panel.ts.

var floor := "1f"
var who := "li"
var _text: Dictionary
var _list: VBoxContainer
var _valley: Dictionary
var _bag: Dictionary
var _windmill: Dictionary
var _farm


static func make(on_floor: String, leader: String, text: Dictionary, font: Font) -> StorePanel:
	var p := StorePanel.new()
	p.floor = on_floor
	p.who = leader
	p._text = text
	p.theme = Theme.new()
	p.theme.default_font = font
	p.theme.default_font_size = 18
	# buttons like the web valley's: cream with a brown edge, warmer when pressed
	for state in [["normal", "fff1d6"], ["hover", "ffe4b0"], ["pressed", "f6c97a"], ["focus", "fff1d6"]]:
		var sb := StyleBoxFlat.new()
		sb.bg_color = Color(state[1])
		sb.border_color = Color("8a5a32")
		sb.set_border_width_all(2)
		sb.set_corner_radius_all(6)
		sb.set_content_margin_all(4)
		sb.content_margin_left = 8
		sb.content_margin_right = 8
		p.theme.set_stylebox(state[0], "Button", sb)
	for c in ["font_color", "font_hover_color", "font_pressed_color", "font_focus_color"]:
		p.theme.set_color(c, "Button", Color("5a3a1e"))
	return p


func _ready() -> void:
	var bg := StyleBoxFlat.new()
	bg.bg_color = Color("fff7e6")
	bg.border_color = Color("5a3a1e")
	bg.set_border_width_all(3)
	bg.set_corner_radius_all(10)
	bg.set_content_margin_all(14)
	add_theme_stylebox_override("panel", bg)
	set_anchors_preset(Control.PRESET_CENTER)
	var box := VBoxContainer.new()
	add_child(box)
	var title := _label(_text["store.bench" if floor == "1f" else "store.storage"], 24)
	box.add_child(title)
	var note := _label(_text["store.benchNote" if floor == "1f" else "store.storageNote"], 15)
	note.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	note.custom_minimum_size.x = 420
	box.add_child(note)
	_list = VBoxContainer.new()
	box.add_child(_list)
	var close := Button.new()
	close.text = "×"
	close.pressed.connect(queue_free)
	box.add_child(close)
	var both: Array = WindmillStore.load_all()
	_valley = both[0]
	_windmill = both[1]
	_farm = both[2]
	_bag = WindmillStore.load_bag(_valley, who)
	_fill()
	position = (get_viewport_rect().size - get_combined_minimum_size()) / 2.0


func _unhandled_input(e: InputEvent) -> void:
	if e.is_action_pressed("ui_cancel"):
		queue_free()
		get_viewport().set_input_as_handled()


func _items() -> Array:
	if floor == "1f":
		return WindmillStore.TOOLS.map(func(t): return "tool_" + t)
	var all := {"wood": true}
	if _farm:
		for k in _farm.seeds:
			if int(_farm.seeds[k]) > 0:
				all["seed:" + k] = true
		for k in _farm.produce:
			if int(_farm.produce[k]) > 0:
				all["produce:" + k] = true
	for pile in [_bag, _windmill.kept]:
		for k in pile:
			if int(pile[k]) > 0 and WindmillStore.kept_on_floor("2f", k):
				all[k] = true
	return all.keys()


func _in_bag(item: String) -> int:
	var pile = WindmillStore.pile_for(item, _bag, _farm)
	return int(pile.get(WindmillStore.pile_key(item), 0)) if pile != null else 0


func _fill() -> void:
	for c in _list.get_children():
		c.queue_free()
	for item in _items():
		var row := HBoxContainer.new()
		row.add_theme_constant_override("separation", 10)
		var name_label := _label(_name(item), 18)
		name_label.custom_minimum_size.x = 110
		row.add_child(name_label)
		row.add_child(_label("%s %d" % [_text["store.inBag"], _in_bag(item)], 16))
		row.add_child(_label("%s %d" % [_text["store.kept"], int(_windmill.kept.get(item, 0))], 16))
		for b in [["store.take", 1, false], ["store.takeAll", -1, false], ["store.put", 1, true], ["store.putAll", -1, true]]:
			var btn := Button.new()
			btn.text = _text[b[0]]
			btn.pressed.connect(_move.bind(item, b[1], b[2]))
			row.add_child(btn)
		_list.add_child(row)


func _move(item: String, n: int, put: bool) -> void:
	var pile = WindmillStore.pile_for(item, _bag, _farm)
	if pile == null:
		return
	var key := WindmillStore.pile_key(item)
	var have := _in_bag(item) if put else int(_windmill.kept.get(item, 0))
	var count := have if n < 0 else n
	if count <= 0 or count > have:
		return
	var sign := -1 if put else 1
	pile[key] = int(pile.get(key, 0)) + sign * count
	_windmill.kept[item] = int(_windmill.kept.get(item, 0)) - sign * count
	WindmillStore.save_all(_valley, who, _bag, _windmill, _farm)
	_fill()


func _name(item: String) -> String:
	var crop := WindmillStore.pile_key(item)
	var label: String = _text.get("farm.crop." + crop, crop)
	if item.begins_with("seed:"):
		return _text["store.seed"].replace("{crop}", label)
	if item.begins_with("produce:"):
		return label
	for key in ["store." + item, "crop." + item]:
		if _text.has(key):
			return _text[key]
	return item


func _label(t: String, size: int) -> Label:
	var l := Label.new()
	l.text = t
	l.add_theme_font_size_override("font_size", size)
	l.add_theme_color_override("font_color", Color("5a3a1e"))
	return l
