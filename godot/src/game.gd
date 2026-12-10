extends Node
## Shared state and scene changes. Every world scene goes through go_to(),
## so the circle wipe and the player's place carry across.

const PLAYERS := ["li", "ye"]
# One game pixel is this many screen pixels, as in the Phaser valley.
const PIXEL := 4.0

var active := "li"
var home := "tent"
# Where the next scene should put the capybaras, by spawn name.
var entry := ""
var hour_override := -1.0
var weather_override := ""

var _wipe: ColorRect
var _busy := false


func _ready() -> void:
	_add_keys()
	_read_args()
	var layer := CanvasLayer.new()
	layer.layer = 100
	add_child(layer)
	_wipe = ColorRect.new()
	_wipe.set_anchors_preset(Control.PRESET_FULL_RECT)
	_wipe.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var mat := ShaderMaterial.new()
	mat.shader = load("res://src/world/wipe.gdshader")
	_wipe.material = mat
	_set_wipe(1.5)
	layer.add_child(_wipe)


func hour() -> float:
	if hour_override >= 0.0:
		return hour_override
	var t := Time.get_datetime_dict_from_system()
	return t.hour + t.minute / 60.0


# Screen pixels per game pixel, doubled on high-density screens so pixels stay the same size to the eye.
func zoom() -> float:
	return PIXEL * maxf(1.0, roundf(DisplayServer.screen_get_scale()))


func go_to(scene: String, spawn := "") -> void:
	if _busy:
		return
	_busy = true
	entry = spawn
	await _close()
	get_tree().change_scene_to_file("res://src/scenes/%s.tscn" % scene)
	await get_tree().process_frame
	await get_tree().process_frame
	await _open()
	_busy = false


# A circle closing on the middle of the screen and opening again, softer than a cut.
func _close() -> Signal:
	var tw := create_tween()
	tw.tween_method(_set_wipe, 1.5, 0.0, 0.45).set_trans(Tween.TRANS_SINE)
	return tw.finished


func _open() -> Signal:
	var tw := create_tween()
	tw.tween_method(_set_wipe, 0.0, 1.5, 0.55).set_trans(Tween.TRANS_SINE)
	return tw.finished


func _set_wipe(radius: float) -> void:
	(_wipe.material as ShaderMaterial).set_shader_parameter("radius", radius)


func _add_keys() -> void:
	var keys := {
		"left": [KEY_LEFT, KEY_A], "right": [KEY_RIGHT, KEY_D],
		"up": [KEY_UP, KEY_W], "down": [KEY_DOWN, KEY_S],
		"pick_li": [KEY_1], "pick_ye": [KEY_2], "back": [KEY_ESCAPE],
	}
	for action in keys:
		if InputMap.has_action(action):
			continue
		InputMap.add_action(action)
		for k in keys[action]:
			var e := InputEventKey.new()
			e.physical_keycode = k
			InputMap.action_add_event(action, e)


# ?hour=21 and ?weather=rain in the web build, or --hour=21 on the command line, preview a time or weather.
func _read_args() -> void:
	var args := {}
	for a in OS.get_cmdline_user_args():
		var kv := a.trim_prefix("--").split("=")
		if kv.size() == 2:
			args[kv[0]] = kv[1]
	if OS.has_feature("web"):
		var query: String = JavaScriptBridge.eval("window.location.search", true)
		for pair in query.trim_prefix("?").split("&", false):
			var kv := pair.split("=")
			if kv.size() == 2:
				args[kv[0]] = kv[1]
	if args.has("hour"):
		hour_override = float(args.hour)
	if args.has("weather"):
		weather_override = args.weather
	if args.has("home"):
		home = args.home
