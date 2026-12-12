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
const TENT := Vector2(-9.6, 2.6)
const DOOR := Vector2(-9.4, 3.6)  # where the prompt shows, in front of the flap
const REACH := 1.1
const RESTAURANT := Vector2(-15.5, -10.5)
const KITCHEN_DOOR := Vector2(-16.1, -9.6)
const WINDMILL := Vector2(9.0, -19.0)
const WINDMILL_DOOR := Vector2(8.6, -18.2)
# dirt paths: from the tent to the bridge, on to the windmill, and a branch to the restaurant
const PATHS := [
	[Vector2(-9.4, 3.8), Vector2(-7.6, 3.2), Vector2(-5.9, 1.4), Vector2(-5.2, 0.2), Vector2(-4.6, -0.85)],
	[Vector2(1.5, -0.85), Vector2(3.0, -1.8), Vector2(5.6, -5.0), Vector2(7.6, -10.0), Vector2(8.6, -16.0), Vector2(9.0, -18.4)],
	[Vector2(-5.2, 0.2), Vector2(-7.6, -2.2), Vector2(-11.4, -6.0), Vector2(-14.6, -9.6)],
	[Vector2(-7.6, -2.2), Vector2(-7.4, -8.0), Vector2(-6.5, -12.5), Vector2(-6.4, -15.4)],
	[Vector2(-9.4, 3.8), Vector2(-12.4, 3.4), Vector2(-17.6, 2.6), Vector2(-23.0, 1.6)],
	[Vector2(-7.6, 3.2), Vector2(-6.0, 4.6)],
	[Vector2(3.0, -1.8), Vector2(7.6, -2.4), Vector2(11.0, -2.6), Vector2(14.4, -2.9)],
	[Vector2(7.6, -2.4), Vector2(10.0, 2.0), Vector2(11.0, 7.0), Vector2(10.4, 11.0), Vector2(8.6, 12.4)],
	[Vector2(7.6, -10.0), Vector2(9.6, -11.6)],
]
const STREAM_HALF := 1.05
const SHOP := Vector2(14.0, -4.0)
const SHOP_DOOR := Vector2(14.5, -3.1)
const BALLOON := Vector2(-23.0, 0.5)
const BALLOON_DOOR := Vector2(-23.0, 1.4)
const MINE := Vector2(-6.5, -16.5)
const MINE_DOOR := Vector2(-6.4, -15.6)
# the pond the stream runs into: centre and half sizes
const POND := Vector2(5.5, 10.0)
const POND_R := Vector2(4.2, 2.8)
const DOCK := Vector2(9.9, 9.4)
const FISH_SPOT := Vector2(8.4, 12.2)
# the gardens, one unit a plot like the web valley's tiles: top-left corner here, and
# where they are in the web valley so both share the same plots
const GARDENS := [
	{"owner": "li", "at": Vector2(-17.0, 5.0), "tile": Vector2i(3, 19), "cols": 7, "rows": 4, "pic": Rect2i(96, 608, 224, 128)},
	{"owner": "ye", "at": Vector2(-9.0, 5.0), "tile": Vector2i(12, 19), "cols": 8, "rows": 4, "pic": Rect2i(384, 608, 256, 128)},
	{"owner": "both", "at": Vector2(10.5, -15.5), "tile": Vector2i(35, 9), "cols": 8, "rows": 5, "pic": Rect2i(1120, 288, 256, 160)},
]
# ground levelled for the gardens and buildings (x, z, width, depth)
const PADS := [
	Rect2(-17.6, 4.4, 7.2, 5.2), Rect2(-9.6, 4.4, 9.2, 5.2), Rect2(9.9, -16.1, 9.2, 6.2),
	Rect2(9.0, -6.5, 10.0, 4.0), Rect2(-27.0, -2.0, 8.0, 4.0), Rect2(-11.0, -19.0, 9.0, 4.0),
	Rect2(0.8, 6.6, 10.2, 7.4),
]
# what stands where, for keeping trees off them and feet out of them
const BUILDINGS := {
	"tent": [Vector2(-9.6, 2.6), 6.0], "restaurant": [Vector2(-15.5, -10.5), 8.2], "windmill": [Vector2(9.0, -19.0), 6.0],
	"shop": [Vector2(14.0, -4.0), 9.0], "balloon": [Vector2(-23.0, 0.5), 7.4], "mine": [Vector2(-6.5, -16.5), 8.6],
}
const SITE := "https://yunmo0121.github.io/LuLu_Valley/minigames/%s/index.html"

var world: Node3D
var camera: Camera3D
var capys := {}
var leader := "li"
var _trail: Array[Vector3] = []
var _clock := 0.0
var _water: ShaderMaterial
var _sky: ShaderMaterial
var _env: Environment
var _sun: DirectionalLight3D
var _tint := Color.WHITE
var _prompt: Label
var _text: Dictionary
var _all: Array[Sprite3D] = []
var trees: Array[Sprite3D] = []
var plants: Array[Sprite3D] = []
var bridge: Sprite3D
var fishing: Fishing3D
var _state: Dictionary  # the valley save: gardens and backpacks
var _crops: Dictionary
var _plot_sprites := {}  # plot key -> crop sprite
var _toast: Label
var _toast_left := 0.0
var _pond_water: ShaderMaterial
var _horizon := Color.WHITE
var weather := "clear"
var _rain: CPUParticles3D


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
	leader = Game.active
	_sky_and_sun()
	_ground()
	_stream()
	_pond()
	_things()
	_gardens()
	for id in ["li", "ye"]:
		var s := _sprite(load("res://art/sprites/%s_front.png" % id), 1.0 / 32)
		var from := Vector3(-5.4, 0, 4.6)
		if Game.entry == "tent":
			from = Vector3(DOOR.x, 0, DOOR.y + 0.7)
		elif Game.entry == "windmill":
			from = Vector3(WINDMILL_DOOR.x, 0, WINDMILL_DOOR.y + 1.2)
		elif Game.entry == "shop":
			from = Vector3(SHOP_DOOR.x, 0, SHOP_DOOR.y + 1.0)
		s.position = _on_ground(from + Vector3(0.0 if id == "li" else 0.9, 0, 0.0 if id == "li" else 0.4))
		world.add_child(s)
		capys[id] = {"node": s, "facing": "down", "moving": false}
	_weather()
	for w in [_water, _pond_water]:
		w.set_shader_parameter("sky", _horizon.lerp(Color.WHITE, 0.2))
		w.set_shader_parameter("rain", 1.0 if weather == "rain" else 0.0)
	for sp in _all:
		sp.modulate = Color(_tint, sp.modulate.a)
	_lamps()
	_ui()
	camera = Camera3D.new()
	camera.fov = 30
	world.add_child(camera)
	_aim(1.0)
	if _rain:
		_rain.reparent(camera, false)
		_rain.position = Vector3(0, 6, -8)


# ---- sky, haze and the sun ----

func _sky_and_sun() -> void:
	_sky = ShaderMaterial.new()
	_sky.shader = preload("res://src/world/hd2d/meadow_sky.gdshader")
	var sky := Sky.new()
	sky.sky_material = _sky
	_env = Environment.new()
	_env.background_mode = Environment.BG_SKY
	_env.sky = sky
	_env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	# haze only far off, so the pictures nearby keep their own colours
	_env.fog_enabled = true
	_env.fog_mode = Environment.FOG_MODE_DEPTH
	_env.fog_depth_begin = 28.0
	_env.fog_depth_end = 95.0
	_env.fog_density = 0.85
	_env.fog_sky_affect = 0.12
	_env.tonemap_mode = Environment.TONE_MAPPER_LINEAR
	var we := WorldEnvironment.new()
	we.environment = _env
	world.add_child(we)
	_sun = DirectionalLight3D.new()
	_sun.shadow_enabled = true
	_sun.shadow_blur = 1.5
	_sun.directional_shadow_max_distance = 60
	world.add_child(_sun)
	_light(Game.hour())


# morning, midday, late afternoon, dusk and night; the hour slides between them
const TIMES := [
	[5.0, {"amb": 0.42, "top": Color(0.3, 0.33, 0.5), "horizon": Color(0.72, 0.6, 0.66), "sun": Color(1.0, 0.75, 0.7), "energy": 0.12, "pitch": -8.0, "yaw": 70.0, "ambient": Color(0.5, 0.52, 0.66), "tint": Color(0.82, 0.78, 0.86)}],
	[8.0, {"amb": 0.62, "top": Color(0.5, 0.64, 0.8), "horizon": Color(0.9, 0.84, 0.8), "sun": Color(1.0, 0.86, 0.74), "energy": 0.4, "pitch": -22.0, "yaw": 60.0, "ambient": Color(0.7, 0.74, 0.82), "tint": Color(1.0, 0.97, 0.95)}],
	[13.0, {"amb": 0.44, "top": Color(0.42, 0.6, 0.8), "horizon": Color(0.82, 0.87, 0.88), "sun": Color(1.0, 0.92, 0.8), "energy": 0.34, "pitch": -38.0, "yaw": -35.0, "ambient": Color(0.72, 0.78, 0.86), "tint": Color(1, 1, 1)}],
	[17.5, {"amb": 0.62, "top": Color(0.45, 0.55, 0.75), "horizon": Color(0.98, 0.8, 0.66), "sun": Color(1.0, 0.72, 0.5), "energy": 0.44, "pitch": -14.0, "yaw": -70.0, "ambient": Color(0.74, 0.68, 0.72), "tint": Color(1.0, 0.92, 0.84)}],
	[19.5, {"amb": 0.46, "top": Color(0.3, 0.3, 0.5), "horizon": Color(0.82, 0.58, 0.58), "sun": Color(0.95, 0.6, 0.55), "energy": 0.1, "pitch": -5.0, "yaw": -80.0, "ambient": Color(0.52, 0.5, 0.66), "tint": Color(0.8, 0.74, 0.82)}],
	[22.0, {"amb": 0.42, "top": Color(0.1, 0.13, 0.26), "horizon": Color(0.22, 0.26, 0.4), "sun": Color(0.6, 0.7, 0.95), "energy": 0.06, "pitch": -40.0, "yaw": 20.0, "ambient": Color(0.3, 0.34, 0.52), "tint": Color(0.5, 0.55, 0.72)}],
]


func _light(hour: float) -> void:
	var h := fposmod(hour - 5.0, 24.0) + 5.0
	var a: Array = TIMES[-1]
	var b: Array = TIMES[0]
	var k := 0.0
	for i in TIMES.size() - 1:
		if h >= TIMES[i][0] and h < TIMES[i + 1][0]:
			a = TIMES[i]
			b = TIMES[i + 1]
			k = (h - a[0]) / (b[0] - a[0])
	if h >= TIMES[-1][0]:
		k = 0.0
	var x: Dictionary = a[1]
	var y: Dictionary = b[1]
	var mix_c := func(key: String) -> Color: return (x[key] as Color).lerp(y[key], k)
	_sky.set_shader_parameter("top", mix_c.call("top"))
	_sky.set_shader_parameter("horizon", mix_c.call("horizon"))
	var dark: float = 1.0 - (mix_c.call("tint") as Color).v
	_sky.set_shader_parameter("cloud", Color(0.97, 0.96, 0.94).lerp(mix_c.call("horizon"), clampf(0.25 + dark * 2.2, 0, 1)))
	_sky.set_shader_parameter("cloud_shade", Color(0.9, 0.9, 0.93).lerp(mix_c.call("top"), clampf(0.15 + dark * 2.2, 0, 1)))
	_sun.light_color = mix_c.call("sun")
	_sun.light_energy = lerpf(x.energy, y.energy, k)
	_sun.rotation_degrees = Vector3(lerpf(x.pitch, y.pitch, k), lerpf(x.yaw, y.yaw, k), 0)
	_env.ambient_light_color = mix_c.call("ambient")
	_env.ambient_light_energy = lerpf(x.amb, y.amb, k)
	_env.fog_light_color = (mix_c.call("horizon") as Color).lerp(mix_c.call("top"), 0.2)
	# the pictures aren't lit, so evening and night tint them instead
	_tint = mix_c.call("tint")
	_horizon = mix_c.call("horizon")


# ---- hills ----

static func stream_x(z: float) -> float:
	return 2.6 * sin(z * 0.13) + 0.6 * sin(z * 0.37)


static func hills(x: float, z: float) -> float:
	var h := _raw(x, z)
	for pad in PADS:
		var r: Rect2 = pad
		var d := Vector2(maxf(0, maxf(r.position.x - x, x - r.end.x)), maxf(0, maxf(r.position.y - z, z - r.end.y))).length()
		var w := 1.0 - smoothstep(0.0, 1.6, d)
		if w > 0.0:
			var c := r.get_center()
			h = lerpf(h, _raw(c.x, c.y), w)
	return h


static func _raw(x: float, z: float) -> float:
	var back := smoothstep(-6.0, -40.0, z) * 9.0
	var sides := smoothstep(11.0, 30.0, absf(x)) * 4.5
	var roll := 0.35 * sin(x * 0.31) * cos(z * 0.23) + 0.25 * sin(x * 0.11 + z * 0.17)
	var meadow := 1.0 - smoothstep(9.0, 4.0, Vector2(x + 2.0, z - 2.0).length()) * 0.8
	return (back + sides + roll) * meadow


static func height(x: float, z: float) -> float:
	var d := absf(x - stream_x(z))
	# the stream runs down into the pond and stops there
	var cut := (1.0 - smoothstep(STREAM_HALF * 0.6, STREAM_HALF * 2.2, d)) * 0.75 * (1.0 - smoothstep(POND.y - 1.5, POND.y, z))
	cut = maxf(cut, (1.0 - smoothstep(0.75, 1.25, pond_e(x, z))) * 0.75)
	return hills(x, z) - cut


## inside the pond below 1, at its edge 1
static func pond_e(x: float, z: float) -> float:
	return Vector2((x - POND.x) / POND_R.x, (z - POND.y) / POND_R.y).length()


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
	var segs := PackedVector4Array()
	for line in PATHS:
		for i in line.size() - 1:
			segs.append(Vector4(line[i].x, line[i].y, line[i + 1].x, line[i + 1].y))
	m.set_shader_parameter("segs", segs)
	m.set_shader_parameter("seg_count", segs.size())
	var dirt: Image = load("res://art/meadow/dirt_ew.png").get_image().get_region(Rect2i(24, 72, 128, 30))
	dirt.resize(64, 15, Image.INTERPOLATE_NEAREST)
	m.set_shader_parameter("dirt", ImageTexture.create_from_image(dirt))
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
	while z < POND.y - 1.0:
		var cx := stream_x(z)
		var y := hills(cx, z) - 0.48
		st.set_normal(Vector3.UP)
		st.set_uv(Vector2(0, v))
		st.add_vertex(Vector3(cx - STREAM_HALF, y, z))
		st.set_normal(Vector3.UP)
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


# ---- the pond at the foot of the stream, with the dock to fish from ----

func _pond() -> void:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var y := hills(POND.x, POND.y) - 0.48
	var n := 48
	for i in n:
		var a0 := TAU * i / n
		var a1 := TAU * (i + 1) / n
		for p in [Vector2.ZERO, Vector2(cos(a0), sin(a0)), Vector2(cos(a1), sin(a1))]:
			st.set_uv(p * 0.5 + Vector2(0.5, 0.5))
			st.set_normal(Vector3.UP)
			st.add_vertex(Vector3(POND.x + p.x * POND_R.x * 1.08, y, POND.y + p.y * POND_R.y * 1.08))
	var mesh := MeshInstance3D.new()
	mesh.mesh = st.commit()
	mesh.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	_pond_water = _water.duplicate()
	_pond_water.set_shader_parameter("round", true)
	_pond_water.set_shader_parameter("flow", 0.03)
	_pond_water.set_shader_parameter("scale", Vector2(5.0, 3.4))
	mesh.material_override = _pond_water
	world.add_child(mesh)
	var M := "res://art/meadow/"
	# the dock with its lantern on the east shore, a bucket by it
	var dock := _put(M + "dock_lantern.png", 1.0 / 64, DOCK.x, DOCK.y, false)
	dock.position.y = y - 0.15
	_put(M + "bucket.png", 1.0 / 110, DOCK.x + 1.0, DOCK.y + 0.6, false)
	# cattails, rocks and lilies round the edge, from the pond pack
	var rng := RandomNumberGenerator.new()
	rng.seed = 11
	for i in 22:
		var a := rng.randf_range(0, TAU)
		if absf(wrapf(a, -PI, PI)) < 0.5 or absf(wrapf(a + PI / 2, -PI, PI)) < 0.35 or sin(a) > 0.2:
			continue  # keep the dock, the stream's mouth and the near shore open
		var r := rng.randf_range(1.02, 1.18)
		var x := POND.x + cos(a) * POND_R.x * r
		var z := POND.y + sin(a) * POND_R.y * r
		var pick: String = ["cattail_medium.png", "rocks_cluster.png", "reeds.png", "rock_moss.png"][rng.randi() % 4]
		_put(M + pick, 1.0 / 110, x, z)
	for i in 6:
		var lily := _sprite(load(M + ["lily_single.png", "lily_pink.png"][i % 2]), 1.0 / 120, false)
		lily.rotation.x = -PI / 2
		lily.offset = Vector2.ZERO
		lily.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		lily.position = Vector3(POND.x + rng.randf_range(-2.4, 1.2), y + 0.02, POND.y + rng.randf_range(-1.3, 1.4))
		world.add_child(lily)
	fishing = Fishing3D.new()
	world.add_child(fishing)


# ---- the gardens: Kristie's tilled beds laid on the ground, crops stood on them ----

func _gardens() -> void:
	_crops = Garden.crops()
	_state = Garden.load_state()
	var fields: Image = load("res://art/maps/valley/v2/fields.png").get_image()
	for g in GARDENS:
		var size := Vector2(g.cols, g.rows)
		var plane := PlaneMesh.new()
		plane.size = size
		var bed := MeshInstance3D.new()
		bed.mesh = plane
		var m := StandardMaterial3D.new()
		m.albedo_texture = ImageTexture.create_from_image(fields.get_region(g.pic))
		m.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
		m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA_SCISSOR
		m.roughness = 1.0
		bed.material_override = m
		var c: Vector2 = g.at + size / 2.0
		bed.position = Vector3(c.x, hills(c.x, c.y) + 0.03, c.y)
		world.add_child(bed)
	_refresh_plots()


func _plot_at(p: Vector3) -> Dictionary:
	for g in GARDENS:
		var col := floori(p.x - g.at.x)
		var row := floori(p.z - g.at.y)
		if col >= 0 and col < g.cols and row >= 0 and row < g.rows:
			var t: Vector2i = g.tile
			return {"owner": g.owner, "key": "%d,%d" % [t.x + col, t.y + row], "centre": Vector2(g.at.x + col + 0.5, g.at.y + row + 0.5)}
	return {}


func _refresh_plots() -> void:
	var now := Garden.now_ms()
	for g in GARDENS:
		for row in g.rows:
			for col in g.cols:
				var t: Vector2i = g.tile
				var key := "%d,%d" % [t.x + col, t.y + row]
				var plot = _state.plots.get(key)
				var s: Sprite3D = _plot_sprites.get(key)
				if plot == null:
					if s:
						s.visible = false
					continue
				if s == null:
					s = _sprite(load("res://art/sprites/%s.png" % plot.crop), 1.0 / 32)
					s.region_enabled = true
					s.offset = Vector2(0, 16)
					s.position = _on_ground(Vector3(g.at.x + col + 0.5, 0, g.at.y + row + 0.55))
					world.add_child(s)
					_plot_sprites[key] = s
				s.texture = load("res://art/sprites/%s.png" % plot.crop)
				s.region_rect = Rect2(32 * Garden.stage(_crops[plot.crop], plot, now), 0, 32, 32)
				s.modulate = Color(_tint, 1)
				s.visible = true


func _duration(ms: float) -> String:
	var mins := maxi(1, ceili(ms / 60000.0))
	if mins < 60:
		return _text.minutes.replace("{m}", str(mins))
	return _text.hours.replace("{h}", str(mins / 60)).replace("{m}", str(mins % 60))


func _crop_name(id: String) -> String:
	return _text.get("crop." + id, id)


func _garden_prompt(spot: Dictionary) -> String:
	if spot.owner != leader and spot.owner != "both":
		return _text.notYours.replace("{owner}", Garden.player(spot.owner).name)
	var plot = _state.plots.get(spot.key)
	if plot == null:
		return "E · " + _text["garden.plant"].replace("{crop}", _crop_name(Garden.player(leader).crop))
	var crop: Dictionary = _crops[plot.crop]
	var now := Garden.now_ms()
	if Garden.stage(crop, plot, now) >= 3:
		return "E · " + _text["garden.harvest"].replace("{crop}", _crop_name(plot.crop))
	return _text["garden.cell"].replace("{crop}", _crop_name(plot.crop)).replace("{left}", _duration(Garden.ready_at(crop, plot) - now))


func _tap_garden(spot: Dictionary) -> void:
	_state = Garden.load_state()
	var r := Garden.tap(_state, spot.owner, leader, spot.key, Garden.now_ms(), _crops)
	match r.kind:
		"notYours":
			_say(_text.notYours.replace("{owner}", Garden.player(r.owner).name))
		"planted":
			Garden.save_state(_state)
			_say(_text.planted.replace("{crop}", _crop_name(r.crop)))
		"growing":
			_say(_text.growing.replace("{crop}", _crop_name(r.crop)).replace("{left}", _duration(r.left)))
		"harvested":
			Garden.save_state(_state)
			_say(_text.harvested.replace("{crop}", _crop_name(r.crop)).replace("{to}", Garden.player(r.to).name).replace("{count}", str(r.count)))
	_refresh_plots()


func _caught(fish: String) -> void:
	_state = Garden.load_state()
	_state.bag[leader][fish] = int(_state.bag[leader].get(fish, 0)) + 1
	Garden.save_state(_state)


func _say(text: String) -> void:
	_toast.text = text
	_toast.visible = true
	_toast_left = 3.0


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
	_all.append(s)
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
	_put(A + "lu_home.png", 1.0 / 16, TENT.x, TENT.y, false)
	_put(M + "restaurant_valley.png", 1.0 / 32, RESTAURANT.x, RESTAURANT.y, false)
	_put(M + "windmill_exterior.png", 1.0 / 64, WINDMILL.x, WINDMILL.y, false)
	# Xiaomai's shop across the stream, the orange balloon west of home, the mine up the hill
	_put(M + "wheat_shop_exterior.png", 1.0 / 64, SHOP.x, SHOP.y, false)
	_put(M + "orange_adventure_valley.png", 1.0 / 32, BALLOON.x, BALLOON.y, false)
	_put(M + "gold_mining_valley.png", 1.0 / 32, MINE.x, MINE.y, false)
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
		if not _clear(x, z, 2.5):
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
			if absf(x - stream_x(z)) < STREAM_HALF + 0.4 or not _clear(x, z, 0.6) or _path_dist(Vector2(x, z)) < 0.7 or Vector2(x, z).distance_to(DOOR) < 1.5:
				continue
			var name: String = bloom[rng.randi() % 4] if rng.randf() < 0.35 else green[rng.randi() % 3]
			var p := _put(M + name, 1.0 / 120, x, z, false)
			p.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
			p.set_meta("phase", x * 0.7 + z * 0.4)
			plants.append(p)
	# rocks, reeds and daisies on the banks
	for i in 40:
		var z := rng.randf_range(-14, POND.y - 3.0)
		var side := -1.0 if rng.randf() < 0.5 else 1.0
		var x := stream_x(z) + side * (STREAM_HALF + rng.randf_range(0.3, 0.9))
		if absf(z - BRIDGE_Z) < 2.2:
			continue
		var pick: String = ["reeds.png", "daisies_small.png", "rock_small.png", "rock_moss.png"][rng.randi() % 4]
		_put(M + pick, 1.0 / 110, x, z)


## nothing here: no building, garden, pond or door within the margin
func _clear(x: float, z: float, margin: float) -> bool:
	var p := Vector2(x, z)
	for b in BUILDINGS.values():
		var c: Vector2 = b[0]
		if absf(x - c.x) < b[1] / 2.0 + margin and z > c.y - 2.5 - margin and z < c.y + 1.5 + margin:
			return false
	for g in GARDENS:
		if Rect2(g.at, Vector2(g.cols, g.rows)).grow(margin).has_point(p):
			return false
	return pond_e(x, z) > 1.0 + margin / 2.5


func _path_dist(p: Vector2) -> float:
	var best := INF
	for line in PATHS:
		for i in line.size() - 1:
			best = minf(best, p.distance_to(Geometry2D.get_closest_point_to_segment(p, line[i], line[i + 1])))
	return best


# ---- walking ----

func _blocked(p: Vector3) -> bool:
	if pond_e(p.x, p.z) < 1.05:
		return true
	for b in BUILDINGS.values():
		var c: Vector2 = b[0]
		if absf(p.x - c.x) < b[1] * 0.42 and p.z > c.y - 1.2 and p.z < c.y + 0.25:
			return true
	var in_stream := absf(p.x - stream_x(p.z)) < STREAM_HALF + 0.25 and p.z < POND.y - 1.0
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
	if e.is_action_pressed("act"):
		_act()
		return
	if e is InputEventKey and e.pressed and not e.echo:
		if e.keycode == KEY_1:
			leader = "li"
		elif e.keycode == KEY_2:
			leader = "ye"
		Game.active = leader


## the doors in the meadow: where to stand, what it says, and where it leads
func _doors() -> Dictionary:
	return {
		"tent": [DOOR, _text.enterTent],
		"kitchen": [KITCHEN_DOOR, _text["kitchen.prompt"]],
		"windmill": [WINDMILL_DOOR, _text.enterWindmill],
		"shop": [SHOP_DOOR, _text["shop.enter"]],
		"adventure": [BALLOON_DOOR, _text["adventure.prompt"]],
		"gold-rush": [MINE_DOOR, _text["goldRush.prompt"]],
	}


func _act() -> void:
	if fishing.busy():
		fishing.act()
		return
	match _near():
		"tent":
			Game.came_from = "meadow"
			Game.go_to("tent", "outside")
		"windmill":
			Game.came_from = "meadow"
			Game.go_to("windmill_1f", "outside")
		"shop":
			Game.came_from = "meadow"
			Game.go_to("shop", "outside")
		"kitchen", "adventure", "gold-rush":
			_open_game(_near())
		"fish":
			fishing.act()
		"garden":
			_tap_garden(_plot_at(capys[leader].node.position))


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
		if absf(next.x - stream_x(next.z)) < STREAM_HALF + 0.6 and absf(next.z - DECK_Z) < 1.2:
			next.z = DECK_Z
		# stopped by the water near the bridge: slide along the bank to it instead
		if _blocked(next) and absf(node.position.z - DECK_Z) < 7.0:
			var toward := signf(DECK_Z - node.position.z)
			var away := signf(node.position.x - stream_x(node.position.z))
			# straight along the bank, or easing off it where the stream bends in
			for d in [Vector3(0, 0, toward), Vector3(away * 0.7, 0, toward * 0.7), Vector3(away, 0, 0)]:
				var slide: Vector3 = node.position + d * SPEED * dt
				if absf(slide.z - DECK_Z) < 0.06:
					slide.z = DECK_Z
				if not _blocked(slide):
					next = slide
					break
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
	_sky.set_shader_parameter("t", _clock)
	_update_prompt()
	if _toast_left > 0.0:
		_toast_left -= dt
		_toast.visible = _toast_left > 0.0
	if fishing.busy() and lead.moving:
		fishing.stop()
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
		t.modulate = Color(_tint, 0.4 if hides else 1.0)


# ---- the tent door ----

func _ui() -> void:
	_text = JSON.parse_string(FileAccess.get_file_as_string("res://data/text.json"))
	var layer := CanvasLayer.new()
	add_child(layer)
	var font: Font = load("res://art/fonts/zcool-kuaile-chinese-simplified-400-normal.woff2")
	_prompt = Label.new()
	_prompt.add_theme_font_override("font", font)
	_prompt.add_theme_font_size_override("font_size", 22)
	_prompt.add_theme_color_override("font_color", Color("fff7e6"))
	_prompt.add_theme_color_override("font_outline_color", Color("6b4a5a"))
	_prompt.add_theme_constant_override("outline_size", 6)
	_prompt.visible = false
	layer.add_child(_prompt)
	var help := _prompt.duplicate() as Label
	help.add_theme_font_size_override("font_size", 16)
	help.text = _text.meadowHelp
	help.position = Vector2(18, 14)
	help.visible = true
	layer.add_child(help)
	_toast = _prompt.duplicate() as Label
	_toast.add_theme_font_size_override("font_size", 20)
	_toast.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_toast.set_anchors_preset(Control.PRESET_CENTER_BOTTOM)
	_toast.offset_top = -70
	_toast.offset_left = -400
	_toast.offset_right = 400
	_toast.visible = false
	layer.add_child(_toast)
	var water_y := hills(POND.x, POND.y) - 0.45
	fishing.setup(Vector3(POND.x + 1.0, water_y, POND.y + 0.6), _on_ground(Vector3(FISH_SPOT.x, 0, FISH_SPOT.y)), _text)
	fishing.said.connect(_say)
	fishing.caught.connect(_caught)


func _near() -> String:
	var p: Vector3 = capys[leader].node.position
	var at := Vector2(p.x, p.z)
	var doors := _doors()
	for name in doors:
		if at.distance_to(doors[name][0]) < REACH:
			return name
	if at.distance_to(FISH_SPOT) < REACH:
		return "fish"
	if not _plot_at(p).is_empty():
		return "garden"
	return ""


# The mini-games are the same single-file games as on the arcade page, next to this
# one on the site. In the browser one opens over this page, with a button back; coins
# go into the shared wallet. On a computer it opens in the browser.
func _open_game(game: String) -> void:
	if not OS.has_feature("web"):
		OS.shell_open(SITE % game)
		return
	JavaScriptBridge.eval("""
		(() => {
			if (document.getElementById('minigame')) return;
			const box = document.createElement('div');
			box.id = 'minigame';
			box.style.cssText = 'position:fixed;inset:0;z-index:10;background:#2b1d16';
			box.innerHTML = '<iframe src="../minigames/%s/index.html" style="border:0;width:100%%;height:100%%" allow="autoplay"></iframe>'
				+ '<button style="position:fixed;top:12px;right:12px;font:18px sans-serif;padding:6px 12px;border-radius:10px;border:2px solid #5a3a1e;background:#fff7e6;color:#5a3a1e">%s</button>';
			box.querySelector('button').onclick = () => { box.remove(); document.querySelector('canvas').focus(); };
			document.body.appendChild(box);
			box.querySelector('iframe').focus();
		})()
	""" % [game, _text["kitchen.back"]], true)


func _update_prompt() -> void:
	var spot := _near()
	_prompt.visible = spot != ""
	if fishing.busy():
		_prompt.visible = false
	elif spot == "garden":
		_prompt.text = _garden_prompt(_plot_at(capys[leader].node.position))
	elif spot == "fish":
		_prompt.text = "E · " + _text["fish.go"]
	elif spot != "":
		_prompt.text = "E · " + _doors()[spot][1]
	if _prompt.visible:
		var p: Vector3 = capys[leader].node.position + Vector3(0, 2.0, 0)
		_prompt.position = camera.unproject_position(p) * SHRINK - _prompt.size / 2.0


# ---- weather: the same rainy days and misty mornings as the web valley ----

func _weather() -> void:
	weather = Game.weather_override
	if weather == "":
		var d := Time.get_date_dict_from_system()
		weather = Daylight.weather({"year": d.year, "month": d.month, "day": d.day}, Game.hour())
	if weather == "mist":
		# low cloud lying in the valley: near things soften, far hills fade out
		_env.fog_depth_begin = 9.0
		_env.fog_depth_end = 55.0
		_env.fog_density = 0.6
		_env.fog_light_color = Color(0.84, 0.87, 0.9)
		_sky.set_shader_parameter("cover", 0.7)
		_sun.light_energy *= 0.6
	elif weather == "rain":
		# a grey sky, soft light, rain falling round the couple and rings on the water
		_sky.set_shader_parameter("cover", 0.25)
		_sky.set_shader_parameter("top", Color(0.52, 0.56, 0.62))
		_sky.set_shader_parameter("horizon", Color(0.7, 0.72, 0.74))
		_sky.set_shader_parameter("cloud", Color(0.74, 0.76, 0.8))
		_sky.set_shader_parameter("cloud_shade", Color(0.6, 0.63, 0.68))
		_sun.light_energy *= 0.3
		_env.ambient_light_energy *= 0.9
		_env.fog_depth_begin = 14.0
		_env.fog_depth_end = 70.0
		_env.fog_light_color = Color(0.68, 0.7, 0.74)
		_tint *= Color(0.86, 0.88, 0.92)
		_horizon = Color(0.72, 0.75, 0.78)
		_rain = CPUParticles3D.new()
		var drop := QuadMesh.new()
		drop.size = Vector2(0.025, 0.45)
		var m := StandardMaterial3D.new()
		m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
		m.albedo_color = Color(0.85, 0.9, 0.98, 0.45)
		m.billboard_mode = BaseMaterial3D.BILLBOARD_FIXED_Y
		drop.material = m
		_rain.mesh = drop
		_rain.amount = 700
		_rain.lifetime = 0.9
		_rain.preprocess = 1.0
		_rain.emission_shape = CPUParticles3D.EMISSION_SHAPE_BOX
		_rain.emission_box_extents = Vector3(16, 0.5, 14)
		_rain.direction = Vector3(0.08, -1, 0)
		_rain.spread = 2.0
		_rain.gravity = Vector3(0, -6, 0)
		_rain.initial_velocity_min = 11.0
		_rain.initial_velocity_max = 13.0
		_rain.local_coords = false
		_rain.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		world.add_child(_rain)


# ---- lamps: the lanterns and windows already painted glow, and light the ground at night ----

func _lamps() -> void:
	var night := clampf((0.97 - _tint.v) / 0.35, 0.0, 1.0)
	if night <= 0.0:
		return
	var glow := GradientTexture2D.new()
	glow.fill = GradientTexture2D.FILL_RADIAL
	glow.fill_from = Vector2(0.5, 0.5)
	glow.fill_to = Vector2(0.5, 0.0)
	glow.width = 64
	glow.height = 64
	var g := Gradient.new()
	g.set_color(0, Color(1.0, 0.85, 0.55, 0.85))
	g.set_color(1, Color(1.0, 0.7, 0.4, 0.0))
	glow.gradient = g
	var bw := bridge.texture.get_width() * bridge.pixel_size
	var bh := bridge.texture.get_height() * bridge.pixel_size
	var left := bridge.position.x - bw / 2.0
	var spots := [
		# the two bridge lanterns
		Vector3(left + 0.12 * bw, bridge.position.y + 0.72 * bh, BRIDGE_Z + 0.05),
		Vector3(left + 0.93 * bw, bridge.position.y + 0.42 * bh, BRIDGE_Z + 0.05),
		# inside the tent, through the flap
		_on_ground(Vector3(TENT.x, 0, TENT.y + 0.1)) + Vector3(0, 1.0, 0),
		# the restaurant's windows and the windmill's door lamps
		_on_ground(Vector3(RESTAURANT.x - 0.5, 0, RESTAURANT.y + 0.1)) + Vector3(0, 1.6, 0),
		_on_ground(Vector3(8.6, 0, -18.9)) + Vector3(0, 1.4, 0),
		# the shop's lamp, the balloon's lanterns, the mine's lantern, the dock's
		_on_ground(Vector3(SHOP.x + 1.2, 0, SHOP.y + 0.1)) + Vector3(0, 1.8, 0),
		_on_ground(Vector3(BALLOON.x, 0, BALLOON.y + 0.1)) + Vector3(0, 1.8, 0),
		_on_ground(Vector3(MINE.x + 0.2, 0, MINE.y + 0.1)) + Vector3(0, 1.4, 0),
		_on_ground(Vector3(DOCK.x - 0.3, 0, DOCK.y + 0.1)) + Vector3(0, 2.0, 0),
	]
	for p in spots:
		var light := OmniLight3D.new()
		light.light_color = Color(1.0, 0.78, 0.5)
		light.omni_range = 3.4
		light.light_energy = 1.4 * night
		light.position = p + Vector3(0, 0.3, 0.4)
		world.add_child(light)
		var halo := Sprite3D.new()
		halo.texture = glow
		halo.pixel_size = 1.6 / 64.0
		halo.billboard = BaseMaterial3D.BILLBOARD_ENABLED
		halo.shaded = false
		halo.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		halo.modulate = Color(1, 1, 1, night)
		halo.position = p + Vector3(0, 0, 0.15)
		world.add_child(halo)
	# the tent lit from inside: warm light through the open flap, on the canvas and the grass
	var flap := Sprite3D.new()
	flap.texture = glow
	flap.pixel_size = 3.4 / 64.0
	flap.billboard = BaseMaterial3D.BILLBOARD_DISABLED
	flap.shaded = false
	flap.modulate = Color(1.0, 0.82, 0.5, 0.75 * night)
	flap.position = _on_ground(Vector3(TENT.x + 0.1, 0, TENT.y + 0.12)) + Vector3(0, 1.1, 0)
	world.add_child(flap)
	var inside := OmniLight3D.new()
	inside.light_color = Color(1.0, 0.75, 0.45)
	inside.omni_range = 5.0
	inside.light_energy = 2.2 * night
	inside.position = _on_ground(Vector3(TENT.x, 0, TENT.y + 1.3)) + Vector3(0, 0.6, 0)
	world.add_child(inside)
