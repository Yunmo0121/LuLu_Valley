shader_type spatial;
render_mode unshaded, cull_disabled;
// A little waterfall: bands of light running down, foam at the foot.
uniform vec4 water : source_color;
uniform vec4 foam : source_color;
uniform float height = 2.0;

void fragment() {
	vec2 p = floor(vec2(UV.x * 24.0, UV.y * height * 16.0));
	float band = step(0.7, fract((p.y + mod(p.x * 7.0, 5.0)) / 6.0 - TIME * 2.2));
	vec3 col = mix(water.rgb, foam.rgb, band * 0.8);
	col = mix(col, foam.rgb, step(0.9, UV.y));
	ALBEDO = col;
	ALPHA = 0.9;
}
