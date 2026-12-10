class_name Capy
extends Node2D
## One capybara. The node sits at the feet, so the world's y-sort puts
## the capybara in front of or behind things by where it stands.

var id := "li"
var facing := "down"
var moving := false
var art_scale := 0.5
var _body: Sprite2D
var _mirror: Sprite2D
var _textures := {}


static func make(who: String, scale_: float) -> Capy:
	var c := Capy.new()
	c.id = who
	c.name = who
	c.art_scale = scale_
	return c


func _ready() -> void:
	var p: Dictionary = Motion.POSES[id]
	for key in [p.front, p.back, p.side] + p.walk:
		_textures[key] = load("res://art/sprites/%s.png" % key)
	var shadow := Sprite2D.new()
	shadow.texture = _blob()
	shadow.modulate = Color(0.18, 0.3, 0.32, 0.22)
	shadow.scale = Vector2(34, 11) * art_scale / 16.0
	shadow.position = Vector2(0, -2 * art_scale)
	add_child(shadow)
	_body = Sprite2D.new()
	_body.centered = false
	_body.scale = Vector2.ONE * art_scale
	add_child(_body)
	show_pose(0.0)


# A flipped copy under the water, if the map has any.
func add_reflection(mask: Texture2D, map_size: Vector2, parent: Node2D) -> void:
	_mirror = Sprite2D.new()
	_mirror.centered = false
	_mirror.flip_v = true
	_mirror.scale = _body.scale
	var mat := ShaderMaterial.new()
	mat.shader = load("res://src/world/reflection.gdshader")
	mat.set_shader_parameter("mask", mask)
	mat.set_shader_parameter("map_size", map_size)
	_mirror.material = mat
	parent.add_child(_mirror)


func show_pose(seconds: float) -> void:
	var p := Motion.pose(id, facing, moving, seconds)
	var tex: Texture2D = _textures[p.key]
	var size := tex.get_size() * art_scale
	_body.texture = tex
	_body.flip_h = p.flip
	_body.position = Vector2(-size.x / 2.0, -size.y - p.lift * art_scale)
	if _mirror:
		_mirror.texture = tex
		_mirror.flip_h = p.flip
		_mirror.global_position = global_position + Vector2(-size.x / 2.0, 0)


func _exit_tree() -> void:
	if _mirror:
		_mirror.queue_free()


static func _blob() -> Texture2D:
	var img := Image.create(16, 16, false, Image.FORMAT_RGBA8)
	for y in 16:
		for x in 16:
			if Vector2((x - 7.5) / 8.0, (y - 7.5) / 8.0).length() < 1.0:
				img.set_pixel(x, y, Color.WHITE)
	return ImageTexture.create_from_image(img)
