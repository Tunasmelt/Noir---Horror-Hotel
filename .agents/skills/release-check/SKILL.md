---
name: release-check
description: Verify a NOIR release from a clean project extraction.
---
Run npm ci, npm test, npm run build, then npm run test:browser with Chromium installed. Run npm start and npm run test:rooms on the same unused PORT. Test the optional tooling separately with npm ci --prefix mcps/hotel and npm test --prefix mcps/hotel. Capture results in reports. Confirm the archive includes hidden project instructions, licences, source, generated models and dist. Extract to a clean directory, install and repeat the build and tests. Report failures, scope and hardware gaps. Publish only the requested deliverables.
