// Supplemental SwiftShader review profile, not a real-device FPS measure.
// Retain the original assertions while allowing for software preparation.
import base from "./playwright.config.js";
export default {
  ...base,
  timeout: 300000,
  expect: { timeout: 90000 },
  use: { ...base.use, viewport: { width: 480, height: 320 } },
};
