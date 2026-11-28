// Most visitors are on Windows, so default to Ctrl and only show ⌘ on Apple devices.
const platform =
  typeof navigator === "undefined"
    ? ""
    : navigator.userAgentData?.platform || navigator.platform || navigator.userAgent || "";

export const isMac = /mac|iphone|ipad|ipod/i.test(platform);

export const modKey = isMac ? "⌘" : "Ctrl";

// "Ctrl+K" on Windows/Linux, "⌘K" on macOS.
export const shortcut = (key) => (isMac ? `⌘${key}` : `Ctrl+${key}`);

// The platform's "command" modifier: ⌘ on Mac, Ctrl elsewhere.
export const isModKey = (e) => (isMac ? e.metaKey : e.ctrlKey);

// True when the user is typing somewhere, so global shortcuts should stay out of the way.
export const isTyping = (el) =>
  !!el && (el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName));
