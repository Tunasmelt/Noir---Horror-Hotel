# Model library

The two additional models in furniture/ are Lark and Finch. Their draped fabric and seams follow the same geometry as the Full game. These exports carry local material colours. The browser adds the woven, metal and wood maps at runtime. They are separate from the 14 small objects in the viewer.

Import props/*.glb into a glTF 2.0 viewer or Blender. Use Y up and metres. Each metallic, wood or ceramic accent uses vertex colours and one shared surface response per object. The game uses the geometry builder in src/engine/props.js and a lighter alternate tessellation on constrained devices.

catalogue.json records each model and its authored placements with room, yaw in radians, floor layer, support height and footprint where applicable. scene-inventory.json is a world mesh measurement and interaction survey. Read docs/HOTEL.md for a map guide. The prop library is original game geometry. The cast uses credited adaptations as detailed in CAST-CREDITS.md. Keep the credits and motion licence with redistributed characters.
