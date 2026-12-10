extends WorldScene
## The valley in its 2.5D oblique view: Kristie's map, the two capybaras,
## the light of the hour and today's weather.


func _ready() -> void:
	var m := TmxMap.open("res://art/maps/valley/valley.tmx").for_home(Game.home)
	map = m
	var from := Game.entry if Game.entry else "spawn_" + Game.active
	start(m, spot(from))
	_add_reflections()
	var weather := Game.weather_override if Game.weather_override else Daylight.weather(Time.get_date_dict_from_system(), Game.hour())
	Atmosphere.daylight(self, view, weather)
	if weather == "rain":
		Atmosphere.rain(camera)
	elif weather == "mist":
		Atmosphere.mist(self)
	Atmosphere.grade(self)
	party.stepped.connect(func(feet): Sound.footstep(); _dust(feet))


# Things standing near the river or the pond show upside down in the water.
func _add_reflections() -> void:
	if view.water_mask == null:
		return
	var layer := Node2D.new()
	layer.z_index = -9
	add_child(layer)
	var mask := view.water_mask.get_image()
	for node in view.world.get_children():
		var s := node.get_child(-1) as Sprite2D
		if s == null or not _over_water(mask, node.position, s):
			continue
		var r := Sprite2D.new()
		r.texture = s.texture
		r.centered = false
		r.flip_v = true
		r.scale = s.scale
		r.position = node.position + Vector2(s.position.x, 0)
		r.material = _mirror_material()
		layer.add_child(r)
	for c in party.capys.values():
		c.add_reflection(view.water_mask, map.pixel_size(), layer)


func _over_water(mask: Image, base: Vector2, s: Sprite2D) -> bool:
	var h := s.texture.get_height() * s.scale.y
	for y in range(int(base.y), int(base.y + h), 4):
		for x in [base.x, base.x + s.position.x, base.x - s.position.x]:
			if x >= 0 and y >= 0 and x < mask.get_width() and y < mask.get_height() and mask.get_pixel(int(x), y).a > 0.5:
				return true
	return false


func _mirror_material() -> ShaderMaterial:
	var m := ShaderMaterial.new()
	m.shader = load("res://src/world/reflection.gdshader")
	m.set_shader_parameter("mask", view.water_mask)
	m.set_shader_parameter("map_size", map.pixel_size())
	return m


# A little puff kicked up behind the walking capybara, every few pixels.
var _last_puff := Vector2.INF


func _dust(feet: Vector2) -> void:
	if feet.distance_to(_last_puff) < 3.5:
		return
	_last_puff = feet
	var puff := Sprite2D.new()
	puff.texture = Atmosphere.glow_texture(8)
	puff.modulate = Color(1, 0.97, 0.9, 0.55)
	puff.position = feet + Vector2(randf_range(-3, 3), -0.5)
	puff.z_index = -3
	add_child(puff)
	var tw := create_tween().set_parallel()
	tw.tween_property(puff, "position:y", puff.position.y - 2.0, 0.42)
	tw.tween_property(puff, "modulate:a", 0.0, 0.42)
	tw.tween_property(puff, "scale", Vector2(1.5, 1.5), 0.42)
	tw.chain().tween_callback(puff.queue_free)


func on_area(a: Dictionary) -> void:
	match a.type:
		"door":
			Game.go_to("tent", "outside")
		"lake":
			Game.go_to("lake", "pond")
