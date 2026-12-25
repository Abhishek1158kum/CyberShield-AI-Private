import { tsParticles } from "@tsparticles/engine";
import { loadBasic } from "@tsparticles/basic";
import { loadParticlesLinksInteraction } from "@tsparticles/interaction-particles-links";
import { loadExternalRepulseInteraction } from "@tsparticles/interaction-external-repulse";
let ready;
export async function mount(element) {
  ready ??= Promise.all([
    loadBasic(tsParticles, false),
    loadParticlesLinksInteraction(tsParticles, false),
    loadExternalRepulseInteraction(tsParticles, false),
  ]);
  await ready;
  if (!element?.isConnected) return { destroy() {} };
  return tsParticles.load({
    id: "shield-network",
    element,
    options: {
      fullScreen: { enable: false },
      fpsLimit: 24,
      detectRetina: false,
      pauseOnBlur: true,
      particles: {
        number: { value: innerWidth < 650 ? 22 : 65 },
        color: { value: "#63ead6" },
        opacity: { value: 0.52 },
        size: { value: { min: 1, max: 2 } },
        links: { enable: true, distance: 150, opacity: 0.21, color: "#6bedd4" },
        move: { enable: true, speed: 0.35 },
      },
      interactivity: {
        detectsOn: "window",
        events: {
          onHover: {
            enable: matchMedia("(hover:hover)").matches,
            mode: "repulse",
          },
        },
        modes: { repulse: { distance: 80, speed: 0.45 } },
      },
    },
  });
}
