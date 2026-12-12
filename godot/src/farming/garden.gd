class_name Garden
## The two capybaras' gardens and the shared field: plant your own crop, it grows by the
## clock, and the harvest goes to the other one's backpack. Same rules and save as
## valley/src/logic/farm.ts, so the web valley and this one share the same plots.

const KEY := "luluValley:save"
const HOUR := 3600000.0
## where each garden is in the web valley's tiles, and where it was before the second
## valley moved them (for saves that haven't moved yet)
const PLOTS := [
	{"owner": "li", "x": 3, "y": 19, "cols": 7, "rows": 4, "was": Vector2i(10, 10)},
	{"owner": "ye", "x": 12, "y": 19, "cols": 8, "rows": 4, "was": Vector2i(11, 19)},
	{"owner": "both", "x": 35, "y": 9, "cols": 8, "rows": 5, "was": Vector2i(32, 7)},
]


static func crops() -> Dictionary:
	return JSON.parse_string(FileAccess.get_file_as_string("res://data/crops.json"))


static func players() -> Array:
	return JSON.parse_string(FileAccess.get_file_as_string("res://data/players.json"))


static func player(id: String) -> Dictionary:
	for p in players():
		if p.id == id:
			return p
	return {}


static func now_ms() -> float:
	return Time.get_unix_time_from_system() * 1000.0


static func load_state() -> Dictionary:
	var raw := Saves.read(KEY)
	var s = JSON.parse_string(raw) if raw != "" else null
	if not s is Dictionary:
		s = {}
	for k in ["plots", "bag"]:
		if not s.get(k) is Dictionary:
			s[k] = {}
	for who in ["li", "ye"]:
		if not s.bag.get(who) is Dictionary:
			s.bag[who] = {}
	if not s.has("home"):
		s["home"] = "tent"
	return move_plots(s)


static func save_state(s: Dictionary) -> void:
	Saves.write(KEY, JSON.stringify(s))


## the web valley's one-time move of old plots to the second valley's gardens
static func move_plots(s: Dictionary) -> Dictionary:
	if int(s.get("layout", 0)) == 2:
		return s
	var plots := {}
	for key in s.plots:
		var xy: PackedStringArray = str(key).split(",")
		var x := int(xy[0])
		var y := int(xy[1])
		for g in PLOTS:
			var w: Vector2i = g.was
			if x >= w.x and x < w.x + g.cols and y >= w.y and y < w.y + g.rows:
				plots["%d,%d" % [x - w.x + g.x, y - w.y + g.y]] = s.plots[key]
	s.plots = plots
	s["layout"] = 2
	return s


static func ready_at(crop: Dictionary, plot: Dictionary) -> float:
	if plot.has("regrowFrom"):
		return float(plot.regrowFrom) + float(crop.regrowHours) * HOUR
	return float(plot.plantedAt) + float(crop.growHours) * HOUR


## 0 just planted, 1 sprout, 2 young, 3 ripe
static func stage(crop: Dictionary, plot: Dictionary, now: float) -> int:
	if now >= ready_at(crop, plot):
		return 3
	if plot.has("regrowFrom"):
		return 2
	var step := float(crop.growHours) * HOUR / 3.0
	return clampi(int((now - float(plot.plantedAt)) / step), 0, 2)


## what pressing E on a plot does; changes the state when it plants or harvests
static func tap(s: Dictionary, owner: String, who: String, key: String, now: float, all_crops: Dictionary) -> Dictionary:
	if owner != who and owner != "both":
		return {"kind": "notYours", "owner": owner}
	var me := player(who)
	if not s.plots.has(key):
		s.plots[key] = {"crop": me.crop, "plantedAt": now}
		return {"kind": "planted", "crop": me.crop}
	var plot: Dictionary = s.plots[key]
	var crop: Dictionary = all_crops[plot.crop]
	if stage(crop, plot, now) < 3:
		return {"kind": "growing", "crop": plot.crop, "left": ready_at(crop, plot) - now}
	if crop.has("regrowHours"):
		plot["regrowFrom"] = now
	else:
		s.plots.erase(key)
	var to: String = me.partner
	var count := int(s.bag[to].get(plot.crop, 0)) + 1
	s.bag[to][plot.crop] = count
	return {"kind": "harvested", "crop": plot.crop, "to": to, "count": count}
