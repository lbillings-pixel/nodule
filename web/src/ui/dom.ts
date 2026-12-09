// Small DOM helpers (no framework, ADR 0024 stack (ii)).

export const $ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document): T | null =>
  root.querySelector<T>(sel);

export const $$ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document): T[] => [
  ...root.querySelectorAll<T>(sel),
];

export function params(): URLSearchParams {
  const q = location.hash.split("?")[1] ?? "";
  const merged = new URLSearchParams(location.search);
  new URLSearchParams(q).forEach((v, k) => merged.set(k, v));
  return merged;
}

/** This PC (a local check), where the dev flags below work. */
export const local = (): boolean => /^(127\.0\.0\.1|localhost)$/.test(location.hostname);

/** ?debug: the maker on the page and raw stage names, for measuring; on this PC only
 * (audit item 14: it exposed internals on a public host). */
export const debug = (): boolean => local() && params().has("debug");

/** ?still: every animation at rest (screenshots and reduced motion checks). */
export const still = (): boolean => params().has("still");

/** Run fn when the view is left (the router calls these on each route change). */
const cleanups: (() => void)[] = [];
export function onLeave(fn: () => void): void {
  cleanups.push(fn);
}
export function leave(): void {
  while (cleanups.length) {
    try {
      cleanups.pop()!();
    } catch (e) {
      console.warn(e);
    }
  }
}

/** The light switch: reflected light / through light. */
export function switchHTML(id: string, on = 0): string {
  return `<div class="switch" id="${id}" data-on="${on}" role="group" aria-label="Light">
    <span class="thumb"></span>
    <button class="eyebrow" aria-pressed="${on === 0}" data-v="0">Reflected</button>
    <button class="eyebrow" aria-pressed="${on === 1}" data-v="1">Through light</button>
  </div>`;
}

export function bindSwitch(el: HTMLElement | null, onchange: (v: number) => void): void {
  if (!el) return;
  el.querySelectorAll<HTMLButtonElement>("button").forEach((b) =>
    b.addEventListener("click", () => {
      const v = b.dataset.v ?? "0";
      el.dataset.on = v;
      el.querySelectorAll<HTMLButtonElement>("button").forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.v === v)));
      onchange(Number(v));
    }),
  );
}
