shader_type spatial;
render_mode cull_disabled;
// The pond painting's own water, sliding downstream (or drifting, on the pond); darker
// along the banks like the pond. On top: the sky catching the surface at a low angle,
// and little pixel glints and rings that come and go. Rain adds more rings.
uniform sampler2D water : filter_nearest, repeat_enable;
uniform float t = 0.0;
uniform float flow = 0.35;
uniform bool round = false;
uniform vec2 scale = vec2(0.9, 0.9);
uniform vec3 sky : source_color = vec3(0.8, 0.88, 0.92);
uniform float rain = 0.0;

float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

void fragment() {
	vec2 uv = round ? UV * scale + vec2(t * flow, t * flow * 0.4) : vec2(UV.x * scale.x, UV.y * scale.y - t * flow);
	vec3 c = texture(water, uv).rgb;
	float edge = round ? 0.5 - length(UV - 0.5) : min(UV.x, 1.0 - UV.x);
	c *= mix(0.78, 1.0, smoothstep(0.0, round ? 0.06 : 0.18, edge));
	c = mix(c, vec3(0.62, 0.8, 0.78), step(edge, round ? 0.012 : 0.03) * 0.6);
	// the sky in the water, stronger the flatter we look across it
	float fres = pow(1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0), 3.0);
	c = mix(c, sky, fres * 0.35);
	// glints: a few cells light up for a moment, in whole texture pixels
	vec2 cell = floor(uv * 24.0);
	float blink = fract(hash(cell) * 7.0 + t * 0.35);
	c = mix(c, vec3(0.93, 0.98, 1.0), step(0.985, hash(cell + 3.1)) * step(blink, 0.18) * 0.8);
	// rings spreading from a few spots, more of them in the rain
	vec2 grid = uv * 3.0;
	vec2 id = floor(grid);
	float age = fract(t * (0.25 + rain * 0.9) + hash(id) * 9.0);
	float d = length(fract(grid) - vec2(hash(id + 1.7), hash(id + 2.3)) * 0.6 - 0.2);
	float ring = step(abs(d - age * 0.45), 0.018) * (1.0 - age);
	float show = step(hash(id + floor(t * (0.25 + rain * 0.9) + hash(id) * 9.0)), 0.25 + rain * 0.6);
	c = mix(c, vec3(0.85, 0.94, 0.97), ring * show * 0.55);
	ALBEDO = c;
	ROUGHNESS = 0.35;
	SPECULAR = 0.3;
}
