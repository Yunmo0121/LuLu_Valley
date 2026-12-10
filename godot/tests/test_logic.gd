extends RefCounted

var check: Callable


func test_facing() -> void:
	check.call(Motion.facing_from(Vector2(5, 1), "down") == "right", "mostly sideways faces sideways")
	check.call(Motion.facing_from(Vector2(1, -5), "down") == "up", "mostly up faces up")
	check.call(Motion.facing_from(Vector2.ZERO, "left") == "left", "standing still keeps the facing")


func test_pose() -> void:
	var walk := Motion.pose("li", "right", true, 0.0)
	check.call(walk.key == "li_walk0" and not walk.flip, "李耘噜 walking right uses the walk frames")
	var ye := Motion.pose("ye", "right", true, 0.0)
	check.call(ye.key == "ye_side" and ye.flip, "叶炜噜 walking right mirrors the side art")
	check.call(Motion.pose("li", "up", false, 0.0).key == "li_back", "facing up shows the back")


func test_behind() -> void:
	var trail := PackedVector2Array([Vector2(0, 0), Vector2(10, 0), Vector2(20, 0)])
	check.call(Motion.behind(trail, 5.0) == Vector2(15, 0), "follower spot sits back along the trail")
	check.call(Motion.behind(trail, 50.0) == null, "no spot when the trail is too short")


func test_daylight() -> void:
	check.call(Daylight.phase(7.0) == "dawn" and Daylight.phase(12.0) == "day" and Daylight.phase(18.0) == "dusk" and Daylight.phase(22.0) == "night", "phases follow the design notes")
	check.call(Daylight.light(12.0) == Color.WHITE, "midday light is plain white")
	check.call(Daylight.darkness(23.0) > 0.9 and Daylight.darkness(12.0) == 0.0, "dark at night, light at noon")


func test_weather() -> void:
	var day := {"year": 2026, "month": 12, "day": 10}
	check.call(Daylight.weather(day, 12.0) == Daylight.weather(day.duplicate(), 12.0), "the same day gets the same weather")
	var rainy := 0
	for d in 60:
		var date := Time.get_datetime_dict_from_unix_time(Time.get_unix_time_from_datetime_string("2026-01-01") + d * 86400)
		if Daylight.weather(date, 12.0) == "rain":
			rainy += 1
	check.call(rainy > 3 and rainy < 20, "it rains on some days, not most")
	# Must match the Phaser valley so both versions show the same sky on the same day.
	var web := ["clear", "clear", "clear", "rain", "clear", "clear", "clear", "clear", "clear", "clear", "clear", "rain"]
	var ours := range(12).map(func(i): return Daylight.weather({"year": 2026, "month": 1, "day": 1 + i}, 12.0))
	check.call(ours == web, "the same weather as the web valley in January 2026")
