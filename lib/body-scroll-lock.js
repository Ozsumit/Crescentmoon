// Reference-counted body scroll lock so multiple overlays (mobile menu,
// settings, modals, bottom sheets) can open/close without clobbering
// each other's overflow state.

const locks = new Set();
let originalOverflow = "";

export function lockBodyScroll(id) {
  if (typeof document === "undefined") return;
  if (locks.has(id)) return;
  if (locks.size === 0) {
    originalOverflow = document.body.style.overflow || "";
    document.body.style.overflow = "hidden";
  }
  locks.add(id);
}

export function unlockBodyScroll(id) {
  if (typeof document === "undefined") return;
  if (!locks.has(id)) return;
  locks.delete(id);
  if (locks.size === 0) {
    document.body.style.overflow = originalOverflow || "";
  }
}
