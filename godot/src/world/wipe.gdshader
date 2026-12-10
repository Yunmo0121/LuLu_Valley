shader_type canvas_item;
// radius is in screen heights from the centre: 0 is fully closed, 1.5 fully open.
uniform float radius = 1.5;
const vec4 INK = vec4(0.18, 0.11, 0.08, 1.0);

void fragment() {
	vec2 size = 1.0 / SCREEN_PIXEL_SIZE;
	vec2 p = (SCREEN_UV - 0.5) * size / size.y;
	// Stepped to 8-pixel blocks so the edge stays pixelly.
	vec2 block = floor(p * size.y / 8.0) * 8.0 / size.y;
	COLOR = length(block) < radius ? vec4(0.0) : INK;
}
