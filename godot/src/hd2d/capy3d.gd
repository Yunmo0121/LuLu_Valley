class_name Capy3D
extends Node3D
## A capybara as a pixel picture standing on the 3D ground. Same poses and
## walk frames as the 2D valley (Motion).

var id := "li"
var facing := "down"
var moving := false
var ground_pos := Vector2.ZERO
var _body: MeshInstance3D
var _textures := {}
var _shown := ""


static func make(who: String) -> Capy3D:
	var c := Capy3D.new()
	c.id = who
	c.name = who
	return c


func _ready() -> void:
	var p: Dictionary = Motion.POSES[id]
	for key in [p.front, p.back, p.side] + p.walk:
		_textures[key] = load("res://art/sprites/%s.png" % key)
	_body = Build.sprite(_textures[p.front], Build.CHAR_TEXEL)
	add_child(_body)


func show_pose(seconds: float) -> void:
	var p := Motion.pose(id, facing, moving, seconds)
	var m: ShaderMaterial = _body.material_override
	if p.key != _shown:
		_shown = p.key
		m.set_shader_parameter("tex", _textures[p.key])
		Build.fit(_body, _textures[p.key], Build.CHAR_TEXEL)
	m.set_shader_parameter("flip_h", p.flip)
	_body.position.y = p.lift * Build.CHAR_TEXEL * Build.stretch()
