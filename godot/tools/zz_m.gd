extends Node
## screenshots of the meadow from a few spots: --spots=x,z;x,z  --out=prefix
func _ready() -> void:
	await get_tree().process_frame
	var spots := []
	var out := "/tmp/claude-0/s/032662055932/scratchpad/mm"
	for x in OS.get_cmdline_user_args():
		if x.begins_with("--spots="):
			for p in x.trim_prefix("--spots=").split(";"):
				var v := p.split(",")
				spots.append(Vector2(float(v[0]), float(v[1])))
		elif x.begins_with("--out="):
			out = x.trim_prefix("--out=")
	var s: Node = load("res://src/scenes/meadow.tscn").instantiate()
	get_tree().root.add_child(s)
	get_tree().current_scene = s
	await get_tree().create_timer(1.0).timeout
	var i := 0
	for p in spots:
		for id in s.capys:
			s.capys[id].node.position = s._on_ground(Vector3(p.x + (0.9 if id != s.leader else 0.0), 0, p.y + (0.4 if id != s.leader else 0.0)))
		s._aim(1.0)
		await get_tree().create_timer(0.8).timeout
		print(i, " near ", s._near(), " prompt ", s._prompt.text if s._prompt.visible else "-")
		get_viewport().get_texture().get_image().save_png("%s_%d.png" % [out, i])
		i += 1
	get_tree().quit()
