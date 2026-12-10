class_name TmxMap
extends RefCounted
## A Tiled map read straight from its .tmx file, the same way the Phaser
## valley reads it (valley/src/map/tmx.ts). All positions are in game pixels.

# Art pixels per game pixel: the 噜家 room is drawn at 4x detail and shown at full resolution.
var scale := 1.0
var width := 0
var height := 0
var tile_width := 16.0
var tile_height := 16.0
var background := Color.TRANSPARENT
var dir := ""
# Tile layers: [{name, visible, data: PackedInt32Array}]
var layers: Array[Dictionary] = []
# Grid tilesets: [{firstgid, count, columns, tile_width, tile_height, image}]
var sheets: Array[Dictionary] = []
# gid -> {kind, collides, image}
var tiles := {}
# gid -> {frames: [gid], ms}
var anims := {}
# Things drawn standing on the map: {name, gid, x, y, width, height, props}, x/y at the bottom centre.
var objects: Array[Dictionary] = []
# Flat things that stay under the characters.
var decor: Array[Dictionary] = []
# Shapes and points for game logic: {name, type, x, y, width, height, props, points}.
var areas: Array[Dictionary] = []
# Whole pictures laid over the map: {name, image, x, y}.
var pictures: Array[Dictionary] = []


static func open(path: String) -> TmxMap:
	var m := TmxMap.new()
	m._read(path)
	return m


func _read(path: String) -> void:
	dir = path.get_base_dir()
	var root := Xml.read(path)
	scale = float(Xml.props(root).get("artPixelsPerLogicalPixel", "1"))
	width = int(Xml.num(root, "width"))
	height = int(Xml.num(root, "height"))
	tile_width = Xml.num(root, "tilewidth") / scale
	tile_height = Xml.num(root, "tileheight") / scale
	if root.attrs.has("backgroundcolor"):
		background = Color(root.attrs.backgroundcolor)

	# Tiled anchors tile objects at the bottom left unless the tileset says otherwise.
	var centred := {}
	for ts in Xml.kids(root, "tileset"):
		_read_tileset(ts, centred)

	for l in Xml.kids(root, "imagelayer"):
		pictures.append({
			"name": l.attrs.get("name", ""),
			"image": _path(Xml.kid(l, "image").attrs.source),
			"x": Xml.num(l, "offsetx") / scale,
			"y": Xml.num(l, "offsety") / scale,
		})

	for l in Xml.kids(root, "layer"):
		var data := PackedInt32Array()
		for s in Xml.kid(l, "data").text.split(",", false):
			data.append(int(s.strip_edges()))
		layers.append({"name": l.attrs.get("name", ""), "visible": l.attrs.get("visible", "1") != "0", "data": data})

	for group in Xml.kids(root, "objectgroup"):
		for o in Xml.kids(group, "object"):
			_read_object(o, group.attrs.get("name", ""), centred)


func _read_tileset(ts: Dictionary, centred: Dictionary) -> void:
	var source: String = dir.path_join(ts.attrs.source).simplify_path()
	var xml := Xml.read(source)
	var first := int(Xml.num(ts, "firstgid"))
	var base := source.get_base_dir()
	var sheet := Xml.kid(xml, "image")
	if sheet:
		sheets.append({
			"firstgid": first,
			"count": int(Xml.num(xml, "tilecount")),
			"columns": int(Xml.num(xml, "columns")),
			"tile_width": int(Xml.num(xml, "tilewidth")),
			"tile_height": int(Xml.num(xml, "tileheight")),
			"image": base.path_join(sheet.attrs.source).simplify_path(),
		})
	var bottom_centre: bool = xml.attrs.get("objectalignment", "") == "bottom"
	for tile in Xml.kids(xml, "tile"):
		var gid := first + int(Xml.num(tile, "id"))
		var p := Xml.props(tile)
		var image := Xml.kid(tile, "image")
		tiles[gid] = {
			"kind": p.get("kind", tile.attrs.get("type", "")),
			"collides": p.get("collides", "") == "true",
			"image": base.path_join(image.attrs.source).simplify_path() if image else "",
		}
		if bottom_centre:
			centred[gid] = true
		var frames := Xml.kids(Xml.kid(tile, "animation"), "frame")
		if frames:
			anims[gid] = {"frames": frames.map(func(f): return first + int(Xml.num(f, "tileid"))), "ms": Xml.num(frames[0], "duration")}


func _read_object(o: Dictionary, group: String, centred: Dictionary) -> void:
	var thing := {
		"name": o.attrs.get("name", ""),
		"x": Xml.num(o, "x") / scale,
		"y": Xml.num(o, "y") / scale,
		"width": Xml.num(o, "width") / scale,
		"height": Xml.num(o, "height") / scale,
		"props": Xml.props(o),
	}
	var gid := int(Xml.num(o, "gid"))
	if gid == 0:
		thing.type = o.attrs.get("type", "")
		var outline := Xml.kid(o, "polygon")
		if outline:
			var pts := PackedVector2Array()
			for pt in outline.attrs.points.split(" ", false):
				var xy: PackedStringArray = pt.split(",")
				pts.append(Vector2(thing.x + float(xy[0]) / scale, thing.y + float(xy[1]) / scale))
			thing.points = pts
		areas.append(thing)
		return
	thing.gid = gid
	if not centred.has(gid):
		thing.x += thing.width / 2.0
	(decor if group == "Decor" else objects).append(thing)


func _path(rel: String) -> String:
	return dir.path_join(rel).simplify_path()


# The tent, the cottage and the two-storey house share one file; keep the pieces for this home.
func for_home(home: String) -> TmxMap:
	var fits := func(t: Dictionary) -> bool:
		return not t.props.has("home") or home in t.props.home.split(",")
	objects = objects.filter(fits)
	decor = decor.filter(fits)
	areas = areas.filter(fits)
	return self


func pixel_size() -> Vector2:
	return Vector2(width * tile_width, height * tile_height)


func area(name: String) -> Dictionary:
	for a in areas:
		if a.name == name:
			return a
	return {}
