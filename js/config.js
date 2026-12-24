window.GAME_CONFIG = {
  // Logical reference aspect ratio for balanced composition
  referenceWidth: 1280,
  referenceHeight: 720,

  // Cap DPR to avoid excessive GPU/CPU cost on very dense displays
  maxDevicePixelRatio: 2,

  // Background grid spacing in CSS pixels
  gridSpacing: 48,

  palette: {
    waterDeep: "#061b29",
    waterMid: "#0c334a",
    waterShallow: "#185673",
    waterCrest: "rgba(182, 236, 248, 0.16)",
    iceEdge: "rgba(210, 245, 255, 0.55)",
    gridLine: "rgba(130, 200, 215, 0.06)",
    gridMajor: "rgba(130, 200, 215, 0.12)",
    glacierDark: "#142938",
    glacierMid: "#24495e",
    glacierLight: "#4c7f96",
    snowCap: "#d6eef5",
    snowShade: "#9bc3d4",
    rockEdge: "#0b1924",
    floeFill: "rgba(206, 238, 248, 0.78)",
    floeShadow: "rgba(4, 18, 28, 0.42)",
    channelGuide: "rgba(82, 209, 198, 0.25)",
    crosshair: "rgba(230, 244, 247, 0.28)",
    textMuted: "rgba(176, 214, 228, 0.8)",
  },
};
