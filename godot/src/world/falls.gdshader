shader_type canvas_item;
// Light bands running down the waterfall.
void fragment() {
	vec4 c = texture(TEXTURE, UV);
	vec2 px = floor(UV / TEXTURE_PIXEL_SIZE);
	float band = step(0.72, fract(px.y / 7.0 - TIME * 1.4 + px.x * 0.11));
	c.rgb += band * 0.16;
	COLOR = c;
}
