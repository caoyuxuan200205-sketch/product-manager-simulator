/* Pixel-art surface grain & ordered Bayer dither for MeshStandardMaterial.
 * Projects world coordinates onto crisp ~2px face-aligned texels so walls,
 * desks, carpets, fabrics, wood, stone, metal, and plants all share uniform
 * pixel-art texture density without UV stretching or panning shimmer.
 */

const GRAIN_MODES = {
  stone: 1,
  wood: 2,
  fabric: 3,
  foliage: 4,
  metal: 5
};

const FRAG_HELPERS = `
varying vec3 vPxWorld;
varying vec3 vPxNormal;
uniform float uPxStrength;
uniform float uPxMode;

float pxHash2(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float pxBayer4(vec2 c) {
  vec2 m = mod(floor(c), 4.0);
  int x = int(m.x);
  int y = int(m.y);
  int idx = y * 4 + x;
  float v = 0.0;
  if (idx == 0) v = 0.0;
  else if (idx == 1) v = 8.0;
  else if (idx == 2) v = 2.0;
  else if (idx == 3) v = 10.0;
  else if (idx == 4) v = 12.0;
  else if (idx == 5) v = 4.0;
  else if (idx == 6) v = 14.0;
  else if (idx == 7) v = 6.0;
  else if (idx == 8) v = 3.0;
  else if (idx == 9) v = 11.0;
  else if (idx == 10) v = 1.0;
  else if (idx == 11) v = 9.0;
  else if (idx == 12) v = 15.0;
  else if (idx == 13) v = 7.0;
  else if (idx == 14) v = 13.0;
  else v = 5.0;
  return (v + 0.5) / 16.0 - 0.5;
}

vec2 pxFaceCell(vec3 worldPos, vec3 worldNormal, float cellSize) {
  vec3 n = abs(normalize(worldNormal));
  // Align top faces along isometric axes (U = -z, V = +x) so texels sit square with furniture!
  vec2 plane = n.y > 0.58
    ? vec2(worldPos.x, worldPos.z)
    : (n.x > n.z ? vec2(worldPos.z, worldPos.y) : vec2(worldPos.x, worldPos.y));
  return floor(plane / cellSize);
}
`;

export function inferGrainKind(hexColor, opts = {}) {
  if (opts.grainKind) return opts.grainKind;
  if ((opts.metalness ?? 0) >= 0.16) return 'metal';
  const c = String(hexColor || '').toLowerCase();
  // Foliage greens & soil
  if (['#4d7343', '#6a9352', '#88af63', '#5c4b3b', '#6e9b4c'].includes(c)) return 'foliage';
  // Wood tones
  if (['#c89862', '#dcc09a', '#b6814c', '#7c553b', '#bc8f5b', '#94663b', '#785139', '#5a3b28', '#dbc39f', '#856e5b', '#d9a86c', '#694526'].includes(c)) return 'wood';
  // Rugs, sofas, chairs, dividers, fabric
  if ((opts.roughness ?? 0.84) >= 0.88 || ['#7e9f86', '#8eac91', '#64826c', '#738c54', '#c87645', '#cf7d4a', '#e6dccb', '#909874', '#b8a693', '#889982', '#efe7d8', '#dcd1be', '#6d757d', '#3e434a', '#3b4048', '#d6cbb8', '#9e6b43'].includes(c)) return 'fabric';
  return 'stone';
}

export function applyGrain(material, { kind = 'stone', strength = 0.095, cell = 2.6 } = {}) {
  if (!material || material.userData?.pxGrainApplied) return material;
  const mode = GRAIN_MODES[kind] || GRAIN_MODES.stone;
  material.userData.pxGrainApplied = true;

  material.onBeforeCompile = shader => {
    shader.uniforms.uPxStrength = { value: strength };
    shader.uniforms.uPxMode = { value: mode };

    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vPxWorld;\nvarying vec3 vPxNormal;')
      .replace('#include <project_vertex>', `#include <project_vertex>
  vec4 pxWorldPos4 = modelMatrix * vec4(transformed, 1.0);
  #ifdef USE_BATCHING
    pxWorldPos4 = modelMatrix * batchingMatrix * vec4(transformed, 1.0);
  #endif
  vPxWorld = pxWorldPos4.xyz;
  vPxNormal = normalize(mat3(modelMatrix) * objectNormal);`);

    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\n' + FRAG_HELPERS)
      .replace('#include <color_fragment>', `#include <color_fragment>
  {
    vec2 cell = pxFaceCell(vPxWorld, vPxNormal, ${cell.toFixed(2)});
    float h1 = pxHash2(cell) - 0.5;
    float h2 = pxHash2(floor(cell * 0.33) + 19.7) - 0.5;
    float bayer = pxBayer4(cell);
    float pattern = 0.0;
    vec3 tintShift = vec3(0.0);

    if (uPxMode > 1.5 && uPxMode < 2.5) {
      // WOOD: elongated timber fibers + plank tone bands + occasional dark grain specks
      float fiber = pxHash2(vec2(floor(cell.x * 0.18), cell.y)) - 0.5;
      float band = pxHash2(vec2(0.0, floor(cell.y * 0.25))) - 0.5;
      float knot = step(0.93, pxHash2(cell * 0.5 + 7.1)) * -0.55;
      pattern = fiber * 0.65 + band * 0.35 + h1 * 0.35 + knot;
      tintShift = vec3(pattern * 0.04, pattern * 0.015, -pattern * 0.03);
    } else if (uPxMode > 2.5 && uPxMode < 3.5) {
      // FABRIC / CARPET / UPHOLSTERY: crisp 2px tweed cross-weave + wool tuft speckle
      float weave = (mod(cell.x + cell.y, 2.0) - 0.5) * 0.55;
      float tuft = pxHash2(floor(cell * 0.5) + 3.3) - 0.5;
      pattern = weave + tuft * 0.55 + h1 * 0.45;
      tintShift = vec3(h1 * 0.02, h2 * 0.015, -h1 * 0.02);
    } else if (uPxMode > 3.5 && uPxMode < 4.5) {
      // FOLIAGE / SOIL: chunky 2x2 pixel leaf clusters + bright leaf tips & deep gaps
      float cluster = pxHash2(floor(cell * 0.55)) - 0.5;
      float tip = step(0.82, pxHash2(cell + 11.0)) * 0.55 - step(pxHash2(cell + 5.0), 0.16) * 0.6;
      pattern = cluster * 0.85 + tip + bayer * 0.35;
      tintShift = vec3(-pattern * 0.02, pattern * 0.045, -pattern * 0.03);
    } else if (uPxMode > 4.5) {
      // METAL / TECH / LAMINATE: subtle brushed vertical pixel lines + ordered dither
      float brush = pxHash2(vec2(cell.x, floor(cell.y * 0.22))) - 0.5;
      pattern = brush * 0.45 + bayer * 0.45 + h1 * 0.22;
    } else {
      // STONE / PLASTER / CONCRETE: organic stucco mottling + sparse mineral flecks
      float fleck = step(0.90, pxHash2(cell + 23.0)) * 0.55 - step(pxHash2(cell + 41.0), 0.09) * 0.55;
      pattern = h2 * 0.55 + h1 * 0.48 + fleck + bayer * 0.28;
      tintShift = vec3(h1 * 0.018, h1 * 0.008, -h1 * 0.018);
    }

    diffuseColor.rgb *= (1.0 + pattern * uPxStrength * 2.0);
    diffuseColor.rgb += tintShift * (uPxStrength * 6.0);
    // Grazing-angle rim stroke on curved cylinders/rings matching thicker quad outlines
    vec3 viewRay = normalize(vec3(1.0, 0.931789, 1.0));
    float ndv = abs(dot(normalize(vPxNormal), viewRay));
    diffuseColor.rgb *= (1.0 - smoothstep(0.34, 0.08, ndv) * 0.28);
  }`)
      .replace('#include <dithering_fragment>', `#include <dithering_fragment>
  {
    // Subtle world-locked Bayer quantization so light/shadow gradients have authentic pixel dither!
    vec2 dCell = pxFaceCell(vPxWorld, vPxNormal, ${cell.toFixed(2)});
    float d = pxBayer4(dCell);
    float levels = 26.0;
    gl_FragColor.rgb = clamp(floor(gl_FragColor.rgb * levels + 0.5 + d * 0.72) / levels, 0.0, 1.0);
  }`);
  };

  material.customProgramCacheKey = () => `pxsurf-v1-${mode}-${strength.toFixed(3)}-${cell.toFixed(2)}`;
  material.needsUpdate = true;
  return material;
}
