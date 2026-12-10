extends WorldScene
## Inside 噜家: Kristie's room picture shown at its full 4x detail as a
## cut-away, the furniture cut-outs sorting in front of or behind the capybaras.

# The lantern on the shelf, in game pixels.
const LANTERN := Vector2(95, 20)


func _ready() -> void:
	var m := TmxMap.open("res://art/maps/luhome/LuHome.tmx")
	map = m
	var entry := ""
	for a in m.areas:
		if a.type == "spawn" and a.props.get("from", "") == "outside":
			entry = a.name
	start(m, spot(entry))
	camera.limit_right = 100000
	camera.limit_bottom = 100000
	camera.limit_left = -100000
	camera.limit_top = -100000
	RenderingServer.set_default_clear_color(m.background)
	_light()
	party.stepped.connect(func(_f): Sound.footstep())


func _process(_dt: float) -> void:
	# The room is small; keep it centred rather than following.
	camera.global_position = map.pixel_size() / 2.0


# A warm room with the lantern glowing and flickering, a little darker at night.
func _light() -> void:
	var tint := CanvasModulate.new()
	tint.color = Color(1, 0.95, 0.9).lerp(Color(0.78, 0.7, 0.72), Daylight.darkness(Game.hour()))
	add_child(tint)
	var lamp := PointLight2D.new()
	lamp.texture = Atmosphere.glow_texture()
	lamp.color = Color("ffc46b")
	lamp.texture_scale = 1.2
	lamp.position = LANTERN
	add_child(lamp)
	var tw := create_tween().set_loops()
	tw.tween_property(lamp, "energy", 0.75, 0.9).set_trans(Tween.TRANS_SINE)
	tw.tween_property(lamp, "energy", 1.0, 0.9).set_trans(Tween.TRANS_SINE)
	var motes := CPUParticles2D.new()
	motes.texture = Atmosphere.glow_texture(4)
	motes.material = Atmosphere.glowing()
	motes.color = Color(1, 0.95, 0.8, 0.7)
	motes.amount = 14
	motes.lifetime = 5.0
	motes.preprocess = 5.0
	motes.emission_shape = CPUParticles2D.EMISSION_SHAPE_RECTANGLE
	motes.emission_rect_extents = Vector2(55, 40)
	motes.position = Vector2(80, 75)
	motes.gravity = Vector2(0, -1.5)
	motes.initial_velocity_max = 2.0
	motes.spread = 180.0
	add_child(motes)


func on_area(a: Dictionary) -> void:
	if a.type == "exit":
		Game.go_to("valley", "door_out")
