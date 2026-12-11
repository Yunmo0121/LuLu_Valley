extends RefCounted

var check: Callable


func _ground() -> Ground:
	var g := Ground.open("res://art/hd2d")
	g.build_grid()
	return g


func test_spring_ground() -> void:
	var g := _ground()
	var spawn := Vector2(g.layout.spawn[0], g.layout.spawn[1])
	check.call(g.columns() * g.rows() > 0, "spring valley heights load")
	check.call(g.size == Vector2(48, 36), "spring valley is 48x36 units")
	check.call(not g.blocked(spawn), "the couple start on open ground")
	check.call(g.height(spawn) > 0.8, "home sits on the raised terrace")


func test_spring_bridge() -> void:
	var g := _ground()
	var b: Dictionary = g.layout.bridge
	var mid := Vector2(b.x, b.z)
	check.call(g.terrain_height(mid) < g.layout.water_y, "the stream runs under the bridge")
	check.call(g.height(mid) > 0.4, "the bridge arches over the water")
	check.call(not g.blocked(mid), "the bridge can be walked on")
	check.call(g.blocked(mid + Vector2(0, 2.5)), "the stream beside the bridge is blocked")


func test_spring_paths() -> void:
	var g := _ground()
	var spawn := Vector2(g.layout.spawn[0], g.layout.spawn[1])
	var blossom := Vector2(g.layout.blossom.x - 1.8, g.layout.blossom.z)
	var gate := Vector2(g.layout.gate[0] - 1.0, g.layout.gate[1])
	check.call(not g.path(spawn, blossom).is_empty(), "home reaches the blossom tree over the bridge")
	check.call(not g.path(spawn, gate).is_empty(), "home reaches the farm gate")
	check.call(g.move(spawn, Vector2(0.1, 0)) != spawn, "walking moves on open ground")
