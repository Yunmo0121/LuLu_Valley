class_name Atmosphere

# window glow offset from the object's anchor
const WINDOWS := {"lu_home": Vector2(0, -14), "cottage": Vector2(0, -14), "house_home": Vector2(0, -16)}


static func glow_texture(size := 64) -> GradientTexture2D:
	var g := Gradient.new()
	g.set_color(0, Color(1, 1, 1, 1))
	g.set_color(1, Color(1, 1, 1, 0))
	g.add_point(0.45, Color(1, 1, 1, 0.4))
	var t := GradientTexture2D.new()
	t.gradient = g
	t.fill = GradientTexture2D.FILL_RADIAL
	t.fill_from = Vector2(0.5, 0.5)
	t.fill_to = Vector2(1.0, 0.5)
	t.width = size
	t.height = size
	return t


static func glowing() -> CanvasItemMaterial:
	var m := CanvasItemMaterial.new()
	m.blend_mode = CanvasItemMaterial.BLEND_MODE_ADD
	m.light_mode = CanvasItemMaterial.LIGHT_MODE_UNSHADED
	return m


static func daylight(scene: Node2D, view: MapView, weather: String) -> void:
	var tint := CanvasModulate.new()
	scene.add_child(tint)
	var lamps: Array[PointLight2D] = []
	for o in view.map.objects:
		if WINDOWS.has(o.name):
			var l := PointLight2D.new()
			l.texture = glow_texture()
			l.color = Color("ffc777")
			l.texture_scale = 1.1
			l.position = Vector2(o.x, o.y) + WINDOWS[o.name]
			scene.add_child(l)
			lamps.append(l)
	var flies := _fireflies(scene, view.map.pixel_size())
	var tick := func():
		var h := Game.hour()
		var c := Daylight.light(h)
		var dark := Daylight.darkness(h)
		if weather == "rain":
			c = c.lerp(Daylight.RAIN_LIGHT, 0.45)
			dark = minf(1.0, dark + 0.3)
		tint.color = c
		for l in lamps:
			l.energy = dark * (0.9 + sin(Time.get_ticks_msec() / 400.0) * 0.08)
		flies.visible = dark > 0.5
	tick.call()
	var t := Timer.new()
	t.wait_time = 0.1
	t.autostart = true
	t.timeout.connect(tick)
	scene.add_child(t)


static func _fireflies(scene: Node2D, size: Vector2) -> CPUParticles2D:
	var p := CPUParticles2D.new()
	p.texture = glow_texture(8)
	p.material = glowing()
	p.color = Color("e8ff9a")
	p.amount = 30
	p.lifetime = 6.0
	p.preprocess = 6.0
	p.emission_shape = CPUParticles2D.EMISSION_SHAPE_RECTANGLE
	p.emission_rect_extents = size / 2.0
	p.position = size / 2.0
	p.gravity = Vector2.ZERO
	p.initial_velocity_min = 2.0
	p.initial_velocity_max = 6.0
	p.spread = 180.0
	var fade := Gradient.new()
	fade.set_color(0, Color(1, 1, 1, 0))
	fade.add_point(0.5, Color(1, 1, 1, 1))
	fade.set_color(fade.get_point_count() - 1, Color(1, 1, 1, 0))
	p.color_ramp = fade
	scene.add_child(p)
	return p


static func rain(camera: Camera2D) -> void:
	var drop := Image.create(1, 6, false, Image.FORMAT_RGBA8)
	drop.fill(Color("eef3ff"))
	var p := CPUParticles2D.new()
	p.texture = ImageTexture.create_from_image(drop)
	p.amount = 260
	p.lifetime = 0.9
	p.preprocess = 1.0
	p.emission_shape = CPUParticles2D.EMISSION_SHAPE_RECTANGLE
	p.emission_rect_extents = Vector2(260, 4)
	p.position = Vector2(20, -170)
	p.direction = Vector2(-0.18, 1)
	p.spread = 0.0
	p.gravity = Vector2.ZERO
	p.initial_velocity_min = 300.0
	p.initial_velocity_max = 360.0
	p.color = Color(1, 1, 1, 0.55)
	p.z_index = 50
	camera.add_child(p)
	var splash := CPUParticles2D.new()
	var ring := Image.create(5, 2, false, Image.FORMAT_RGBA8)
	ring.set_pixel(0, 0, Color(0.9, 0.94, 1, 0.5))
	ring.set_pixel(4, 0, Color(0.9, 0.94, 1, 0.5))
	ring.fill_rect(Rect2i(1, 1, 3, 1), Color(0.9, 0.94, 1, 0.5))
	splash.texture = ImageTexture.create_from_image(ring)
	splash.amount = 18
	splash.lifetime = 0.3
	splash.emission_shape = CPUParticles2D.EMISSION_SHAPE_RECTANGLE
	splash.emission_rect_extents = Vector2(240, 140)
	splash.gravity = Vector2.ZERO
	splash.initial_velocity_max = 0.0
	splash.scale_amount_min = 1.0
	splash.scale_amount_max = 1.8
	splash.z_index = -4
	camera.add_child(splash)
	Sound.rain(true)
	camera.tree_exiting.connect(func(): Sound.rain(false))


static func mist(scene: Node) -> void:
	var layer := CanvasLayer.new()
	layer.layer = 1
	scene.add_child(layer)
	var fog := ColorRect.new()
	fog.set_anchors_preset(Control.PRESET_FULL_RECT)
	fog.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var m := ShaderMaterial.new()
	m.shader = load("res://src/world/mist.gdshader")
	m.set_shader_parameter("thick", clampf((9.5 - Game.hour()) / 2.5, 0.0, 1.0))
	fog.material = m
	layer.add_child(fog)


static func ground(scene: Node2D, size: Vector2) -> void:
	var r := ColorRect.new()
	r.size = size
	r.mouse_filter = Control.MOUSE_FILTER_IGNORE
	r.material = ShaderMaterial.new()
	(r.material as ShaderMaterial).shader = load("res://src/world/ground.gdshader")
	# above the ground and the objects, so cloud shadows fall on trees too
	r.z_index = 80
	scene.add_child(r)


static func rays(scene: Node, weather: String) -> void:
	var layer := CanvasLayer.new()
	layer.layer = 1
	scene.add_child(layer)
	var r := ColorRect.new()
	r.set_anchors_preset(Control.PRESET_FULL_RECT)
	r.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var m := ShaderMaterial.new()
	m.shader = load("res://src/world/rays.gdshader")
	var sun := clampf(1.0 - Daylight.darkness(Game.hour()) * 2.5, 0.0, 1.0)
	m.set_shader_parameter("amount", sun * (0.25 if weather != "clear" else 1.0))
	r.material = m
	layer.add_child(r)


static func grade(scene: Node) -> void:
	var layer := CanvasLayer.new()
	layer.layer = 2
	scene.add_child(layer)
	var r := ColorRect.new()
	r.set_anchors_preset(Control.PRESET_FULL_RECT)
	r.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var m := ShaderMaterial.new()
	m.shader = load("res://src/world/grade.gdshader")
	r.material = m
	layer.add_child(r)
