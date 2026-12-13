// PainSights stills for the film, in one page space: every Figma frame is 1722 px wide.
// All of them are real frames of the team's FigBuild 2026 Figma prototype (see stills.sh and
// scripts/film/figma-stills.sh). painsights-scan.webp is a capture of the prototype after a scan
// (954 x 616; painsights-scan-film.webp is that capture with the laptop notch painted out, the same screen layout as painsights-step-04-scan-ready), scaled into the same space.
// Boxes are in page px, measured on the stills by eye and checked with --preview frames.
window.PS = {
  shots: {
    queue: { file: 'images/painsights-step-01-queue.webp', w: 1722, h: 1107 },
    profile: { file: 'images/painsights-step-11-profile-scan-required.webp', w: 1722, h: 1591 },
    ready: { file: 'images/painsights-step-04-scan-ready.webp', w: 1722, h: 1106 },
    scan: { file: 'images/painsights-scan-film.webp', w: 1722, h: 1112 },
    report: { file: 'images/painsights-step-12-report-flagged-patient.webp', w: 1722, h: 3771 },
  },
  box: {
    queue: {
      card: { x: 1112, y: 215, w: 412, h: 361 },
      top: { x: 1112, y: 215, w: 412, h: 300 },
      name: { x: 1196, y: 238, w: 140, h: 22 },
      flag: { x: 1134, y: 419, w: 367, h: 76 },
    },
    profile: {
      who: { x: 50, y: 105, w: 1060, h: 480 },
      status: { x: 543, y: 983, w: 1080, h: 296 },
      scanBtn: { x: 591, y: 1175, w: 834, h: 40 },
    },
    ready: {
      start: { x: 42, y: 388, w: 243, h: 39 },
      left: { x: 20, y: 110, w: 290, h: 590 },
    },
    scan: {
      head: { x: 731, y: 211, w: 108, h: 96 },
      shoulder: { x: 884, y: 473, w: 105, h: 90 },
      chest: { x: 736, y: 617, w: 100, h: 109 },
      list: { x: 1318, y: 112, w: 343, h: 411 },
      item0: { x: 1336, y: 178, w: 307, h: 92 },
      item1: { x: 1336, y: 290, w: 307, h: 94 },
      item2: { x: 1336, y: 404, w: 307, h: 94 },
      report: { x: 1540, y: 27, w: 155, h: 34 },
    },
    report: {
      assessment: { x: 66, y: 1413, w: 1590, h: 377 },
      insights: { x: 66, y: 1832, w: 1590, h: 1364 },
    },
  },
};
