extends RefCounted

var check: Callable


func test_fresh() -> void:
	var w := WindmillStore.parse("")
	check.call(int(w.kept.tool_saw) == 1 and int(w.kept.wood) == 12, "a new windmill has every tool and the log pile")
	check.call(WindmillStore.parse("{\"v\":1,\"kept\":{\"wood\":3}}").kept.wood == 3, "reads the web valley's save")


func test_move() -> void:
	var a := {"wood": 2}
	var b := {}
	check.call(not WindmillStore.move(a, b, "wood", 3), "can't move more than there is")
	check.call(WindmillStore.move(a, b, "wood", 2) and a.wood == 0 and b.wood == 2, "moves between piles, nothing lost")


func test_floors() -> void:
	check.call(WindmillStore.kept_on_floor("1f", "tool_rake") and not WindmillStore.kept_on_floor("1f", "wood"), "tools on the workbench")
	check.call(WindmillStore.kept_on_floor("2f", "fish_koi") and not WindmillStore.kept_on_floor("2f", "tool_rake"), "everything else upstairs")


func test_rooms() -> void:
	for f in ["1F", "2F"]:
		var m := TmxMap.open("res://art/maps/windmill/Windmill%s.tmx" % f)
		check.call(m.areas.any(func(a): return a.type == "stairs"), "%s has stairs" % f)
		check.call(m.areas.any(func(a): return a.type == "spawn"), "%s has a place to arrive" % f)


func test_farm_piles() -> void:
	var farm := {"seeds": {"carrot": 3}, "produce": {"wheat": 2}}
	var bag := {"fish_koi": 1}
	check.call(WindmillStore.pile_for("seed:carrot", bag, farm) == farm.seeds and WindmillStore.pile_key("seed:carrot") == "carrot", "Farm seeds sit in the Farm save")
	check.call(WindmillStore.pile_for("produce:wheat", bag, farm) == farm.produce, "Farm harvest sits in the Farm save")
	check.call(WindmillStore.pile_for("fish_koi", bag, farm) == bag, "fish stay in the capybara's bag")
	check.call(WindmillStore.pile_for("seed:carrot", bag, null) == null, "no Farm save, no Farm seeds")
