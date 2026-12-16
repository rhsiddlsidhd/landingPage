export const particleVertexShader = /* glsl */ `
  attribute vec2 aTarget;
  attribute vec3 aSeed;

  uniform vec2 uCenter;
  uniform vec2 uScale;
  uniform vec2 uPuzzleCenter;
  uniform vec2 uPuzzleScale;
  uniform float uPointSize;
  uniform float uOpacity;
  uniform float uMorph;
  uniform float uScatter;
  uniform float uGather;
  uniform float uDriftPhase;
  uniform int uFieldCount;

  varying vec2 vOpacity;

  void main() {
    float delay = aSeed.z * 0.16;
    float morph = clamp((uMorph - delay) / (1.0 - delay), 0.0, 1.0);
    vec2 icon = uCenter + mix(position.xy, aTarget, morph) * uScale;

    float scatter = uScatter * (2.0 - uScatter);
    float phase = uDriftPhase + aSeed.z * 6.2831853;
    vec2 field = aSeed.xy + vec2(cos(phase), sin(phase)) * uScale * 0.08;
    float fieldOpacity = gl_VertexID < uFieldCount ? 0.5 : 0.0;

    float gather = clamp((uGather - delay) / (1.0 - delay), 0.0, 1.0);
    vec2 puzzle = uPuzzleCenter + aTarget * uPuzzleScale;
    gl_Position = vec4(mix(mix(icon, field, scatter), puzzle, gather), 0.0, 1.0);
    gl_PointSize = uPointSize * mix(1.0, 1.5, scatter * (1.0 - gather));
    vec2 fieldAlpha = vec2(fieldOpacity, fieldOpacity * 0.5);
    vOpacity = mix(mix(vec2(uOpacity), fieldAlpha, scatter), vec2(0.9), gather);
  }
`;

export const particleFragmentShader = /* glsl */ `
  uniform vec3 uDarkColor;
  uniform vec3 uLightColor;
  uniform float uLightBoundary;
  varying vec2 vOpacity;

  void main() {
    float radius = length(gl_PointCoord - vec2(0.5));
    float alpha = 1.0 - smoothstep(0.22, 0.5, radius);
    bool dark = gl_FragCoord.y > uLightBoundary;
    float opacity = (dark ? vOpacity.x : vOpacity.y) * alpha;
    if (opacity == 0.0) discard;
    vec3 color = dark ? uDarkColor : uLightColor;
    gl_FragColor = vec4(color, opacity);
    #include <colorspace_fragment>
  }
`;
