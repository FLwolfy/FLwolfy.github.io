---
paths: ["src/components/**", "src/layouts/**", "src/pages/**", "src/styles/**", "src/lib/post-wheel.ts", "src/lib/wheel-motion.mjs", "src/lib/site-controls.ts"]
tags: [design, motion, accessibility]
---
# Design

Use the roles and scales in `src/styles/tokens.css` rather than component-level color values and arbitrary offsets. Use the shared shell and grid so the debug overlay measures the actual layout. Reuse type scale and prose measure. Keep the light pink and dark plum palettes aligned with BlogX; verify contrast and focus in both.

Motion must honor reduced motion. The wheel animates only transforms and opacity, without layout reads on the frame loop, and stops scheduling frames when settled. Keep ordinary links outside the animation, and preserve keyboard navigation.
