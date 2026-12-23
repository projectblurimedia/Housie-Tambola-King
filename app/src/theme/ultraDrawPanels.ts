/* eslint-disable */
// Draw & Guess ultra panels: the approved Draw & Guess picture of each pack with its sample word, timer arc,
// round text and tray contents taken out (scratchpad match/panel.cjs). Units = the approved design's units;
// the app scales them, stretches only the paper rows so the canvas stays square, and draws the live round,
// word, timer arc, canvas and tools at these spots.
export type Box = { x: number; y: number; w: number; h: number };
export type DrawPanel = {
  img: number; W: number; H: number;
  timer: { cx: number; cy: number; r: number; sw: number };
  pill: Box; paper: Box; tray: Box; trayOuter: Box;
  text: { serif: boolean; round: string; roundStroke?: string; roundFs: number; label?: string; timer: string; timerFs: number; word: string; wordStroke?: string; wordFs: number; numDx?: number };
};
export const DRAW_PANELS: DrawPanel[] = [
  { img: require('../../assets/ultra/u0_dpanel.jpg'), W: 600, H: 576, timer: {cx: 542,cy: 52,r: 19,sw: 3.6}, pill: {x: 176,y: 33,w: 248,h: 38}, paper: {x: 40,y: 114,w: 520,h: 320}, tray: {x: 43,y: 483,w: 514,h: 46}, trayOuter: {x: 34,y: 474,w: 532,h: 64}, text: {serif: true,round: "#F5D27A",roundStroke: "#2A0610",roundFs: 14,label: "#E9C46A",timer: "#F5D27A",timerFs: 17,word: "#F5D27A",wordStroke: "#2A0610",wordFs: 25,numDx: 0.3} },
  { img: require('../../assets/ultra/u1_dpanel.jpg'), W: 600, H: 540, timer: {cx: 542,cy: 58,r: 18,sw: 2.6}, pill: {x: 128,y: 30.2,w: 344,h: 55.6}, paper: {x: 34,y: 116,w: 532,h: 290}, tray: {x: 33,y: 435,w: 534,h: 74}, trayOuter: {x: 26,y: 428,w: 548,h: 88}, text: {serif: true,round: "#FFE3EA",roundFs: 15,timer: "#FFFFFF",timerFs: 16,word: "#F9C9D4",wordStroke: "#2A0418",wordFs: 27} },
  { img: require('../../assets/ultra/u2_dpanel.jpg'), W: 560, H: 660, timer: {cx: 496.5,cy: 62,r: 21,sw: 4}, pill: {x: 134,y: 46,w: 292,h: 32}, paper: {x: 40,y: 108,w: 480,h: 400}, tray: {x: 30,y: 542,w: 500,h: 72}, trayOuter: {x: 30,y: 542,w: 500,h: 72}, text: {serif: true,round: "#3A2304",roundFs: 17,timer: "#F2CF63",timerFs: 18,word: "#F2CF63",wordFs: 22} },
  { img: require('../../assets/ultra/u3_dpanel.jpg'), W: 560, H: 660, timer: {cx: 496.5,cy: 62,r: 21,sw: 4}, pill: {x: 128,y: 38,w: 304,h: 48}, paper: {x: 40,y: 120,w: 480,h: 392}, tray: {x: 30,y: 542,w: 500,h: 72}, trayOuter: {x: 30,y: 542,w: 500,h: 72}, text: {serif: true,round: "#E6EEF8",roundFs: 17,timer: "#FFFFFF",timerFs: 18,word: "#0B2545",wordFs: 22} },
  { img: require('../../assets/ultra/u4_dpanel.jpg'), W: 560, H: 660, timer: {cx: 496.5,cy: 62,r: 21,sw: 4}, pill: {x: 131,y: 41,w: 298,h: 42}, paper: {x: 40,y: 108,w: 480,h: 404}, tray: {x: 30,y: 542,w: 500,h: 72}, trayOuter: {x: 30,y: 542,w: 500,h: 72}, text: {serif: true,round: "#FFFFFF",roundFs: 17,timer: "#FFFFFF",timerFs: 18,word: "#F5D0FE",wordFs: 22} },
  { img: require('../../assets/ultra/u5_dpanel.jpg'), W: 560, H: 660, timer: {cx: 496,cy: 62,r: 21,sw: 3}, pill: {x: 120.5,y: 40.5,w: 319,h: 43}, paper: {x: 39,y: 109,w: 482,h: 414}, tray: {x: 38.5,y: 550.5,w: 483,h: 79}, trayOuter: {x: 36,y: 548,w: 488,h: 84}, text: {serif: true,round: "#FFFFFF",roundFs: 16,timer: "#FFFFFF",timerFs: 16,word: "#E8D6A8",wordFs: 22} },
  { img: require('../../assets/ultra/u6_dpanel.jpg'), W: 560, H: 660, timer: {cx: 494.6,cy: 66,r: 16,sw: 4}, pill: {x: 126,y: 48,w: 308,h: 36}, paper: {x: 40,y: 114,w: 480,h: 396}, tray: {x: 34,y: 550,w: 492,h: 60}, trayOuter: {x: 30,y: 546,w: 500,h: 68}, text: {serif: false,round: "#E5E7EB",roundFs: 16,timer: "#E5E7EB",timerFs: 14,word: "#F59E0B",wordFs: 21} },
  { img: require('../../assets/ultra/u7_dpanel.jpg'), W: 560, H: 660, timer: {cx: 494.6,cy: 66,r: 17,sw: 4}, pill: {x: 125,y: 47,w: 310,h: 38}, paper: {x: 40,y: 114,w: 480,h: 396}, tray: {x: 33,y: 549,w: 494,h: 62}, trayOuter: {x: 30,y: 546,w: 500,h: 68}, text: {serif: true,round: "#F6D77B",roundFs: 17,timer: "#F6D77B",timerFs: 15,word: "#F2C553",wordFs: 22} },
];
