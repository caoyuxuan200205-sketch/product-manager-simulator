/* Pose calibration is separate from the atlas so the original 2D office stays unchanged.
 * Hip / foot points are measured in cropped-frame pixels. The seated lower body
 * is fitted between the cushion contact and a floor contact, instead of using
 * one bounding-box scale for four differently cropped drawings.
 */
(function (root) {
  'use strict';
  const SEAT_Z = .48, SEAT_TOP = .55, DESK_TOP = .825, STANDING_HEIGHT = 1.62;
  const FACING = [3, 2, 0, 1];
  const CALIBRATION = {
    player: {
      16: { hip: [33, 136], foot: [66, 204], torso: .78 },
      17: { hip: [36, 136], foot: [68, 204], torso: .78 },
      18: { hip: [65, 147], foot: [18, 174], torso: .78 },
      19: { hip: [45, 145], foot: [88, 174], torso: .78 }
    },
    lin: {
      16: { hip: [48, 155], foot: [112, 237], torso: .76 },
      17: { hip: [47, 155], foot: [110, 237], torso: .76 },
      18: { hip: [91, 152], foot: [22, 208], torso: .76 },
      19: { hip: [42, 152], foot: [95, 205], torso: .76 }
    }
  };
  const ease = value => { const t = Math.max(0, Math.min(1, value)); return t * t * (3 - 2 * t); };
  function seatedFrame(rotation, seconds) {
    const facing = FACING[rotation];
    return { index: facing === 2 ? 18 : facing === 3 ? 19 : 16 + Math.floor(seconds * 2) % 2, mirror: facing === 0 ? -1 : 1, facing };
  }
  function calibration(person, index) { return CALIBRATION[person][index]; }
  // The normal component makes the upper body upright in world space. A flat,
  // camera-facing billboard otherwise gives a head the same depth as its feet.
  function seatedVertex(pixelX, pixelY, spec, mirror, floorDelta, elevationTangent) {
    const scale = spec.torso / spec.hip[1];
    let x = (pixelX - spec.hip[0]) * scale * mirror;
    let y = (spec.hip[1] - pixelY) * scale;
    let z = y * elevationTangent;
    if (pixelY > spec.hip[1]) {
      const weight = (pixelY - spec.hip[1]) / (spec.foot[1] - spec.hip[1]);
      const oldX = (spec.foot[0] - spec.hip[0]) * scale * mirror;
      const oldY = (spec.hip[1] - spec.foot[1]) * scale;
      x += (floorDelta.x - oldX) * weight;
      y += (floorDelta.y - oldY) * weight;
      z += (floorDelta.z - oldY * elevationTangent) * weight;
    }
    return { x, y, z };
  }
  const api = { SEAT_Z, SEAT_TOP, DESK_TOP, STANDING_HEIGHT, FACING, ease, seatedFrame, calibration, seatedVertex };
  root.Office3DPose = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window === 'undefined' ? globalThis : window);
