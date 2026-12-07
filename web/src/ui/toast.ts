let el: HTMLElement | null = null;
let timer = 0;
export function toast(text: string): void {
  if (!el) {
    el = document.createElement("div");
    el.className = "toast eyebrow";
    el.setAttribute("role", "status");
    document.body.append(el);
  }
  el.textContent = text;
  el.classList.add("on");
  clearTimeout(timer);
  timer = window.setTimeout(() => el?.classList.remove("on"), 2600);
}
