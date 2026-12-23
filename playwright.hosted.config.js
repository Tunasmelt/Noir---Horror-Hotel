import base from "./playwright.config.js";
const port=3221, origin="https://127.0.0.1:"+port;
export default {
  ...base, testMatch:"hosted.spec.js", testIgnore:[],
  use:{...base.use,baseURL:origin,ignoreHTTPSErrors:true},
  webServer:{command:"node tests/hosted-server.js",env:{PORT:String(port)},
    url:origin+"/health",ignoreHTTPSErrors:true},
};
