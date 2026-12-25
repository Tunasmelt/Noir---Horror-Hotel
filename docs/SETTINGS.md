# NOIR 0.16.39 · Player settings

From the lobby choose Settings. During a round use the gear or press M. Done and Escape return to the game. The clock and other players keep moving. Click the play area again to resume locked mouse look. Changes are local to the browser. Private browsing or a storage restriction can prevent persistence.

## Mixer

Master sets the overall level. The other sliders each set a percentage of the original balance. Mute retains the last mix. In play, Test desk bell uses the objects channel and respects mute.

| Control | What it changes |
| --- | --- |
| Chase music | Music triggered by direct pursuit |
| Weather & rooms | Rain, motor, wind, drips and clocks |
| Footsteps & landings | Your steps and those of other players |
| Objects & alerts | Bell, switch, pickups, alarms, machines, doors and radio |
| Breathing & heartbeat | Exertion and proximity cues |
| Night mode | More compression on loud peaks |
| Mono | Combines left and right after directional placement. This removes stereo direction cues. |

The bell, paper and rain are mastered local WAVs generated with ElevenLabs. Their generation IDs and prompts are in AUDIO-ORIGIN.json. The rain loop has a crossfaded seam. Short fallback sounds remain available if loading or decoding fails. The client needs no ElevenLabs account or API key.

## Controls and accessibility

- Look sensitivity spans 25–250%. Invert vertical look affects the camera. Inspection uses the same sensitivity and its own drag direction.
- Vertical field of view spans 65–85 degrees. Reduced motion also removes sprint zoom. System reduced motion stays in effect even with the in-game option off.
- Eleven keyboard actions can use letters other than M, either Shift key or Space. Assigning an occupied key swaps its previous action. The touch pad retains the original action labels. Arrow keys turn. M is reserved for settings.
- Reset these settings restores the panel defaults. The lobby graphics choice is separate. Explicit graphics URLs take priority on initial load.

## Performance

Start with Fast on a phone. Show frame rate adds the frame rate, 90th-percentile frame time and actual render dimensions. The optional lobby performance report records a longer sample and can export JSON. No report upload is required.

Render resolution sets a 60–100% ceiling relative to the current quality tier. Fast is the default and caps the long edge at 400 pixels. It draws the hotel and first-person hands in separate batches with simpler geometry, textures and flashlight shading. It omits dynamic shadows, fine facial motion and particles. Lite caps the long edge at 1,000 pixels. Full caps it at 1,920 pixels while adaptation is enabled. With adaptive resolution on, all graphics tiers can lower the pixel count during sustained slow frames. At 60% in each dimension the pixel count is approximately 36% of the base. For persistent severe stalls, adaptive mode can temporarily drop to 45%. The interface stays at normal resolution. In Lite and Full, adaptation also reduces the triangle count for distant players and their shadows. Turning it off restores native character detail while keeping the manual resolution ceiling.

Frame limit defaults to 60 FPS. Choose 45 or 30 FPS to reduce power use. Previously saved display-rate, 90 and 120 FPS preferences now use 60. Adaptive resolution aims for 45–60 FPS at the default limit and respects lower caps. The server continues at 25 Hz. Exposure adjusts from 75 to 125%. Dust can be disabled in Full. In Lite and Full, set Room lights to zero for automatic selection (four Lite or six Full), or select one to six nearby lights. Auto shadows use sharp edges in Lite and soft filtering in Full. Lights and shadow changes apply on the next hotel entry.

## Touch and controllers

Assign any of eleven actions to a touch slot to swap it with the existing action. Reverse order mirrors the sequence. Button height spans 90–125% and opacity spans 35–100%. Always show touch buttons enables the pad on hybrid displays.

Press and release a button on a standard gamepad. Some browsers require localhost or HTTPS. Release both sticks and all buttons when connecting or closing settings. Move with the left stick or D-pad and aim with the right stick. A uses, B crouches, X switches the torch, Y vaults, bumpers lean and RT or clicking the left stick sprints. Hold A and use the right stick to inspect. Adjust stick speed and dead zone separately. Use touch or mouse for menus.

## Limits

Choose speakers appears during play where browser audio routing is available. Otherwise use the operating system. There is no voice chat mixer, arbitrary touch positioning, gamepad rebinding or individual light editor. Match rules and objectives remain server-controlled.
