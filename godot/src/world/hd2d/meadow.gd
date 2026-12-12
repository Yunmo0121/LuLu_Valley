extends Node
## HD-2D trial: a corner of the valley (home, the stream and its bridge) on real hills,
## under a sky with haze and a low sun. The pictures are the valley's own, stood up in
## 3D as Sprite3D and never redrawn; only the ground, water, sky and light are new.
## 1 unit = 16 valley pixels. Arrow keys walk, 1 / 2 changes who leads.

const SHRINK := 2  # the 3D picture is drawn this many times smaller, then scaled up crisp
const SPEED := 3.2
const BRIDGE_Z := -1.0
const DECK_Z := BRIDGE_Z + 0.15  # people on the bridge walk just in front of it
# how high the deck stands above the picture's bottom edge, from its left end to its
# right, read off the picture (in units)
const DECK := [[0.18, 1.06], [3.4, 1.56], [6.1, 0.9]]
const STREAM_HALF := 1.05

var world: Node3D
var camera: Camera3D
var capys := {}
var leader := "li"
var _trail: Array[Vector3] = []
var _clock := 0.0
var _water: ShaderMaterial
var trees: Array[Sprite3D] = []
var plants: Array[Sprite3D] = []
var bridge: Sprite3D


func _ready() -> void:
	var box := SubViewportContainer.new()
	box.stretch = true
	box.stretch_shrink = SHRINK
	box.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	box.set_anchors_preset(Control.PRESET_FULL_RECT)
	add_child(box)
	var view := SubViewport.new()
	view.msaa_3d = Viewport.MSAA_DISABLED
	view.positional_shadow_atlas_size = 2048
	box.add_child(view)
	world = Node3D.new()
	view.add_child(world)
	_sky_and_sun()
	_ground()
	_stream()
	_things()
	for id in ["li", "ye"]:
		var s := _sprite(load("res://art/sprites/%s_front.png" % id), 1.0 / 32)
		s.position = _on_ground(Vector3(-3.2 + (0.0 if id == "li" else 0.9), 0, 3.4))
		world.add_child(s)
		capys[id] = {"node": s, "facing": "down", "moving": false}
	camera = Camera3D.new()
	camera.fov = 30
	world.add_child(camera)
	_aim(1.0)


# ---- sky, haze and the sun ----

func _sky_and_sun() -> void:
	var sky_mat := ProceduralSkyMaterial.new()
	sky_mat.sky_top_color = Color(0.42, 0.6, 0.8)
	sky_mat.sky_horizon_color = Color(0.82, 0.87, 0.88)
	sky_mat.ground_horizon_color = Color(0.8, 0.85, 0.84)
	sky_mat.ground_bottom_color = Color(0.55, 0.62, 0.55)
	sky_mat.sun_angle_max = 20
	var sky := Sky.new()
	sky.sky_material = sky_mat
	var env := Environment.new()
	env.background_mode = Environment.BG_SKY
	env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color(0.72, 0.78, 0.86)
	env.ambient_light_energy = 0.44
	# haze only far off, so the pictures nearby keep their own colours
	env.fog_enabled = true
	env.fog_mode = Environment.FOG_MODE_DEPTH
	env.fog_depth_begin = 28.0
	env.fog_depth_end = 95.0
	env.fog_light_color = Color(0.78, 0.85, 0.9)
	env.fog_density = 0.85
	env.fog_sky_affect = 0.25
	env.tonemap_mode = Environment.TONE_MAPPER_LINEAR
	var we := WorldEnvironment.new()
	we.environment = env
	world.add_child(we)
	var sun := DirectionalLight3D.new()
	sun.light_color = Color(1.0, 0.92, 0.8)
	sun.light_energy = 0.34
	sun.shadow_enabled = true
	sun.shadow_blur = 1.5
	sun.directional_shadow_max_distance = 60
	sun.rotation_degrees = Vector3(-38, -35, 0)
	world.add_child(sun)


# ---- hills ----

static func stream_x(z: float) -> float:
	return 2.6 * sin(z * 0.13) + 0.6 * sin(z * 0.37)


static func hills(x: float, z: float) -> float:
	var back := smoothstep(-6.0, -40.0, z) * 9.0
	var sides := smoothstep(11.0, 30.0, absf(x)) * 4.5
	var roll := 0.35 * sin(x * 0.31) * cos(z * 0.23) + 0.25 * sin(x * 0.11 + z * 0.17)
	var meadow := 1.0 - smoothstep(9.0, 4.0, Vector2(x + 2.0, z - 2.0).length()) * 0.8
	return (back + sides + roll) * meadow


static func height(x: float, z: float) -> float:
	var d := absf(x - stream_x(z))
	var cut := (1.0 - smoothstep(STREAM_HALF * 0.6, STREAM_HALF * 2.2, d)) * 0.75
	return hills(x, z) - cut


func _on_ground(p: Vector3) -> Vector3:
	var y := height(p.x, p.z)
	if bridge:
		y = maxf(y, _deck(p))
	return Vector3(p.x, y, p.z)


func _ground() -> void:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var step := 0.5
	for iz in range(-110, 50):
		for ix in range(-90, 90):
			var x := ix * step
			var z := iz * step
			var quad := [Vector2(x, z), Vector2(x + step, z), Vector2(x, z + step), Vector2(x + step, z + step)]
			for i in [0, 1, 2, 1, 3, 2]:
				var q: Vector2 = quad[i]
				var h := height(q.x, q.y)
				# a touch lighter up the hills, earthy in the stream bed
				var bed := clampf((hills(q.x, q.y) - h) / 0.75, 0, 1)
				st.set_color(Color(bed, clampf(h / 8.0, 0, 1), 0))
				st.set_uv(q)
				st.set_normal(_normal(q.x, q.y))
				st.add_vertex(Vector3(q.x, h, q.y))
	var mesh := MeshInstance3D.new()
	mesh.mesh = st.commit()
	var m := ShaderMaterial.new()
	m.shader = preload("res://src/world/hd2d/meadow_ground.gdshader")
	var grass: Texture2D = load("res://art/maps/valley/assets/grass.png")
	m.set_shader_parameter("grass", grass)
	m.set_shader_parameter("tiles", 7.0)
	mesh.material_override = m
	world.add_child(mesh)


func _normal(x: float, z: float) -> Vector3:
	var e := 0.25
	return Vector3(height(x - e, z) - height(x + e, z), 2 * e, height(x, z - e) - height(x, z + e)).normalized()


# ---- the stream: a ribbon down its bed, the pond's own water on it ----

func _stream() -> void:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLE_STRIP)
	var z := -55.0
	var v := 0.0
	while z < 25.0:
		var cx := stream_x(z)
		var y := hills(cx, z) - 0.48
		st.set_uv(Vector2(0, v))
		st.add_vertex(Vector3(cx - STREAM_HALF, y, z))
		st.set_uv(Vector2(1, v))
		st.add_vertex(Vector3(cx + STREAM_HALF, y, z))
		z += 0.4
		v += 0.4 / (STREAM_HALF * 2)
	var mesh := MeshInstance3D.new()
	mesh.mesh = st.commit()
	mesh.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	# a patch of open water from the pond painting, mirrored so it tiles
	var pond: Image = load("res://art/meadow/pond_base.png").get_image()
	var patch := pond.get_region(Rect2i(382, 232, 70, 54))
	var tile := Image.create(140, 108, false, patch.get_format())
	var flip := patch.duplicate()
	flip.flip_x()
	for p in [[patch, 0, 0], [flip, 70, 0]]:
		tile.blit_rect(p[0], Rect2i(0, 0, 70, 54), Vector2i(p[1], p[2]))
	var down := tile.get_region(Rect2i(0, 0, 140, 54))
	down.flip_y()
	tile.blit_rect(down, Rect2i(0, 0, 140, 54), Vector2i(0, 54))
	_water = ShaderMaterial.new()
	_water.shader = preload("res://src/world/hd2d/meadow_water.gdshader")
	_water.set_shader_parameter("water", ImageTexture.create_from_image(tile))
	mesh.material_override = _water
	world.add_child(mesh)


# ---- the valley's pictures, stood up ----

func _sprite(tex: Texture2D, pixel: float, billboard := true) -> Sprite3D:
	var s := Sprite3D.new()
	s.texture = tex
	s.pixel_size = pixel
	s.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
	s.alpha_cut = SpriteBase3D.ALPHA_CUT_DISCARD
	s.shaded = false
	s.billboard = BaseMaterial3D.BILLBOARD_FIXED_Y if billboard else BaseMaterial3D.BILLBOARD_DISABLED
	s.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	s.offset = Vector2(0, tex.get_height() / 2.0)
	return s


func _put(path: String, pixel: float, x: float, z: float, billboard := true) -> Sprite3D:
	var s := _sprite(load(path), pixel, billboard)
	s.position = _on_ground(Vector3(x, 0, z))
	world.add_child(s)
	return s


func _things() -> void:
	var A := "res://art/maps/valley/assets/"
	var M := "res://art/meadow/"
	# home, the restaurant up the left slope, the windmill on the hill behind
	_put(A + "lu_home.png", 1.0 / 16, -4.5, 1.6, false)
	_put(M + "restaurant_valley.png", 1.0 / 32, -13.0, -9.0, false)
	_put(M + "windmill_exterior.png", 1.0 / 64, 9.0, -19.0, false)
	# the bridge, standing over the stream where the path crosses
	bridge = _put("res://art/maps/valley/v2/bridge.png", 1.0 / 32, stream_x(BRIDGE_Z) - 1.0, BRIDGE_Z, false)
	bridge.position.y = hills(stream_x(BRIDGE_Z), BRIDGE_Z) - 0.55
	# its near rail, cut out of the same picture, stands in front of anyone on the deck
	var rail := _put("res://art/maps/valley/v2/bridge_front.png", 1.0 / 32, bridge.position.x, BRIDGE_Z + 0.4, false)
	rail.position.y = bridge.position.y
	# trees: a few near home, groves up the hills, a forest along the ridges
	var rng := RandomNumberGenerator.new()
	rng.seed = 5
	for t in [[M + "tree_haitang.png", 1.0 / 32, -8.5, -1.0], [M + "tree_green.png", 1.0 / 32, 5.5, 1.5], [A + "pink_tree.png", 1.0 / 16, -1.0, -6.0]]:
		trees.append(_put(t[0], t[1], t[2], t[3]))
	var kinds := [[A + "tree_round.png", 1.0 / 16], [A + "tree.png", 1.0 / 16], [M + "tree_green.png", 1.0 / 32], [A + "pink_tree.png", 1.0 / 16]]
	for i in 260:
		var x := rng.randf_range(-42, 42)
		var z := rng.randf_range(-54, 12)
		var open := Vector2(x + 2, (z - 1) * 1.3).length()
		if open < 13 + rng.randf() * 4 or absf(x - stream_x(z)) < 2.4:
			continue
		# nothing tall on the camera's side of the meadow
		if z > -2.0 and absf(x + 2.0) < 16.0:
			continue
		if Vector2(x + 13, z + 9).length() < 5 or Vector2(x - 9, z + 19).length() < 5:
			continue
		var k: Array = kinds[0 if rng.randf() < 0.4 else 1 if rng.randf() < 0.6 else 2 if rng.randf() < 0.8 else 3]
		trees.append(_put(k[0], k[1], x, z))
	# grass and flowers in small clumps over the meadow and up the slopes, swaying
	var green := ["reeds.png", "clover.png", "reeds.png"]
	var bloom := ["daisies_small.png", "white_flowers.png", "pink_flowers.png", "yellow_flowers.png"]
	for i in 70:
		var cx := rng.randf_range(-24, 24)
		var cz := rng.randf_range(-26, 9)
		for j in rng.randi_range(2, 5):
			var x := cx + rng.randf_range(-1.2, 1.2)
			var z := cz + rng.randf_range(-0.8, 0.8)
			if absf(x - stream_x(z)) < STREAM_HALF + 0.4 or Vector2(x + 4.5, z - 0.6).length() < 3.2:
				continue
			var name: String = bloom[rng.randi() % 4] if rng.randf() < 0.35 else green[rng.randi() % 3]
			var p := _put(M + name, 1.0 / 120, x, z, false)
			p.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
			p.set_meta("phase", x * 0.7 + z * 0.4)
			plants.append(p)
	# rocks, reeds and daisies on the banks
	for i in 40:
		var z := rng.randf_range(-14, 8)
		var side := -1.0 if rng.randf() < 0.5 else 1.0
		var x := stream_x(z) + side * (STREAM_HALF + rng.randf_range(0.3, 0.9))
		if absf(z - BRIDGE_Z) < 2.2:
			continue
		var pick: String = ["reeds.png", "daisies_small.png", "rock_small.png", "rock_moss.png"][rng.randi() % 4]
		_put(M + pick, 1.0 / 110, x, z)


# ---- walking ----

func _blocked(p: Vector3) -> bool:
	var in_stream := absf(p.x - stream_x(p.z)) < STREAM_HALF + 0.25
	return in_stream and absf(p.z - DECK_Z) > 0.22


# the deck's height where someone stands, or -INF off the bridge
func _deck(p: Vector3) -> float:
	if absf(p.z - DECK_Z) > 0.3:
		return -INF
	var u := p.x - (bridge.position.x - bridge.texture.get_width() * bridge.pixel_size / 2.0)
	if u < DECK[0][0] or u > DECK[2][0]:
		return -INF
	var i := 0 if u < DECK[1][0] else 1
	var k: float = (u - DECK[i][0]) / (DECK[i + 1][0] - DECK[i][0])
	var h: float = lerpf(DECK[i][1], DECK[i + 1][1], smoothstep(0.0, 1.0, k))
	return bridge.position.y + h


func _unhandled_input(e: InputEvent) -> void:
	if e is InputEventKey and e.pressed and not e.echo:
		if e.keycode == KEY_1:
			leader = "li"
		elif e.keycode == KEY_2:
			leader = "ye"


func _process(dt: float) -> void:
	_clock += dt
	var lead: Dictionary = capys[leader]
	var partner: Dictionary = capys["ye" if leader == "li" else "li"]
	var keys := Input.get_vector("left", "right", "up", "down")
	var node: Sprite3D = lead.node
	lead.moving = keys != Vector2.ZERO
	if lead.moving:
		var next := node.position + Vector3(keys.x, 0, keys.y) * SPEED * dt
		# over the water, keep to the deck's line
		if absf(next.x - stream_x(next.z)) < STREAM_HALF + 0.6 and absf(next.z - DECK_Z) < 0.5:
			next.z = DECK_Z
		if not _blocked(next):
			node.position = _on_ground(next)
			if node.position.distance_to(_trail[-1] if _trail else Vector3.INF) > 0.2:
				_trail.append(node.position)
				if _trail.size() > 40:
					_trail.pop_front()
		lead.facing = _facing(keys)
	# the partner walks a little behind, along the same steps
	var pn: Sprite3D = partner.node
	var target: Vector3 = _trail[maxi(0, _trail.size() - 5)] if _trail.size() > 5 else pn.position
	var to := target - pn.position
	partner.moving = to.length() > 0.15 and pn.position.distance_to(node.position) > 1.0
	if partner.moving:
		pn.position = _on_ground(pn.position + to.normalized() * minf(SPEED * dt, to.length()))
		partner.facing = _facing(Vector2(to.x, to.z))
	for id in capys:
		_pose(id)
	_water.set_shader_parameter("t", _clock)
	_see_through(node.position)
	# a breeze that rolls across the meadow
	for p in plants:
		p.rotation.z = 0.09 * sin(_clock * 1.6 + float(p.get_meta("phase"))) + 0.03 * sin(_clock * 3.7)
	_aim(dt)


func _facing(d: Vector2) -> String:
	if absf(d.x) > absf(d.y):
		return "right" if d.x > 0 else "left"
	return "down" if d.y > 0 else "up"


func _pose(id: String) -> void:
	var c: Dictionary = capys[id]
	var p := Motion.pose(id, c.facing, c.moving, _clock)
	var s: Sprite3D = c.node
	s.texture = load("res://art/sprites/%s.png" % p.key)
	s.flip_h = p.flip
	s.offset = Vector2(0, s.texture.get_height() / 2.0 + p.lift)


func _aim(dt: float) -> void:
	var at: Vector3 = capys[leader].node.position + Vector3(0, 0.8, 0)
	var want := at + Vector3(0, 4.6, 19.0)
	camera.position = camera.position.lerp(want, minf(1.0, dt * 4.0))
	# look a little past the couple, so the hills and the sky are in the picture
	camera.look_at(camera.position + (at + Vector3(0, 2.6, -6.0) - want), Vector3.UP)


# a tree standing between the camera and the couple turns see-through
func _see_through(at: Vector3) -> void:
	for t in trees:
		var ahead := t.position.z > at.z + 0.3 and t.position.z < at.z + 9.0
		var hides := ahead and absf(t.position.x - at.x) < t.texture.get_width() * t.pixel_size * 0.45
		t.alpha_cut = SpriteBase3D.ALPHA_CUT_DISABLED if hides else SpriteBase3D.ALPHA_CUT_DISCARD
		t.modulate.a = 0.4 if hides else 1.0
