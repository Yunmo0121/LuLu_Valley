class_name Daylight
## Time of day and weather, the same rules as the web valley
## (valley/src/logic/daylight.ts and weather.ts), so both show the same sky.

# The colour the whole valley is multiplied by through the day.
const KEYS := [
	[0.0, Color("6a78b8")], [5.0, Color("6a78b8")], [6.5, Color("e8c4cc")], [8.0, Color("fff0e0")],
	[9.5, Color.WHITE], [16.0, Color.WHITE], [17.5, Color("ffe0d8")], [19.0, Color("f0b4c4")],
	[20.5, Color("8290c8")], [24.0, Color("6a78b8")],
]
# A grey-blue wash on rainy days, on top of the time of day.
const RAIN_LIGHT := Color("9ea8c8")


# Dawn 6-9, day 9-17, dusk 17-20, night 20-6.
static func phase(hour: float) -> String:
	if hour >= 6 and hour < 9:
		return "dawn"
	if hour >= 9 and hour < 17:
		return "day"
	if hour >= 17 and hour < 20:
		return "dusk"
	return "night"


static func light(hour: float) -> Color:
	var h := fposmod(hour, 24.0)
	for i in range(1, KEYS.size()):
		if KEYS[i][0] > h:
			var a: Array = KEYS[i - 1]
			var b: Array = KEYS[i]
			return (a[1] as Color).lerp(b[1], (h - a[0]) / (b[0] - a[0]))
	return KEYS[0][1]


# 0 at noon to 1 at midnight; lamps and fireflies fade in with it.
static func darkness(hour: float) -> float:
	return clampf((1.0 - light(hour).get_luminance()) / 0.3, 0.0, 1.0)


# Picked per calendar day: about one day in six is rainy, and some mornings start misty.
# date is {year, month (1-12), day}.
static func weather(date: Dictionary, hour: float) -> String:
	var h := _day_hash(date)
	if h % 6 == 0:
		return "rain"
	if h % 3 == 1 and hour >= 5 and hour < 9.5:
		return "mist"
	return "clear"


# The same 32-bit hash as the web valley, whose months count from 0.
static func _day_hash(d: Dictionary) -> int:
	var h: int = d.year * 372 + (d.month - 1) * 31 + d.day
	h = _imul(h ^ (h >> 16), 0x45d9f3b)
	h = _imul(h ^ (h >> 16), 0x45d9f3b)
	return h ^ (h >> 16)


static func _imul(a: int, b: int) -> int:
	return (a * b) & 0xffffffff
