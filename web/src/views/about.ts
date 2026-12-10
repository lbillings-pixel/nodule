// About: what Nodule is, and how to read what it shows (ADR 0002's grammar of certainty).
import { drawnMark, emblem, grade } from "../ui/marks";

export function about(arg?: string): HTMLElement {
  const el = document.createElement("section");
  el.className = "page";
  el.innerHTML = `
    <div class="about">
      <aside>
        <div class="eyebrow reveal">About Nodule</div>
        <h1 class="reveal" style="animation-delay:.1s;margin-top:16px;font-size:var(--t-h1);line-height:.92;letter-spacing:-.035em">Drawn,<br>not <em>found.</em></h1>
        <div class="reveal" style="animation-delay:.2s;margin-top:34px;color:var(--bone-2)">${emblem(96)}</div>
      </aside>
      <div>
        <div class="chapter reveal" style="animation-delay:.15s">
          <div class="eyebrow">What it is</div>
          <h2>A cabinet of agates that never existed.</h2>
          <p>Nodule draws agates and their cousins (carnelian, jasper, puddingstone) whole, in three dimensions: a cavity, then its bands grown in from the wall, crystals, moss and plumes where a stone has them. Then it saws the stone open near its middle and polishes the face, as a lapidary would.</p>
        </div>
        <div class="chapter reveal" style="animation-delay:.22s">
          <div class="eyebrow">Two kinds of picture</div>
          <h2>Renders and previews.</h2>
          <p>Stones in the cabinet were rendered on a desktop graphics card, with light passing into the stone and back out: that is why you can hold them up to the light. Stones you draw here are <em>quick previews</em>, grown in your browser in about a minute: the same stone, its colors flat. A desktop version for full renders comes later.</p>
        </div>
        <div class="chapter reveal" style="animation-delay:.29s">
          <div class="eyebrow">How sure</div>
          <h2>Every claim says how sure it is.</h2>
          <p>Nodule labels what it says with one of three marks. A drawn stone is never evidence of how a real stone formed: it shows a look, not a history.</p>
          <div class="legend eyebrow">
            <span class="grade">${grade("verified")} Verified: measured or checked</span>
            <span class="grade">${grade("plausible")} Plausible: likely, not measured</span>
            <span class="grade">${grade("speculative")} Speculative: a guess</span>
          </div>
        </div>
        <div class="chapter reveal" style="animation-delay:.36s">
          <div class="eyebrow">Your device</div>
          <h2>Your stones stay with you.</h2>
          <p>Stones are drawn on your own device, and the ones you keep stay in your browser's storage: no stone you make is sent anywhere. To draw, the first stone fetches the tools once: Python and its numerical libraries from the jsDelivr network, Nodule's recipes from this site. Like any download, those requests show the servers your address. After that the tools come from your browser's cache. On phones, stones come ready-drawn from a library on this site. Nodule itself keeps no accounts and collects nothing.</p>
        </div>
        <div class="chapter reveal" id="credits" style="animation-delay:.4s">
          <div class="eyebrow">Credits</div>
          <h2>Made with open work.</h2>
          <ul class="credits">
            <li><strong>Nodule.</strong> Made by Lee Billings.</li>
            <li><strong>Type.</strong> Newsreader, by Production Type, and Archivo, by Omnibus-Type: both under the SIL Open Font License 1.1, served from this site.</li>
            <li><strong>Drawing in the browser.</strong> Pyodide (Mozilla Public License 2.0), with NumPy and SciPy (BSD licenses), Pillow (MIT-CMU), pydantic and tomli-w (MIT), from the jsDelivr network.</li>
            <li><strong>The stones.</strong> Nodule's recipes, built on agatesim, a sister project by Lee Billings that grows agate bands.</li>
          </ul>
        </div>
        <div class="chapter reveal provenance" style="animation-delay:.42s;border:0;border-top:1px solid var(--hair);padding-left:0">${drawnMark()}<div>Every picture in Nodule carries this mark's promise: <strong>drawn by Nodule</strong>, a made stone, shown for its look.</div></div>
      </div>
    </div>`;
  if (arg === "credits") requestAnimationFrame(() => el.querySelector("#credits")?.scrollIntoView({ block: "start" }));
  return el;
}
