extends Node
# Screenshots of the spring valley spots:
#   godot --path godot res://tools/tour.tscn -- <out dir>
const SPOTS := {"tent": Vector2(13.4, 14.2), "blossom": Vector2(30.0, 27.4), "bridge": Vector2(21.4, 19.6),
	"garden": Vector2(38.0, 11.6), "gate": Vector2(44.4, 21.8), "stream": Vector2(16.4, 27.0), "wide": Vector2(26.0, 19.0), "behind": Vector2(31.1, 5.8)}
func _ready() -> void:
	var scene: Node = load("res://src/scenes/spring.tscn").instantiate()
	get_tree().root.add_child.call_deferred(scene)
	await get_tree().create_timer(2.0).timeout
	var out := OS.get_cmdline_user_args()[0]
	for name in SPOTS:
		var p: Vector2 = SPOTS[name]
		scene.party.lead().ground_pos = p
		scene.party.partner().ground_pos = p + Vector2(-1.1, 0.2)
		scene.party._trail = PackedVector2Array([p])
		scene._zoom = 0 if name == "wide" else 1
		scene._view.stretch_shrink = scene.ZOOMS[scene._zoom]
		await get_tree().process_frame
		scene._focus = scene._target()
		await get_tree().create_timer(0.8).timeout
		get_viewport().get_texture().get_image().save_png(out + "/tour_" + name + ".png")
	get_tree().quit()
