# Character sheet

| Role | Readable cue | Wardrobe focus | Playtest check |
| --- | --- | --- | --- |
| Detective | Fedora | Brown with warm brass | Brim and brow remain distinct |
| Journalist | Camera | Oxblood | Strap clears hand on reach |
| Hacker | Headphones | Blue slate | Ear pieces clear head turns |
| Medic | Field bag | Sage and ivory | Strap clears crouch and rescue |
| Insider | Tailored silhouette | Dark brown and gold | Readable beside the Detective |
| Silencer | Pale rigid mask and long coat | Charcoal with muted brass | Visible in the beam at a distance |

The five investigators share abilities. Their names and equipment give visual identity. The Silencer is 1.15 times the base character scale in the game. The game uses a common 55-joint hierarchy and six embedded clips. A runtime mixer adds directional movement, lean, assisted reach, gaze, garment motion, limp, crawl and vaulting. The unmasked faces have blink, brow, alarm, wince and breathing controls. The first-person camera uses a separate weighted hand mesh and a role-specific cuff.

The Full overlay uses 26,528–27,168 triangles per pair of hands. Lite uses 6,632–6,792. Each version retains 30 weighted finger joints. The right-hand fit table stores separate rotation targets for all six roles. The gripping hand uses two support poses and three thumb samples per rig. Skin colours follow fitted anatomy. The Silencer keeps opaque gloves and a fixed mask.

Review each character under View cast → Skeleton and Close-up, then use the practice hands selector. Review gait and hand contact from another client. The gallery runs in place. See CAST-REVIEW.md for limitations and CAST-CREDITS.md for provenance.

## Pose changes in 0.9.3

All six roles keep the same source meshes and skeletons. Each rig calibrates its index pad on equip. The free sleeve aims at an elbow derived from the shoulder, wrist and a downward pole. The support fingers bend toward the back of the held object while the thumb follows its front. The last two finger joints have limited flexion. This is inverse kinematics with approximate pads. The solver has no skin collision, tendon dynamics or finger-to-finger constraints.

Walking and sprinting share a stride phase. The mixer reads the interpolated speed ramp and crossfades the two clips. A brief local braking motion follows a sudden stop. Reduced motion, vaulting and inactive states clear it.

## Breathing and expression in 0.9.4

The six editable characters gain Inhale and ElbowFold shapes. The five investigators also get Tension around the mouth and cheeks. The Silencer keeps a rigid mask. Full and Lite both position the folds from the fitted skeleton. The short sleeves on the Medic require a higher fold than a coat. Rib and clavicle movement respond to breathing and reaching. Look at the shoulders after a sprint and compare the cast in previews/Cast-v094.jpg.

These adjustments preserve the underlying faces, textures and six animation clips. Hair and facial silhouettes still look stylized at portrait distance. The first-person wrists are a separate rig. During close inspection, both thumbs brace the item. A quick pickup uses the normal flashlight pose.

## Body and face in 0.9.5

The local avatar uses an independent copy of the selected cast rig. A triangle mask removes the head and arms that would obstruct the camera or duplicate the detailed hand pass. A perspective adjustment puts the coat behind the eye during sprint. Its scale fits the common first-person eye height even for the Silencer. The shared character still uses the taller scale.

The investigators have separate brow, cheek, chin, nose and lip adjustments. Short, tapered strands sit over the existing hair, with 855 per Full rig and 195 per Lite rig. The roots avoid the transparent forehead area. The hair cards and material still define most of the hairstyle. The Silencer keeps the rigid porcelain face.

Full and Lite hands have new bind-pose surface contours at the finger pads, joint folds and knuckles. The shaping test caps displacement at 1.6 mm. The handle and inspection poses still use the same weighted joints. Turning uses the captured walk's leg timing with a shorter step, a view-relative torso twist and a change in root orientation. Sprinting adds a small lean. The backpedal reverses clip phase.

The six public base clips remain in place. In the editable files, PivotLeft and PivotRight each last 0.56 s and rotate the hips 90 degrees. Play them once, then adjust the next clip's heading. The game instead drives world yaw from the player's input. No fresh motion capture was recorded for this release.

## Hand and head movement in 0.9.6

All six first-person rigs use a 51.4 mm flashlight grip with a separate switch press. The ring and little fingers follow the index at different points during a reach. The Medic and Journalist use a separate resting thumb bend. File and battery grips use their own rotation and edge offsets. A post-skin adjustment of up to 9 mm per vertex keeps the pads clear of simplified contact surfaces. The editable character files retain their base motions. These corrections run inside the game.

When searching with a light, the other player's head and neck take part of the vertical aim. A continuous orientation turns the flashlight through straight ahead. After the arm solve, the lit lens and the beam share one direction. A nearby threat, injury pose, assistance or vault takes priority as appropriate.

## Standing reach in 0.9.7

The observer torso turns toward the working hand. The lead foot advances as the hips lower and the other ankle remains the planted target. Legs and arms retain their bone lengths. Presses use the last index joint with a 15 mm fingertip allowance. Gripping uses a middle-finger joint. Two-handed assistance uses separate shoulder targets. The field lamp uses the same wrist and per-role finger poses as the local torch. A crouching actor skips the extra standing step. Distant or sharply angled targets can exceed a natural reach. The game computes these contacts during play.

## Encounter poses in 0.9.8

The Silencer reaches with both gloved hands. Investigators crouch to lift a teammate and follow the rising target. Captured motion and local eye height use the same recovery curve. For the bed, the body turns toward the room and lowers before the slide. Two-link limb solves position the shins and forearms over the rug, with a spine correction for each rig's resting head pitch. The wardrobe uses a short turn and a step onto the raised floor. These adjustments are applied during gameplay and do not add animation clips to the character exports.

## Private-body fitting in 0.16.25

The downward view trims crossing triangles at the actual height and arm influence boundaries, retaining their material coordinates and cloth morphs. Covered torso/arm skin is omitted in the private view only; ankle skin and footwear are retained. A local-only knee correction of at most 12 mm supports the bent trouser region on the six roles, including the Silencer’s trousers. This is a shape approximation, not fabric collision simulation.
