// Tiny window-event bus so far-apart parts of the page (terminal, palette, form, 3D scene) can talk.
export const EVENTS = {
  shock: "particles:shock",
  nova: "particles:nova",
  morph: "particles:morph",
  theme: "particles:theme",
  sceneState: "particles:state",
  toast: "ui:toast",
  palette: "ui:palette",
  effects: "ui:effects",
  openProject: "ui:open-project",
  prefill: "ui:contact-prefill",
  claude: "ui:claude-mode",
  swarm: "ui:claude-swarm",
};

export const emit = (name, detail) => window.dispatchEvent(new CustomEvent(name, { detail }));

export const shockwave = () => emit(EVENTS.shock);
export const supernova = () => emit(EVENTS.nova);
export const morphTo = (index) => emit(EVENTS.morph, index);
export const setTheme = (index) => emit(EVENTS.theme, index);
export const toast = (message) => emit(EVENTS.toast, message);

export async function copyText(text, message = "Copied to clipboard") {
  try {
    await navigator.clipboard.writeText(text);
    toast(message);
  } catch {
    toast(text);
  }
}

export function scrollToSection(id) {
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
}
export const toggleClaude = (on) => emit(EVENTS.claude, on);
export const toggleSwarm = (on) => emit(EVENTS.swarm, on);

// Scroll to the section with the Ship It game (and the "Built with Claude" card).
export function playGame() {
  scrollToSection("claude");
}
