shader_type canvas_item;
// The valley's colour signature, shared with the lakeside: shadows lean lavender
// and highlights lean peach. The same grade as valley/src/look/grade.ts.
uniform sampler2D screen : hint_screen_texture, filter_nearest;
uniform float amount = 1.0;

void fragment() {
	vec3 g = texture(screen, SCREEN_UV).rgb;
	float l = dot(g, vec3(0.299, 0.587, 0.114));
	float dark = 1.0 - smoothstep(0.25, 0.72, l);
	float light = smoothstep(0.6, 0.95, l);
	vec3 lavender = vec3(l) * vec3(0.86, 0.76, 1.12);
	g = mix(g, mix(g, lavender, 0.7), dark * 0.6 * amount);
	g = mix(g, g * vec3(1.05, 0.99, 0.92), light * 0.7 * amount);
	COLOR = vec4(g, 1.0);
}
