# Private release playtest · 0.16.38

Use START.txt to host on a trusted local network, or the hosted HTTPS address and group access key from [the deployment guide](DEPLOY.md). When testing an internet deployment, include players on at least two independent networks. One person should host and another should join from a physical phone. The first objective is a full round with five or six people. Switch roles for the second round. A human session is still needed to assess balance.

## Checks before the round

- Open the lobby on each device. On a phone start in Lite. Use the local performance option if everyone agrees to record their own device measurements.
- In Evidence practice, hold Use and turn the dossier with another finger. Rotate the phone while holding it. Check that the note, both thumbs, lamp status and release instructions are legible. Release and verify one record and the original practice location.
- Repeat in Battery practice with reduced motion enabled. Expect 72% with the lamp off. Then try sprinting during a hold and check the lamp returns.
- Check sounds with the device muted, then unmuted. Check the game audio button separately.

For a separate mixed-mode functional check, enable Fill empty seats with bots, confirm the displayed human/AI split, start with one or more humans, and observe AI movement and objectives. Mixed reports are not accepted into the human balance log.

## During the round

1. Confirm everyone sees the same start, one Silencer and a shared clock. Try opening a door from both sides. Test simultaneous pickup by two investigators.
2. Have one investigator hide, get discovered, then get rescued. Check that the returning player can move and that everyone agrees on the result.
3. In the first round cut power and use the basement panel. In the second, try the service passage. Record any place a player becomes trapped or cannot reach a prompt.
4. Collect three records and transmit on the roof. Split across the courtyard exits. Compare progress, the winner and the end screen on every device.
5. In a separate round briefly interrupt one guest’s network. Check the pause, seat recovery and resume. Choose Leave explicitly and check that the remaining players can restart.

## Session notes

Record the build, device model, browser version, graphics setting, player count, network type, disconnects, final outcome and time. For each problem note the room, role, input, expected result and observed result. Avoid recording invite codes or player identifiers. Include a performance export only with that player's consent.

At the end of a multiplayer round, use Download round JSON in the lobby. It contains only the server-confirmed team totals and the original player count, even when a seat leaves. For the host’s session notes, open Session.html directly in a browser and select Load a round report. The data fills the form; choose the route, assessment and issue, then Add round exactly once. Download the combined JSON before closing (the log remains in memory). Interrupted rounds stay separate. Record at least one round per Silencer, then repeat with roles swapped and the same group. Compare human outcomes by route and seat count. Scripted completions are functional checks only.

For a sustained device check, run 20 minutes each on a phone and desktop with the performance report enabled. Repeat the same five locations early and late. Compare cold and repeat visits, heat, FPS, slow frames and audio dropouts. Check both phone orientations with maximum button height. Try disconnecting a controller while holding Use. Check that the item returns and movement stops. Release controls after reconnecting. Compare a vault, door reach and rescue from the actor and teammate views.
