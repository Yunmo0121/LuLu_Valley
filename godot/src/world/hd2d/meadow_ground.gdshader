shader_type spatial;
// Kristie's grass tiles over the hills, one tile per unit, picked at random per cell.
// Earthy in the stream bed, a little paler up the hills, a little less saturated.
uniform sampler2D grass : filter_nearest, repeat_enable;
uniform float tiles = 7.0;

float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

void fragment() {
	vec2 cell = floor(UV);
	float pick = floor(hash(cell) * tiles);
	vec2 inside = fract(UV);
	vec3 c = texture(grass, vec2((pick + inside.x) / tiles, inside.y)).rgb;
	c = mix(c, vec3(dot(c, vec3(0.3, 0.55, 0.15))), 0.18);
	c = mix(c, c * vec3(1.05, 1.04, 0.96) + 0.03, COLOR.g);
	c = mix(c, vec3(0.56, 0.5, 0.42), smoothstep(0.35, 0.9, COLOR.r));
	ALBEDO = c;
	ROUGHNESS = 1.0;
	SPECULAR = 0.0;
}
