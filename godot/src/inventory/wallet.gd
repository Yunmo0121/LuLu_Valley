class_name Wallet
## Each capybara's coins, the same wallet the mini-games and the web valley pay into.


static func key(name: String) -> String:
	return "luluValley:wallet:" + name


static func read(name: String) -> int:
	return maxi(0, int(Saves.read(key(name)).to_float()))


static func write(name: String, coins: int) -> void:
	Saves.write(key(name), str(maxi(0, coins)))
