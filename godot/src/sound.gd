extends Node
## Music, footsteps and rain, synthesised as the game runs, the same tune as the
## web valley (valley/src/sound.ts): nothing to license and nothing to download.

const RATE := 22050.0
const BPM := 84.0
# Four bars of eighth notes in C major pentatonic, MIDI numbers, 0 for a rest.
const MELODY := [
	76, 0, 79, 0, 81, 79, 76, 0, 74, 0, 76, 0, 72, 0, 0, 0,
	69, 0, 72, 0, 74, 72, 69, 0, 67, 0, 69, 0, 72, 0, 0, 0,
	77, 0, 76, 0, 74, 0, 72, 0, 74, 0, 76, 0, 79, 0, 0, 0,
	79, 0, 76, 0, 74, 0, 76, 74, 72, 0, 0, 0, 0, 0, 0, 0,
]
# C, A minor, F, G: one chord a bar.
const CHORDS := [48, 45, 41, 43]

var muted := false
var _playback: AudioStreamGeneratorPlayback
# Each voice: [phase, step, samples left, length, shape, volume]; shape 0 is a triangle, 1 a sine, 2 noise.
var _voices: Array = []
var _step := 0
var _until_step := 0.0
var _raining := false
var _rain_level := 0.0
var _last_foot := 0


func _ready() -> void:
	var gen := AudioStreamGenerator.new()
	gen.mix_rate = RATE
	gen.buffer_length = 0.25
	var player := AudioStreamPlayer.new()
	player.stream = gen
	player.volume_db = -6.0
	add_child(player)
	player.play()
	_playback = player.get_stream_playback()


func rain(on: bool) -> void:
	_raining = on


func footstep() -> void:
	# Footsteps come from every movement frame; a short gap keeps them a gentle patter.
	if Time.get_ticks_msec() - _last_foot < 240:
		return
	_last_foot = Time.get_ticks_msec()
	_voices.append([0.0, 0.0, 0.05 * RATE, 0.05 * RATE, 2, 0.12])


func chime(notes: Array) -> void:
	for i in notes.size():
		_voices.append([0.0, _hz(notes[i]) / RATE, (0.3 + i * 0.08) * RATE, 0.3 * RATE, 0, 0.25])


func _process(_dt: float) -> void:
	var frames := _playback.get_frames_available()
	for i in frames:
		if _until_step <= 0.0:
			_beat()
			_until_step = 60.0 / BPM / 2.0 * RATE
		_until_step -= 1.0
		var s := 0.0
		for v in _voices:
			s += _sample(v)
		_rain_level = move_toward(_rain_level, 0.05 if _raining else 0.0, 0.000002)
		s += (randf() * 2.0 - 1.0) * _rain_level
		s = 0.0 if muted else clampf(s, -1.0, 1.0)
		_playback.push_frame(Vector2(s, s))
	_voices = _voices.filter(func(v): return v[2] > 0)


func _beat() -> void:
	var bar: int = (_step / 16) % CHORDS.size()
	var note: int = MELODY[_step % MELODY.size()]
	var step := 60.0 / BPM / 2.0
	if note:
		_voices.append([0.0, _hz(note) / RATE, step * 1.6 * RATE, step * 1.6 * RATE, 0, 0.08])
	if _step % 8 == 0:
		_voices.append([0.0, _hz(CHORDS[bar]) / RATE, step * 7 * RATE, step * 7 * RATE, 1, 0.1])
	if _step % 4 == 2:
		_voices.append([0.0, _hz(CHORDS[bar] + 19) / RATE, step * 1.2 * RATE, step * 1.2 * RATE, 1, 0.03])
	_step += 1


func _sample(v: Array) -> float:
	if v[2] <= 0.0:
		return 0.0
	v[2] -= 1.0
	# A quick rise, then a fall to silence over the note's length.
	var t: float = 1.0 - v[2] / v[3]
	var env: float = minf(1.0, t * 40.0) * pow(1.0 - t, 2.0)
	v[0] = fmod(v[0] + v[1], 1.0)
	var wave: float
	match int(v[4]):
		0:
			wave = 4.0 * absf(v[0] - 0.5) - 1.0
		1:
			wave = sin(TAU * v[0])
		_:
			wave = randf() * 2.0 - 1.0
	return wave * env * v[5]


static func _hz(midi: int) -> float:
	return 440.0 * pow(2.0, (midi - 69) / 12.0)
