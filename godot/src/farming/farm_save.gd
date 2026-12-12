class_name FarmSave
## Lulu Farm's save: seeds, harvest and its twelve plots. Only what Xiaomai's shop needs:
## buying seeds and selling produce, by the rules in valley/src/farm/logic.ts.

const KEY := "luluValley:farm"
const PLOT_COUNT := 12
## the plots as painted, for a Farm that's never been opened
const PAINTED := [
	["greens", 1], ["carrot", 3], ["strawberry", 1], ["strawberry", 3],
	["carrot", 2], ["wheat", 1], ["sunflower", 1], ["greens", 3],
	["greens", 3], ["pumpkin", 1], ["carrot", 3], null,
]


static func data() -> Dictionary:
	return JSON.parse_string(FileAccess.get_file_as_string("res://data/farm.json"))


static func fresh(now: float) -> Dictionary:
	var d := data()
	var plots := []
	for p in PAINTED:
		if p == null:
			plots.append(null)
			continue
		var watered: float = now - (p[1] + 0.3) * float(d.crops[p[0]].stepMinutes) * 60000.0
		plots.append({"crop": p[0], "plantedAt": watered, "wateredAt": watered, "original": p[1]})
	return {"v": 1, "plots": plots, "seeds": d.starterSeeds.duplicate(), "produce": {}, "stats": {}, "claimed": []}


static func load_farm(now: float) -> Dictionary:
	var raw := Saves.read(KEY)
	var s = JSON.parse_string(raw) if raw != "" else null
	if not (s is Dictionary and int(s.get("v", 0)) == 1 and s.get("plots") is Array):
		return fresh(now)
	for k in ["seeds", "produce", "stats"]:
		if not s.get(k) is Dictionary:
			s[k] = {}
	if not s.get("claimed") is Array:
		s["claimed"] = []
	return s


static func save(s: Dictionary) -> void:
	Saves.write(KEY, JSON.stringify(s))


## n seeds for coins: the cost, or -1 if the wallet is short
static func buy(s: Dictionary, crop: String, n: int, wallet: int) -> int:
	var cost := int(data().crops[crop].seed) * n
	if n <= 0 or cost > wallet:
		return -1
	s.seeds[crop] = int(s.seeds.get(crop, 0)) + n
	return cost


## n of a harvest sold: the coins, or -1 if there aren't that many
static func sell(s: Dictionary, crop: String, n: int) -> int:
	var have := int(s.produce.get(crop, 0))
	if n <= 0 or n > have:
		return -1
	s.produce[crop] = have - n
	s.stats["sold"] = int(s.stats.get("sold", 0)) + n
	return int(data().crops[crop].sell) * n
