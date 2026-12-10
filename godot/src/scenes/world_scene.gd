class_name WorldScene
extends Node2D
## What the valley and the rooms share: a Tiled map, the two capybaras,
## a camera that drifts after the leader, clicks to walk and doorways.

const TRIGGERS := ["door", "exit", "lake"]

var map: TmxMap
var view: MapView
var party: Party
var camera: Camera2D
var _inside := ""


func start(m: TmxMap, spot: Vector2, no_shadow: Array = MapView.NO_SHADOW) -> void:
	map = m
	view = MapView.new()
	add_child(view)
	view.build(m, no_shadow)
	party = Party.new()
	add_child(party)
	# Characters are drawn for 32-pixel tiles; maps with smaller tiles show them smaller.
	party.setup(Walk.new(m), view.world, spot, m.tile_width / 32.0)
	party.stepped.connect(_on_step)
	camera = Camera2D.new()
	camera.zoom = Vector2.ONE * Game.zoom() * 16.0 / m.tile_width
	camera.position_smoothing_enabled = true
	camera.position_smoothing_speed = 6.0
	add_child(camera)
	var size := m.pixel_size()
	camera.limit_left = 0
	camera.limit_top = 0
	camera.limit_right = int(size.x)
	camera.limit_bottom = int(size.y)
	camera.global_position = spot
	camera.reset_smoothing()
	# Start outside any doorway, so arriving on a door spot doesn't send you straight back.
	_inside = _area_at(spot)


func _process(_dt: float) -> void:
	if party:
		camera.global_position = party.lead().position


func spot(name: String) -> Vector2:
	var a := map.area(name)
	return Vector2(a.x + a.width / 2.0, a.y + a.height / 2.0)


func _unhandled_input(e: InputEvent) -> void:
	if e is InputEventMouseButton and e.pressed and e.button_index == MOUSE_BUTTON_LEFT:
		var target := get_global_mouse_position()
		if party.go_to(target):
			_ring(target)


# A small ring where the player clicked, fading out, so they see the click landed.
func _ring(at: Vector2) -> void:
	var ring := Line2D.new()
	ring.width = 1.0
	ring.default_color = Color(1, 0.98, 0.94, 0.95)
	for i in 17:
		var a := TAU * i / 16.0
		ring.add_point(Vector2(cos(a) * 6.0, sin(a) * 2.6))
	ring.position = at
	ring.z_index = -5
	add_child(ring)
	var tw := create_tween().set_parallel()
	tw.tween_property(ring, "modulate:a", 0.0, 0.45)
	tw.tween_property(ring, "scale", Vector2(1.4, 1.4), 0.45)
	tw.chain().tween_callback(ring.queue_free)


func _on_step(feet: Vector2) -> void:
	var here := _area_at(feet)
	if here != _inside and here != "":
		on_area(map.area(here))
	_inside = here


func _area_at(p: Vector2) -> String:
	for a in map.areas:
		if a.type in TRIGGERS and Rect2(a.x, a.y, a.width, a.height).has_point(p):
			return a.name
	return ""


func on_area(_a: Dictionary) -> void:
	pass
