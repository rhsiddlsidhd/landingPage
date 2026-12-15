export const particleVertexShader = /* glsl */ `
  attribute vec2 aTarget;
  attribute vec3 aSeed;

  uniform vec2 uCenter;
  uniform vec2 uScale;
  uniform float uPointSize;
  uniform float uOpacity;
  uniform float uMorph;
  uniform float uScatter;
  uniform float uDriftPhase;
  uniform int uFieldCount;

  varying float vOpacity;

  void main() {
    float delay = aSeed.z * 0.16;
    float morph = clamp((uMorph - delay) / (1.0 - delay), 0.0, 1.0);
    vec2 icon = uCenter + mix(position.xy, aTarget, morph) * uScale;

    float scatter = uScatter * (2.0 - uScatter);
    float phase = uDriftPhase + aSeed.z * 6.2831853;
    vec2 field = aSeed.xy + vec2(cos(phase), sin(phase)) * uScale * 0.08;
    float fieldOpacity = gl_VertexID < uFieldCount ? 0.28 : 0.0;

    gl_Position = vec4(mix(icon, field, scatter), 0.0, 1.0);
    gl_PointSize = uPointSize * mix(1.0, 0.75, scatter);
    vOpacity = uOpacity * mix(1.0, fieldOpacity, scatter);
  }
`;

export const particleFragmentShader = /* glsl */ `
  uniform vec3 uColor;
  varying float vOpacity;

  void main() {
    float radius = length(gl_PointCoord - vec2(0.5));
    float alpha = 1.0 - smoothstep(0.22, 0.5, radius);
    float opacity = vOpacity * alpha;
    if (opacity == 0.0) discard;
    gl_FragColor = vec4(uColor, opacity);
    #include <colorspace_fragment>
  }
`;
