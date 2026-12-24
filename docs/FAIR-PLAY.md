# Server-side fair play

The server accepts control intent and owns movement, stamina, gesture contacts, captures, objectives and wins. AI actors have no client connection. The input decoder rejects unknown fields, invalid movement axes, malformed flags and non-finite numbers. The server retains its existing rate limits and host-only round controls.

Each human seat has a rolling ten-second integrity window. A malformed packet costs three points. An obsolete or repeated input sequence after sequencing has started costs one point. Stale controls are discarded immediately. At 24 points by default the server removes the seat with code 4009, without a reconnect reservation. A valid packet does not erase the window. Reconnecting to the same seat preserves it. An interrupted round awards no win. There is no automatic permanent ban. Operators can see aggregate integrityKicks and replayKicks in the admin counters. A kick indicates a protocol violation and does not establish a player's intent.

During live rounds the Silencer receives a restricted snapshot. Fully concealed investigators have a generic hidden marker and placeholder position, with their exact spot and private notes withheld. Visible entry and exit gestures remain synchronized. The server still resolves searches against the real hiding location. Teammates retain the shared view.

This is partial protection. A client can remember visible transitions, infer positions from events or inspect ordinary actor coordinates outside cover. Unsequenced diagnostic input is supported until sequencing begins. There is no claim of complete wallhack, automation or collusion detection. The system does not inspect player devices or persist player profiles.
