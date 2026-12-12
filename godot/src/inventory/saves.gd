class_name Saves
## The same saves as the web valley. In the browser they are the page's localStorage,
## shared with the valley and the mini-games on the same site; on a computer they are
## kept in one file under user://.

const FILE := "user://saves.json"


static func read(key: String) -> String:
	if OS.has_feature("web"):
		var v = JavaScriptBridge.eval("localStorage.getItem(%s)" % JSON.stringify(key), true)
		return v if v is String else ""
	return str(_file().get(key, ""))


static func write(key: String, text: String) -> void:
	if OS.has_feature("web"):
		JavaScriptBridge.eval("localStorage.setItem(%s, %s)" % [JSON.stringify(key), JSON.stringify(text)], true)
		return
	var all := _file()
	all[key] = text
	var f := FileAccess.open(FILE, FileAccess.WRITE)
	if f:
		f.store_string(JSON.stringify(all))


static func _file() -> Dictionary:
	if not FileAccess.file_exists(FILE):
		return {}
	var d = JSON.parse_string(FileAccess.get_file_as_string(FILE))
	return d if d is Dictionary else {}
