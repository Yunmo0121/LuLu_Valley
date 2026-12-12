class_name ShopPanel
extends PanelContainer
## Xiaomai's counter: buy seeds for Farm, sell Farm's harvest. Coins come out of and go
## into the leading capybara's wallet, as in the web valley's shop.

signal said(text: String)

var who := "li"
var _text: Dictionary
var _list: VBoxContainer
var _coins: Label
var _farm: Dictionary


static func make(leader: String, text: Dictionary, font: Font) -> ShopPanel:
	var p := ShopPanel.new()
	p.who = leader
	p._text = text
	p.theme = StorePanel.make("1f", leader, text, font).theme
	return p


func _ready() -> void:
	var bg := StyleBoxFlat.new()
	bg.bg_color = Color("fff7e6")
	bg.border_color = Color("5a3a1e")
	bg.set_border_width_all(3)
	bg.set_corner_radius_all(10)
	bg.set_content_margin_all(14)
	add_theme_stylebox_override("panel", bg)
	var box := VBoxContainer.new()
	add_child(box)
	box.add_child(_label(_text["shop.enter"], 24))
	var hello := _label(_text["shop.hello"], 15)
	hello.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	hello.custom_minimum_size.x = 440
	box.add_child(hello)
	_coins = _label("", 16)
	box.add_child(_coins)
	_list = VBoxContainer.new()
	box.add_child(_list)
	var close := Button.new()
	close.text = _text["shop.bye"]
	close.pressed.connect(queue_free)
	box.add_child(close)
	_farm = FarmSave.load_farm(Garden.now_ms())
	_fill()
	position = (get_viewport_rect().size - get_combined_minimum_size()) / 2.0


func _unhandled_input(e: InputEvent) -> void:
	if e.is_action_pressed("ui_cancel"):
		queue_free()
		get_viewport().set_input_as_handled()


func _name() -> String:
	return Garden.player(who).name


func _fill() -> void:
	for c in _list.get_children():
		c.queue_free()
	_coins.text = "%s的金币 · %d" % [_name(), Wallet.read(_name())]
	var crops: Dictionary = FarmSave.data().crops
	_list.add_child(_label(_text["shop.buy"], 18))
	for crop in crops:
		var row := _row(_text["farm.crop." + crop], "%d" % int(crops[crop].seed), "%s %d" % [_text["farm.seedsTitle"], int(_farm.seeds.get(crop, 0))])
		for b in [["farm.buyOne", 1], ["farm.buyFive", 5]]:
			row.add_child(_button(_text[b[0]], _buy.bind(crop, b[1])))
	_list.add_child(_label(_text["shop.sellTitle"], 18))
	for crop in crops:
		var have := int(_farm.produce.get(crop, 0))
		if have <= 0:
			continue
		var row := _row(_text["farm.crop." + crop], "%d" % int(crops[crop].sell), "× %d" % have)
		row.add_child(_button(_text["farm.sellOne"], _sell.bind(crop, 1)))
		row.add_child(_button(_text["farm.sellAll"], _sell.bind(crop, have)))


func _buy(crop: String, n: int) -> void:
	var cost := FarmSave.buy(_farm, crop, n, Wallet.read(_name()))
	if cost < 0:
		said.emit(_text["farm.tooPoor"].replace("{name}", _name()))
		return
	FarmSave.save(_farm)
	Wallet.write(_name(), Wallet.read(_name()) - cost)
	said.emit(_text["farm.bought"].replace("{n}", str(n)).replace("{crop}", _text["farm.crop." + crop]))
	_fill()


func _sell(crop: String, n: int) -> void:
	var coins := FarmSave.sell(_farm, crop, n)
	if coins < 0:
		return
	FarmSave.save(_farm)
	Wallet.write(_name(), Wallet.read(_name()) + coins)
	said.emit(_text["farm.sold"].replace("{n}", str(n)).replace("{crop}", _text["farm.crop." + crop]).replace("{coins}", str(coins)).replace("{name}", _name()))
	_fill()


func _row(name: String, price: String, have: String) -> HBoxContainer:
	var row := HBoxContainer.new()
	row.add_theme_constant_override("separation", 10)
	var n := _label(name, 17)
	n.custom_minimum_size.x = 80
	row.add_child(n)
	var p := _label(price + " 金币", 15)
	p.custom_minimum_size.x = 60
	row.add_child(p)
	var h := _label(have, 15)
	h.custom_minimum_size.x = 70
	row.add_child(h)
	_list.add_child(row)
	return row


func _button(text: String, call: Callable) -> Button:
	var b := Button.new()
	b.text = text
	b.pressed.connect(call)
	return b


func _label(t: String, size: int) -> Label:
	var l := Label.new()
	l.text = t
	l.add_theme_font_size_override("font_size", size)
	l.add_theme_color_override("font_color", Color("5a3a1e"))
	return l
