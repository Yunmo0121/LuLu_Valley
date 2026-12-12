class_name WindmillStore
## The windmill house: tools on the ground floor workbench, everything else in the
## storage upstairs. Things move between there and the leading capybara's backpack;
## nothing is made or lost. Same rules and saves as valley/src/windmill/store.ts.

const TOOLS := ["watering_can", "shovel", "rake", "pitchfork", "pickaxe", "saw"]
const STARTING_WOOD := 12
const KEY := "luluValley:windmill"
const BAG_KEY := "luluValley:save"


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


static func load_all() -> Array:
	var valley = JSON.parse_string(Saves.read(BAG_KEY)) if Saves.read(BAG_KEY) != "" else null
	if not valley is Dictionary:
		valley = {"home": "tent", "plots": {}, "bag": {"li": {}, "ye": {}}}
	return [valley, parse(Saves.read(KEY))]


static func save_all(valley: Dictionary, who: String, bag: Dictionary, windmill: Dictionary) -> void:
	if not valley.get("bag") is Dictionary:
		valley["bag"] = {}
	valley.bag[who] = bag
	Saves.write(BAG_KEY, JSON.stringify(valley))
	Saves.write(KEY, JSON.stringify(windmill))
