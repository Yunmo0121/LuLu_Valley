extends RefCounted

var check: Callable


func test_plant_and_harvest() -> void:
	var crops := Garden.crops()
	var s := {"plots": {}, "bag": {"li": {}, "ye": {}}}
	var r := Garden.tap(s, "li", "li", "3,19", 0.0, crops)
	check.call(r.kind == "planted" and s.plots["3,19"].crop == Garden.player("li").crop, "planting puts down your own crop")
	check.call(Garden.tap(s, "li", "li", "3,19", Garden.HOUR, crops).kind == "growing", "a young plant keeps growing")
	check.call(Garden.tap(s, "ye", "li", "12,19", 0.0, crops).kind == "notYours", "the other one's garden isn't yours")
	var h := Garden.tap(s, "li", "li", "3,19", 30 * Garden.HOUR, crops)
	check.call(h.kind == "harvested" and int(s.bag.ye[h.crop]) == 1, "the harvest goes to the other one's backpack")


func test_stages() -> void:
	var crop := {"growHours": 24}
	check.call(Garden.stage(crop, {"plantedAt": 0.0}, 0.0) == 0, "just planted")
	check.call(Garden.stage(crop, {"plantedAt": 0.0}, 9 * Garden.HOUR) == 1, "a sprout after a third")
	check.call(Garden.stage(crop, {"plantedAt": 0.0}, 24 * Garden.HOUR) == 3, "ripe when the time is up")


func test_move_plots() -> void:
	var s := Garden.move_plots({"plots": {"10,10": {"crop": "mango"}, "0,0": {"crop": "mango"}}, "bag": {}})
	check.call(s.plots.has("3,19") and s.plots.size() == 1 and int(s.layout) == 2, "old plots move with their garden, once")


func test_shop() -> void:
	var f := FarmSave.fresh(0.0)
	check.call(FarmSave.buy(f, "carrot", 2, 15) == -1, "can't buy past the wallet")
	check.call(FarmSave.buy(f, "carrot", 1, 15) == 10 and int(f.seeds.carrot) == 4, "seeds bought go into Farm")
	f.produce["wheat"] = 2
	check.call(FarmSave.sell(f, "wheat", 3) == -1 and FarmSave.sell(f, "wheat", 2) == 72, "sells only what there is, at the board's price")


func test_fish() -> void:
	check.call(Fishing3D.pick(0.0) == "fish_green" and Fishing3D.pick(0.999) == "fish_koi", "fish come in the web valley's odds")
