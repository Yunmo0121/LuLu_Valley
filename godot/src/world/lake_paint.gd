class_name LakePaint
## The lakeside seen from the side, the same picture as the web valley's
## opening (valley/src/look/lake.ts): sky, sun or moon, stars, three ranges of
## hills, the treeline, the lake with its reflection, the dock and the reeds.
## Moving things are added by the scene.

const W := 480
const H := 270
const HORIZON := 168
const DOCK_Y := 220
const DOCK_X := 222
const LAMP := Vector2i(235, 182)
const SEATS := [306, 346]

const BAYER := [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]
# Which palette holds at each hour; between two points the colours blend.
const KEYS := [[0.0, "night"], [5.0, "night"], [6.5, "dawn"], [8.5, "day"], [16.0, "day"],
	[17.8, "dusk"], [19.3, "dusk"], [20.5, "night"], [24.0, "night"]]


static func bayer(x: int, y: int) -> float:
	return BAYER[(y & 3) * 4 + (x & 3)] / 16.0


# The colours for this hour, blended from data/lake.json, plus how much of it is night.
static func palette(hour: float) -> Dictionary:
	var all: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://data/lake.json"))
	var h := fposmod(hour, 24.0)
	var i := 1
	while KEYS[i][0] <= h:
		i += 1
	var a: Dictionary = all[KEYS[i - 1][1]]
	var b: Dictionary = all[KEYS[i][1]]
	var t: float = (h - KEYS[i - 1][0]) / (KEYS[i][0] - KEYS[i - 1][0])
	var out := {}
	for key in a:
		if a[key] is Array:
			out[key] = range(a[key].size()).map(func(n): return Color(a[key][n]).lerp(Color(b[key][n]), t))
		else:
			out[key] = Color(a[key]).lerp(Color(b[key]), t)
	out.night = (1.0 - t if KEYS[i - 1][1] == "night" else 0.0) + (t if KEYS[i][1] == "night" else 0.0)
	return out


# Where the sun (by day) or the moon (by night) hangs, rising on the left and setting on the right.
static func sky_light(hour: float) -> Dictionary:
	var moon := hour >= 20 or hour < 6
	var t := fposmod(hour - 20.0, 24.0) / 10.0 if moon else (hour - 6.0) / 14.0
	# The square root keeps it up longer, so at dusk it sits above the hills rather than behind them.
	return {"x": 40.0 + t * (W - 80), "y": HORIZON - 8 - sqrt(maxf(0.0, sin(PI * t))) * 120.0, "moon": moon}


static func paint(p: Dictionary, hour: float) -> Image:
	var img := Image.create(W, H, false, Image.FORMAT_RGB8)
	var rng := RandomNumberGenerator.new()
	var sky: Array = p.sky
	for y in HORIZON:
		var t := float(y) / HORIZON * (sky.size() - 1)
		var i := mini(int(t), sky.size() - 2)
		for x in W:
			img.set_pixel(x, y, sky[i + 1] if t - i > bayer(x, y) else sky[i])

	rng.seed = 3
	for k in 150:
		var x := rng.randi_range(0, W - 1)
		var y := rng.randi_range(0, HORIZON - 41)
		var bright := rng.randf() < 0.3
		if k < int(150 * p.night):
			img.set_pixel(x, y, img.get_pixel(x, y).lerp(Color("ebf0ff") if bright else Color("96a5dc"), 0.85))

	var sun := sky_light(hour)
	var radius := 11.0 if sun.moon else 20.0
	for y in range(int(sun.y - radius * 3), int(sun.y + radius * 3)):
		for x in range(int(sun.x - radius * 3), int(sun.x + radius * 3)):
			if x < 0 or x >= W or y < 0 or y >= HORIZON:
				continue
			var d := Vector2(x, y).distance_to(Vector2(sun.x, sun.y))
			if d < radius:
				img.set_pixel(x, y, p.sun)
			elif d < radius * 2.6 and 1.0 - (d - radius) / (radius * 1.6) > bayer(x, y) + 0.35:
				img.set_pixel(x, y, img.get_pixel(x, y).lerp(p.sun, 0.35))

	_range(img, 110, 40, 1, p.far, p.snow, false)
	_range(img, 140, 22, 2, p.mid, null, false)
	_range(img, 156, 10, 3, p.pine, null, true)
	_range(img, 164, 4, 4, p.near, null, true)

	# The lake mirrors what is above the horizon, stretched a little and broken by ripples.
	for y in range(HORIZON, H):
		var d := y - HORIZON
		var shift := roundi(sin(y * 0.9) * minf(3.0, d * 0.08))
		var from := HORIZON - 1 - int(d * 1.1)
		for x in W:
			var src: Color = img.get_pixel(clampi(x + shift, 0, W - 1), from) if from >= 0 else sky[0]
			img.set_pixel(x, y, src.lerp(p.water, 0.35 + minf(0.3, d / 300.0)))
	rng.seed = 7
	for k in 120:
		var y := rng.randi_range(HORIZON + 2, H - 1)
		var x := rng.randi_range(0, W - 1)
		for i in rng.randi_range(2, 9):
			if x + i < W:
				img.set_pixel(x + i, y, img.get_pixel(x + i, y).lerp(p.spark, 0.5))

	for x in range(DOCK_X, W):
		for y in range(DOCK_Y, DOCK_Y + 6):
			img.set_pixel(x, y, p.dock if (x / 9) % 2 else p.dock.lerp(p.dockDark, 0.3))
		img.set_pixel(x, DOCK_Y + 6, p.dockDark)
		img.set_pixel(x, DOCK_Y + 7, p.dockDark)
	for x in range(DOCK_X + 6, W, 28):
		for y in range(DOCK_Y + 6, H):
			img.set_pixel(x, y, p.dockDark)
			img.set_pixel(mini(x + 1, W - 1), y, p.dockDark)
	for y in range(LAMP.y + 4, DOCK_Y):
		img.set_pixel(LAMP.x - 1, y, p.dockDark)
		img.set_pixel(LAMP.x, y, p.dockDark)
	img.fill_rect(Rect2i(LAMP.x - 3, LAMP.y - 3, 6, 7), p.lamp)
	_reeds(img, p, rng)
	return img


# A gentle ridge line: a few sine waves of growing frequency and shrinking height.
static func _ridge(x: float, seed_: int, octaves := 4) -> float:
	var rng := RandomNumberGenerator.new()
	rng.seed = seed_
	var v := 0.0
	var amp := 1.0
	var freq := 1.0 / 60.0
	var total := 0.0
	for o in octaves:
		v += amp * (sin(x * freq + rng.randf() * 6.28) * 0.6 + sin(x * freq * 2.3 + rng.randf() * 6.28) * 0.4)
		total += amp
		amp *= 0.5
		freq *= 2.1
	return v / total


static func _range(img: Image, base: int, amp: int, seed_: int, col: Color, snow: Variant, pines: bool) -> void:
	var tops := PackedInt32Array()
	for x in W:
		var top := roundi(base + _ridge(x, seed_) * amp)
		tops.append(top)
		img.fill_rect(Rect2i(x, maxi(0, top), 1, HORIZON - maxi(0, top)), col)
		if snow != null and top < base - amp * 0.35:
			for y in range(top, top + 3):
				if _ridge(x * 3, seed_ + 9, 2) > -0.1:
					img.set_pixel(x, y, snow)
	if not pines:
		return
	var rng := RandomNumberGenerator.new()
	rng.seed = seed_
	var x := 0
	while x < W:
		var h := rng.randi_range(6, 14)
		for dy in h:
			var w := (dy * 2) / 5
			for dx in range(-w, w + 1):
				var px := x + dx
				var py := tops[x] - h + dy
				if px >= 0 and px < W and py >= 0 and py < H:
					img.set_pixel(px, py, col)
		x += rng.randi_range(3, 8)


# A bank of grass in the bottom-left corner, blades leaning a little, and a few flowers.
static func _reeds(img: Image, p: Dictionary, rng: RandomNumberGenerator) -> void:
	rng.seed = 11
	for x in 190:
		var bank := roundi(18 + _ridge(x, 21, 3) * 6 + maxf(0.0, 70 - x) * 0.45)
		var top := H - bank + roundi(maxf(0.0, x - 140) * 0.5)
		img.fill_rect(Rect2i(x, maxi(0, top), 1, H - maxi(0, top)), p.fg)
		if rng.randf() < 0.55:
			var tall := rng.randi_range(3, 18 if x < 90 else 11)
			var lean := -1 if rng.randf() < 0.5 else 1
			for k in tall:
				var px := x + (k * lean) / 6
				if px >= 0 and px < W and top - k >= 0 and top - k < H:
					img.set_pixel(px, top - k, p.fg)
		if rng.randf() < 0.06:
			var fy := top - rng.randi_range(2, 5)
			if fy >= 0 and fy < H:
				img.set_pixel(x, fy, p.flower)
