let el: HTMLElement | null = null;
let timer = 0;
/** Copy a stone's link (its number on the workbench: anyone can draw it again). */
export async function shareStone(id: string): Promise<void> {
  const url = `${location.origin}${location.pathname}#/make/${id}`;
  try {
    if (navigator.share && matchMedia("(pointer: coarse)").matches) await navigator.share({ title: "A stone drawn by Nodule", url });
    else {
      await navigator.clipboard.writeText(url);
      toast("Link copied: it draws the same stone");
    }
  } catch {
    toast(url);
  }
}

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
