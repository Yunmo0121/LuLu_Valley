shader_type spatial;
// Wood, canvas, bark and stone on 3D shapes, textured from world position at
// 16 pixels a unit so they match the ground's pixel size.
uniform sampler2D tex : source_color, filter_nearest, repeat_enable;
uniform float tile = 2.0;

varying vec3 wpos;
varying vec3 wnorm;

void vertex() {
	wpos = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	wnorm = abs(normalize((MODEL_MATRIX * vec4(NORMAL, 0.0)).xyz));
}

void fragment() {
	vec2 uv = wnorm.y > max(wnorm.x, wnorm.z) ? wpos.xz : (wnorm.x > wnorm.z ? wpos.zy : wpos.xy);
	ALBEDO = texture(tex, uv / tile * vec2(1.0, -1.0)).rgb;
	ROUGHNESS = 1.0;
	SPECULAR = 0.0;
}

#include "res://src/world/hd2d/toon.gdshaderinc"
