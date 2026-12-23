// Exercise both seats with the same Lite preference on software renderers.
import base from "./playwright.software.config.js";
export default {
  ...base,
  use: {...base.use, storageState:{cookies:[],origins:[{
    origin:base.use.baseURL,
    localStorage:[{name:'noir.settings.1',value:JSON.stringify({quality:'lite'})}]
  }]}}
};
