# Rendering

Use .agents/skills/grip-review for hands and map-review for placements. Local X points right, Y up and the camera looks down negative Z. The view model has a different FOV from the world. Project a single contact anchor into both cameras and measure alignment at grip. Preserve the right-hand flashlight, the free wrist and the 30 articulated finger joints. The full rig uses front-view left/right labels. Skip extra camera motion under reduced motion. Keep material creation and geometry allocation outside per-frame loops. Register meshes in their floor layer and dispose their textures. Keep distant and occluded audio quieter than a local interaction.

For local body and observer poses, follow the presence review under .agents/skills/presence-review. Keep torso correction on the camera rig and preserve the full head and arms for other players.
