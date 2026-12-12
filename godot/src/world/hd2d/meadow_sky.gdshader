shader_type sky;
// A soft sky with slow, flat-bottomed clouds in a few even tones, like the painted ones.
uniform vec3 top : source_color = vec3(0.42, 0.6, 0.8);
uniform vec3 horizon : source_color = vec3(0.82, 0.87, 0.88);
uniform vec3 cloud : source_color = vec3(0.97, 0.97, 0.95);
uniform vec3 cloud_shade : source_color = vec3(0.82, 0.85, 0.9);
uniform float t = 0.0;
// how much sky is left clear: lower is cloudier
uniform float cover = 0.56;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
	vec2 i = floor(p), f = fract(p);
	f = f * f * (3.0 - 2.0 * f);
	return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) { return noise(p) * 0.55 + noise(p * 2.1) * 0.3 + noise(p * 4.3) * 0.15; }

void sky() {
	float up = clamp(EYEDIR.y, 0.0, 1.0);
	vec3 c = mix(horizon, top, pow(up, 0.6));
	if (EYEDIR.y > 0.02) {
		vec2 p = EYEDIR.xz / (EYEDIR.y + 0.08) * 1.5 + vec2(t * 0.012, 0.0);
		float n = fbm(p);
		float body = step(cover, n);
		// bright tops, a thin softer rim where the cloud thins out
		vec3 cc = mix(cloud_shade, cloud, step(cover + 0.04, n));
		float fade = smoothstep(0.0, 0.06, EYEDIR.y);
		c = mix(c, cc, body * fade * 0.92);
	}
	COLOR = c;
}
