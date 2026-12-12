class_name WindmillStore
## The windmill house: tools on the ground floor workbench, everything else in the
## storage upstairs. Things move between there and the leading capybara's backpack;
## nothing is made or lost. Same rules and saves as valley/src/windmill/store.ts.

const TOOLS := ["watering_can", "shovel", "rake", "pitchfork", "pickaxe", "saw"]
const STARTING_WOOD := 12
const KEY := "luluValley:windmill"
const BAG_KEY := "luluValley:save"
## Lulu Farm's save: its seeds and harvest count as in the backpack, shared by both
const FARM_KEY := "luluValley:farm"


static func fresh() -> Dictionary:
	var kept := {"wood": STARTING_WOOD}
	for t in TOOLS:
		kept["tool_" + t] = 1
	return {"v": 1, "kept": kept}


static func parse(raw: String) -> Dictionary:
	var s = JSON.parse_string(raw) if raw != "" else null
	if s is Dictionary and int(s.get("v", 0)) == 1 and s.get("kept") is Dictionary:
		return {"v": 1, "kept": s.kept.duplicate()}
	return fresh()


## n of one item from one pile to the other; false if there aren't that many
static func move(from: Dictionary, to: Dictionary, item: String, n: int) -> bool:
	var have := int(from.get(item, 0))
	if n <= 0 or n > have:
		return false
	from[item] = have - n
	to[item] = int(to.get(item, 0)) + n
	return true


static func kept_on_floor(floor: String, item: String) -> bool:
	return item.begins_with("tool_") if floor == "1f" else not item.begins_with("tool_")


## the backpack of one capybara, inside the valley save
static func load_bag(save: Dictionary, who: String) -> Dictionary:
	var bags = save.get("bag", {})
	return (bags.get(who, {}) as Dictionary).duplicate() if bags is Dictionary and bags.get(who) is Dictionary else {}


## [valley save, windmill save, Farm save or null]. With no Farm save yet the Farm
## hasn't been opened; its first visit sets up the painted plots, so it's left alone.
static func load_all() -> Array:
	var valley = JSON.parse_string(Saves.read(BAG_KEY)) if Saves.read(BAG_KEY) != "" else null
	if not valley is Dictionary:
		valley = {"home": "tent", "plots": {}, "bag": {"li": {}, "ye": {}}}
	var farm = JSON.parse_string(Saves.read(FARM_KEY)) if Saves.read(FARM_KEY) != "" else null
	if not (farm is Dictionary and int(farm.get("v", 0)) == 1):
		farm = null
	else:
		for k in ["seeds", "produce"]:
			if not farm.get(k) is Dictionary:
				farm[k] = {}
	return [valley, parse(Saves.read(KEY)), farm]


## where an item sits while it's "in the backpack": Farm seeds and harvest live in the
## Farm save, everything else in the leading capybara's valley bag
static func pile_for(item: String, bag: Dictionary, farm) -> Variant:
	if item.begins_with("seed:"):
		return farm.seeds if farm else null
	if item.begins_with("produce:"):
		return farm.produce if farm else null
	return bag


static func pile_key(item: String) -> String:
	for p in ["seed:", "produce:"]:
		if item.begins_with(p):
			return item.trim_prefix(p)
	return item


static func save_all(valley: Dictionary, who: String, bag: Dictionary, windmill: Dictionary, farm = null) -> void:
	if not valley.get("bag") is Dictionary:
		valley["bag"] = {}
	valley.bag[who] = bag
	Saves.write(BAG_KEY, JSON.stringify(valley))
	Saves.write(KEY, JSON.stringify(windmill))
	if farm:
		Saves.write(FARM_KEY, JSON.stringify(farm))
