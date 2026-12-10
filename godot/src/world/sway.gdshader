shader_type canvas_item;
// Treetops lean a pixel in the breeze; the trunk stays put. Whole pixels only, so the art stays crisp.
uniform float phase = 0.0;

void vertex() {
	float lean = sin(TIME * 1.1 + phase) * 1.2 * (1.0 - UV.y);
	VERTEX.x += floor(lean + 0.5);
}
