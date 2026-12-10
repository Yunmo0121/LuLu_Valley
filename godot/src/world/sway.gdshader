shader_type canvas_item;
// whole pixels only
uniform float phase = 0.0;

void vertex() {
	float lean = sin(TIME * 1.1 + phase) * 1.2 * (1.0 - UV.y);
	VERTEX.x += floor(lean + 0.5);
}
