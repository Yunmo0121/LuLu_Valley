shader_type canvas_item;
// A flipped copy of a sprite, shown only where the water is and broken up by ripples.
uniform sampler2D mask : filter_nearest;
uniform vec2 map_size;
uniform vec4 tint : source_color = vec4(0.62, 0.74, 0.92, 0.5);

varying vec2 world;

void vertex() {
	world = (MODEL_MATRIX * vec4(VERTEX, 0.0, 1.0)).xy;
}

void fragment() {
	float wave = floor(sin(world.y * 0.7 + TIME * 2.5) * 1.5 + 0.5);
	vec4 c = texture(TEXTURE, UV + vec2(wave * TEXTURE_PIXEL_SIZE.x, 0.0));
	float water = texture(mask, world / map_size).a;
	// Every other row fades, like light broken on the surface.
	float rows = mod(floor(world.y), 2.0) * 0.35 + 0.65;
	COLOR = vec4(mix(c.rgb, tint.rgb, 0.5), c.a * water * tint.a * rows);
}
