# Private rooms

Use whitelisted inputs. Reject invalid vectors, malformed values and client-supplied positions or scores. Preserve sequence acknowledgements, disconnect pause, seat restoration and cleanup. Never log reconnect credentials. Run rooms.test.js, the six-client smoke test and the browser reconnect scenario. Treat public matchmaking and persistent hosting as separate design work.

For profiling and matchmaking changes run tests/profile.test.js, tests/budget.test.js, tests/rotation.test.js, tests/ready.test.js and the production performance.spec.js journey. Run npm run test:stress with port 3498 free. Set STRESS_PORT to select a different loopback port. Set SOAK=1 for the extended run. Keep exported metrics anonymous and distinguish rendering tests from transport tests.
