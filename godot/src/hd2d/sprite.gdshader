shader_type spatial;
render_mode cull_disabled;
// A pixel-art picture standing upright in the world, lit and shadowed like the
// rest of it. Plants lean in the breeze by whole pixels.
uniform sampler2D tex : source_color, filter_nearest;
uniform bool flip_h = false;
uniform float sway = 0.0;
uniform float phase = 0.0;
uniform float texel = 0.0625;
// tree crowns go see-through where they hide the couple
uniform float see_radius = 0.0;
uniform vec3 see_at;
uniform vec3 see_dir;

void vertex() {
	float lean = sin(TIME * 1.6 + phase) * sway * max(VERTEX.y, 0.0);
	VERTEX.x += round(lean / texel) * texel;
	NORMAL = vec3(0.0, 0.3, 1.0);
}

void fragment() {
	vec4 c = texture(tex, flip_h ? vec2(1.0 - UV.x, UV.y) : UV);
	// only from the camera's side: the sun's shadow pass keeps the whole crown
	if (see_radius > 0.0 && dot(INV_VIEW_MATRIX[2].xyz, see_dir) > 0.999) {
		vec3 at = (VIEW_MATRIX * vec4(see_at, 1.0)).xyz;
		bool hiding = VERTEX.z > at.z + 0.3 && distance(VERTEX.xy, at.xy) < see_radius;
		if (hiding && (int(FRAGCOORD.x) + int(FRAGCOORD.y)) % 2 == 0) {
			discard;
		}
	}
	ALBEDO = c.rgb;
	ALPHA = c.a;
	ALPHA_SCISSOR_THRESHOLD = 0.5;
	ROUGHNESS = 1.0;
	SPECULAR = 0.0;
}

void light() {
	// pictures take the light evenly, whichever way they face
	DIFFUSE_LIGHT += LIGHT_COLOR * floor(ATTENUATION * 3.0 + 0.5) / 3.0 / PI;
}
