class_name Fishing3D
extends Node3D
## Fishing off the dock: cast, wait for a bite, strike while the bobber dips, and the
## fish jumps to the dock and into the backpack. Same timings and fish as the web
## valley (valley/src/scenes/fishing.ts); the bobber is the pond pack's own sheet.

signal said(text: String)
signal caught(fish: String)

const FRAME := {"idle": 0, "ripple": 1, "bite": 2, "splash": 3}
const IDLE := 0.45
const BITE_WINDOW := 1.4
const FISH := [["fish_green", 6], ["fish_gold", 3], ["fish_koi", 1]]

var state := "off"
var at := Vector3.ZERO  # where the bobber floats
var dock := Vector3.ZERO  # where a caught fish lands
var _bobber: Sprite3D
var _timer := 0.0
var _bite_in := 0.0
var _text: Dictionary


func setup(bobber_at: Vector3, land_at: Vector3, text: Dictionary) -> void:
	at = bobber_at
	dock = land_at
	_text = text
	_bobber = Sprite3D.new()
	_bobber.texture = load("res://art/meadow/fishing_feedback.png")
	_bobber.region_enabled = true
	_bobber.pixel_size = 1.0 / 48
	_bobber.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
	_bobber.billboard = BaseMaterial3D.BILLBOARD_FIXED_Y
	_bobber.alpha_cut = SpriteBase3D.ALPHA_CUT_DISCARD
	_bobber.shaded = false
	_bobber.position = at
	_bobber.visible = false
	add_child(_bobber)


static func pick(roll: float) -> String:
	var total := 0
	for f in FISH:
		total += f[1]
	var left := roll * total
	for f in FISH:
		left -= f[1]
		if left < 0:
			return f[0]
	return FISH[0][0]


func busy() -> bool:
	return state != "off"


## E on the dock: cast, or strike while the line is out
func act() -> void:
	match state:
		"off":
			state = "wait"
			_show("splash")
			_timer = 0.0
			_bite_in = randf_range(2.5, 6.5)
			said.emit(_text["fish.cast"])
		"bite":
			_land()
		"wait":
			said.emit(_text["fish.tooSoon"])
			stop()


func stop() -> void:
	state = "off"
	_bobber.visible = false


func _process(dt: float) -> void:
	if state == "off" or state == "reel":
		return
	_timer += dt
	if state == "wait":
		_show("idle" if int(_timer / IDLE) % 2 == 0 else "ripple")
		if _timer >= _bite_in:
			state = "bite"
			_timer = 0.0
			_show("bite")
			said.emit(_text["fish.bite"])
	elif state == "bite" and _timer > BITE_WINDOW:
		said.emit(_text["fish.gotAway"])
		stop()


func _land() -> void:
	state = "reel"
	_show("splash")
	var fish := pick(randf())
	var jump := Sprite3D.new()
	jump.texture = load("res://art/meadow/%s.png" % fish)
	jump.pixel_size = 1.0 / 60
	jump.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
	jump.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	jump.alpha_cut = SpriteBase3D.ALPHA_CUT_DISCARD
	jump.shaded = false
	jump.position = at
	add_child(jump)
	# an arc from the water to the dock
	var tw := create_tween()
	tw.tween_method(func(k: float):
		jump.position = at.lerp(dock + Vector3(0, 0.9, 0), k) + Vector3(0, sin(k * PI) * 1.2, 0)
		jump.rotation.z = sin(k * PI * 3) * 0.3, 0.0, 1.0, 0.65).set_trans(Tween.TRANS_SINE)
	tw.tween_interval(0.5)
	tw.tween_callback(func():
		jump.queue_free()
		caught.emit(fish)
		said.emit(_text["fish.caught"].replace("{fish}", _text.get("crop." + fish, fish)))
		stop())
	get_tree().create_timer(0.25).timeout.connect(func(): _bobber.visible = false)


func _show(frame: String) -> void:
	_bobber.region_rect = Rect2(FRAME[frame] * 112, 0, 112, 96)
	_bobber.offset = Vector2(0, 30)
	_bobber.visible = true
