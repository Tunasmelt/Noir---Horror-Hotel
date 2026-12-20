# React and browser ownership

Play owns the HUD and input overlay. Keep one renderer per mounted view. Clean up pointer lock, window listeners, sound and GPU resources on Leave. Keep touch targets visible at 393 × 820 and 640 × 400. Never send raw DOM events to the server. Add practice destinations to views.js with yaw and pitch in radians, then verify focus returns to the canvas. Rebuild before running the production browser suite.
