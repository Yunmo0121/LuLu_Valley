shader_type spatial;
render_mode cull_disabled;
// The pond painting's own water, sliding downstream; darker along the banks like the pond.
uniform sampler2D water : filter_nearest, repeat_enable;
uniform float t = 0.0;

void fragment() {
	vec2 uv = vec2(UV.x * 0.9, UV.y * 0.9 - t * 0.35);
	vec3 c = texture(water, uv).rgb;
	float edge = min(UV.x, 1.0 - UV.x);
	c *= mix(0.78, 1.0, smoothstep(0.0, 0.18, edge));
	c = mix(c, vec3(0.62, 0.8, 0.78), step(edge, 0.03) * 0.6);
	ALBEDO = c;
	ROUGHNESS = 0.35;
	SPECULAR = 0.3;
}
