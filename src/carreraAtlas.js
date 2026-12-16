// Written by tools/coherencia.mjs. Per hero, run frames 1-4: how many pixels
// to move the head so the shoulders lean the same on every step. The rows
// above the waist are sheared by it, none at the waist (eraArt.js).
export const WAIST=31,HEAD_ROW=12;
export const runLean={
  1:[0,0,-1,0],
  4:[0,2,0,-1],
  5:[0,2,-1,0],
  6:[0,2,-1,0],
  7:[0,0,-3,0],
  10:[-1,0,0,1],
  11:[-4,0,0,1],
  12:[-2,0,0,0],
  13:[0,2,0,0],
  14:[0,0,-2,0],
};
