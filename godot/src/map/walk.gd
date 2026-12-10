class_name Walk
extends RefCounted
## Where feet may go, the same rules as the Phaser valley (valley/src/map/walk.ts),
## worked out once per map. Positions are feet, in game pixels.

# Things you can walk over or that are just scenery on the ground.
const WALK_THROUGH := ["bridge", "dock", "picnic", "lily", "flowers", "rug", "door_mat", "smoke"]
# These have hand-drawn "block" areas instead, so the doorway in front stays open.
const OWN_FOOTPRINT := ["tent", "house", "greenhouse", "bed", "stairs", "lu_home"]
# Paths are searched on a grid this many game pixels wide.
const CELL := 4

var map: TmxMap
var _solids: Array[Rect2] = []
var _walls := PackedByteArray()
var _bounds: Array[PackedVector2Array] = []
var _open: Array[Rect2] = []
var _grid: AStarGrid2D
# Painted rooms mark solid tiles in their Ground layer.
var _ground := PackedInt32Array()


func _init(m: TmxMap) -> void:
	map = m
	for a in m.areas:
		match a.type:
			"block":
				_solids.append(Rect2(a.x, a.y, a.width, a.height))
			"walkable":
				_open.append(Rect2(a.x, a.y, a.width, a.height))
			"WalkableBoundary":
				_bounds.append(a.points)
	# Each standing object blocks a strip of ground under its base.
	for o in m.objects:
		if o.props.has("overlayOnly") or _starts(o.name, WALK_THROUGH + OWN_FOOTPRINT):
			continue
		var half := maxf(m.tile_width / 4.0, o.width * 0.25)
		_solids.append(Rect2(o.x - half, o.y - m.tile_height / 3.0, half * 2.0, m.tile_height / 3.0))
	_walls.resize(m.width * m.height)
	for l in m.layers:
		if l.name == "Ground":
			_ground = l.data
		if l.name.begins_with("Collision"):
			for i in l.data.size():
				if l.data[i] > 0:
					_walls[i] = 1
	_build_grid()


static func _starts(name: String, prefixes: Array) -> bool:
	return prefixes.any(func(p): return name.begins_with(p))


func blocked(p: Vector2) -> bool:
	var tx := int(floor(p.x / map.tile_width))
	var ty := int(floor(p.y / map.tile_height))
	if tx < 0 or ty < 0 or tx >= map.width or ty >= map.height:
		return true
	if _open.any(func(r): return r.has_point(p)):
		return false
	# Rooms drawn as one picture mark where feet may go with an outline instead of tiles.
	if _bounds and not _bounds.any(func(b): return Geometry2D.is_point_in_polygon(p, b)):
		return true
	if _solids.any(func(r): return r.has_point(p)):
		return true
	var i := ty * map.width + tx
	return _walls[i] == 1 or (_ground.size() > i and map.tiles.get(_ground[i], {}).get("collides", false))


# Slide along an edge instead of stopping dead, so walking diagonally into a bank still moves you along it.
func move(from: Vector2, d: Vector2) -> Vector2:
	if not blocked(from + d):
		return from + d
	if d.x != 0.0 and not blocked(from + Vector2(d.x, 0)):
		return from + Vector2(d.x, 0)
	if d.y != 0.0 and not blocked(from + Vector2(0, d.y)):
		return from + Vector2(0, d.y)
	return from


func _build_grid() -> void:
	_grid = AStarGrid2D.new()
	var size := map.pixel_size()
	_grid.region = Rect2i(0, 0, int(size.x / CELL), int(size.y / CELL))
	_grid.cell_size = Vector2(CELL, CELL)
	_grid.diagonal_mode = AStarGrid2D.DIAGONAL_MODE_ONLY_IF_NO_OBSTACLES
	_grid.update()
	for x in _grid.region.size.x:
		for y in _grid.region.size.y:
			if blocked(_centre(Vector2i(x, y))):
				_grid.set_point_solid(Vector2i(x, y))


func _centre(c: Vector2i) -> Vector2:
	return (Vector2(c) + Vector2(0.5, 0.5)) * CELL


func _cell(p: Vector2) -> Vector2i:
	return Vector2i(p / CELL).clamp(_grid.region.position, _grid.region.end - Vector2i.ONE)


# A few straight legs from here to there, or nothing if there is no way.
func path(from: Vector2, to: Vector2) -> PackedVector2Array:
	if blocked(to):
		return PackedVector2Array()
	var cells := _grid.get_id_path(_cell(from), _cell(to))
	if cells.is_empty():
		return PackedVector2Array()
	var points := PackedVector2Array()
	for c in cells.slice(1):
		points.append(_centre(c))
	points.append(to)
	return _straighten(from, points)


# Keep only the corners needed to get round things.
func _straighten(from: Vector2, points: PackedVector2Array) -> PackedVector2Array:
	var out := PackedVector2Array()
	var at := from
	var i := 0
	while i < points.size():
		var far := i
		for j in range(points.size() - 1, i, -1):
			if clear_line(at, points[j]):
				far = j
				break
		out.append(points[far])
		at = points[far]
		i = far + 1
	return out


func clear_line(a: Vector2, b: Vector2) -> bool:
	var steps := int(ceil(a.distance_to(b) / 2.0))
	for i in range(1, steps + 1):
		if blocked(a.lerp(b, float(i) / steps)):
			return false
	return true
