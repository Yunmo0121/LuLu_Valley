shader_type canvas_item;
render_mode blend_add;
// Slanting shafts of sunlight from the top left, drifting slowly.
uniform float amount = 1.0;

void fragment() {
	vec2 uv = SCREEN_UV;
	float shaft = sin((uv.x - uv.y * 0.55) * 13.0 + TIME * 0.12) * 0.5 + 0.5;
	shaft = pow(shaft, 3.5) * (sin((uv.x - uv.y * 0.55) * 5.0 - TIME * 0.07) * 0.3 + 0.7);
	float fall = smoothstep(1.1, 0.0, uv.x * 0.55 + uv.y * 0.9);
	float a = floor(shaft * fall * 4.0) / 4.0;
	COLOR = vec4(vec3(1.0, 0.9, 0.7) * a * 0.1 * amount, 1.0);
}
