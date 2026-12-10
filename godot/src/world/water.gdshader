shader_type canvas_item;
// Slow ripples and a few glints that come and go, on top of the painted water tiles.
uniform vec4 glint : source_color = vec4(1.0, 1.0, 1.0, 1.0);

float hash(vec2 p) {
	return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
}

void fragment() {
	vec4 c = texture(TEXTURE, UV);
	vec2 px = floor(UV / TEXTURE_PIXEL_SIZE);
	float ripple = sin(px.y * 0.9 + TIME * 1.6 + sin(px.x * 0.12 + TIME * 0.7) * 2.0);
	c.rgb *= 1.0 + step(0.85, ripple) * 0.07;
	float spark = step(0.992, hash(floor(px / vec2(4.0, 1.0)) + floor(TIME * 1.5)));
	c.rgb = mix(c.rgb, glint.rgb, spark * 0.75);
	COLOR = c;
}
