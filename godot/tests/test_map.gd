extends RefCounted

var check: Callable


func test_valley() -> void:
	var m := TmxMap.open("res://art/maps/valley/valley.tmx").for_home("tent")
	check.call(m.width == 48 and m.height == 32, "valley is 48x32 tiles")
	check.call(m.tile_width == 16.0, "valley tiles are 16 game pixels")
	check.call(m.objects.any(func(o): return o.name == "lu_home"), "the tent is on the map")
	check.call(not m.objects.any(func(o): return o.name == "cottage"), "the cottage is left out while living in the tent")
	check.call(m.areas.filter(func(a): return a.type == "farm").size() == 3, "three farms")
	check.call(m.anims.size() > 0, "windmill and smoke frames are read")


func test_tent() -> void:
	var m := TmxMap.open("res://art/maps/luhome/LuHome.tmx")
	check.call(m.scale == 4.0, "the room art is 4 art pixels per game pixel")
	check.call(m.pixel_size() == Vector2(160, 144), "the room is 160x144 game pixels")
	check.call(m.pictures.size() == 1, "the room is one picture")
	check.call(m.areas.any(func(a): return a.type == "WalkableBoundary"), "the room has a walkable outline")


func test_walk() -> void:
	var w := Walk.new(TmxMap.open("res://art/maps/valley/valley.tmx").for_home("tent"))
	var spawn := w.map.area("spawn_li")
	var start := Vector2(spawn.x, spawn.y)
	check.call(not w.blocked(start), "the spawn point is open")
	check.call(w.blocked(Vector2(-1, 10)), "off the map is blocked")
	var route := w.path(start, Vector2(560, 230))
	check.call(route.size() > 0 and route[-1] == Vector2(560, 230), "there is a path across the bridge to the shared farm")
	var tent := Walk.new(TmxMap.open("res://art/maps/luhome/LuHome.tmx"))
	check.call(tent.blocked(Vector2(82, 80)), "the round table blocks")
	check.call(not tent.blocked(Vector2(82, 118)), "the doorway is open")
