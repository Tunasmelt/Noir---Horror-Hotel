# Play with bots

In the main lobby choose **Play with bots**, pick Investigator (Detective) or Silencer, select one to five AI players, and choose Easy, Normal or Hard. Start the match. This is a local single-human full match; private rooms also support the separate server-authoritative bot-fill setting described below. The game runs in the browser using the same 25 Hz simulation step, normal collision, stamina, flashlight battery, gestures and objective rules as the room server.

- Investigators recover three records, use the right lift and the radio, then escape. AI investigators distribute record targets, use normal doors and lifts, try to conserve/replenish light, and assist captured allies when feasible. They can also help a human investigator.
- The AI Silencer patrols the hotel, reacts to visible or nearby sprinting opponents, remembers a short-lived last known position, and uses normal capture/search actions. It patrols the approach to extraction after transmission.
- Difficulty changes reaction speed, perception range, memory, sprint behavior and investigator planning pauses. It does not grant bots extra health, special collision, instant pickups, teleporting or extra movement speed.
- The real match clock is 15 minutes of active simulation. The game waits for the local and remote character rigs before the first frame. Use the same keyboard, mouse, controller and touch controls as multiplayer. Practice-only location jumps, instant power toggles and healing are unavailable in bot matches.
- After a win or loss, the local match debrief offers **Play again** or **Return to lobby**. Round JSON is marked `mode: "bots"` to distinguish scripted AI results from human multiplayer playtests; the human group log deliberately rejects bot reports. Local performance recording is supported.
- In this local mode there is no WebSocket or server-side room; the host provides the game assets and the simulation stays on the device. Leaving discards the local match. Browser scheduling controls the local clock (background tabs may pause it).

The graph is a deterministic geometric route planner, not a learned model. Bots use the legal action prompts, not direct objective awards. They are functional scripted opponents and teammates; strategic polish, evasive coordination, balance among difficulty settings and device performance need human playtesting. They do not replace human adversaries.


## Fill empty seats in private rooms (0.16.38)

1. Create a private room and enable **Fill empty seats with bots** in the room lobby. The setting is off by default to preserve human-only games.
2. Select Easy, Normal or Hard. Guests see the synchronized setting but only the host can change it between rounds.
3. Invite friends if desired; humans occupy empty lobby seats. Start round with one to six humans. At start, the server creates exactly enough bots to reach six actors. One Silencer is assigned by the normal rotating roster and can be a bot. No extra client, account, socket or token is created for a bot.
4. The server runs the shared bot controller and the ordinary movement, interaction and match rules at 25 Hz. AI turns freeze with preparation, operator pause or a reserved human reconnect. Only humans send readiness acknowledgements. All peers receive the same marked AI actors and authoritative result.
5. Humans cannot replace bots midway through a round. A temporary disconnect preserves the human's seat; a permanent departure interrupts the round as before. On restart the server fills the newly empty seats. The host can disable fill or change difficulty for the next round.
6. Mixed debriefs include anonymous bot count and `mode: "mixed"`; the human-only group playtest log rejects these reports.

The operator dashboard distinguishes AI from connected and reserved human seats. The separate global AI ceiling (`NOIR_MAX_BOTS`, default 30 or five times the room limit if smaller) prevents unlimited simultaneous route planning, independent of human transport capacity. When insufficient capacity exists, the round stays in the lobby with an explanation. Set the ceiling to zero to disable server bot fill. Measure the intended host before increasing it.


## Hotel awareness

The Silencer checks direction, sight lines and distance. In a blackout an unlit investigator is harder to see. A near sprint is audible even outside the view cone. The reception bell and ringing pantry timer can distract a patrol. Each cue has a brief investigation window and targets the sound source, so a player can use the delayed alarm as a decoy. A current pursuit has priority.

When a moving Silencer closes in, investigators sample twelve short escape directions, exclude blocked lanes and occupied destinations, and favor routes that break sight. They can remember the opposite gate when they see a guard near extraction. Crossing the shutter collision threshold triggers a route refresh. These choices use ordinary collision and interaction rules in both solo and multiplayer.
