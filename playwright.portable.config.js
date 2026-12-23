import base from "./playwright.config.js";
export default {
  ...base,
  webServer: { ...base.webServer, command: 'node "' + (process.env.NOIR_PORTABLE || "play.mjs") + '"' },
};
