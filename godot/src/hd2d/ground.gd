class_name Ground
extends RefCounted
## The Spring Valley's ground: heights, where feet may go and the way between
## two spots. Positions are Vector2(x, z) in world units.

const MASK_RES := 8
const CELL := 0.25

var layout: Dictionary
var size: Vector2
var res := 4
var _heights := PackedFloat32Array()
var _hx := 0
var _hz := 0
var _mask := PackedByteArray()
var _mw := 0
var _mh := 0
var _grid: AStarGrid2D


static func open(dir: String) -> Ground:
	var g := Ground.new()
	g.layout = JSON.parse_string(FileAccess.get_file_as_string(dir + "/layout.json"))
	g.size = Vector2(g.layout.world[0], g.layout.world[1])
	g.res = int(g.layout.res)
	g._hx = int(g.size.x) * g.res + 1
	g._hz = int(g.size.y) * g.res + 1
	g._heights = FileAccess.get_file_as_bytes(dir + "/height.bin").to_float32_array()
	# a .bin is not a resource: the export only ships it if include_filter lists it
	if g._heights.is_empty():
		push_error("missing " + dir + "/height.bin")
	var img: Image = (load(dir + "/blocked.png") as Texture2D).get_image()
	img.convert(Image.FORMAT_L8)
	g._mw = img.get_width()
	g._mh = img.get_height()
	g._mask = img.get_data()
	return g


func sample(i: int, j: int) -> float:
	return _heights[clampi(j, 0, _hz - 1) * _hx + clampi(i, 0, _hx - 1)]


# Planks over the stream: the bridge's arch, not the stream bed below it.
const DECK := 0.18
const ARCH := 0.35


func height(p: Vector2) -> float:
	var b: Dictionary = layout.bridge
	var t: float = (p.x - (b.x - b.length / 2.0)) / b.length
	if t >= 0.0 and t <= 1.0 and absf(p.y - b.z) < 0.8:
		return DECK + sin(t * PI) * ARCH
	return terrain_height(p)


func terrain_height(p: Vector2) -> float:
	var fx := p.x * res
	var fz := p.y * res
	var i := int(floor(fx))
	var j := int(floor(fz))
	var tx := fx - i
	var tz := fz - j
	var top := lerpf(sample(i, j), sample(i + 1, j), tx)
	var bot := lerpf(sample(i, j + 1), sample(i + 1, j + 1), tx)
	return lerpf(top, bot, tz)


func columns() -> int:
	return _hx


func rows() -> int:
	return _hz


func blocked(p: Vector2) -> bool:
	var x := int(p.x * MASK_RES)
	var z := int(p.y * MASK_RES)
	if x < 0 or z < 0 or x >= _mw or z >= _mh:
		return true
	return _mask[z * _mw + x] > 127


func block_circle(c: Vector2, r: float) -> void:
	for z in range(int((c.y - r) * MASK_RES), int((c.y + r) * MASK_RES) + 1):
		for x in range(int((c.x - r) * MASK_RES), int((c.x + r) * MASK_RES) + 1):
			if x >= 0 and z >= 0 and x < _mw and z < _mh and Vector2(x + 0.5, z + 0.5).distance_to(c * MASK_RES) <= r * MASK_RES:
				_mask[z * _mw + x] = 255


func block_rect(r: Rect2) -> void:
	for z in range(int(r.position.y * MASK_RES), int(r.end.y * MASK_RES)):
		for x in range(int(r.position.x * MASK_RES), int(r.end.x * MASK_RES)):
			if x >= 0 and z >= 0 and x < _mw and z < _mh:
				_mask[z * _mw + x] = 255


# slide along walls
func move(from: Vector2, d: Vector2) -> Vector2:
	if not blocked(from + d):
		return from + d
	if d.x != 0.0 and not blocked(from + Vector2(d.x, 0)):
		return from + Vector2(d.x, 0)
	if d.y != 0.0 and not blocked(from + Vector2(0, d.y)):
		return from + Vector2(0, d.y)
	return from


func build_grid() -> void:
	_grid = AStarGrid2D.new()
	_grid.region = Rect2i(0, 0, int(size.x / CELL), int(size.y / CELL))
	_grid.cell_size = Vector2.ONE * CELL
	_grid.diagonal_mode = AStarGrid2D.DIAGONAL_MODE_ONLY_IF_NO_OBSTACLES
	_grid.update()
	for x in _grid.region.size.x:
		for z in _grid.region.size.y:
			if blocked((Vector2(x, z) + Vector2(0.5, 0.5)) * CELL):
				_grid.set_point_solid(Vector2i(x, z))


func path(from: Vector2, to: Vector2) -> PackedVector2Array:
	if blocked(to):
		return PackedVector2Array()
	var a := Vector2i(from / CELL).clamp(Vector2i.ZERO, _grid.region.end - Vector2i.ONE)
	var b := Vector2i(to / CELL).clamp(Vector2i.ZERO, _grid.region.end - Vector2i.ONE)
	var cells := _grid.get_id_path(a, b)
	if cells.is_empty():
		return PackedVector2Array()
	var pts := PackedVector2Array()
	for c in cells.slice(1):
		pts.append((Vector2(c) + Vector2(0.5, 0.5)) * CELL)
	pts.append(to)
	# keep only the corners needed to get round things
	var out := PackedVector2Array()
	var at := from
	var i := 0
	while i < pts.size():
		var far := i
		for j in range(pts.size() - 1, i, -1):
			if _clear(at, pts[j]):
				far = j
				break
		out.append(pts[far])
		at = pts[far]
		i = far + 1
	return out


func _clear(a: Vector2, b: Vector2) -> bool:
	var steps := int(ceil(a.distance_to(b) / 0.1))
	for i in range(1, steps + 1):
		if blocked(a.lerp(b, float(i) / steps)):
			return false
	return true
