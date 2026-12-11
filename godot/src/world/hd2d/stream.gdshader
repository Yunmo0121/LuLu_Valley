shader_type spatial;
render_mode cull_disabled, depth_draw_always;
// The stream: deeper is darker, ripples run downstream along the flow map, and
// foam gathers where it is shallow. Snapped to the 16-pixel grid.
uniform sampler2D depth_tex : filter_linear;
uniform sampler2D flow_x : filter_linear;
uniform sampler2D flow_z : filter_linear;
uniform vec2 world_size;
uniform vec4 shallow : source_color;
uniform vec4 mid : source_color;
uniform vec4 deep : source_color;
uniform vec4 foam : source_color;

varying vec3 wpos;

void vertex() {
	wpos = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
}

float hash(vec2 p) {
	return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

void fragment() {
	vec2 p = floor(wpos.xz * 16.0) / 16.0;
	vec2 uv = p / world_size;
	float d = texture(depth_tex, uv).a;
	if (d < 0.04) {
		discard;
	}
	vec2 dir = normalize(vec2(texture(flow_x, uv).a, texture(flow_z, uv).a) * 2.0 - 1.0 + 1e-4);
	float along = dot(p, dir);
	float across = dot(p, vec2(-dir.y, dir.x));
	float lane = floor(across * 5.0);
	float ripple = step(0.86, fract(along * 0.7 - TIME * 0.55 + hash(vec2(lane)) * 3.0));
	vec3 col = d > 0.7 ? deep.rgb : (d > 0.35 ? mid.rgb : shallow.rgb);
	col = mix(col, foam.rgb, ripple * 0.45);
	float edge = step(d, 0.16) * step(0.72, hash(p * 16.0 + floor(TIME * 1.5)));
	col = mix(col, foam.rgb, edge * 0.7);
	ALBEDO = col;
	ALPHA = mix(0.55, 0.92, smoothstep(0.1, 0.6, d));
	ROUGHNESS = 0.6;
	SPECULAR = 0.2;
}

void light() {
	// pictures take the light evenly, whichever way they face
	DIFFUSE_LIGHT += LIGHT_COLOR * floor(ATTENUATION * 3.0 + 0.5) / 3.0 / PI;
}
