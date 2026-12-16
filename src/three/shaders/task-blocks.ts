export const blockVertexShader = /* glsl */ `
  attribute vec3 aOffset;
  uniform mat3 uView;
  uniform vec2 uCenter;
  uniform vec2 uScale;
  uniform float uSplit;
  varying vec3 vColor;

  void main() {
    vec3 p = uView * (instanceMatrix * vec4(position, 1.0)).xyz;
    float progress = smoothstep(aOffset.z, 1.0, uSplit);
    p.xy += aOffset.xy * progress;
    gl_Position = vec4(uCenter + p.xy * uScale, -p.z / 128.0, 1.0);
    vColor = normal.y > 0.5 ? vec3(119., 166., 20.)
           : normal.x > 0.5 ? vec3(57., 86., 0.)
           : vec3(82., 122., 0.);
  }
`;

export const blockFragmentShader = /* glsl */ `
  varying vec3 vColor;

  void main() {
    gl_FragColor = vec4(vColor / 255.0, 1.0);
  }
`;
