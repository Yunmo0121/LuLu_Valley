extends Node
## Opens a scene, optionally walks, and saves screenshots, for checking the look without a screen:
##   xvfb-run godot --path godot res://tools/shot.tscn -- --scene=valley --hour=18 --out=/tmp/a.png
## Extra: --walk=right:1.5 holds a direction for that many seconds; --wait=2 waits before the shot;
## --then=1.5 waits again after walking, for a scene change to finish; --at=480,300 places the capybaras.


func _ready() -> void:
	var args := {}
	for a in OS.get_cmdline_user_args():
		var kv := a.trim_prefix("--").split("=")
		args[kv[0]] = kv[1] if kv.size() > 1 else ""
	Game.entry = args.get("entry", "")
	await get_tree().process_frame
	# Added beside this node rather than swapped in, so this node lives on to take the shot.
	var scene: Node = load("res://src/scenes/%s.tscn" % args.get("scene", "valley")).instantiate()
	get_tree().root.add_child(scene)
	get_tree().current_scene = scene
	if args.has("at"):
		await get_tree().process_frame
		var xy: PackedStringArray = args.at.split(",")
		for c in scene.party.capys.values():
			c.position = Vector2(float(xy[0]), float(xy[1])) + (Vector2(14, 2) if c != scene.party.lead() else Vector2.ZERO)
		scene.camera.reset_smoothing()
	await get_tree().create_timer(float(args.get("wait", "2"))).timeout
	if args.has("walk"):
		var w: PackedStringArray = args.walk.split(":")
		Input.action_press(w[0])
		await get_tree().create_timer(float(w[1])).timeout
		Input.action_release(w[0])
		await get_tree().create_timer(0.6).timeout
	if args.has("then"):
		await get_tree().create_timer(float(args.then)).timeout
	get_viewport().get_texture().get_image().save_png(args.get("out", "/tmp/shot.png"))
	print("scene: ", get_tree().current_scene.name)
	get_tree().quit()
