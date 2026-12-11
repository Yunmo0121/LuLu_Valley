class_name Build
## Pieces of the Spring Valley: the terrain mesh, pixel pictures standing in
## 3D, and the small 3D builds (tent, bridge, steps, fence, tree trunk).

# The camera looks down at this angle; standing pictures are made taller by
# 1/cos of it, so on screen they keep their drawn proportions.
const PITCH := deg_to_rad(50.0)
const ENV_TEXEL := 1.0 / 16.0
const CHAR_TEXEL := 1.0 / 32.0
const HD := "res://art/hd2d/"


static func stretch() -> float:
	return 1.0 / cos(PITCH)


static func _shader(path: String) -> ShaderMaterial:
	var m := ShaderMaterial.new()
	m.shader = load(path)
	return m


static func terrain(g: Ground) -> Node3D:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var cols := g.columns()
	var rows := g.rows()
	for j in rows:
		for i in cols:
			st.add_vertex(Vector3(float(i) / g.res, g.sample(i, j), float(j) / g.res))
	for j in rows - 1:
		for i in cols - 1:
			var a := j * cols + i
			for k in [a, a + 1, a + cols, a + 1, a + cols + 1, a + cols]:
				st.add_index(k)
	st.generate_normals()
	var mesh := st.commit()
	var m := _shader("res://src/world/hd2d/terrain.gdshader")
	m.set_shader_parameter("top_tex", load(HD + "top.png"))
	m.set_shader_parameter("rock_tex", load(HD + "tex/rock.png"))
	m.set_shader_parameter("soil_tex", load(HD + "tex/soil.png"))
	m.set_shader_parameter("slope_tex", load(HD + "slope.png"))
	m.set_shader_parameter("world_size", g.size)
	m.set_shader_parameter("lip", Color("5fa653"))
	var mi := MeshInstance3D.new()
	mi.mesh = mesh
	mi.material_override = m
	var body := StaticBody3D.new()
	var shape := CollisionShape3D.new()
	shape.shape = mesh.create_trimesh_shape()
	body.add_child(shape)
	mi.add_child(body)
	return mi


# A pixel picture standing upright, its bottom centre at the node's origin.
static func sprite(tex: Texture2D, texel := ENV_TEXEL, sway := 0.0, phase := 0.0) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	var q := QuadMesh.new()
	mi.mesh = q
	var m := _shader("res://src/world/hd2d/sprite.gdshader")
	m.set_shader_parameter("tex", tex)
	m.set_shader_parameter("sway", sway)
	m.set_shader_parameter("phase", phase)
	m.set_shader_parameter("texel", texel)
	mi.material_override = m
	fit(mi, tex, texel)
	return mi


static func fit(mi: MeshInstance3D, tex: Texture2D, texel: float) -> void:
	var size := tex.get_size() * texel
	var q: QuadMesh = mi.mesh
	q.size = Vector2(size.x, size.y * stretch())
	q.center_offset = Vector3(0, size.y * stretch() / 2.0, 0)


# A picture lying on the ground, like a blanket or a soft shadow.
static func decal(tex: Texture2D, texel := ENV_TEXEL, shade := false) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	var p := PlaneMesh.new()
	p.size = tex.get_size() * texel
	mi.mesh = p
	var m := StandardMaterial3D.new()
	m.albedo_texture = tex
	m.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
	m.roughness = 1.0
	if shade:
		m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
		m.albedo_color = Color(0.24, 0.36, 0.6, 0.28)
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	else:
		m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA_SCISSOR
	mi.material_override = m
	return mi


static func box(size: Vector3, tex: String, tile := 2.0) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	var b := BoxMesh.new()
	b.size = size
	mi.mesh = b
	var m := _shader("res://src/world/hd2d/solid.gdshader")
	m.set_shader_parameter("tex", load(HD + "tex/" + tex + ".png"))
	m.set_shader_parameter("tile", tile)
	mi.material_override = m
	return mi


# An A-frame tent: two sloping canvas sides, a back wall and a front with a dark doorway.
static func tent(width := 3.4, depth := 3.6, height := 2.7) -> Node3D:
	var root := Node3D.new()
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var hw := width / 2.0
	var hd := depth / 2.0
	var ridge_b := Vector3(0, height, -hd)
	var ridge_f := Vector3(0, height, hd)
	var quads := [
		[Vector3(-hw, 0, -hd), ridge_b, ridge_f, Vector3(-hw, 0, hd)],
		[Vector3(hw, 0, hd), ridge_f, ridge_b, Vector3(hw, 0, -hd)],
	]
	for q in quads:
		for idx in [0, 1, 2, 0, 2, 3]:
			st.add_vertex(q[idx])
	for v in [Vector3(-hw, 0, -hd), Vector3(hw, 0, -hd), ridge_b, Vector3(hw, 0, hd), Vector3(-hw, 0, hd), ridge_f]:
		st.add_vertex(v)
	st.generate_normals()
	var mi := MeshInstance3D.new()
	mi.mesh = st.commit()
	var m := _shader("res://src/world/hd2d/solid.gdshader")
	m.set_shader_parameter("tex", load(HD + "tex/canvas.png"))
	m.set_shader_parameter("tile", 2.0)
	mi.material_override = m
	root.add_child(mi)
	# the front, painted like Kristie's tent: pink edging, tied curtains and the doorway
	var front := MeshInstance3D.new()
	var fq := QuadMesh.new()
	fq.size = Vector2(width, height)
	fq.center_offset = Vector3(0, height / 2.0, 0)
	front.mesh = fq
	var fm := StandardMaterial3D.new()
	fm.albedo_texture = load(HD + "tex/tent_front.png")
	fm.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
	fm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA_SCISSOR
	fm.roughness = 1.0
	front.material_override = fm
	front.position.z = hd + 0.02
	root.add_child(front)
	# ridge pole with a knob at each end
	var pole := box(Vector3(0.14, 0.14, depth + 0.4), "bark", 1.0)
	pole.position = Vector3(0, height, 0)
	root.add_child(pole)
	return root


# A gently arched bridge of planks with posts and rails, running east-west.
static func bridge(length: float, width := 1.5) -> Node3D:
	var root := Node3D.new()
	var n := 9
	for i in n:
		var t := (i + 0.5) / n
		var plank := box(Vector3(length / n + 0.02, 0.12, width), "plank", 1.0)
		plank.position = Vector3((t - 0.5) * length, Ground.DECK - 0.06 + sin(t * PI) * Ground.ARCH, 0)
		root.add_child(plank)
	for side in [-1.0, 1.0]:
		for i in 4:
			var t := i / 3.0
			var post := box(Vector3(0.12, 0.7, 0.12), "bark", 1.0)
			post.position = Vector3((t - 0.5) * (length - 0.2), sin(t * PI) * 0.35 + 0.35, side * (width / 2.0 - 0.05))
			root.add_child(post)
		for i in 6:
			var t := (i + 0.5) / 6.0
			var rail := box(Vector3(length / 6.0 + 0.03, 0.08, 0.08), "plank", 1.0)
			rail.position = Vector3((t - 0.5) * (length - 0.2), sin(t * PI) * 0.35 + 0.62, side * (width / 2.0 - 0.05))
			root.add_child(rail)
	return root


# Stone steps up a ramp: [x0, x1, z where it is high, z where it is low, top height].
static func steps(ramp: Array, g: Ground) -> Node3D:
	var root := Node3D.new()
	var n := 6
	var x0: float = ramp[0]
	var x1: float = ramp[1]
	var zh: float = ramp[2]
	var zl: float = ramp[3]
	var top: float = ramp[4]
	var dz := (zl - zh) / n
	for i in n:
		var y := top * (1.0 - float(i + 1) / n)
		var s := box(Vector3(x1 - x0, top / n + 0.04, absf(dz) + 0.02), "step", 1.0)
		s.position = Vector3((x0 + x1) / 2.0, y + top / n / 2.0 - 0.02, zh + dz * (i + 0.5))
		root.add_child(s)
	return root


static func fence(a: Vector2, b: Vector2, g: Ground) -> Node3D:
	var root := Node3D.new()
	var n := maxi(1, int(a.distance_to(b) / 1.2))
	for i in n + 1:
		var p := a.lerp(b, float(i) / n)
		var post := box(Vector3(0.14, 0.8, 0.14), "bark", 1.0)
		post.position = Vector3(p.x, g.height(p) + 0.4, p.y)
		root.add_child(post)
	for k in [0.28, 0.6]:
		for i in n:
			var p := a.lerp(b, (i + 0.5) / n)
			var len := a.distance_to(b) / n
			var rail := box(Vector3(0.08, 0.08, len + 0.05), "plank", 1.0)
			rail.position = Vector3(p.x, g.height(p) + k, p.y)
			rail.rotation.y = atan2(b.x - a.x, b.y - a.y)
			root.add_child(rail)
	return root


# The blossom tree: a 3D trunk that forks, a crown of pink clusters, and petals drifting down.
static func blossom_tree(rng: RandomNumberGenerator) -> Node3D:
	var root := Node3D.new()
	var parts := [[Vector3(0, 0, 0), Vector3(0.1, 2.2, 0), 0.32], [Vector3(0.1, 2.0, 0), Vector3(-0.9, 3.6, 0.1), 0.2],
		[Vector3(0.1, 2.0, 0), Vector3(1.1, 3.4, -0.2), 0.2], [Vector3(0.1, 2.4, 0), Vector3(0.2, 4.0, -0.4), 0.18]]
	for p in parts:
		var a: Vector3 = p[0]
		var b: Vector3 = p[1]
		var limb := MeshInstance3D.new()
		var cyl := CylinderMesh.new()
		cyl.top_radius = p[2] * 0.7
		cyl.bottom_radius = p[2]
		cyl.height = a.distance_to(b)
		cyl.radial_segments = 7
		limb.mesh = cyl
		var m := _shader("res://src/world/hd2d/solid.gdshader")
		m.set_shader_parameter("tex", load(HD + "tex/bark.png"))
		m.set_shader_parameter("tile", 1.0)
		limb.material_override = m
		limb.position = (a + b) / 2.0
		limb.basis = Basis(Quaternion(Vector3.UP, (b - a).normalized()))
		root.add_child(limb)
	for i in 46:
		var dir := Vector3(rng.randf_range(-1, 1), rng.randf_range(-0.6, 1), rng.randf_range(-1, 1)).normalized()
		var pos := Vector3(dir.x * 2.6, 3.9 + dir.y * 1.3, dir.z * 1.6) * rng.randf_range(0.55, 1.0)
		var puff := sprite(load("res://assets/props/blossom_%d.png" % (i % 3)), ENV_TEXEL, 0.012, rng.randf() * 6.0)
		puff.position = pos + Vector3(0, -0.6, 0)
		root.add_child(puff)
	var petals := CPUParticles3D.new()
	var pq := QuadMesh.new()
	pq.size = Vector2(0.14, 0.09)
	var pm := StandardMaterial3D.new()
	pm.albedo_texture = load("res://assets/props/petal.png")
	pm.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
	pm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA_SCISSOR
	pm.billboard_mode = BaseMaterial3D.BILLBOARD_PARTICLES
	pm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	pq.material = pm
	petals.mesh = pq
	petals.amount = 36
	petals.lifetime = 7.0
	petals.preprocess = 7.0
	petals.emission_shape = CPUParticles3D.EMISSION_SHAPE_BOX
	petals.emission_box_extents = Vector3(2.6, 0.6, 1.6)
	petals.position = Vector3(0, 4.0, 0)
	petals.gravity = Vector3(0.25, -0.35, 0.12)
	petals.initial_velocity_min = 0.1
	petals.initial_velocity_max = 0.3
	petals.angular_velocity_min = -90
	petals.angular_velocity_max = 90
	root.add_child(petals)
	return root
