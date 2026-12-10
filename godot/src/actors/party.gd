class_name Party
extends Node
## The two capybaras on one map: the one leading walks by keys or clicks,
## easing in and out of steps; the other walks the leader's trail a step behind.
## The same feel as the web valley (valley/src/scenes/WalkScene.ts).

signal stepped(feet: Vector2)
signal arrived

# Tiles per second, so it feels the same on maps with different tile sizes.
const WALK := 3.4
const EASE := 14.0

var walk: Walk
var capys := {}
var leader := "li"
var _velocity := Vector2.ZERO
var _route := PackedVector2Array()
var _trail := PackedVector2Array()
var _clock := 0.0


func setup(w: Walk, world: Node2D, spot: Vector2, art_scale: float) -> void:
	walk = w
	leader = Game.active
	for id in Game.PLAYERS:
		var c := Capy.make(id, art_scale)
		c.position = spot if id == leader else spot + Vector2(w.map.tile_width * 0.9, 3)
		world.add_child(c)
		capys[id] = c
	_trail = PackedVector2Array([capys[leader].position])


func lead() -> Capy:
	return capys[leader]


func partner() -> Capy:
	return capys["ye" if leader == "li" else "li"]


func pick(id: String) -> void:
	if id == leader:
		return
	leader = id
	Game.active = id
	_route.clear()
	_velocity = Vector2.ZERO
	_trail = PackedVector2Array([lead().position])


# Walk to a spot by the shortest way round; false if there is no way there.
func go_to(target: Vector2) -> bool:
	_route = walk.path(lead().position, target)
	return not _route.is_empty()


func _unhandled_input(e: InputEvent) -> void:
	if e.is_action_pressed("pick_li"):
		pick("li")
	elif e.is_action_pressed("pick_ye"):
		pick("ye")


func _physics_process(dt: float) -> void:
	_clock += dt
	_steer(dt)
	_follow(dt)
	for c in capys.values():
		c.show_pose(_clock + (0.37 if c.id == "ye" else 0.0))


func _steer(dt: float) -> void:
	var speed := WALK * walk.map.tile_width
	var keys := Input.get_vector("left", "right", "up", "down")
	var want := Vector2.ZERO
	var c := lead()
	if keys != Vector2.ZERO:
		_route.clear()
		want = keys.normalized() * speed
	elif not _route.is_empty():
		var to := _route[0] - c.position
		# Slow down over the last few pixels so the stop lands on the spot instead of overshooting.
		var pace := minf(speed, to.length() * 8.0) if _route.size() == 1 else speed
		if to.length() < 0.5 or to.length() < pace * dt:
			c.position = walk.move(c.position, to)
			_route.remove_at(0)
			if _route.is_empty():
				_velocity = Vector2.ZERO
				arrived.emit()
			return
		want = to.normalized() * pace
	_velocity = _velocity.lerp(want, minf(1.0, EASE * dt))
	c.moving = _velocity.length() > speed * 0.08
	if c.moving:
		var before := c.position
		c.position = walk.move(c.position, _velocity * dt)
		if c.position == before and not _route.is_empty():
			_route.clear()
		elif c.position != before:
			stepped.emit(c.position)
	var look := want if want != Vector2.ZERO else (_velocity if c.moving else Vector2.ZERO)
	c.facing = Motion.facing_from(look, c.facing)


# The partner only sets off once the leader is clearly away, so a leader passing close by doesn't drag it around.
func _follow(dt: float) -> void:
	var c := lead()
	var gap := walk.map.tile_width
	if _trail.is_empty() or c.position.distance_to(_trail[-1]) > gap * 0.1:
		_trail.append(c.position)
	if _trail.size() > 80:
		_trail.remove_at(0)
	var p := partner()
	var apart := p.position.distance_to(c.position)
	var spot = Motion.behind(_trail, gap)
	var target: Vector2 = spot if spot != null else c.position
	var to := target - p.position
	p.moving = to.length() > gap * 0.15 and apart > gap * (0.9 if p.moving else 1.4)
	if p.moving:
		var step := minf(to.length(), WALK * 1.15 * gap * dt)
		p.position = walk.move(p.position, to.normalized() * step)
		p.facing = Motion.facing_from(to, p.facing)
