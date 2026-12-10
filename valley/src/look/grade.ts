import Phaser from 'phaser';

// The valley's colour signature, shared with the lake picture: shadows lean
// lavender and highlights lean peach, so the greens stop reading as stock tiles.
const FRAG = `
precision mediump float;
uniform sampler2D uMainSampler;
uniform float uAmount;
varying vec2 outTexCoord;
void main() {
  vec4 c = texture2D(uMainSampler, outTexCoord);
  float l = dot(c.rgb, vec3(0.299, 0.587, 0.114));
  vec3 g = c.rgb;
  float dark = 1.0 - smoothstep(0.25, 0.72, l);
  float light = smoothstep(0.6, 0.95, l);
  vec3 lavender = vec3(l) * vec3(0.86, 0.76, 1.12);
  g = mix(g, mix(g, lavender, 0.7), dark * 0.6 * uAmount);
  g = mix(g, g * vec3(1.05, 0.99, 0.92), light * 0.7 * uAmount);
  gl_FragColor = vec4(g, c.a);
}`;

export class Grade extends Phaser.Renderer.WebGL.Pipelines.PostFXPipeline {
  amount = 1;

  constructor(game: Phaser.Game) {
    super({ game, name: 'Grade', fragShader: FRAG });
  }

  onPreRender() {
    this.set1f('uAmount', this.amount);
  }
}
