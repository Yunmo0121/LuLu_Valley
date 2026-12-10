shader_type canvas_item;
render_mode blend_mul;
// Breaks the flat tiles up: broad patches of lighter and darker grass, and
// cloud shadows drifting across, both in whole pixels so the art stays crisp.
uniform float clouds = 1.0;

varying vec2 world;

float hash(vec2 p) {
	return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float noise(vec2 p) {
	vec2 i = floor(p);
	vec2 f = fract(p);
	f = f * f * (3.0 - 2.0 * f);
	return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}

void vertex() {
	world = (MODEL_MATRIX * vec4(VERTEX, 0.0, 1.0)).xy;
}

void fragment() {
	vec2 p = floor(world);
	float patch = noise(p / 46.0) * 0.6 + noise(p / 15.0 + 7.0) * 0.4;
	patch = floor(patch * 5.0) / 5.0;
	vec3 tint = mix(vec3(0.9, 0.95, 0.88), vec3(1.05, 1.03, 0.94), patch);
	float cloud = smoothstep(0.52, 0.72, noise((p + vec2(TIME * 5.0, TIME * 1.8)) / 80.0));
	cloud = floor(cloud * 3.0) / 3.0;
	tint *= 1.0 - cloud * 0.16 * clouds;
	COLOR = vec4(tint, 1.0);
}
