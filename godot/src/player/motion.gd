class_name Motion

# side art faces left in both sheets
const POSES := {
	"li": {"front": "li_front", "back": "li_back", "side": "li_side", "side_faces": "left",
		"walk": ["li_walk0", "li_walk1", "li_walk2", "li_walk3"], "walk_faces": "right"},
	# no walk frames for ye yet, so hop
	"ye": {"front": "ye_front", "back": "ye_back", "side": "ye_side", "side_faces": "left",
		"walk": [], "walk_faces": "left"},
}


static func facing_from(d: Vector2, last: String) -> String:
	if d == Vector2.ZERO:
		return last
	if absf(d.x) > absf(d.y) * 1.2:
		return "left" if d.x < 0 else "right"
	return "up" if d.y < 0 else "down"


# -> {key, flip, lift}, lift in art px
static func pose(id: String, facing: String, moving: bool, seconds: float) -> Dictionary:
	var p: Dictionary = POSES[id]
	var sideways := facing == "left" or facing == "right"
	if sideways and moving and p.walk:
		return {"key": p.walk[int(seconds * 8) % p.walk.size()], "flip": p.walk_faces != facing, "lift": 0}
	var key: String = p.side if sideways else (p.back if facing == "up" else p.front)
	var lift := roundi(absf(sin(seconds * 10)) * 2) if moving else (1 if sin(seconds * 2.2) > 0.7 else 0)
	return {"key": key, "flip": sideways and p.side_faces != facing, "lift": lift}


# point `gap` px back along the trail, or null
static func behind(trail: PackedVector2Array, gap: float) -> Variant:
	var left := gap
	for i in range(trail.size() - 1, 0, -1):
		var d := trail[i].distance_to(trail[i - 1])
		if d >= left:
			return trail[i].lerp(trail[i - 1], left / d)
		left -= d
	return null
