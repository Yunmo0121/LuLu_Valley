// Light in a few flat steps, so 3D shapes read like painted pixel art instead of smooth plastic.
// Attenuation (shadow, and a lamp's falloff) is stepped too, which gives lamps soft rings.
float stepped(float a) {
	return floor(a * 3.0 + 0.5) / 3.0;
}

void light() {
	float ndl = dot(NORMAL, LIGHT);
	float steps = ndl > 0.55 ? 1.0 : (ndl > 0.18 ? 0.78 : 0.55);
	DIFFUSE_LIGHT += LIGHT_COLOR * steps * stepped(ATTENUATION) / PI;
}
