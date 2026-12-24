window.GAME_CONFIG = {
  // Logical reference aspect ratio for balanced composition
  referenceWidth: 1280,
  referenceHeight: 720,

  // Cap DPR to avoid excessive GPU/CPU cost on very dense displays
  maxDevicePixelRatio: 2,

  // Background grid spacing in CSS pixels
  gridSpacing: 48,

  palette: {
    waterDeep: "#071822",
    waterMid: "#0d2b3b",
    waterShallow: "#154254",
    gridLine: "rgba(130, 200, 215, 0.07)",
    gridMajor: "rgba(130, 200, 215, 0.14)",
    landFill: "#1a2f35",
    landStroke: "#4ea8a1",
    contourLine: "rgba(82, 209, 198, 0.22)",
    crosshair: "rgba(230, 244, 247, 0.22)",
    textMuted: "rgba(146, 182, 194, 0.72)",
  },
};
