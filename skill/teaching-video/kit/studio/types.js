// What kind of film it is: pace, what is on screen, and the limits `run.mjs check` holds it to.
// A type says nothing about looks (styles.js) and nothing about content (the folder of the film).
export const types = {
  tutorial: {
    charsPerSecond: 14,   // reading pace of a caption while there is no voice
    minLine: 1.9,         // seconds a line stays at least
    minRing: 1.2,         // seconds a highlighted place stays at least
    minRingHeight: 26,    // height of a highlighted place on a 1080 screen, below it nothing is readable on a phone
    settle: 0.25,         // the camera has come to rest this long before something is clicked
  },
};
