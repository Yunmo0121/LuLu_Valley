shader_type spatial;
// Flat ground shows the painted top-down art; slopes turn to stacked stone, and
// the island's cut edge shows layers of soil, like a diorama.
uniform sampler2D top_tex : source_color, filter_nearest;
uniform sampler2D rock_tex : source_color, filter_nearest, repeat_enable;
uniform sampler2D soil_tex : source_color, filter_nearest, repeat_enable;
uniform sampler2D slope_tex : filter_nearest;
uniform vec2 world_size;
uniform vec4 lip : source_color;

varying vec3 wpos;
varying vec3 wnorm;

void vertex() {
	wpos = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	wnorm = normalize((MODEL_MATRIX * vec4(NORMAL, 0.0)).xyz);
}

void fragment() {
	vec3 col;
	// steepness is baked at the ground art's resolution, so the line between grass and rock
	// follows the land in whole pixels rather than the mesh's triangles
	float slope = texture(slope_tex, wpos.xz / world_size).a;
	if (slope < 0.36 && wnorm.y > 0.45) {
		col = texture(top_tex, wpos.xz / world_size).rgb;
	} else {
		vec2 uv = (abs(wnorm.x) > abs(wnorm.z) ? wpos.zy : wpos.xy) * vec2(0.5, -0.5);
		col = wpos.y < -0.95 ? texture(soil_tex, uv).rgb : texture(rock_tex, uv).rgb;
		// grass hangs over the top of a slope
		if (slope < 0.46 && wpos.y > -0.6) {
			col = lip.rgb;
		}
	}
	ALBEDO = col;
	ROUGHNESS = 1.0;
	SPECULAR = 0.0;
}

#include "res://src/world/hd2d/toon.gdshaderinc"
