shader_type canvas_item;
// radius in screen heights: 0 closed, 1.5 open
uniform float radius = 1.5;
const vec4 INK = vec4(0.18, 0.11, 0.08, 1.0);

void fragment() {
	vec2 size = 1.0 / SCREEN_PIXEL_SIZE;
	vec2 p = (SCREEN_UV - 0.5) * size / size.y;
	vec2 block = floor(p * size.y / 8.0) * 8.0 / size.y;
	COLOR = length(block) < radius ? vec4(0.0) : INK;
}
