class_name Party3D
extends Node
## The two capybaras on the 3D ground: the leader walks by keys or a click,
## easing in and out; the other walks the leader's trail a step behind.

const SPEED := 4.2
const EASE := 12.0
const GAP := 1.1

var ground: Ground
var capys := {}
var leader := "li"
var _vel := Vector2.ZERO
var _route := PackedVector2Array()
var _trail := PackedVector2Array()
var _clock := 0.0


func setup(g: Ground, world: Node3D, spot: Vector2) -> void:
	ground = g
	leader = Game.active
	for id in Game.PLAYERS:
		var c := Capy3D.make(id)
		c.ground_pos = spot if id == leader else spot + Vector2(-GAP, 0.15)
		world.add_child(c)
		capys[id] = c
		_place(c)
	_trail = PackedVector2Array([spot])


func lead() -> Capy3D:
	return capys[leader]


func partner() -> Capy3D:
	return capys["ye" if leader == "li" else "li"]


func pick(id: String) -> void:
	if id == leader:
		return
	leader = id
	Game.active = id
	_route.clear()
	_vel = Vector2.ZERO
	_trail = PackedVector2Array([lead().ground_pos])


func go_to(p: Vector2) -> bool:
	_route = ground.path(lead().ground_pos, p)
	return not _route.is_empty()


func _physics_process(dt: float) -> void:
	_clock += dt
	_steer(dt)
	_follow(dt)
	for c in capys.values():
		_place(c)
		c.show_pose(_clock + (0.37 if c.id == "ye" else 0.0))


func _place(c: Capy3D) -> void:
	c.position = Vector3(c.ground_pos.x, ground.height(c.ground_pos), c.ground_pos.y)


func _steer(dt: float) -> void:
	var c := lead()
	var keys := Input.get_vector("left", "right", "up", "down")
	var want := Vector2.ZERO
	if keys != Vector2.ZERO:
		_route.clear()
		want = keys.normalized() * SPEED
	elif not _route.is_empty():
		var to := _route[0] - c.ground_pos
		# ease into the last waypoint
		var pace := minf(SPEED, to.length() * 6.0) if _route.size() == 1 else SPEED
		if to.length() < 0.03 or to.length() < pace * dt:
			c.ground_pos = ground.move(c.ground_pos, to)
			_route.remove_at(0)
			if _route.is_empty():
				_vel = Vector2.ZERO
			return
		want = to.normalized() * pace
	_vel = _vel.lerp(want, minf(1.0, EASE * dt))
	c.moving = _vel.length() > SPEED * 0.08
	if c.moving:
		var before := c.ground_pos
		c.ground_pos = ground.move(c.ground_pos, _vel * dt)
		if c.ground_pos == before:
			_route.clear()
		else:
			Sound.footstep()
	var look := want if want != Vector2.ZERO else (_vel if c.moving else Vector2.ZERO)
	c.facing = Motion.facing_from(look, c.facing)


# the partner waits till the leader is properly away, otherwise it jitters
func _follow(dt: float) -> void:
	var c := lead()
	if c.ground_pos.distance_to(_trail[-1]) > 0.1:
		_trail.append(c.ground_pos)
	if _trail.size() > 80:
		_trail.remove_at(0)
	var p := partner()
	var spot = Motion.behind(_trail, GAP)
	var target: Vector2 = spot if spot != null else c.ground_pos
	var to := target - p.ground_pos
	var apart := p.ground_pos.distance_to(c.ground_pos)
	p.moving = to.length() > 0.12 and apart > GAP * (0.9 if p.moving else 1.4)
	if p.moving:
		p.ground_pos = ground.move(p.ground_pos, to.normalized() * minf(to.length(), SPEED * 1.15 * dt))
		p.facing = Motion.facing_from(to, p.facing)
