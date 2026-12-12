extends SceneTree
##   godot --headless --path godot -s tests/run.gd

var failed := 0
var passed := 0


func _init() -> void:
	for script in ["res://tests/test_map.gd", "res://tests/test_logic.gd", "res://tests/test_hd2d.gd", "res://tests/test_windmill.gd", "res://tests/test_garden.gd"]:
		var loaded = load(script)
		if loaded == null or not loaded.can_instantiate():
			check(false, "%s loads" % script)
			continue
		var t = loaded.new()
		t.check = check
		for m in t.get_method_list():
			if m.name.begins_with("test_"):
				t.call(m.name)
	# a script error skips the checks, so zero passes is a failure too
	print("%d passed, %d failed" % [passed, failed])
	quit(1 if failed or passed == 0 else 0)


func check(ok: bool, what: String) -> void:
	if not ok:
		failed += 1
		printerr("FAIL: ", what)
	else:
		passed += 1
		print("ok: ", what)
