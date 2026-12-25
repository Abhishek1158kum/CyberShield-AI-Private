# Dashboard components

React Bits SplitText uses GSAP and @gsap/react. Adapted from the workspace copy in frontend/src/components/SplitText.tsx. Motion handles navigation and reduced motion preferences.

Card and Input come from the workspace shadcn/ui components with project CSS replacing Tailwind utilities. NumberTicker is adapted from https://magicui.design/r/number-ticker.json with a faster spring. The local Spotlight follows https://ui.aceternity.com/components/spotlight with an SVG sized for the dashboard.

The Three.js scene loads on the overview and uses the existing canvas fallback. The globe retains its D3 projection. tsParticles uses the basic engine with links and pointer repulsion.
