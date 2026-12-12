shader_type spatial;
// Kristie's grass tiles over the hills, one tile per unit, picked at random per cell.
// Earthy in the stream bed, a little paler up the hills, a little less saturated.
// Paths are the road pack's dirt, with a ragged pixel edge.
uniform sampler2D grass : filter_nearest, repeat_enable;
uniform sampler2D dirt : filter_nearest, repeat_enable;
uniform float tiles = 7.0;
uniform vec4 segs[24];
uniform int seg_count = 0;
varying vec3 world;

float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

float seg_dist(vec2 p, vec4 s) {
	vec2 a = s.xy, b = s.zw;
	float t = clamp(dot(p - a, b - a) / dot(b - a, b - a), 0.0, 1.0);
	return length(p - a - t * (b - a));
}

void vertex() { world = VERTEX; }

void fragment() {
	vec2 cell = floor(UV);
	float pick = floor(hash(cell) * tiles);
	vec2 inside = fract(UV);
	vec3 c = texture(grass, vec2((pick + inside.x) / tiles, inside.y)).rgb;
	c = mix(c, vec3(dot(c, vec3(0.3, 0.55, 0.15))), 0.18);
	c = mix(c, c * vec3(1.05, 1.04, 0.96) + 0.03, COLOR.g);
	c = mix(c, vec3(0.56, 0.5, 0.42), smoothstep(0.35, 0.9, COLOR.r));
	// paths, snapped to 1/16 unit so the edge steps like the art
	vec2 p = floor(world.xz * 16.0) / 16.0;
	float d = 9.0;
	for (int i = 0; i < seg_count; i++) d = min(d, seg_dist(p, segs[i]));
	float ragged = 0.5 + 0.08 * (hash(floor(p * 4.0)) - 0.5);
	if (d < ragged) {
		vec3 dc = texture(dirt, p * vec2(0.25, 0.9)).rgb;
		c = d > ragged - 0.06 ? dc * 0.86 : dc;
	}
	ALBEDO = c;
	ROUGHNESS = 1.0;
	SPECULAR = 0.0;
}
