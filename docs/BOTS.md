# Play with bots

In the main lobby choose **Play with bots**, pick Investigator (Detective) or Silencer, select one to five AI players, and choose Easy, Normal or Hard. Start the match. This is a local single-human full match, not a private multiplayer room with AI fill-in. The game runs in the browser using the same 25 Hz simulation step, normal collision, stamina, flashlight battery, gestures and objective rules as the room server.

- Investigators recover three records, use the right lift and the radio, then escape. AI investigators distribute record targets, use normal doors and lifts, try to conserve/replenish light, and assist captured allies when feasible. They can also help a human investigator.
- The AI Silencer patrols the hotel, reacts to visible or nearby sprinting opponents, remembers a short-lived last known position, and uses normal capture/search actions. It patrols the approach to extraction after transmission.
- Difficulty changes reaction speed, perception range, memory, sprint behavior and investigator planning pauses. It does not grant bots extra health, special collision, instant pickups, teleporting or extra movement speed.
- The real match clock is 15 minutes of active simulation. The game waits for the local and remote character rigs before the first frame. Use the same keyboard, mouse, controller and touch controls as multiplayer. Practice-only location jumps, instant power toggles and healing are unavailable in bot matches.
- After a win or loss, the local match debrief offers **Play again** or **Return to lobby**. Round JSON is marked `mode: "bots"` to distinguish scripted AI results from human multiplayer playtests; the human group log deliberately rejects bot reports. Local performance recording is supported.
- There is no WebSocket or server-side bot room; the host provides the game assets and the simulation stays on the device. Leaving discards the local match. Browser scheduling controls the local clock (background tabs may pause it).

The graph is a deterministic geometric route planner, not a learned model. Bots use the legal action prompts, not direct objective awards. They are functional scripted opponents and teammates; strategic polish, evasive coordination, balance among difficulty settings and device performance need human playtesting. They do not replace online multiplayer or human adversaries.
