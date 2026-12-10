(function(){let e=document.createElement(`link`).relList;if(e&&e.supports&&e.supports(`modulepreload`))return;for(let e of document.querySelectorAll(`link[rel="modulepreload"]`))n(e);new MutationObserver(e=>{for(let t of e)if(t.type===`childList`)for(let e of t.addedNodes)e.tagName===`LINK`&&e.rel===`modulepreload`&&n(e)}).observe(document,{childList:!0,subtree:!0});function t(e){let t={};return e.integrity&&(t.integrity=e.integrity),e.referrerPolicy&&(t.referrerPolicy=e.referrerPolicy),t.credentials=e.crossOrigin===`use-credentials`?`include`:e.crossOrigin===`anonymous`?`omit`:`same-origin`,t}function n(e){if(e.ep)return;e.ep=!0;let n=t(e);fetch(e.href,n)}})();var e=`nodule`,t=`drawer`,n=`volumes`;function r(){return new Promise((r,i)=>{let a=indexedDB.open(e,2);a.onupgradeneeded=()=>{for(let[e,r]of[[t,`id`],[n,`id`]])a.result.objectStoreNames.contains(e)||a.result.createObjectStore(e,{keyPath:r})},a.onsuccess=()=>r(a.result),a.onerror=()=>i(a.error)})}async function i(e,n,i=t){let a=await r();return new Promise((t,r)=>{let o=a.transaction(i,e),s=n(o.objectStore(i));o.oncomplete=()=>{a.close(),t(s.result)},o.onerror=()=>{a.close(),r(o.error)},o.onabort=()=>{a.close(),r(o.error??Error(`aborted`))}})}var a={keep:e=>i(`readwrite`,t=>t.put({...e,made_at:e.made_at??Date.now()})),get:e=>i(`readonly`,t=>t.get(e)),async remove(e){return await i(`readwrite`,t=>t.delete(e),n).catch(()=>void 0),i(`readwrite`,t=>t.delete(e))},count:()=>i(`readonly`,e=>e.count()),async list(){return(await i(`readonly`,e=>e.getAll())).sort((e,t)=>(t.made_at??0)-(e.made_at??0))},keepVolume:e=>i(`readwrite`,t=>t.put(e),n),getVolume:e=>i(`readonly`,t=>t.get(e),n)},o=new Map,s=/^([atf])(\d+)-(\d{1,2})$/;function c(e){let t=s.exec(e.trim().toLowerCase());if(!t)return null;let n=Number(t[3]),r=Number(t[2]);return n<1||n>12||!Number.isSafeInteger(r)||r>2**32-1?null:{family:t[1],sheet:r,index:n-1}}function l(e){return`${e.family}${e.sheet}-${String(e.index+1).padStart(2,`0`)}`}function u(e,t=!0){let n=c(e);if(!n)return e;let r=`${n.family.toUpperCase()}${n.sheet}·${String(n.index+1).padStart(2,`0`)}`;return t?`N° ${r}`:r}var d={a:{name:`Agate`,short:`Agates`,blurb:`Banded agates of every kind Nodule draws: fortification, waterline, thunder egg, moss, plume, geode.`},t:{name:`Chalcedony & jasper`,short:`Chalcedony & jasper`,blurb:`Carnelian and sard, plain chalcedony, and opaque or banded jasper.`},f:{name:`Breccia & puddingstone`,short:`Breccia`,blurb:`Stones of broken pieces: brecciated jasper in pale or gray-black cement, and puddingstone of jasper or flint pebbles.`}};function f(e,t,n){return{family:e,sheet:1e4+Math.floor(t*999e4),index:Math.floor(n*12)}}var p={vesicle:`Rounded cavity (vesicle)`,prolate:`Almond-shaped cavity`,pebble:`Pebble-shaped`,irregular:`Lobed cavity`,"thunder-egg (sinuous)":`Thunder egg, winding star`,"thunder-egg (jagged)":`Thunder egg, jagged star`,"thunder-egg":`Thunder egg`},m={vesicle:`rounded`,prolate:`almond-shaped`,pebble:`pebble-shaped`,irregular:`lobed`,"thunder-egg (sinuous)":`thunder egg, winding star`,"thunder-egg (jagged)":`thunder egg, jagged star`},h={neutral:`Gray-banded`,iron:`Rust-banded`,onyx:`Onyx`,carnelian:`Carnelian`,stained:`Stained`},g=[[/^thunder-egg/,`Thunder egg`],[/moss/,`Moss agate`],[/plumes/,`Plume agate`],[/^eyes/,`Eye agate`],[/^floor/,`Waterline agate`],[/^amethyst/,`Amethyst-hearted agate`],[/^smoky/,`Smoky-hearted agate`],[/^quartz-lined/,`Agate geode`],[/^quartz-filled/,`Quartz-hearted agate`],[/^tube/,`Tube agate`]],_=[[/^quartz-lined/,`crystal-lined hollow`],[/^quartz-filled/,`quartz heart`],[/^amethyst/,`amethyst`],[/^smoky/,`smoky quartz`],[/^floor/,`level floor (waterline)`],[/moss/,`moss`],[/plumes/,`plumes`],[/^eyes/,`eyes`],[/^tube/,`escape tube`],[/cracks/,`crack traces`],[/^mottle/,`mottle`],[/needles|blades/,`early crystals`],[/^white rims/,`white rims`],[/^graded/,`graded center`],[/^crenulated/,`crenulated bands`],[/^lobed/,`lobed bands`],[/dust/,`dust`],[/^bands fading/,`bands fading out`],[/^flint pebbles/,`flint pebbles`],[/grey-black cement/,`gray-black cement`]],v={fortification:(e,t)=>t===null&&!e.includes(`floor`)&&!e.includes(`thunder-egg`),waterline:e=>e.includes(`floor`),"thunder egg":e=>e.includes(`thunder-egg`),"crystal heart":e=>e.includes(`quartz-`),"moss & plumes":e=>e.includes(`moss`)||e.includes(`plumes`),"carnelian & sard":(e,t)=>t!==null&&t.includes(`carnelian`),jasper:(e,t)=>t!==null&&t.includes(`jasper`),"breccia & conglomerate":(e,t)=>t!==null&&(t.includes(`brecciated`)||t.includes(`puddingstone`)),chalcedony:(e,t)=>t!==null&&t.includes(`chalcedony`)},y=[[/grey/gi,`gray`],[/colour/gi,`color`],[/centre/gi,`center`],[/metre/gi,`meter`],[/fibre/gi,`fiber`],[/lustre/gi,`luster`],[/sombre/gi,`somber`],[/mould/gi,`mold`],[/licence/gi,`license`],[/labelled/gi,`labeled`],[/cancelled/gi,`canceled`],[/haemat/gi,`hemat`],[/sulph/gi,`sulf`]];function b(e){let t=e;for(let[e,n]of y)t=t.replace(e,e=>e[0]===e[0].toUpperCase()?n[0].toUpperCase()+n.slice(1):n);return t}var x=e=>e&&e[0].toUpperCase()+e.slice(1);function S(e,t){let n=e.split(`, `),r=[];for(let[e,t]of _)n.some(t=>e.test(t))&&!r.includes(t)&&r.push(t);if(t!==null){let e=t.split(`,`)[0]??t;return e={"sard carnelian":`sard`,"grey plain chalcedony":`gray chalcedony`}[e]??e,{name:b(x(e)),traits:r.slice(0,4).map(b)}}let i=g.find(([e])=>n.some(t=>e.test(t)))?.[1]??null,a=n.map(e=>h[e]).find(e=>e!==void 0)??``,o;o=i===null?`${a} agate`.trim():a&&a!==`Gray-banded`&&a!==`Stained`?`${a} ${i[0].toLowerCase()}${i.slice(1)}`:i;let s=m[n[0]??``];return r=[...s?[s]:[],...r.filter(e=>!o.toLowerCase().includes((e.split(` `)[0]??``).slice(0,4)))],{name:b(x(o)),traits:r.slice(0,4).map(b)}}function C(e,t){return Object.entries(v).filter(([,n])=>n(e,t)).map(([e])=>e)}function w(e,t,n=null,r=[]){let i=e.split(`, `),a=[[`Size`,`${t.toFixed(0)} mm across`]],o=p[i[0]??``],s=i[0]===`prolate`&&/\b(jasper|puddingstone)\b/.test(n??``)&&!/\bbanded jasper\b/.test(n??``);o&&a.push([`Outline`,s?`Oval`:n?o.replace(/ cavity| \(vesicle\)/g,``):o]);let c=i.find(e=>/^(solid|quartz-lined|quartz-filled)/.test(e)),l=e.includes(`unbanded`)||(n??``).includes(`unbanded`);c&&l?a.push([`Center`,`Solid, without bands`]):c&&a.push([`Center`,c.startsWith(`solid`)?`Banded to the middle`:c.startsWith(`quartz-lined`)?`Crystal-lined hollow`:`Filled with quartz`]);let u=i.find(e=>/^bands \d/.test(e)),d=i.find(e=>e.startsWith(`bands fading`)),f=i.includes(`flat bands`);if(u){let e=Number(u.replace(`bands `,``).replace(` mm`,``)),t=Number.isFinite(e)?`about ${e>=1?e.toFixed(1):e.toFixed(2)} mm apart`:u;a.push([`Bands`,`${t}${f?`, flat`:``}${d?`, fading out in places`:``}`])}else d&&a.push([`Bands`,`fading out in places`]);let m=i.find(e=>/ pieces \d+ mm$/.test(e)),h=i.find(e=>e.startsWith(`flint pebbles`)),g=i.find(e=>e.endsWith(` cement`)),_=i.find(e=>e.endsWith(`sandy matrix`));if(h){let e=/(\d+) mm/.exec(h)?.[1],t=_?.startsWith(`yellowish`)?`yellowish sand`:`white sand`;a.push([`Pieces`,`Flint pebbles${e?` about ${e} mm`:``} in ${t}`])}else if(m){let[e=``,t=``]=m.split(` pieces `);a.push([`Pieces`,`${e[0]?.toUpperCase()??``}${e.slice(1)} pieces, about ${t}`])}g&&a.push([`Cement`,`${g[0]?.toUpperCase()??``}${g.slice(1)}`]),n&&a.push([`Stone`,n.split(`,`)[0]??n]);for(let e of a)e[1]=b(e[1]);let v=a.map(([,e])=>e.toLowerCase()).join(` `),y=r.filter(e=>!v.includes(e)&&!(e.includes(`fading`)&&v.includes(`fading`)));return y.length&&a.push([`Also`,y.join(`, `)]),a}function T(e){if(!Number.isFinite(e)||e<0)return`–`;if(e<60)return`${Math.round(e)} s`;let t=Math.floor(e/60);return`${t} min ${String(Math.round(e-60*t)).padStart(2,`0`)} s`}function E(e){return e==null||!Number.isFinite(e)||e<0?``:e<8?`almost there`:e<50?`about ${Math.max(10,Math.round(e/5)*5)} s left`:e<90?`about a minute left`:e<150?`a minute or two left`:`about ${Math.round(e/60)} min left`}function D(e){return String(e).replace(/[&<>"']/g,e=>({"&":`&amp;`,"<":`&lt;`,">":`&gt;`,'"':`&quot;`,"'":`&#39;`})[e]??e)}var O=(e,t=document)=>t.querySelector(e);function k(){let e=location.hash.split(`?`)[1]??``,t=new URLSearchParams(location.search);return new URLSearchParams(e).forEach((e,n)=>t.set(n,e)),t}var A=()=>/^(127\.0\.0\.1|localhost)$/.test(location.hostname),j=()=>A()&&k().has(`debug`),M=()=>k().has(`still`),N=[];function P(e){N.push(e)}function F(){for(;N.length;)try{N.pop()()}catch(e){console.warn(e)}}function I(e,t=0){return`<div class="switch" id="${e}" data-on="${t}" role="group" aria-label="Light">
    <span class="thumb"></span>
    <button class="eyebrow" aria-pressed="${t===0}" data-v="0">Reflected</button>
    <button class="eyebrow" aria-pressed="${t===1}" data-v="1">Through light</button>
  </div>`}function L(e,t){e&&e.querySelectorAll(`button`).forEach(n=>n.addEventListener(`click`,()=>{let r=n.dataset.v??`0`;e.dataset.on=r,e.querySelectorAll(`button`).forEach(e=>e.setAttribute(`aria-pressed`,String(e.dataset.v===r))),t(Number(r))}))}var ee=class extends Error{constructor(){super(`canceled`)}},R=class extends Error{constructor(){super(`The drawing tools stopped arriving.`)}},z=new class{worker=null;stage=null;pending=null;jobs=0;generator=null;bootInfo={seconds:{},downloads:[],python:``};wasmBytes=[];onBoot=null;idleMs=6e4;stayMs=6e5;staying=0;held=null;heldFns=new Set;idleTimer=null;stallMs=6e5;maxSilenceS=0;lastWord=0;wordLog=[];stallTimer=null;get booted(){return this.stage===`ready`}get busy(){return this.pending!==null}get heldId(){return this.held}setHeld(e){if(e!==this.held){this.held=e;for(let e of[...this.heldFns])e()}}onHeld(e){return this.heldFns.add(e),()=>void this.heldFns.delete(e)}generatorUrl(){let e=e=>new URL(`./gen/${e}`,location.href).href;return this.generator??=fetch(`./gen/manifest.json`).then(e=>{if(!e.ok)throw Error(`The generator bundle is missing (run web/tools/build_assets.py).`);return e.json()}).then(t=>({source:e(t.zip),compiled:t.pyc&&!k().has(`source`)?{url:e(t.pyc.zip),magic:t.pyc.magic}:void 0})),this.generator.catch(()=>{this.generator=null}),this.generator}async warm(){if(this.holdIdle(),this.worker)return;let e=await this.generatorUrl();if(this.worker)return;let t=new Worker(new URL(new URL(`worker-7tdf-pDm.js`,import.meta.url).href,``+import.meta.url),{type:`module`,name:`nodule-maker`});this.worker=t,this.stage=null,t.onmessage=e=>this.receive(e.data),t.onerror=e=>this.fail(Error(e.message||`The stone maker stopped.`)),t.postMessage({type:`boot`,generator:e}),this.watchStall()}watchStall(){let e=performance.now();this.lastWord&&(this.maxSilenceS=Math.max(this.maxSilenceS,(e-this.lastWord)/1e3)),this.wordLog.length<2e3&&this.wordLog.push(Math.round(e)/1e3),this.lastWord=e,this.stallTimer!==null&&clearTimeout(this.stallTimer),this.stallTimer=null,this.worker&&this.stage!==`ready`&&(this.stallTimer=setTimeout(()=>this.fail(new R),this.stallMs))}receive(e){let t=this.pending;switch(e.type){case`alive`:this.watchStall();return;case`stage`:this.stage=e.stage,this.watchStall(),this.bootInfo.seconds[e.stage]=e.seconds,e.downloads&&(this.bootInfo.downloads=e.downloads),e.python&&(this.bootInfo.python=e.python),e.parts&&(this.bootInfo.parts=e.parts),this.onBoot?.(e.stage),t?.onProgress({boot:e.stage,fraction:0,label:``}),e.stage===`ready`&&!t&&this.armIdle();return;case`progress`:t&&e.job===t.job&&t.onProgress({boot:`ready`,fraction:e.fraction,label:e.label,eta:e.eta});return;case`forecast`:t&&e.job===t.job&&(this.setHeld(t.id??null),t.onForecast?.(e));return;case`done`:case`volume-done`:case`face-done`:t&&e.job===t.job&&(this.pending=null,e.type===`done`&&this.setHeld(e.stone.id),e.type===`face-done`&&this.setHeld(e.face.id),e.wasmBytes&&this.wasmBytes.push(e.wasmBytes),this.armIdle(),t.finish(e));return;case`error`:(e.job===null||t&&e.job===t.job)&&this.fail(Error(e.message),e.job===null);return}}fail(e,t=!0){let n=this.pending;this.pending=null,this.setHeld(null),t?this.stop():this.armIdle(),n?.reject(e)}holdIdle(){this.idleTimer!==null&&clearTimeout(this.idleTimer),this.idleTimer=null}armIdle(){this.holdIdle(),this.idleTimer=setTimeout(()=>this.release(),this.staying>0&&this.heldId?this.stayMs:this.idleMs)}stay(e){this.staying=Math.max(0,this.staying+(e?1:-1)),this.worker&&!this.pending&&this.stage===`ready`&&this.armIdle()}rest(){this.worker&&!this.pending&&this.stage===`ready`&&this.armIdle()}release(){this.pending||(this.holdIdle(),this.stop())}stop(){this.lastWord=0,this.stallTimer!==null&&clearTimeout(this.stallTimer),this.stallTimer=null,this.worker?.terminate(),this.worker=null,this.stage=null,this.setHeld(null)}async make(e,t){if(this.pending)throw Error(`Already making a stone.`);this.holdIdle(),await this.warm(),this.holdIdle();let n=++this.jobs,r=new Promise((e,r)=>{let i=t=>{t.type===`done`&&e({stone:t.stone,seconds:t.seconds})};this.pending={job:n,finish:i,reject:r,onProgress:t}});return t({boot:this.stage,fraction:0,label:``}),this.worker.postMessage({type:`make`,job:n,address:e}),r}async volume(e,t,n,r){if(this.pending)throw Error(`Already making a stone.`);this.holdIdle(),await this.warm(),this.holdIdle();let i=++this.jobs,a=performance.now(),o=new Promise((t,o)=>{let s=e=>{e.type===`volume-done`&&t({meta:e.meta,rgba:new Uint8Array(e.rgba),t:new Uint8Array(e.t),seconds:(performance.now()-a)/1e3})},c=e=>{r({slices:e.slices,perSliceS:e.perSliceS,forecastS:e.forecastS,seconds:e.seconds}).then(e=>{this.pending?.job===i&&(e?this.worker?.postMessage({type:`volume-go`,job:i}):this.cancel())})};this.pending={job:i,finish:s,reject:o,onProgress:n,onForecast:c,id:l(e)}});return n({boot:this.stage,fraction:0,label:``}),this.worker.postMessage({type:`volume`,job:i,address:e,recipe:t}),o}async face(e,t,n,r,i){if(this.pending)throw Error(`Already making a stone.`);this.holdIdle(),await this.warm(),this.holdIdle();let a=++this.jobs,o=performance.now(),s=new Promise((e,t)=>{let n=t=>{t.type===`face-done`&&e({face:t.face,seconds:(performance.now()-o)/1e3})};this.pending={job:a,finish:n,reject:t,onProgress:i}});return i({boot:this.stage,fraction:0,label:``}),this.worker.postMessage({type:`face`,job:a,address:e,offsetMm:t,recipe:n,trust:r}),s}async generatorId(){return(await this.generatorUrl()).source.split(`/`).pop()??``}cancel(){let e=this.pending;this.pending=null,this.stop(),e?.reject(new ee)}},te=()=>`./assets/library/`,B=new Map;function ne(){let e=k();return e.has(`live`)?!1:e.has(`library`)?!0:matchMedia(`(pointer: coarse) and (hover: none)`).matches}function re(e){let t=B.get(e);return t||(t=fetch(`${te()}${e}.json`).then(e=>e.ok?e.json():[]).catch(()=>[]),B.set(e,t)),t}async function ie(e,t){let n=await re(e);return n.length?c(n[Math.floor(t*n.length)]):null}async function ae(e){return(await re(e.family)).includes(l(e))}function oe(e){let t=new Uint8Array(e),n=``;for(let e=0;e<t.length;e+=32768)n+=String.fromCharCode(...t.subarray(e,e+32768));return btoa(n)}async function se(e){let t=l(e),n=`${te()}${e.family}/`,[r,i]=await Promise.all([fetch(`${n}${t}.json`).then(e=>{if(!e.ok)throw Error(`This stone is not in the phone library.`);return e.json()}),fetch(`${n}${t}.webp`).then(e=>{if(!e.ok)throw Error(`This stone's picture is missing.`);return e.arrayBuffer()})]);return{...r,png:``,cutout:oe(i),library:!0}}function V(e=22,t=`mark`){let n=[];for(let e=0;e<5;e++){let t=10.5-e*2.05,r=[];for(let n=0;n<=96;n++){let i=n/96*Math.PI*2,a=t*(1+(.13-e*.018)*Math.cos(3*i+.6)+.05*Math.sin(2*i+1.3));r.push(`${(12+a*Math.cos(i)).toFixed(2)},${(12+a*Math.sin(i)*.92).toFixed(2)}`)}n.push(`<path pathLength="100" d="M${r.join(`L`)}Z" opacity="${(1-e*.12).toFixed(2)}"/>`)}return`<svg class="${t}" viewBox="0 0 24 24" width="${e}" height="${e}" aria-hidden="true">${n.join(``)}<circle class="core" cx="12.4" cy="12.3" r="0.95"/></svg>`}function H(e){let t=`currentColor`;return`<svg class="grade-mark" viewBox="0 0 12 12" aria-hidden="true">${{verified:`<circle cx="6" cy="6" r="4.6" fill="${t}"/>`,plausible:`<circle cx="6" cy="6" r="4.6" fill="none" stroke="${t}" stroke-width="1.1"/><path d="M6 1.4 A4.6 4.6 0 0 0 6 10.6 Z" fill="${t}"/>`,speculative:`<circle cx="6" cy="6" r="4.6" fill="none" stroke="${t}" stroke-width="1.1" stroke-dasharray="1.6 1.6"/>`}[e]}</svg>`}function U(){return`<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="7.5" fill="none" stroke="currentColor" stroke-width="1"/><circle cx="10" cy="10" r="4" fill="none" stroke="currentColor" stroke-width="1" opacity="0.6"/><path d="M1 13.5 L19 6.5" stroke="var(--lamp)" stroke-width="1.2"/></svg>`}function ce(){let e=[];for(let t=0;t<9;t++){let n=46-t*4.6,r=[];for(let e=0;e<=144;e++){let i=e/144*Math.PI*2-Math.PI/2,a=n*(1+(.09-t*.006)*Math.cos(3*i+.9)+.035*Math.sin(5*i+.4+t*.3)+.03*Math.sin(2*i+1.3));r.push(`${(50+a*Math.cos(i)).toFixed(2)},${(50+a*Math.sin(i)*.94).toFixed(2)}`)}let i=`M${r.join(`L`)}Z`;e.push(`<path class="ghost" d="${i}"/><path class="band" data-k="${t}" pathLength="100" d="${i}"/>`)}return`<svg class="dial" viewBox="0 0 100 100" aria-hidden="true">${e.join(``)}</svg><span class="dial-core" aria-hidden="true"></span>`}function W(e,t){if(!e)return;let n=e.querySelectorAll(`path.band`),r=n.length;n.forEach((e,n)=>{let i=Math.min(1,Math.max(0,t*r-n));e.style.strokeDashoffset=String(100-100*i),e.style.opacity=i>0?`1`:`0`,e.classList.toggle(`active`,i>0&&i<1)})}function le(e){let t=document.createElement(`section`);return t.className=`page`,t.innerHTML=`
    <div class="about">
      <aside>
        <div class="eyebrow reveal">About Nodule</div>
        <h1 class="reveal" style="animation-delay:.1s;margin-top:16px;font-size:var(--t-h1);line-height:.92;letter-spacing:-.035em">Drawn,<br>not <em>found.</em></h1>
        <div class="reveal" style="animation-delay:.2s;margin-top:34px;color:var(--bone-2)">${V(96)}</div>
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
            <span class="grade">${H(`verified`)} Verified: measured or checked</span>
            <span class="grade">${H(`plausible`)} Plausible: likely, not measured</span>
            <span class="grade">${H(`speculative`)} Speculative: a guess</span>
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
        <div class="chapter reveal provenance" style="animation-delay:.42s;border:0;border-top:1px solid var(--hair);padding-left:0">${U()}<div>Every picture in Nodule carries this mark's promise: <strong>drawn by Nodule</strong>, a made stone, shown for its look.</div></div>
      </div>
    </div>`,e===`credits`&&requestAnimationFrame(()=>t.querySelector(`#credits`)?.scrollIntoView({block:`start`})),t}var G=`./`,K=e=>`${G}assets/${e}`,ue=null,de=null,fe=!1;function pe(){return ue??=fetch(K(`stones.json`)).then(e=>{if(!e.ok)throw Error(`stones.json: ${e.status}`);return e.json()}).then(e=>(fe=!1,e.map(e=>({...e,name:b(e.name),traits:e.traits.map(b)})))).catch(e=>(console.warn(e),fe=!0,ue=null,[])),ue}function me(){return de??=fetch(K(`vol/index.json`)).then(e=>e.ok?e.json():[]).then(e=>new Set(e)).catch(()=>new Set),de}function he(e){return/^thunder-egg/.test(e)||/\bbanded jasper\b/.test(e)?`rind`:/\b(jasper|puddingstone)\b/.test(e)?`worn`:/^[^,]+, solid, [^,]+ (carnelian|plain chalcedony),/.test(e)?`frosted`:`rind`}var ge={pits:.45,scale:1,patina:[0,0,0],patinaAmt:0,window:0,seed:[0,0,0],style:`crust`,worn:9,cap:0,sparkle:0,relief:.35,speck:[0,0,0,0],crust:null,texture:null,grain:[.75,0,0,0],extra:[21,0,.74,0]},_e={"a102-04":`partly worn`,"a103-02":`partly worn`},ve={shell:[.85,.15,0],rim:[.65,.2,.15],sediment:[.8,.15,.05],pebble:[.1,.3,.6],egg:[1,0,0]},q=(e,t,n)=>[e/255,t/255,n/255],ye=[[.28,q(165,140,105)],[.17,q(112,86,62)],[.14,q(186,176,154)],[.125,q(128,124,116)],[.125,q(140,84,50)],[.11,q(62,60,56)],[.04,q(100,108,92)],[.01,q(210,206,196)]],be=[[.5,q(96,86,48)],[.25,q(150,124,56)],[.25,q(73,67,52)]],xe=.14,Se=[[.62,`granular`],[.13,`smooth`],[.25,`pitted`]],Ce={granular:{scale:[1.1,2],relief:[.3,.5],pits:[.25,.45]},smooth:{scale:[.8,1.1],relief:[.15,.25],pits:[.2,.3]},pitted:{scale:[.8,1.3],relief:[.3,.45],pits:[.6,.75]}},we={granular:{coarse:[.9,1.4],fine:[1,1.8]},smooth:{coarse:[.8,1],fine:[.3,.6]},pitted:{coarse:[.9,1.3],fine:[.8,1.4]}},Te=e=>{let t=2166136261;for(let n of e)t=Math.imul(t^n.charCodeAt(0),16777619);return()=>(t=Math.imul(t^t>>>15,2246822507),t=Math.imul(t^t>>>13,3266489909),t^=t>>>16,(t>>>0)/4294967296)},Ee=(e,t)=>{let n=0;for(;n<e.length-1&&t>=e[n][0];)t-=e[n++][0];return e[n][1]},De=[[.45,.5,.4],[.85,.83,.78],[.55,.3,.15]],Oe=Object.fromEntries(Object.entries({neutral:[118,116,104],iron:[122,74,48],onyx:[66,60,54],stained:[112,88,58],carnelian:[134,72,44]}).map(([e,t])=>[e,t.map(e=>Math.min(1,e*1.08/255))])),ke=[[.5,[0,0,0],[0,0]],[.13,[.2,.15,.11],[.45,.75]],[.12,[.2,.22,.25],[.45,.75]],[.15,[.78,.75,.68],[.3,.55]],[.1,[.55,.3,.16],[.35,.6]]];function Ae(e,t){if(he(t)!==`rind`)return ge;let n=2166136261;for(let t=0;t<e.length;t++)n=Math.imul(n^e.charCodeAt(t),16777619);let r=()=>(n=Math.imul(n^n>>>15,2246822507),n=Math.imul(n^n>>>13,3266489909),n^=n>>>16,(n>>>0)/4294967296),i=r(),a=r(),o=r(),s=0;for(;s<ke.length-1&&o>=ke[s][0];)o-=ke[s++][0];let[,c,[l,u]]=ke[s],d=u>0?l+(u-l)*r():0,f=[r()*50,r()*50,r()*50],p=/^thunder-egg/.test(t)||/\bbanded jasper\b/.test(t)?`egg`:/^pebble/.test(t)?`pebble`:/\brind shell\b/.test(t)?`shell`:/^irregular/.test(t)?`sediment`:`rim`,m=ve[p],h=r(),g=_e[e]??(h<m[0]?`crust`:h<m[0]+m[1]?`partly worn`:`mostly worn`),_=r(),v=r(),y=g===`crust`?9:g===`partly worn`?.5+.1*_:.36+.1*_,b=g===`partly worn`&&v<.5?.15+.3*r():0,x=g!==`mostly worn`&&r()<.15?.6+.6*r():0,S=r(),C=r()<.25?[...De[Math.floor(r()*De.length)],.5+.5*r()]:[0,0,0,0],w=null;if(/\becho rind\b/.test(t))w=Oe[t.split(`, `)[2]??``]??null;else if(p!==`egg`&&!/\brind\b/.test(t)){w=Ee(ye,r());let t=Te(`${e}#crust`);t()<xe&&(w=Ee(be,t()))}let T=Te(`${e}#texture`)(),E=p===`egg`?null:Ee(Se,T),D=.6*(1.6/.6)**a,O=.2+.4*S,k=i<.4?.25:i<.75?.45:.85;if(E){let e=Ce[E];D=e.scale[0]*(e.scale[1]/e.scale[0])**+a,O=e.relief[0]+(e.relief[1]-e.relief[0])*S,k=e.pits[0]+(e.pits[1]-e.pits[0])*i}let A=+!!/\bwindow\b/.test(t),j=[.75,0,0,0];if(E){let t=Te(`${e}#grain`),n=we[E];j=[n.coarse[0]+(n.coarse[1]-n.coarse[0])*t(),n.fine[0]+(n.fine[1]-n.fine[0])*t(),E!==`smooth`&&t()<.35?.4+.4*t():0,t()<.5?.35+.4*t():0]}let M=/^prolate/.test(t)&&/quartz-(filled|lined)|hollow/.test(t)&&g===`partly worn`,N=M?10:21,P=Te(`${e}#chips`),F=[N,+(p!==`egg`&&P()<.2&&!/\bwindow\b/.test(t)),.66+.04*P(),0];return{pits:k,scale:D,patina:c,patinaAmt:d,window:A,seed:f,style:g,worn:M?y+.12:y,cap:M?b/2:b,sparkle:x,relief:O,speck:C,crust:w,texture:E,grain:j,extra:F}}function je(e){let t=(e,t,n)=>[e/255,t/255,n/255];if(/^thunder-egg/.test(e))return t(150,112,98);let n=[[`yellow-ochre`,t(150,118,70)],[`red-brown`,t(122,74,54)],[`brown-green`,t(104,98,70)],[`green`,t(92,104,82)],[`tan`,t(150,128,100)],[`brown`,t(112,86,62)]];for(let[t,r]of n)if(e.includes(`${t} rind`))return r;return/^pebble/.test(e)?t(148,128,104):t(112,104,96)}var Me=[`all`,`fortification`,`waterline`,`thunder egg`,`crystal heart`,`moss & plumes`,`carnelian & sard`,`jasper`,`breccia & conglomerate`,`chalcedony`];async function Ne(e){let t=decodeURIComponent(e||`all`),n=(await pe()).map(e=>({...e,groups:C(e.summary,e.type??null)})),r=Math.max(...n.map(e=>Math.max(e.w_mm,e.h_mm)),1),i=Object.fromEntries(Me.map(e=>[e,e===`all`?n.length:n.filter(t=>t.groups.includes(e)).length])),a=n.filter(e=>t===`all`||e.groups.includes(t)),o=document.createElement(`section`);if(o.className=`page`,fe)return o.innerHTML=`
      <div class="page-head"><div>
        <div class="eyebrow reveal">The cabinet</div>
        <h1 class="reveal" style="animation-delay:.1s;margin-top:16px">The cabinet<br>did not <em>open.</em></h1>
        <p class="reveal" style="animation-delay:.2s">Its list of stones could not be fetched just now. Check your connection, then try again. You can still <a href="#/make">draw a stone</a>.</p>
        <div class="reveal" style="animation-delay:.3s;margin-top:22px"><button class="btn primary" id="retry">Try again</button></div>
      </div></div>`,O(`#retry`,o)?.addEventListener(`click`,()=>location.reload()),o;o.innerHTML=`
    <div class="page-head">
      <div>
        <div class="eyebrow reveal">The cabinet · <span class="num">${n.length}</span> drawn stones</div>
        <h1 class="reveal" style="animation-delay:.1s;margin-top:16px">Drawn whole,<br>sawn <em>once.</em></h1>
        <p class="reveal" style="animation-delay:.2s">No stone here was found. Each was drawn whole by Nodule, sawn once near its middle as a lapidary might, and lit as a polished slab. Hover over one (or tab to it) to hold it up to the light, or turn the switch to light them all. Sizes are true to one another.</p>
      </div>
      <div class="reveal" style="animation-delay:.3s;display:grid;gap:12px;justify-items:end">
        ${I(`clight`)}
        <label class="eyebrow" style="display:flex;gap:10px;align-items:center;cursor:pointer"><input type="checkbox" id="truescale" checked style="accent-color:#f0b866"> True scale</label>
      </div>
    </div>
    <div class="drawers reveal" style="animation-delay:.35s" role="group" aria-label="Drawers">
      ${Me.filter(e=>(i[e]??0)>0).map(e=>`<button aria-pressed="${e===t}" data-d="${D(e)}">${D(e)}<span class="count num">${i[e]}</span></button>`).join(``)}
    </div>
    <div class="cabinet" data-light="0">
      ${t===`all`?`<a class="specimen invite reveal" style="animation-delay:.4s" href="#/make">
        <div class="well plate"><span class="crop"></span>${V(120)}</div>
        <div class="caption"><span class="no num">N° —</span><span class="name">Draw <em>your own</em></span><span class="traits">A new stone from a number, grown in your browser in about a minute.</span></div>
      </a>`:``}
      ${a.map((e,t)=>{let n=Math.max(e.w_mm,e.h_mm)/r*.94,i=10/Math.max(e.w_mm,e.h_mm)*100*n;return`<a class="specimen reveal" style="animation-delay:${.45+Math.min(t,16)*.05}s" href="#/stone/${e.id}" data-fit="${n}">
          <div class="well plate"><span class="crop"></span>
            <img class="look has-lit" src="${K(e.look)}" alt="${D(e.name)}, drawn" loading="lazy" style="--fit:${(n*100).toFixed(1)}%">
            <img class="lit" src="${K(e.lit)}" alt="" loading="lazy" style="--fit:${(n*100).toFixed(1)}%">
            <span class="scale eyebrow"><i style="width:${i.toFixed(2)}cqw"></i>10 mm</span>
          </div>
          <div class="caption">
            <span class="no num">${u(e.id,!1)}</span>
            <span class="name">${D(e.name)}</span>
            <span class="traits">${D(e.traits.join(` · `)||`plain`)}</span>
            <span class="chips">${e.palette.slice(-5).map(e=>`<i style="background:${e}"></i>`).join(``)}</span>
          </div>
        </a>`}).join(``)}
    </div>`,o.querySelectorAll(`.drawers button`).forEach(e=>e.addEventListener(`click`,()=>{location.hash=`#/cabinet/${encodeURIComponent(e.dataset.d??`all`)}`})),L(O(`#clight`,o),e=>{O(`.cabinet`,o).dataset.light=String(e)});let s=O(`#truescale`,o);return s.addEventListener(`change`,()=>o.querySelectorAll(`.specimen[data-fit]`).forEach(e=>{let t=s.checked?Number(e.dataset.fit):.86;e.querySelectorAll(`img`).forEach(e=>e.style.setProperty(`--fit`,`${(t*100).toFixed(1)}%`))})),o}var Pe=[[/^Cutting it into slices/,`Cutting it into slices`],[/^Smoothing its outside/,`Smoothing its outside`],[/^Drawing the recipe/,`Drawing up the recipe`],[/^Growing the stone/,`Growing the stone`],[/^(Sawing|cutting)/,`Sawing the stone`],[/^(Wall lining|Banded wall)/,`Laying bands`],[/^Liesegang/,`Laying bands`],[/^Spherulites/,`Growing spherulites`],[/^Branched inclusions/,`Growing moss and plumes`],[/^Sticks/,`Growing crystal needles`],[/^Quartz crystals/,`Growing quartz crystals`],[/^Settled (layers|floor)/,`Settling a level floor`],[/^Chemical-garden/,`Growing tubes`],[/^Setting up/,`Setting up`]];function Fe(e){let t=e.trim();for(let[e,n]of Pe)if(e.test(t))return n;return`Growing the stone`}var Ie=class e{static TAU_S=10;static RISE=1.5;static STEP=2;est=null;at=0;n=0;update(t,n){if(t==null||!Number.isFinite(t)||t<0)return this.current(n);if(this.est===null)this.est=t;else{let r=Math.max(0,(n-this.at)/1e3),i=Math.max(0,this.est-r),a=i+(1-Math.exp(-r/e.TAU_S))*(t-i);this.n===1&&(a=i+.5*(t-i)),this.est=Math.max(0,Math.min(a,i+Math.min(e.RISE*r,e.STEP)))}return this.at=n,this.n+=1,this.current(n)}current(e){return this.est===null||this.n<2?null:Math.max(0,this.est-(e-this.at)/1e3)}},Le=(e,t)=>Math.min(Math.max(e?.once_s??0,0),t);function Re(e,t=!1){let n=e?.recipe_s,r=e?.build_s,i=e?.face_s;if(n===void 0||r===void 0||i===void 0)return null;let a=Le(e,i),o=23*(i-a)+2;return t?o:n+r+a+o}function ze(e,t,n){return t>1200?`refuse`:t>180||n!==null&&e+t>1.5*n&&t>120?`ask`:`go`}function Be(e,t,n,r){let i=e?.recipe_s,a=e?.build_s,o=e?.face_s;if(o===void 0)return null;let s=o+(e?.sheen_s??0);return t?s-Le(e,o):i===void 0||a===void 0?null:(r?0:6)+(n?0:i)+a+s}function Ve(e){return e<8?`a few seconds`:e<50?`about ${Math.max(10,Math.round(e/10)*10)} seconds`:J(e)}function J(e){return e<50?`under a minute`:e<90?`about a minute`:`about ${Math.round(e/60)} minutes`}var He={runtime:`Setting up the workbench`,packages:`Fetching the tools`,source:`Reading Nodule's recipes`,ready:`Ready`};function Ue(e,t){return e===`ready`?.12+.88*Math.min(1,Math.max(0,t??0)):e?{runtime:.02,packages:.06,source:.1,ready:.12}[e]:0}var Y=null,We=0;async function Ge(e){let t=`${location.origin}${location.pathname}#/make/${e}`;try{navigator.share&&matchMedia(`(pointer: coarse)`).matches?await navigator.share({title:`A stone drawn by Nodule`,url:t}):(await navigator.clipboard.writeText(t),X(`Link copied: it draws the same stone`))}catch{X(t)}}function X(e){Y||(Y=document.createElement(`div`),Y.className=`toast eyebrow`,Y.setAttribute(`role`,`status`),document.body.append(Y)),Y.textContent=e,Y.classList.add(`on`),clearTimeout(We),We=window.setTimeout(()=>Y?.classList.remove(`on`),2600)}var Ke=class extends Error{constructor(){super(`This number is not in the phone library. Open Nodule on a desktop to draw any number.`)}},qe={a:`a102-05`,t:`t2-06`,f:`f0-05`},Je=()=>crypto.getRandomValues(new Uint32Array(1))[0]/2**32,Z=e=>`data:image/${e.startsWith(`UklGR`)?`webp`:`png`};base64,${e}`,Ye=`On phones, stones come from a library drawn ahead of time: the same stones a desktop draws from their numbers. Open Nodule on a desktop to draw any number.`;async function Xe(e){let t=e?c(decodeURIComponent(e)):null,n=t?.family??`a`,r=t??f(n,Je(),Je()),i=ne(),s=await pe(),p=e=>{let t=s.find(t=>t.id===qe[e])??s.find(t=>t.id.startsWith(e));return t?`<img src="${K(t.look)}" alt="" loading="lazy">`:``},m=document.createElement(`section`);m.className=`studio`,m.dataset.state=`idle`,m.innerHTML=`
    <div class="bench">
      <div class="plate-label reveal">
        <span class="eyebrow">The workbench</span>
        <span class="no num" id="plateNo">${u(l(r))}</span>
      </div>
      <span class="scale eyebrow" id="benchScale" hidden><i></i>10 mm</span>
      <div class="well">${ce()}<img class="made" alt=""></div>
      <div class="readout">
        <div class="status"><span class="eyebrow" id="stageNo">Ready</span><span class="label" id="label" aria-live="polite">Choose a kind of stone, then draw.</span></div>
        <div class="pct num" id="pct" role="progressbar" aria-label="Drawing the stone" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"></div>
        <button class="btn lamp bench-go" id="benchGo">Draw</button>
      </div>
    </div>
    <aside>
      <div class="reveal intro">
        <div class="eyebrow">Make a stone</div>
        <h1 style="margin-top:14px">Draw one<br>of your <em>own.</em></h1>
      </div>
      <p class="lede reveal intro" style="animation-delay:.1s">Every stone number is a different stone. Nodule grows it ${i?``:`here, in your browser, `}band by band, then saws it open near the middle.</p>
      <div class="result" id="result" hidden></div>
      <div class="choice reveal" style="animation-delay:.18s" role="group" aria-label="Kind of stone">
        ${Object.keys(d).map(e=>`
          <button data-f="${e}" aria-pressed="${e===n}">
            <span class="thumb">${p(e)}</span>
            <span class="what"><strong>${d[e].name}</strong><span>${d[e].blurb}</span></span>
            <span class="tick"></span>
          </button>`).join(``)}
      </div>
      <div class="field reveal" style="animation-delay:.26s">
        <label class="field-label" for="stoneNo">Stone number</label>
        <div class="numfield"><span class="num">N°</span><input id="stoneNo" class="num" spellcheck="false" autocomplete="off" inputmode="text" value="${D(u(l(r),!1))}"><button id="dice" title="A new number" aria-label="A new random number">⟳</button></div>
        <span class="hint" id="noHint">Share a number and anyone can draw the same stone.</span>
      </div>
      <div class="go reveal" style="animation-delay:.32s">
        <button class="btn lamp" id="draw">Draw this stone <span class="arrow">→</span></button>
        <button class="btn" id="cancel" hidden>Stop</button>
      </div>
      <p class="note reveal" style="animation-delay:.38s" id="note">${i?Ye:`Most stones take a quarter of a minute to a minute here; a few take up to four. The first one also fetches the tools, once. Nothing you make leaves this device.`}</p>
      <div class="error" id="error" hidden></div>
    </aside>`;let h=O(`#stoneNo`,m),g=O(`#noHint`,m),_=O(`#plateNo`,m),v=O(`#draw`,m),y=O(`#cancel`,m),b=O(`svg.dial`,m),x=O(`#label`,m),C=O(`#stageNo`,m),A=O(`#pct`,m),M=O(`img.made`,m),N=O(`#result`,m),F=O(`#error`,m),I=O(`#benchScale`,m),L=O(`#benchGo`,m),R=e=>{r=e,h.value=u(l(e),!1),_.textContent=u(l(e)),g.textContent=`Share a number and anyone can draw the same stone.`,g.classList.remove(`bad`),v.disabled=!1},te=()=>c(h.value.replace(/[N°\s]/gi,``).replace(`·`,`-`).replace(`.`,`-`));h.addEventListener(`input`,()=>{let e=te();e?(r=e,n=e.family,_.textContent=u(l(e)),m.querySelectorAll(`.choice button`).forEach(e=>e.setAttribute(`aria-pressed`,String(e.dataset.f===n))),g.textContent=`${d[e.family].name}, sheet ${e.sheet}, stone ${e.index+1} of 12.`,g.classList.remove(`bad`),v.disabled=z.busy):(g.textContent=`A number looks like A48213·07: a letter (A, T or F), a sheet, and a stone 01–12.`,g.classList.add(`bad`),v.disabled=!0)});let B=async()=>(i?await ie(n,Je()):null)??f(n,Je(),Je()),re=()=>{e&&!t&&(g.textContent=`“${decodeURIComponent(e).slice(0,40)}” is not a stone number, so here is a new one. A number looks like A48213·07.`,g.classList.add(`bad`))};i&&!t?B().then(e=>{R(e),re()}):re(),O(`#dice`,m).addEventListener(`click`,()=>void B().then(R)),m.querySelectorAll(`.choice button`).forEach(e=>e.addEventListener(`click`,()=>{n=e.dataset.f,m.querySelectorAll(`.choice button`).forEach(t=>t.setAttribute(`aria-pressed`,String(t===e))),B().then(R)})),!i&&!k().has(`cold`)&&z.warm().catch(()=>{});let oe=0,V=e=>{m.dataset.state=`making`,N.hidden=!0,F.hidden=!0,M.removeAttribute(`src`),I.hidden=!0;let t=document.activeElement===v;v.hidden=!0,y.hidden=!1,t&&y.focus(),L.textContent=`Stop`,W(b,0),_.textContent=u(l(e))},H=!1,le=async e=>{if(!await ae(e))throw new Ke;W(b,.4);let t=await se(e);return W(b,1),{stone:t,seconds:0}},G=async()=>{if(z.busy||H)return;H=i;let e=r;V(e);let t=performance.now(),n={label:``,raw:``,f:0},a=new Ie,s=j(),c=()=>{let e=performance.now(),n=E(a.current(e));C.textContent=n?`${T((e-t)/1e3)} · ${n}`:T((e-t)/1e3)};oe=window.setInterval(c,500),c();try{let{stone:r,seconds:c}=i?await le(e):await z.make(e,e=>{let t=Ue(e.boot,e.fraction);t>n.f&&(n.f=t),W(b,n.f),A.innerHTML=`${Math.floor(n.f*100)}<small>%</small>`,A.setAttribute(`aria-valuenow`,String(Math.floor(n.f*100)));let r=e.boot===`ready`?Fe(e.label||`Growing the stone`):e.boot?He[e.boot]:`Starting`;e.boot===`ready`&&a.update(e.eta,performance.now());let i=s?`${e.label} · eta ${e.eta===void 0||e.eta===null?`–`:Math.round(e.eta)}`:``;(r!==n.label||i!==n.raw)&&(n.label=r,n.raw=i,x.textContent=s?`${r}… [${i}]`:`${r}…`)}),l=(performance.now()-t)/1e3;if(o.set(r.id,r),!m.isConnected)return;$e({id:r.id,png:r.png,times:r.times,summary:r.summary,wall_s:l,worker_s:c}),ue(r,l,c)}catch(e){if(m.dataset.state=`idle`,e instanceof ee)x.textContent=`Stopped. Draw it again whenever you like.`;else if(e instanceof Ke)x.textContent=e.message,C.textContent=``;else{let{plainText:t,detail:n}=Ze(e);F.hidden=!1,F.innerHTML=`<p>${D(t)}</p>${n?`<details><summary>Details</summary><pre>${D(n)}</pre></details>`:``}`,x.textContent=`The stone could not be drawn.`}A.textContent=``,W(b,0)}finally{H=!1,clearInterval(oe);let e=document.activeElement===y;v.hidden=!1,y.hidden=!0;let t=O(`#result h2`,m);m.dataset.state===`done`&&t&&e?t.focus():e&&v.focus(),L.textContent=m.dataset.state===`done`?`Another`:`Draw`}},ue=(e,t,n)=>{M.src=Z(e.cutout),M.alt=`The cut face of a drawn stone, ${u(e.id)}: a quick preview`,m.dataset.state=`done`,A.innerHTML=``,C.textContent=`Drawn in ${T(t)}`,x.textContent=e.library?`A quick preview, drawn ahead of time.`:`A quick preview, drawn on this device.`,M.onload=()=>{let t=O(`.well`,m).getBoundingClientRect(),n=Math.min(t.width/M.naturalWidth,t.height/M.naturalHeight);O(`i`,I).style.width=`${(10/e.mm_per_px*n).toFixed(1)}px`,I.hidden=!1};let{name:r,traits:i}=S(e.summary,e.type??null);N.hidden=!1,N.innerHTML=`
      <div class="reveal"><div class="eyebrow num">${u(e.id)}</div><h2 style="margin-top:10px" tabindex="-1">${D(r)}</h2></div>
      <div class="column reveal" style="--n:${e.palette.length};animation-delay:.1s">${e.palette.map(e=>`<i style="background:${e}"></i>`).join(``)}</div>
      <dl class="facts reveal" style="animation-delay:.18s">${w(e.summary,e.size_mm,e.type,i).map(([e,t])=>`<dt class="eyebrow">${e}</dt><dd>${D(t)}</dd>`).join(``)}</dl>
      <div class="go reveal" style="animation-delay:.26s">
        <button class="btn primary" id="keep">Keep in your drawer</button>
        <a class="btn" href="#/stone/${e.id}?made">Its page <span class="arrow">→</span></a>
        <button class="btn quiet" id="share">Share its number</button>
        <button class="btn quiet" id="again">Draw another</button>
      </div>
      <div class="provenance reveal" style="animation-delay:.32s">${U()}<div><strong>Drawn by Nodule, not found.</strong> A quick preview: flat colors, no light passing through. Nothing in it is evidence of how a real stone formed.</div></div>
      <div class="eyebrow recipe reveal" style="animation-delay:.38s">${e.library?`From the phone library, drawn ahead of time`:`In your browser`}: ${e.library?``:`${T(n)} · `}recipe ${e.times.recipe_s??`–`} s · growth ${e.times.build_s??`–`} s · face ${e.times.face_s??`–`} s</div>`,O(`#keep`,N).addEventListener(`click`,async t=>{let n=t.currentTarget;await a.keep(e),n.textContent=`In your drawer`,n.disabled=!0,X(`${u(e.id)} kept in your drawer`),document.dispatchEvent(new CustomEvent(`drawer-changed`))}),O(`#share`,N).addEventListener(`click`,()=>void Ge(e.id)),O(`#again`,N).addEventListener(`click`,()=>{B().then(e=>{R(e),G()})}),history.replaceState(null,``,`#/make/${e.id}`)};return v.addEventListener(`click`,()=>void G()),L.addEventListener(`click`,()=>{z.busy?z.cancel():m.dataset.state===`done`?B().then(e=>{R(e),G()}):G()}),y.addEventListener(`click`,()=>z.cancel()),P(()=>{clearInterval(oe),z.busy?z.cancel():z.rest()}),k().has(`go`)&&t&&queueMicrotask(()=>void G()),m}function Ze(e){let t=String(e?.message??e),n=t.length>1200?`…${t.slice(-1200)}`:t;return e instanceof R?{plainText:`The drawing tools stopped arriving. Check your connection, then draw again: the files that finished arriving are kept.`,detail:``}:/failed to fetch|networkerror|load failed|network error|err_internet|err_connection|could not load|failed to load/i.test(t)?{plainText:`The drawing tools could not be downloaded. Check your connection, then draw again.`,detail:n}:/out of memory|memory access out of bounds|array buffer allocation failed/i.test(t)?{plainText:`This device ran out of memory drawing the stone. Closing other tabs may help; a desktop draws every stone.`,detail:n}:{plainText:`Something went wrong while drawing this stone. Drawing it again may work; if not, try another number.`,detail:n}}var Qe=k().has(`report`);function $e(e){if(!Qe||!/^(127\.0\.0\.1|localhost)$/.test(location.hostname))return;let t=performance.getEntriesByType(`resource`).map(e=>({name:e.name,transfer:e.transferSize,encoded:e.encodedBodySize,decoded:e.decodedBodySize}));fetch(`/report`,{method:`POST`,body:JSON.stringify({...e,boot:z.bootInfo,main:t})})}async function et(){let e=await a.list().catch(()=>[]),t=Math.max(...e.map(e=>Math.max(e.w_mm,e.h_mm)),1),n=document.createElement(`section`);return n.className=`page`,n.innerHTML=`
    <div class="page-head">
      <div>
        <div class="eyebrow reveal">Your drawer · <span class="num">${e.length}</span> ${e.length===1?`stone`:`stones`}</div>
        <h1 class="reveal" style="animation-delay:.1s;margin-top:16px">Stones you<br><em>drew.</em></h1>
        <p class="reveal" style="animation-delay:.2s">Kept on this device only. Each is a quick preview; its number draws the same stone again anywhere.</p>
      </div>
      <div class="reveal" style="animation-delay:.3s"><a class="btn lamp" href="#/make">Draw a new stone <span class="arrow">→</span></a></div>
    </div>
    ${e.length===0?`<div class="empty reveal" style="animation-delay:.35s">${V(64)}<p>Your drawer is empty. Draw a stone on the workbench and keep the ones you like; they wait here for you.</p></div>`:``}
    <div class="cabinet">
      ${e.map((e,n)=>{let{name:r,traits:i}=S(e.summary,e.type??null),a=Math.max(e.w_mm,e.h_mm)/t*.94;return`<a class="specimen reveal" style="animation-delay:${.35+Math.min(n,16)*.05}s" href="#/stone/${e.id}?made">
          <div class="well plate"><span class="crop"></span>
            <img class="look" src="${Z(e.cutout)}" alt="${D(r)}, drawn" loading="lazy" style="--fit:${(a*100).toFixed(1)}%">
            <span class="kind tag"><span class="dot" style="color:var(--lamp)"></span>Drawn · preview</span>
          </div>
          <div class="caption">
            <span class="no num">${u(e.id,!1)}</span>
            <span class="name">${D(r)}</span>
            <span class="traits">${D(i.join(` · `)||`plain`)}</span>
            <span class="chips">${e.palette.slice(-5).map(e=>`<i style="background:${e}"></i>`).join(``)}</span>
          </div>
        </a>`}).join(``)}
    </div>`,n}var Q=new Map,tt=3,nt=2,rt=new Map,it=e=>rt.get(e)??``;function at(e){Q.delete(e.meta.id),Q.set(e.meta.id,e);for(let e of Q.keys())Q.size>tt&&Q.delete(e)}async function ot(e){return new Response(new Blob([e]).stream().pipeThrough(new CompressionStream(`gzip`))).blob()}async function st(e){return new Uint8Array(await new Response(e.stream().pipeThrough(new DecompressionStream(`gzip`))).arrayBuffer())}function ct(e){let{dims:t,voxel_mm:n,cut_index:r,summary:i,face_map:a}=e.meta;return{meta:{dims:t,voxel_mm:n,cut_index:r,summary:i,face_map:a},rgba:e.rgba,t:e.t,faces:null}}function lt(e,t=``){at(e),rt.set(e.meta.id,t)}async function ut(e,t,n){let[r,i]=await Promise.all([ot(t.rgba),ot(t.t)]);if(!t.meta.face_map)throw Error(`a drawn stone's volume carries its face_map`);let o={id:e,format:nt,generator:n,meta:{id:e,...t.meta,face_map:t.meta.face_map},rgba:r,t:i};return await a.keepVolume(o),!0}async function dt(e){let t=Q.get(e);if(t)return ct(t);let n=await a.getVolume(e).catch(()=>void 0);if(!n||n.format!==nt)return null;let[r,i]=await Promise.all([st(n.rgba),st(n.t)]);return at({meta:n.meta,rgba:r,t:i}),rt.set(e,n.generator),ct({meta:n.meta,rgba:r,t:i})}function ft(e){return e instanceof DOMException&&(e.name===`QuotaExceededError`||e.name===`NS_ERROR_DOM_QUOTA_REACHED`)}var pt=e=>.85*Math.min(e,1.5),mt=.8,ht=null;function gt(e){let t=Math.max(pt(e||1),Math.min(e||1,2));return ht===null?t:Math.min(t,ht)}function _t(e){let t=[...e].sort((e,t)=>e-t),n=t.length>>1;return t.length===0?0:t.length%2?t[n]:(t[n-1]+t[n])/2}function vt(e,t,n){if(!(_t(n)>40))return e;let r=Math.max(pt(t||1),e*mt);return ht=r,r}var yt=`#version 300 es
in vec2 pos;
out vec2 uv;
void main() { uv = pos * 0.5 + 0.5; gl_Position = vec4(pos, 0.0, 1.0); }`,bt=`#version 300 es
precision highp float;
precision highp sampler3D;
in vec2 uv;
out vec4 outColor;

uniform sampler3D vol;      // rgb stand-in colour, a = inside
uniform sampler3D trans;    // r = translucency
uniform vec3 box;           // half extents, object units (largest = 0.5)
uniform vec3 dims;          // voxels per axis
uniform mat4 invView;       // camera to world
uniform vec2 aspect;        // x scale for uv, fov tan
uniform vec3 nrm;           // cut normal (object space, unit)
uniform float cutD;         // keep half A where dot(p, nrm) <= cutD
uniform float openA;        // book opening angle of half B (radians)
uniform vec3 hingeP;        // a point on the hinge line
uniform vec3 hingeA;        // hinge direction (unit)
uniform float light;        // 0 reflected light, 1 through light
uniform float time;
uniform vec3 rindTint;
uniform float skinStone;    // 1: no rind: the outside shows the stone itself (catalogue.ts skinKind)
uniform float frost;        // 1: through a frosted, water-worn skin (pebbles); 0: worn and unpolished
uniform vec3 skinGain;      // the stand-in colours' tone matched to the render's, for an own outside
uniform float weather;
uniform vec4 rindVar;       // a rind's own look (catalogue.ts rindLook): pits, texture scale, patina amount, window
uniform vec3 rindSeed;      // where on the noise its pattern sits (per stone)
uniform vec3 patina;        // the patina's colour (sRGB)
uniform vec4 rindStyle;     // worn-through threshold (9: none), cap, sparkle, relief (catalogue.ts rindLook)
uniform vec4 rindGrain;     // the crust's grain (catalogue.ts rindLook): coarse, fine, pit rims, zones (neutral 0.75, 0, 0, 0)
uniform vec4 rindExtra;     // how deep a worn patch may reach (voxels; neutral 21), small windows' amount (0 none) and threshold
uniform vec4 speck;         // specks of a second colour (sRGB) and their amount      // how worn that outside looks, 0..1 (effective)
uniform vec2 shift;       // screen offset of the stone
uniform sampler2D faceLook; // the Monte Carlo render of the recipe's own cut
uniform sampler2D faceLit;  // its backlit 3 mm slice
uniform vec4 faceMap;       // volume (x, y) to render (u, v)
uniform float faceMix;      // 1 when the saw sits on a cut that has a face picture
uniform float litOn;        // 1 when that picture has a backlit twin (a render)
uniform float sawGlow;      // the blade's line on the skin, while the stone is closed
uniform sampler2D facePolish; // its polish masks: 255 polished, 128 matte, 0 neither (white when absent)
uniform float pxH;          // the canvas's height in pixels

// rotate v about unit axis a by angle t (Rodrigues)
vec3 rot(vec3 v, vec3 a, float t) {
  float c = cos(t), s = sin(t);
  return v * c + cross(a, v) * s + a * dot(a, v) * (1.0 - c);
}

vec2 boxHit(vec3 ro, vec3 rd) {
  vec3 inv = 1.0 / rd;
  vec3 t0 = (-box - ro) * inv, t1 = (box - ro) * inv;
  vec3 tmin = min(t0, t1), tmax = max(t0, t1);
  return vec2(max(max(tmin.x, tmin.y), tmin.z), min(min(tmax.x, tmax.y), tmax.z));
}

vec3 tc(vec3 p) { return p / (2.0 * box) + 0.5; }
float occ(vec3 p) { return texture(vol, tc(p)).a; }

float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float vnoise(vec3 x) {
  vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float fbm(vec3 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++) { s += a * vnoise(p); p *= 2.03; a *= 0.5; } return s; }

// March one half. side = -1 keeps dot(p,n) <= cutD (half A), +1 keeps the rest (B).
// Returns t of hit (or 1e9), kind: 1 = cut face, 2 = rind (outer surface).
// For the edges' anti-aliasing: edge is the most inside the ray came (the occupancy:
// 0.5 on the rind it hits, the face's own on a face hit, below 0.5 on a miss), nearP
// where a miss came closest and nearFace 1 when that was on the cut face's plane.
vec2 march(vec3 ro, vec3 rd, float side, out vec3 hitP, out float edge, out vec3 nearP, out float nearFace) {
  edge = 0.0; nearP = ro; nearFace = 0.0;
  vec2 tb = boxHit(ro, rd);
  if (tb.x > tb.y || tb.y < 0.0) return vec2(1e9, 0.0);
  float t = max(tb.x, 0.0);
  // the cut plane: where this ray enters the kept half-space
  float dn = dot(rd, nrm);
  float tp = (cutD - dot(ro, nrm)) / dn;
  bool entersAtPlane = (side < 0.0) ? (dn < 0.0) : (dn > 0.0);
  float tKeep0 = t, tKeep1 = tb.y;
  if (abs(dn) < 1e-6) {
    if (side * (dot(ro, nrm) - cutD) < 0.0) return vec2(1e9, 0.0);
  } else if (entersAtPlane) tKeep0 = max(t, tp); else tKeep1 = min(tb.y, tp);
  if (tKeep0 >= tKeep1) return vec2(1e9, 0.0);
  // the face first: a ray entering at the plane on solid ground hits the face there
  vec3 pp = ro + rd * tKeep0;
  if (entersAtPlane && tKeep0 > tb.x) {
    float o = occ(pp);
    edge = o; nearP = pp; nearFace = 1.0;
    if (o > 0.5) { hitP = pp; return vec2(tKeep0, 1.0); }
  }
  float stepL = 0.5 / max(dims.x, max(dims.y, dims.z));
  float prev = tKeep0;
  for (int i = 0; i < 1400; i++) {
    float tt = tKeep0 + float(i) * stepL;
    if (tt > tKeep1) break;
    vec3 p = ro + rd * tt;
    float o = occ(p);
    if (o > 0.5) {
      float a = prev, b = tt;
      for (int k = 0; k < 6; k++) { float m = 0.5 * (a + b); if (occ(ro + rd * m) > 0.5) b = m; else a = m; }
      hitP = ro + rd * b;
      edge = 0.5;
      return vec2(b, 2.0);
    }
    if (o > edge) { edge = o; nearP = p; nearFace = 0.0; }
    prev = tt;
  }
  return vec2(1e9, 0.0);
}

vec3 grad(vec3 p) {
  vec3 e = 2.5 / dims * 2.0 * box;
  return vec3(occ(p + vec3(e.x,0,0)) - occ(p - vec3(e.x,0,0)),
              occ(p + vec3(0,e.y,0)) - occ(p - vec3(0,e.y,0)),
              occ(p + vec3(0,0,e.z)) - occ(p - vec3(0,0,e.z)));
}

// How much of a pixel a ray that missed covers: its distance from the surface (the
// occupancy short of 0.5 over its gradient at the closest point, edge from march) over
// the pixel's size at t. No screen derivatives (undefined in branches; also slow to compile).
float cover(float edge, vec3 p, float t) {
  if (edge < 0.02) return 0.0;
  vec3 span = 5.0 / dims * 2.0 * box;
  float g = length(grad(p) / span);
  float d = (0.5 - edge) / max(g, 1e-3);
  float px = 2.0 * aspect.y * t / pxH;
  return clamp(1.0 - d / px, 0.0, 1.0);
}

vec3 srgb2lin(vec3 c) { return pow(c, vec3(2.2)); }
vec3 lin2srgb(vec3 c) { return pow(c, vec3(1.0 / 2.2)); }

// The studio a polished face mirrors (owner, 2026-12-07; the stills' sheen is
// nodule.polish): one large softbox, a flat panel in the plane z = STUDIO_Z, fixed in
// world space, so its reflection slides over the face as the view turns. (The small
// barred window that glinted while the face moved is gone: owner, 2026-12-09.) Panel
// coordinates are world x, y. All effective (placed and sized by eye so that the stone
// page's resting view shows the soft patch on the left face's upper left, as the stills
// do). The light it mirrors is in linear light with chalcedony's Fresnel (~0.045 at normal incidence) folded in;
// Schlick's factor F/F0 raises it toward grazing views.
const float STUDIO_Z = 3.0;
const vec2 SB_C = vec2(-2.0, -1.05);     // the softbox's middle
const vec2 SB_HALF = vec2(0.6, 0.4);     // its half sides
const vec2 SB_AXIS = vec2(0.8776, 0.4794); // its long side's direction (turned 0.5 rad)
const float SB_FEATHER = 0.6;            // its edge's fade
const float SB_PEAK = 0.20;              // light mirrored at its middle (polish.PEAK)
const float ROUGH_LIFT = 0.012;          // a matte face's even lift (polish.ROUGH_LIFT)
const float ROUGH_GLOW = 0.25;           // and its broad glow under the softbox (polish.ROUGH_GLOW)
const float F0 = 0.045;

float rbox(vec2 d, vec2 hs) { vec2 q = abs(d) - hs; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0); }

// The light a cut face at world point pw (normal nw, ray rd) mirrors from the studio:
// polished parts the softbox; matte parts a faint even lift and a broad glow; parts that
// are neither nothing.
vec3 studio(vec3 pw, vec3 rd, vec3 nw, float pol, float mat) {
  vec3 r = reflect(rd, nw);
  vec2 h = pw.xy + r.xy * ((STUDIO_Z - pw.z) / max(r.z, 1e-3));
  float front = step(1e-3, r.z); // the studio stands in front of the stone only
  vec2 d = h - SB_C;
  float o = rbox(vec2(dot(d, SB_AXIS), dot(d, vec2(-SB_AXIS.y, SB_AXIS.x))), SB_HALF);
  float box = pow(clamp(0.5 - o / SB_FEATHER, 0.0, 1.0), 1.5);
  float broad = clamp(0.5 - o / (3.0 * SB_FEATHER), 0.0, 1.0);
  float fr = 1.0 + (1.0 / F0 - 1.0) * pow(1.0 - max(dot(-rd, nw), 0.0), 5.0);
  float shine = pol * fr * (SB_PEAK * box) + mat * ROUGH_GLOW * SB_PEAK * broad;
  return vec3(front * shine + mat * ROUGH_LIFT);
}

// p, n: the face point and normal in the half's own frame, for the volume; pw, rw, nw:
// the point, the ray and the normal in world space (half B's turned by the opening),
// for the studio.
// t: the ray's length to p, for the renders' mip level (set here, not from screen
// derivatives, which are undefined in the branches that call this).
vec3 shadeFace(vec3 p, vec3 n, vec3 pw, vec3 rw, vec3 nw, float t) {
  vec3 c = srgb2lin(texture(vol, tc(p)).rgb);
  vec3 tcp = tc(p);
  vec2 ruv = vec2(tcp.x * faceMap.x + faceMap.y, tcp.y * faceMap.z + faceMap.w);
  // one pixel's footprint on the face (object units), in render texels
  float foot = 2.0 * aspect.y * t / pxH / max(abs(dot(rw, nw)), 0.25);
  vec2 ts = vec2(textureSize(faceLook, 0));
  float texels = foot * max(ts.x * abs(faceMap.x) / (2.0 * box.x), ts.y * abs(faceMap.z) / (2.0 * box.y));
  float lod = log2(max(texels, 1.0));
  vec3 rLook = srgb2lin(textureLod(faceLook, ruv, lod).rgb);
  vec3 rLit = srgb2lin(textureLod(faceLit, ruv, lod).rgb);
  float tr = texture(trans, tc(p)).r;
  vec3 L = normalize(vec3(-0.4, 0.8, 0.6));
  vec3 refl = c * (0.82 + 0.18 * max(dot(n, L), 0.0));
  // through light (effective look, not the physical backlit render):
  // translucent bands glow, opaque ones go dark
  vec3 glow = c * (0.08 + 2.4 * tr * tr) * vec3(1.06, 1.0, 0.92);
  refl = mix(refl, rLook, faceMix);
  glow = mix(glow, rLit, faceMix * litOn);
  // the polish masks hold for the recipe's own cut only; elsewhere the volume has no
  // phases, so the whole inside is taken as polished (a limit: a breccia's cement or a
  // puddingstone's sand shines when the saw is off the recipe's cut)
  float m = texture(facePolish, ruv).r;
  float pol = mix(1.0, clamp(2.0 * m - 1.0, 0.0, 1.0), faceMix);
  float mat = faceMix * clamp(1.0 - abs(2.0 * m - 1.0), 0.0, 1.0);
  refl += studio(pw, rw, nw, pol, mat);
  return mix(refl, glow, light);
}

vec3 shadeRind(vec3 p, vec3 rd) {
  vec3 g = grad(p);
  vec3 n = -normalize(g + 1e-6);
  vec3 q = p * rindVar.y + rindSeed; // the rind's texture scale and its own place on the noise
  float bump = fbm(q * 38.0);
  vec3 n0 = n; // the smooth outward normal, before the crust's relief
  n = normalize(n + rindStyle.w * (vec3(fbm(q * 41.0 + 3.1), fbm(q * 43.0 + 7.7), fbm(q * 39.0 + 1.3)) - 0.5));
  // a weathered skin: the rind's tint, mottled and pitted; no band colour shows through
  float pn = fbm(q * 90.0 + 11.0);
  float pits = smoothstep(0.62, 0.78, pn);
  float stain = fbm(p * 7.0 + rindSeed + 5.0);
  vec3 tint = srgb2lin(rindTint);
  // the crust's grain, after the owner's own photos (lessons only): a strong light and
  // dark grain at two scales (the bump's and the pit noise's), pale rims round the pits,
  // and zones where the stain noise makes one part of a stone rougher than another. No
  // noise of its own. Neutral (0.75, 0, 0, 0) gives the earlier crust. Effective, by eye.
  float zone = 1.0 + rindGrain.w * (2.0 * smoothstep(0.35, 0.65, stain) - 1.0);
  // a pale ring inside the larger pits, round a dark centre (the pits' high tail: small,
  // roundish blobs); zones only soften pits, never deepen them
  float ring = smoothstep(0.66, 0.7, pn) * (1.0 - smoothstep(0.72, 0.76, pn));
  float fine = vnoise(q * 500.0 + 2.7); // the finest grain: one octave (an fbm of its own cost 0.7 s of compile)
  vec3 c = tint * max(0.925 + rindGrain.x * zone * (bump - 0.5), 0.2) * (1.0 + rindGrain.y * zone * (fine - 0.5))
    * mix(vec3(1.0), vec3(1.12, 0.96, 0.82), stain) * (1.0 - rindVar.x * min(zone, 1.0) * pits * (1.0 - rindGrain.z * ring)) * (1.0 + rindGrain.z * ring);
  // a patina in patches (a dark varnish, a pale crust or rust), from the stain's own
  // noise: no noise of its own (each costs compile time). Effective, by eye.
  c = mix(c, srgb2lin(patina) * (0.7 + 0.6 * bump), rindVar.z * smoothstep(0.35, 0.6, stain));
  // specks of a second colour (green-grey, white, rust) in the pit noise's low tail
  c = mix(c, srgb2lin(speck.rgb) * (0.8 + 0.4 * bump), speck.a * smoothstep(0.3, 0.24, pn));
  // no husk (skinStone 1): the stone's own colours (the volume's stand-ins, two voxels
  // in, clear of the surface's blend), unpolished: a little paler and duller where
  // worn, finely pitted. An illustration; strength weather (effective). Blended, not
  // branched: a branch here cost 1.5 s of shader compile on a cold first load.
  vec3 vox = 2.0 * box / dims;
  vec3 s = srgb2lin(texture(vol, tc(p + normalize(g + 1e-6) * 2.0 * vox)).rgb) * skinGain;
  float lum = dot(s, vec3(0.2126, 0.7152, 0.0722));
  vec3 worn = mix(s, vec3(lum), 0.3) * 0.85 + 0.06 * vec3(0.95, 0.9, 0.84);
  vec3 own = mix(s, worn, weather) * (1.0 + 0.3 * weather * (bump - 0.5)) * (1.0 - 0.35 * weather * pits);
  // frosted (a water-worn pebble of translucent stone): its colour under a thin veil,
  // fine-grained, hardly pitted (effective, by eye). Translucent: the colour seen is the
  // body's, from deeper in, not the paler rim's.
  vec3 gin = normalize(g + 1e-6) * vox;
  // worn through (rindStyle.x below 9): where the stain noise, leaning to one side by
  // the cap, passes the threshold, the rind is gone and the agate's own bands show,
  // ground deeper the further from the rind's edge (so they run as contours parallel to
  // it, as on a water-worn stone), with a soft sheen, pocked; a darker line at the
  // rind's edge. Such a stone's one deep sample is taken there instead of mid-depth (a
  // second fetch cost 0.5 s of shader compile); no noise of its own. Effective, by eye
  // (reference photos).
  vec3 capDir = normalize(sin(rindSeed * 1.7) + 1e-3);
  float lean = stain + rindStyle.y * dot(n0, capDir) - rindStyle.x; // above 0: worn through
  float wear = smoothstep(-0.025, 0.025, lean);
  // a stone with a centre is ground only to its outer bands (rindExtra.x, the owner's
  // word: a centre seldom shows on an unpolished stone)
  float ground = min(3.0 + 4.0 * bump + 14.0 * clamp(lean * 7.0, 0.0, 1.0), rindExtra.x); // deeper reached the quartz centres (dark stand-ins)
  vec4 dt = texture(vol, tc(p + gin * mix(min(12.0, rindExtra.x), ground, step(rindStyle.x, 8.0))));
  vec3 deep = srgb2lin(dt.rgb) * skinGain; // one sample, mid-depth (or ground)
  vec3 veil = mix(deep, vec3(dot(deep, vec3(0.2126, 0.7152, 0.0722))), 0.1) + 0.012 * vec3(0.96, 0.94, 0.9); // in linear light: a little lifts dark reds a lot
  vec3 frosted = veil * (1.0 + 0.12 * (bump - 0.5)); // reuses the bump: an fbm of its own cost 0.7 s of shader compile
  own = mix(own, frosted, frost);
  // a window: where the recipe has one, the rind is worn through in patches and the
  // stone's own colour shows, frosted and darker (translucent: light goes in), in
  // patches from the stain's noise again
  c = mix(c, frosted * 0.6, rindVar.w * smoothstep(0.58, 0.62, stain));
  // small windows (chips): on some stones the crust is chipped in a few small spots, the
  // stone's own colour showing, frosted, under a pale broken edge; from the bump's high
  // tail where the stain is high (no noise of its own). Effective, by eye (the owner's
  // own photos, lessons only).
  float chipAt = rindExtra.y * smoothstep(0.56, 0.6, stain);
  float chip = chipAt * smoothstep(rindExtra.z, rindExtra.z + 0.015, bump);
  float chipEdge = chipAt * smoothstep(rindExtra.z - 0.06, rindExtra.z - 0.01, bump) * (1.0 - chip);
  c = mix(c * (1.0 + 0.6 * chipEdge), frosted * 0.55, chip);
  // the worn face: where the ground sample reaches a hollow centre, the outer layer shows
  vec3 band = mix(s, deep, smoothstep(0.3, 0.7, dt.a));
  vec3 worn2 = band * (1.0 + 0.15 * (bump - 0.5)) * (1.0 - 0.3 * pits);
  c = mix(c, worn2, wear) * (1.0 - 0.9 * wear * (1.0 - wear));
  c = mix(c, own, skinStone);
  float bare = max(skinStone, max(wear, chip));
  float amb = mix(0.12, 0.3, bare), dfk = mix(0.95, 0.75, bare);
  vec3 L = normalize(vec3(-0.4, 0.8, 0.6));
  float dif = max(dot(n, L), 0.0);
  float rim = pow(1.0 - max(dot(n, -rd), 0.0), 3.0);
  vec3 col = c * (amb + dfk * dif) + rim * 0.06 * vec3(1.0, 0.92, 0.8);
  // a soft sheen where worn through; glints on a crystalline crust
  float spec = max(dot(reflect(rd, n), L), 0.0);
  float s16 = spec * spec; s16 *= s16; s16 *= s16; s16 *= s16; // spec^16 without pow
  col += wear * (1.0 - skinStone) * 0.08 * s16 * vec3(1.0, 0.97, 0.92);
  col += rindStyle.z * (1.0 - wear) * 1.5 * (s16 * s16 * s16 * s16) * smoothstep(0.6, 0.75, bump) * vec3(1.0, 0.98, 0.94);
  col *= mix(1.0, 0.22, light);
  // the kerf: a thin line of lamp light where the blade meets the skin
  float k = abs(dot(p, nrm) - cutD);
  col += sawGlow * vec3(0.94, 0.62, 0.25) * (exp(-k / 0.0035) * 1.6 + exp(-k / 0.02) * 0.12);
  return col;
}

void main() {
  vec2 q = ((uv * 2.0 - 1.0) * vec2(aspect.x, 1.0) - shift) * aspect.y;
  vec3 ro = (invView * vec4(0, 0, 0, 1)).xyz;
  vec3 rd = normalize((invView * vec4(q, -1.0, 0.0)).xyz);

  // half A in place
  vec3 pA, nA; float eA, fA;
  vec2 hA = march(ro, rd, -1.0, pA, eA, nA, fA);
  // half B: the ray in B's own frame (undo the opening rotation)
  vec3 roB = rot(ro - hingeP, hingeA, -openA) + hingeP;
  vec3 rdB = rot(rd, hingeA, -openA);
  vec3 pB, nB; float eB, fB;
  vec2 hB = march(roB, rdB, 1.0, pB, eB, nB, fB);

  // The edges' anti-aliasing (the canvas is drawn below the screen's resolution, so a
  // hard hit-or-miss edge shows as steps): a ray that misses a half within a pixel of
  // it covers part of the pixel, by its distance from the surface over the pixel's
  // size there, and takes the colour of the point it passed closest.
  bool hitA = hA.x < 1e8, hitB = hB.x < 1e8;
  float tA = hitA ? hA.x : dot(nA - ro, rd), tB = hitB ? hB.x : dot(nB - roB, rdB);
  float aA = hitA ? 1.0 : cover(eA, nA, tA);
  float aB = hitB ? 1.0 : cover(eB, nB, tB);
  vec3 qA = hitA ? pA : nA, qB = hitB ? pB : nB;
  bool faceA = hitA ? hA.y == 1.0 : fA > 0.5;
  bool faceB = hitB ? hB.y == 1.0 : fB > 0.5;

  // the nearer half over the farther
  bool aFirst = tA <= tB;
  vec3 cA = vec3(0.0), cB = vec3(0.0);
  if (aA > 0.0 && (aFirst || aB < 1.0)) cA = faceA ? shadeFace(qA, nrm, qA, rd, nrm, tA) : shadeRind(qA, rd);
  if (aB > 0.0 && (!aFirst || aA < 1.0)) {
    if (faceB) {
      // half B's face in world space: turned back by the opening
      vec3 nw = rot(-nrm, hingeA, openA);
      vec3 pw = rot(qB - hingeP, hingeA, openA) + hingeP;
      cB = shadeFace(qB, -nrm, pw, rd, nw, tB);
    } else cB = shadeRind(qB, rdB);
  }
  float a1 = aFirst ? aA : aB, a2 = (aFirst ? aB : aA) * (1.0 - a1);
  vec3 col = (aFirst ? cA : cB) * a1 + (aFirst ? cB : cA) * a2;
  float alpha = a1 + a2;
  outColor = vec4(lin2srgb(alpha > 0.0 ? col / alpha : col), alpha);
}`;function xt(e,t,n){let r=e.createShader(t);if(e.shaderSource(r,n),e.compileShader(r),!e.getShaderParameter(r,e.COMPILE_STATUS))throw Error(e.getShaderInfoLog(r)??`shader`);return r}var St=e=>{let t=Math.hypot(...e);return[e[0]/t,e[1]/t,e[2]/t]},Ct=(e,t)=>[e[1]*t[2]-e[2]*t[1],e[2]*t[0]-e[0]*t[2],e[0]*t[1]-e[1]*t[0]];async function wt(e){let t=await fetch(e);if(!t.ok||!t.body)throw Error(`${e}: ${t.status}`);return new Response(t.body.pipeThrough(new DecompressionStream(`gzip`))).arrayBuffer()}var Tt=e=>new Promise((t,n)=>{let r=new Image;r.onload=()=>t(r),r.onerror=n,r.src=e}),Et=null;function Dt(){if(Et===null)try{let e=document.createElement(`canvas`).getContext(`webgl2`);Et=!!e,e?.getExtension(`WEBGL_lose_context`)?.loseContext()}catch{Et=!1}return Et}function Ot(e){let t=e.meta.face_map,n=e.faces?.look;if(!t||!n||!n.naturalWidth)return[1,1,1];let r=Math.max(1,Math.round(256*n.naturalHeight/n.naturalWidth)),i=document.createElement(`canvas`);i.width=256,i.height=r;let a=i.getContext(`2d`,{willReadFrequently:!0});if(!a)return[1,1,1];a.drawImage(n,0,0,256,r);let o=a.getImageData(0,0,256,r).data,s=e=>(e/255)**2.2,[c,l]=e.meta.dims,u=e.meta.cut_index,d=[0,0,0],f=[0,0,0];for(let n=0;n<l;n+=2)for(let i=0;i<c;i+=2){let a=((u*l+n)*c+i)*4;if(e.rgba[a+3]<128)continue;let p=(i+.5)/c*t[0]+t[1],m=(n+.5)/l*t[2]+t[3];if(p<0||p>1||m<0||m>1)continue;let h=(Math.min(r-1,Math.floor((1-m)*r))*256+Math.min(255,Math.floor(p*256)))*4;for(let t=0;t<3;t++)d[t]+=s(o[h+t]),f[t]+=s(e.rgba[a+t])}return[0,1,2].map(e=>f[e]>0?Math.min(3,Math.max(.33,d[e]/f[e])):1)}async function kt(e){let t=await fetch(`${e}.json`);if(!t.ok)throw Error(`${e}.json: ${t.status}`);let n=await t.json(),[r,i]=await Promise.all([wt(`${e}.rgba.gz`),wt(`${e}.t.gz`)]),a=null;if(n.face_map)try{let[t,n]=await Promise.all([Tt(`${e}-face-look.webp`),Tt(`${e}-face-lit.webp`)]);a={look:t,lit:n,polish:await Tt(`${e}-face-polish.webp`).catch(()=>null)}}catch{a=null}return{meta:n,rgba:new Uint8Array(r),t:new Uint8Array(i),faces:a}}var At=`vol.trans.box.dims.invView.aspect.nrm.cutD.openA.hingeP.hingeA.light.time.rindTint.skinStone.frost.skinGain.rindVar.rindSeed.patina.rindStyle.rindGrain.rindExtra.speck.weather.shift.faceLook.faceLit.faceMap.faceMix.litOn.sawGlow.facePolish.pxH`.split(`.`),jt=class{canvas;box;dims;meta;yaw;pitch;dist;cut=0;open=0;openTarget=0;light=0;lightTarget=0;spin;rindTint;skin;rind;weather=.5;scale;shift;touched=!1;faceMix=0;sawOn=1;res=gt(window.devicePixelRatio||1);onframe=null;gl;u={};cut0;faceMap;sawFaces=[];faceNow=null;faceTex=[];rgba;sawSet=[0,0];running=!0;asleep=!1;onScreen=!0;held=!1;last=null;frames=[];settle=10;t0=performance.now();off=[];constructor(e,t,n={}){this.canvas=e;let r=e.getContext(`webgl2`,{premultipliedAlpha:!1,antialias:!1,alpha:!0});if(!r)throw Error(`WebGL2 unavailable`);this.gl=r,this.rgba=t.rgba;let i=r.createProgram();if(r.attachShader(i,xt(r,r.VERTEX_SHADER,yt)),r.attachShader(i,xt(r,r.FRAGMENT_SHADER,bt)),r.linkProgram(i),!r.getProgramParameter(i,r.LINK_STATUS))throw Error(r.getProgramInfoLog(i)??`link`);r.useProgram(i);let a=r.createBuffer();r.bindBuffer(r.ARRAY_BUFFER,a),r.bufferData(r.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),r.STATIC_DRAW);let o=r.getAttribLocation(i,`pos`);r.enableVertexAttribArray(o),r.vertexAttribPointer(o,2,r.FLOAT,!1,0,0);for(let e of At)this.u[e]=r.getUniformLocation(i,e);let[s,c,l]=t.meta.dims,u=Math.max(s,c,l);this.box=[s/u/2,c/u/2,l/u/2],this.dims=[s,c,l],this.meta=t.meta,this.tex(0,r.RGBA8,r.RGBA,t.rgba,s,c,l),this.tex(1,r.R8,r.RED,t.t,s,c,l),r.uniform1i(this.u.vol,0),r.uniform1i(this.u.trans,1),r.uniform1i(this.u.faceLook,2),r.uniform1i(this.u.faceLit,3),this.faceMap=t.meta.face_map?[...t.meta.face_map]:[1,0,1,0],r.uniform1i(this.u.facePolish,4),t.faces&&this.sawFaces.push({atMm:0,...t.faces}),this.useFace(this.sawFaces[0]??null),r.uniform3fv(this.u.skinGain,Ot(t)),this.yaw=n.yaw??-.55,this.pitch=n.pitch??.42,this.dist=n.dist??2.05,this.cut0=((t.meta.cut_index+.5)/l-.5)*2*this.box[2],this.spin=n.spin??!0,this.rindTint=n.rindTint??[.46,.4,.34],this.skin=n.skin??`rind`,this.rind=n.rind??ge,this.scale=n.scale??.62,this.shift=n.shift??[0,0],this.bindInput(),this.resize();let d=()=>this.resize();if(window.addEventListener(`resize`,d),this.off.push(()=>window.removeEventListener(`resize`,d)),this.loop=e=>{this.running&&(this.held||!this.onScreen?(this.asleep=!0,this.last=null):(this.frame(e),requestAnimationFrame(this.loop)))},requestAnimationFrame(this.loop),`IntersectionObserver`in window){let t=new IntersectionObserver(e=>{this.onScreen=e.some(e=>e.isIntersecting),this.wake()});t.observe(e),this.off.push(()=>t.disconnect())}}loop;set paused(e){this.held=e,this.wake()}get paused(){return this.held}wake(){this.asleep&&this.running&&!this.held&&this.onScreen&&(this.asleep=!1,requestAnimationFrame(this.loop))}tex(e,t,n,r,i,a,o){let s=this.gl;s.activeTexture(s.TEXTURE0+e),s.bindTexture(s.TEXTURE_3D,s.createTexture()),s.pixelStorei(s.UNPACK_ALIGNMENT,1),s.texImage3D(s.TEXTURE_3D,0,t,i,a,o,0,n,s.UNSIGNED_BYTE,r);for(let e of[s.TEXTURE_MIN_FILTER,s.TEXTURE_MAG_FILTER])s.texParameteri(s.TEXTURE_3D,e,s.LINEAR);for(let e of[s.TEXTURE_WRAP_S,s.TEXTURE_WRAP_T,s.TEXTURE_WRAP_R])s.texParameteri(s.TEXTURE_3D,e,s.CLAMP_TO_EDGE)}tex2d(e,t,n=!1){let r=this.gl;r.activeTexture(r.TEXTURE0+e),this.faceTex[e]&&r.deleteTexture(this.faceTex[e]),this.faceTex[e]=r.createTexture(),r.bindTexture(r.TEXTURE_2D,this.faceTex[e]),r.pixelStorei(r.UNPACK_FLIP_Y_WEBGL,!0),n&&r.pixelStorei(r.UNPACK_COLORSPACE_CONVERSION_WEBGL,r.NONE),t?r.texImage2D(r.TEXTURE_2D,0,r.RGB8,r.RGB,r.UNSIGNED_BYTE,t):r.texImage2D(r.TEXTURE_2D,0,r.RGB8,1,1,0,r.RGB,r.UNSIGNED_BYTE,new Uint8Array(n?[255,255,255]:[0,0,0])),r.pixelStorei(r.UNPACK_FLIP_Y_WEBGL,!1),r.pixelStorei(r.UNPACK_COLORSPACE_CONVERSION_WEBGL,r.BROWSER_DEFAULT_WEBGL),n||r.generateMipmap(r.TEXTURE_2D),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_MIN_FILTER,n?r.LINEAR:r.LINEAR_MIPMAP_LINEAR),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_MAG_FILTER,r.LINEAR),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_WRAP_S,r.CLAMP_TO_EDGE),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_WRAP_T,r.CLAMP_TO_EDGE)}resize(){let e=this.res,t=this.canvas.getBoundingClientRect();this.canvas.width=Math.max(2,Math.round(t.width*e)),this.canvas.height=Math.max(2,Math.round(t.height*e)),this.frames=[],this.settle=10}bindInput(){let e=this.canvas,t=null,n=!1,r=!1;e.addEventListener(`pointerdown`,i=>{t={x:i.clientX,y:i.clientY,yaw:this.yaw,pitch:this.pitch},n=!1,r=i.pointerType===`touch`&&getComputedStyle(e).touchAction.includes(`pan-y`)}),e.addEventListener(`pointermove`,i=>{if(t){if(!n){let a=Math.abs(i.clientX-t.x),o=Math.abs(i.clientY-t.y);if(r?a<10||a<o:Math.hypot(a,o)<4)return;n=!0,e.setPointerCapture(i.pointerId),this.spin=!1,this.touched=!0}this.yaw=t.yaw-(i.clientX-t.x)*.0045,this.pitch=Math.max(-1.45,Math.min(1.45,t.pitch+(i.clientY-t.y)*.0045))}});let i=()=>{t=null};e.addEventListener(`pointerup`,i),e.addEventListener(`pointercancel`,i),e.hasAttribute(`tabindex`)||(e.tabIndex=0),e.addEventListener(`keydown`,e=>{let t=e.shiftKey?.35:.12;if(e.key===`ArrowLeft`)this.yaw+=t;else if(e.key===`ArrowRight`)this.yaw-=t;else if(e.key===`ArrowUp`)this.pitch=Math.max(-1.45,this.pitch-t);else if(e.key===`ArrowDown`)this.pitch=Math.min(1.45,this.pitch+t);else if(e.key===`+`||e.key===`=`)this.dist=Math.max(1.2,this.dist/1.12);else if(e.key===`-`||e.key===`_`)this.dist=Math.min(4,this.dist*1.12);else return;e.preventDefault(),this.spin=!1,this.touched=!0}),e.addEventListener(`wheel`,e=>{e.preventDefault(),this.dist=Math.max(1.2,Math.min(4,this.dist*Math.exp(e.deltaY*.001)))},{passive:!1})}setCut(e){this.cut=e/(this.meta.voxel_mm*Math.max(...this.dims)),this.sawSet=[this.cut,e]}get cutMm(){return this.cut===this.sawSet[0]?this.sawSet[1]:this.cut*this.meta.voxel_mm*Math.max(...this.dims)}get faceReachMm(){return 1.5*this.meta.voxel_mm}sawMeetsStone(){let[e,t,n]=this.dims,r=Math.round(this.meta.cut_index+this.cutMm/this.meta.voxel_mm);if(r<0||r>=n)return!1;let i=this.rgba;for(let n=r*t*e*4+3,a=(r+1)*t*e*4;n<a;n+=4)if(i[n]>127)return!0;return!1}facesAt(){return this.sawFaces.map(e=>e.atMm)}addFace(e){this.sawFaces=this.sawFaces.filter(t=>Math.abs(t.atMm-e.atMm)>.001),this.sawFaces.push(e),this.faceNow&&!this.sawFaces.includes(this.faceNow)&&(this.faceNow=null),this.pickFace()}useFace(e){this.faceNow=e,this.tex2d(2,e?.look),this.tex2d(3,e?.lit??void 0),this.tex2d(4,e?.polish??void 0,!0)}pickFace(){let e=this.cutMm,t=null;for(let n of this.sawFaces)(!t||Math.abs(e-n.atMm)<Math.abs(e-t.atMm))&&(t=n);t&&t!==this.faceNow&&(Math.abs(e-t.atMm)<this.faceReachMm||!this.faceNow)&&this.useFace(t)}cutRangeMm(){return this.box[2]*Math.max(...this.dims)*this.meta.voxel_mm}frame(e){let t=this.gl,n=e-(this.last??e),r=Math.min(.05,n/1e3);this.last=e,this.measure(n),this.spin&&(this.yaw+=r*.12);let i=1-Math.exp(-r*3.2);this.open+=(this.openTarget-this.open)*i,this.light+=(this.lightTarget-this.light)*(1-Math.exp(-r*2.4));let a=Math.cos(this.yaw),o=Math.sin(this.yaw),s=Math.cos(this.pitch),c=Math.sin(this.pitch),l=this.box[0]*1.04,u=[this.open*l,0,0],d=this.canvas.width/this.canvas.height,f=.8*(1.05+.95*this.open)/Math.max(d,.3),p=this.dist*Math.max(1+.6*this.open,f),m=[u[0]+p*o*s,u[1]+p*c,u[2]+p*a*s],h=St([u[0]-m[0],u[1]-m[1],u[2]-m[2]]),g=St(Ct(h,[0,1,0])),_=Ct(g,h),v=new Float32Array([...g,0,..._,0,-h[0],-h[1],-h[2],0,...m,1]),y=this.cut0+this.cut,b=[l,0,y];t.viewport(0,0,this.canvas.width,this.canvas.height),t.uniform3fv(this.u.box,this.box),t.uniform3fv(this.u.dims,this.dims),t.uniformMatrix4fv(this.u.invView,!1,v);let x=Math.tan(.31)*(1/this.scale)*.62;t.uniform2f(this.u.aspect,d,x),t.uniform3fv(this.u.nrm,[0,0,1]),t.uniform1f(this.u.cutD,y),t.uniform1f(this.u.openA,this.open*Math.PI),t.uniform3fv(this.u.hingeP,b),t.uniform3fv(this.u.hingeA,[0,1,0]),t.uniform1f(this.u.light,this.light),t.uniform1f(this.u.time,(e-this.t0)/1e3),t.uniform3fv(this.u.rindTint,this.rind.crust??this.rindTint),t.uniform1f(this.u.skinStone,this.skin===`rind`?0:1),t.uniform1f(this.u.frost,+(this.skin===`frosted`));let S=this.rind;t.uniform4f(this.u.rindVar,S.pits,S.scale,S.patinaAmt,S.window),t.uniform3fv(this.u.rindSeed,S.seed),t.uniform3fv(this.u.patina,S.patina),t.uniform4f(this.u.rindStyle,S.worn,S.cap,S.sparkle,S.relief),t.uniform4fv(this.u.speck,S.speck),t.uniform4fv(this.u.rindGrain,S.grain),t.uniform4fv(this.u.rindExtra,S.extra),t.uniform1f(this.u.weather,this.weather),t.uniform2fv(this.u.shift,this.shift),t.uniform4fv(this.u.faceMap,this.faceMap),this.pickFace();let C=this.faceNow;this.faceMix=C?Math.max(0,1-Math.abs(this.cutMm-C.atMm)/this.faceReachMm):0,t.uniform1f(this.u.faceMix,this.faceMix),t.uniform1f(this.u.litOn,+!!C?.lit),t.uniform1f(this.u.sawGlow,Math.max(0,1-this.open*4)*this.sawOn),t.uniform1f(this.u.pxH,this.canvas.height),t.drawArrays(t.TRIANGLES,0,3),this.onframe?.(this)}measure(e){if(e<=0||e>1e3||Math.abs(this.open-this.openTarget)>.005){this.frames=[];return}if(this.settle>0){this.settle--;return}if(this.frames.push(e),this.frames.length<45)return;let t=vt(this.res,window.devicePixelRatio||1,this.frames);this.frames=[],t<this.res&&(this.res=t,this.resize())}destroy(){this.running=!1;for(let e of this.off)e();this.gl.getExtension(`WEBGL_lose_context`)?.loseContext()}};function Mt(){let e=``;for(let t=0;t<=40;t++)e+=`<i class="${t%5==0?`major`:``}" style="top:${t/40*100}%"></i>`;return`<div class="rail" aria-label="Where the saw cuts">
    <span class="cap top eyebrow">Saw</span>
    <span class="track"></span><span class="ticks">${e}</span>
    <span class="blade" role="slider" tabindex="0" aria-label="Where the saw cuts, in millimeters from the middle" aria-orientation="vertical"></span>
    <span class="readout num"></span>
  </div>`}function Nt(e,t){let n=e.querySelector(`.rail`),r=n.querySelector(`.blade`),i=n.querySelector(`.readout`),a=t.cutRangeMm()*.82;r.setAttribute(`aria-valuemin`,(-a).toFixed(1)),r.setAttribute(`aria-valuemax`,a.toFixed(1));let o=0,s=()=>{let e=.5-o/(2*a);r.style.top=`${e*100}%`,i.style.top=`${e*100}%`,i.textContent=`${o>=0?`+`:`−`}${Math.abs(o).toFixed(1)} mm`,r.setAttribute(`aria-valuenow`,o.toFixed(1)),r.setAttribute(`aria-valuetext`,i.textContent),t.setCut(o)},c=!1,l=e=>{let t=n.getBoundingClientRect();o=(.5-Math.min(1,Math.max(0,(e-t.top)/t.height)))*2*a,s()};return n.addEventListener(`pointerdown`,e=>{let t=e.target.dataset?.mm;t===void 0?(c=!0,n.setPointerCapture(e.pointerId),l(e.clientY)):(o=Number(t),s())}),n.addEventListener(`pointermove`,e=>c&&l(e.clientY)),n.addEventListener(`pointerup`,()=>c=!1),r.addEventListener(`keydown`,e=>{let t=e=>Math.max(-a,Math.min(a,e));if(e.key===`ArrowUp`||e.key===`ArrowRight`)o=t(o+.5);else if(e.key===`ArrowDown`||e.key===`ArrowLeft`)o=t(o-.5);else if(e.key===`PageUp`)o=t(o+a/5);else if(e.key===`PageDown`)o=t(o-a/5);else if(e.key===`Home`)o=a;else if(e.key===`End`)o=-a;else return;e.preventDefault(),s()}),s(),{set:e=>{o=Math.max(-a,Math.min(a,e)),s()},marks:e=>{for(let e of n.querySelectorAll(`.drawn`))e.remove();for(let t of e){if(Math.abs(t)>a)continue;let e=document.createElement(`button`);e.className=`drawn`,e.dataset.mm=String(t),e.style.top=`${(.5-t/(2*a))*100}%`;let r=`${t>=0?`+`:`−`}${Math.abs(t).toFixed(1)} mm`;e.title=t===0?`The stone's own cut`:`A full preview, ${r}`,e.addEventListener(`click`,()=>{o=t,s()}),e.setAttribute(`aria-label`,`Move the saw to ${t===0?`the stone's own cut`:`the full preview at ${r}`}`),n.append(e)}}}}var Pt=`#0b0a09`,Ft=`#ece4d6`,It=`#a39a8d`,Lt=`#f0b866`;function Rt(e){return new Promise((t,n)=>{let r=new Image;r.onload=()=>t(r),r.onerror=()=>n(Error(`The picture could not be read.`)),r.src=e})}function zt(e,t,n,r){let i=r/24;e.save(),e.lineWidth=1.1*i;for(let r=0;r<5;r++){let a=10.5-r*2.05;e.beginPath();for(let o=0;o<=96;o++){let s=o/96*Math.PI*2,c=1+(.13-r*.018)*Math.cos(3*s+.6)+.05*Math.sin(2*s+1.3),l=t+a*c*Math.cos(s)*i,u=n+a*c*Math.sin(s)*.92*i;o?e.lineTo(l,u):e.moveTo(l,u)}e.strokeStyle=`rgba(201, 191, 176, ${(1-r*.12).toFixed(2)})`,e.stroke()}e.beginPath(),e.arc(t+.4*i,n+.3*i,.95*i,0,Math.PI*2),e.fillStyle=Lt,e.fill(),e.restore()}async function Bt(e,t,n){let r=await Rt(t);await Promise.allSettled([document.fonts?.load(`500 13px "Archivo Variable"`),document.fonts?.load(`italic 400 20px "Newsreader Variable"`)]);let i=Math.round(Math.max(18,r.naturalWidth*.045)),a=Math.max(r.naturalWidth+2*i,480),o=r.naturalHeight+2*i+78,s=document.createElement(`canvas`);s.width=a,s.height=o;let c=s.getContext(`2d`);c.fillStyle=Pt,c.fillRect(0,0,a,o),c.drawImage(r,Math.round((a-r.naturalWidth)/2),i);let l=r.naturalHeight+2*i;return c.fillStyle=`rgba(236, 226, 210, 0.16)`,c.fillRect(i,l,a-2*i,1),zt(c,i+14,l+38,26),c.textBaseline=`alphabetic`,c.fillStyle=Ft,c.font=`italic 400 20px "Newsreader Variable", Georgia, serif`,c.fillText(n,i+38,l+36,a-2*i-180),c.fillStyle=It,c.font=`500 11px "Archivo Variable", "Segoe UI", system-ui, sans-serif`,c.fillText(`DRAWN BY NODULE, NOT FOUND · A QUICK PREVIEW`,i+38,l+56,a-2*i-50),c.textAlign=`right`,c.fillStyle=Ft,c.font=`500 13px "Archivo Variable", "Segoe UI", system-ui, sans-serif`,c.fillText(u(e.id),a-i,l+36),new Promise((e,t)=>s.toBlob(n=>n?e(n):t(Error(`The picture could not be made.`)),`image/png`))}async function Vt(e,t,n){let r=await Bt(e,t,n),i=URL.createObjectURL(r),a=document.createElement(`a`);a.href=i,a.download=`nodule-${e.id}-preview.png`,document.body.append(a),a.click(),a.remove(),setTimeout(()=>URL.revokeObjectURL(i),1e4)}var Ht=`a102-05`;function Ut(e,t){let n={rind:`outer skin illustrated`,worn:`outside: its own colors, worn finish illustrated`,frosted:`outside: its own colors, frosted finish illustrated`}[e.skin];if(e.open<.03)return`Whole stone · ${n}`;let r=e.faceMix>.98,i=[t?r?`Faces: the full preview of this cut`:`Faces: quick 3D colors, coarser than a full preview`:r?`Faces: the physical render of this cut`:`Faces: stand-in colors, off the rendered cut`];return!r&&e.light>.5&&i.push(`glow approximated`),i.push(n),i.join(` · `)}function Wt(e,t,n=!1){let r=``,i=e.onframe;e.onframe=e=>{i?.(e);let a=Ut(e,n);a!==r&&t&&(t.textContent=a,r=a)}}async function Gt(){let e=(await pe()).find(e=>e.id===Ht),t=document.createElement(`section`);return t.className=`threshold`,t.dataset.light=`0`,t.innerHTML=`
    <canvas class="stone" aria-label="A drawn agate in 3D. Drag, or use the arrow keys, to turn it."></canvas>
    <div class="halo"></div>
    <div class="loader" id="loader">${V(72)}<span class="eyebrow">Drawing the stone</span></div>
    <div class="title">
      <div class="eyebrow reveal" style="animation-delay:.2s">A cabinet of drawn agates</div>
      <h1 class="display reveal" style="animation-delay:.35s;margin-top:20px">The light<br>inside <em>stone.</em></h1>
      <p class="lede reveal" style="animation-delay:.6s">Nodule draws agates whole, in three dimensions, band by band. Saw one open anywhere, hold it to the light, or draw a stone no one has seen before.</p>
      <div class="doors reveal" style="animation-delay:.8s">
        <a class="btn primary" href="#/cabinet">Open the cabinet <span class="arrow">→</span></a>
        <a class="btn" href="#/make">Draw a new stone</a>
      </div>
    </div>
    <div class="instrument reveal" style="animation-delay:1.2s">${Mt()}</div>
    <div class="console reveal" style="animation-delay:1.3s">
      ${I(`light`)}
      <button class="btn" id="open">Close the stone</button>
    </div>
    <div class="label-card reveal" style="animation-delay:1.4s">
      <div class="no num">${u(Ht)}</div>
      <div class="what">${e?D(e.name):`A drawn agate`}${e?` · ${e.size_mm.toFixed(0)} mm`:``}</div>
      <span class="meta">Drawn, not found</span>
      <span class="meta" id="facenote" style="margin-top:4px"></span>
    </div>`,Jt(t,e?.summary??``,e?.look),t}function Kt(e,t){if(O(`#loader`,e)?.classList.add(`done`),e.classList.add(`no3d`),!t)return;let n=document.createElement(`img`);n.className=`still-stone`,n.alt=`A drawn agate, sawn open: the rendered face of its cut`,n.src=K(t),O(`.halo`,e)?.before(n)}function qt(e,t){if(innerWidth>900)return;let n=e.getBoundingClientRect(),r=(O(`.console`,e)?.getBoundingClientRect().bottom??n.top)-n.top,i=(O(`.title`,e)?.getBoundingClientRect().top??n.bottom)-n.top,a=Math.max(1,i-r);t.shift=[0,1-(r+i)/n.height],t.scale=.6*Math.min(1,a/(.42*n.height))}async function Jt(e,t,n){if(!Dt())return Kt(e,n);let r;try{r=await kt(K(`vol/${Ht}`))}catch(t){console.warn(t),Kt(e,n);return}if(!e.isConnected)return;let i=O(`canvas.stone`,e),a=innerWidth>900;O(`#loader`,e)?.classList.add(`done`);let o;try{o=new jt(i,r,{yaw:0,pitch:.42,dist:2.3,scale:.6,shift:a?[.38,-.04]:[0,.38],rindTint:je(r.meta.summary||t),skin:he(r.meta.summary||t),rind:Ae(Ht,r.meta.summary||t)})}catch(t){console.warn(t),Kt(e,n);return}P(()=>o.destroy()),qt(e,o);let s=()=>qt(e,o);addEventListener(`resize`,s),document.fonts?.ready.then(s),P(()=>removeEventListener(`resize`,s));let c=k().get(`still`);o.spin=!1,Nt(e,o).set(0);let l=matchMedia(`(prefers-reduced-motion: reduce)`).matches;o.cut=c||l?0:o.box[2]*1.2,l&&!c&&(o.open=o.openTarget=1),c&&(o.open=o.openTarget=c===`closed`?0:1,c===`lit`&&(o.light=o.lightTarget=1,e.dataset.light=`1`,O(`#light`,e).dataset.on=`1`));let u=performance.now(),d=!1;o.onframe=()=>{if(c||l)return;let e=(performance.now()-u)/1e3;if(e<3.6){let t=Math.min(1,Math.max(0,(e-1)/1.6));o.cut=(1-(1-(1-t)**3))*o.box[2]*1.2,e>2.7&&o.openTarget===0&&!d&&(o.openTarget=1)}o.touched||(o.yaw=.3*Math.sin(e*.22)*Math.min(1,e/6))},Wt(o,O(`#facenote`,e)),L(O(`#light`,e),t=>{o.lightTarget=t,e.dataset.light=String(t)});let f=O(`#open`,e);f.addEventListener(`click`,()=>{d=!0,o.openTarget=o.openTarget>.5?0:1,f.textContent=o.openTarget>.5?`Close the stone`:`Open the stone`})}async function Yt(e=``){let t=o.get(e)??await a.get(e).catch(()=>void 0);if(t&&k().has(`made`))return cn(t);let n=(await pe()).find(t=>t.id===e);return n?tn(n,(await me()).has(e)):t?cn(t):`#/make/${encodeURIComponent(e)}`}function Xt(e){return`<div class="column reveal" style="--n:${e.length};animation-delay:.15s" aria-label="The stone's colors">${e.map(e=>`<i style="background:${e}" title="${e}"></i>`).join(``)}</div>`}function Zt(e){return`<dl class="facts reveal" style="animation-delay:.25s">${e.map(([e,t])=>`<dt class="eyebrow">${e}</dt><dd>${D(t)}</dd>`).join(``)}</dl>`}var Qt=`<span class="eyebrow" style="color:var(--ash-2)">3D cut view: this browser cannot draw it (WebGL 2 is off)</span>`,$t=`<span class="eyebrow" style="color:var(--ash-2)">3D cut view: could not be drawn here</span>`;function en(e){return`<span class="eyebrow" style="color:var(--ash-2)">3D cut view: ${/^thunder-egg/.test(e)?`not drawn for thunder eggs (it would show the agate without its rock)`:`not built for this stone yet`}</span>`}function tn(e,t){let n=t&&Dt(),r=document.createElement(`section`);r.className=`folio`,r.dataset.light=`0`,r.dataset.mode=`face`,r.innerHTML=`
    <div class="stage">
      <img class="face look" src="${K(e.look)}" alt="The cut face of ${D(e.name)} in reflected light">
      <img class="face lit" src="${K(e.lit)}" alt="A 3 mm slice of the same stone, lit from behind">
      <canvas aria-label="The same stone in 3D. Drag, or use the arrow keys, to turn it."></canvas>
      ${n?`<div class="stage-rail">${Mt()}</div>`:``}
      <div class="stage-note meta" id="facenote"></div>
      <div class="controls">
        ${I(`slight`)}
        <span style="display:flex;gap:10px">
        ${n?`<button class="btn" id="openit" hidden>Close the stone</button><button class="btn" id="cutit">Saw it again <span class="arrow">→</span></button>`:t?Qt:en(e.summary)}
        </span>
      </div>
    </div>
    <aside>
      <div class="reveal">
        <div class="no num">${u(e.id)}</div>
        <h1 style="margin-top:12px">${D(e.name)}</h1>
      </div>
      ${Xt(e.palette)}
      ${Zt(w(e.summary,e.size_mm,e.type,e.traits))}
      <div class="provenance reveal" style="animation-delay:.35s">${U()}<div><strong>Drawn by Nodule.</strong> A made stone, shown for its look and rendered with light on a desktop graphics card. It is not a photograph, and nothing in it is evidence of how a real stone formed.</div></div>
      <div class="eyebrow recipe reveal" style="animation-delay:.45s">Recipe · <span class="num">${D(b(e.summary))}</span></div>
      <div class="actions reveal" style="animation-delay:.5s"><a class="btn" href="#/cabinet">← The cabinet</a><a class="btn quiet" href="#/make/${e.id}">Draw its preview here</a></div>
    </aside>`;let i=null;if(P(()=>i?.destroy()),L(O(`#slight`,r),e=>{r.dataset.light=String(e),i&&(i.lightTarget=e)}),n){let t=O(`#cutit`,r),n=O(`#openit`,r);t.addEventListener(`click`,async()=>{if(r.dataset.mode===`cut`)r.dataset.mode=`face`,t.innerHTML=`Saw it again <span class="arrow">→</span>`,n.hidden=!0,i&&(i.paused=!0);else{if(!i){t.disabled=!0;try{let t=await kt(K(`vol/${e.id}`));if(!r.isConnected)return;i=new jt(O(`.stage canvas`,r),t,{yaw:.35,pitch:.4,dist:2.2,spin:!1,rindTint:je(t.meta.summary),skin:he(t.meta.summary),rind:Ae(e.id,t.meta.summary)});let n=A()?Number(k().get(`wx`)??NaN):NaN;Number.isFinite(n)&&(i.weather=n);let a=A()?k().get(`skin`):null;(a===`rind`||a===`worn`||a===`frosted`)&&(i.skin=a),A()&&k().get(`rind`)===`neutral`&&(i.rind=ge)}catch(e){console.warn(e),t.insertAdjacentHTML(`afterend`,$t),t.remove(),n.remove();return}t.disabled=!1,i.lightTarget=Number(r.dataset.light),i.openTarget=1,Nt(r,i),Wt(i,O(`#facenote`,r)),k().get(`still`)===`cut`&&(i.open=i.openTarget=1,i.yaw=0,i.pitch=.3),n.addEventListener(`click`,()=>{i&&(i.openTarget=i.openTarget>.5?0:1,n.textContent=i.openTarget>.5?`Close the stone`:`Open the stone`)})}r.dataset.mode=`cut`,i.paused=!1,t.textContent=`Back to the rendered face`,n.hidden=!1}}),k().get(`still`)===`cut`&&setTimeout(()=>t.click(),50)}return r}function nn(e){if(/^thunder-egg/.test(e.summary))return`3D view: not drawn for thunder eggs yet (it would show the agate without its rock)`;if(e.library||ne())return`3D view: drawn on a desktop computer`;if(!Dt())return`3D view: this browser cannot draw it (WebGL 2 is off)`;if(!e.recipe_json)return`3D view: this stone was drawn before 3D views (draw it again for one)`;let t=navigator.deviceMemory;return t!==void 0&&t<4?`3D view: needs a computer with more memory`:null}function rn(e,t){let n=O(`#d3`,e),r=null,i=null,o=!1,s=0,l=!1,u=()=>{},d=!1,f=z.onHeld(()=>{d&&!o&&e.isConnected&&_()});P(()=>{f(),i?.destroy(),clearInterval(s),o&&z.cancel(),l&&z.stay(!1)});let p=(n,r,i)=>{let a=O(`#fullhere`,e),l=O(`#fullnote`,e),d=c(t.id);if(!d||!i.meta.face_map)return;on(t).then(t=>{t&&e.isConnected&&(n.addFace(t),r.marks(n.facesAt()))});let f=!1,p=``,m=()=>{let r=e.dataset.mode===`cut`&&n.open>.5&&!o&&!f&&n.faceMix<.98&&n.sawMeetsStone(),i=r?Be(t.times,z.heldId===t.id,h(),z.booted):null,s=r?`${i===null?``:Ve(i)}`:f?`drawing`:``;(s!==p||a.hidden!==!r)&&(p=s,a.hidden=!r,f||(l.hidden=!r,l.textContent=r?`Takes ${i===null?`from a few seconds to a few minutes`:Ve(i)}`:``))},h=()=>!!t.recipe_json&&it(t.id)!==``&&it(t.id)===g,g=``;z.generatorId().then(e=>g=e).catch(()=>{});let _=n.onframe;n.onframe=e=>{_?.(e),m()},u=m,a.addEventListener(`click`,async()=>{if(z.busy){X(`The stone maker is busy with another stone. Try again when it is done.`);return}let i=n.cutMm,c=Be(t.times,z.heldId===t.id,h(),z.booted);f=o=!0,a.hidden=!0,l.hidden=!1,l.innerHTML=`<span id="f3">Drawing a full preview…</span> <button class="btn quiet" id="stopface">Stop</button>`,O(`#stopface`,e).addEventListener(`click`,()=>z.cancel());let u=performance.now(),g=new Ie,_=`Drawing a full preview`,v=()=>{let t=O(`#f3`,e);if(!t)return;let n=c!==null&&c>10||performance.now()-u>1e4?E(g.current(performance.now())):``;t.textContent=`${_}… · ${T((performance.now()-u)/1e3)}${n?` · ${n}`:``}`};s=window.setInterval(v,500);try{let{face:a,seconds:o}=await z.face(d,i,t.recipe_json,h(),e=>{_=e.boot===`ready`?Fe(e.label||`Drawing a full preview`):e.boot?He[e.boot]:`Starting the stone maker`,e.boot===`ready`&&g.update(e.eta,performance.now()),v()});if(j()){let e=async e=>[...new Uint8Array(await crypto.subtle.digest(`SHA-256`,new TextEncoder().encode(e??``)))].map(e=>e.toString(16).padStart(2,`0`)).join(``).slice(0,16),n=Math.round((z.wasmBytes.at(-1)??0)/2**20);console.info(`face ${t.id} ${JSON.stringify({at:i,s:+o.toFixed(1),est:c,held:a.held,times:a.times,box:a.box,heap_mb:n,png:await e(a.png),masks:await e(a.masks),cutout:await e(a.cutout),px:await an(a.png),mpx:await an(a.masks)})}`)}if(!e.isConnected)return;if(!a.box)X(`The saw misses the stone there`);else{let[e,t]=await Promise.all([$(Z(a.png)),$(Z(a.masks))]);n.addFace({atMm:i,look:e,lit:null,polish:t}),r.marks(n.facesAt())}}catch(t){if(!e.isConnected)return;t instanceof ee||(/NOT_THIS_STONE/.test(String(t?.message))?X(`Nodule has changed since this stone was drawn, so its number now grows a different stone`):(console.warn(t),X(`The full preview could not be drawn`)))}finally{f=o=!1,clearInterval(s),l.textContent=``,p=`?`,m()}}),j()&&(globalThis.noduleSaw=e=>r.set(e))},m=a=>{r=a,d=!1,n.innerHTML=`<button class="btn" id="fullhere" hidden>Draw a full preview here</button><span class="eyebrow" id="fullnote" style="color:var(--ash-2)" hidden></span><button class="btn" id="openit" hidden>Close the stone</button><button class="btn" id="cutit">See it in 3D <span class="arrow">→</span></button>`;let o=O(`#cutit`,e),s=O(`#openit`,e);o.addEventListener(`click`,()=>{if(e.dataset.mode===`cut`)e.dataset.mode=`face`,o.innerHTML=`See it in 3D <span class="arrow">→</span>`,s.hidden=!0,i&&(i.paused=!0),u();else{if(!i){try{i=new jt(O(`.stage canvas`,e),a,{yaw:.35,pitch:.4,dist:2.2,spin:!1,rindTint:je(t.summary),skin:he(t.summary),rind:Ae(t.id,t.summary)})}catch(e){console.warn(e),n.innerHTML=$t;return}O(`.stage-rail`,e).hidden=!1,i.openTarget=1;let r=Nt(e,i);Wt(i,O(`#facenote`,e),!0),p(i,r,a),z.stay(l=!0),s.addEventListener(`click`,()=>{i&&(i.openTarget=i.openTarget>.5?0:1,s.textContent=i.openTarget>.5?`Close the stone`:`Open the stone`)})}e.dataset.mode=`cut`,i.paused=!1,o.textContent=`Back to the face`,s.hidden=!1}}),k().get(`still`)===`cut`&&setTimeout(()=>o.click(),50)},h=()=>Re(t.times,z.heldId===t.id),g=``,_=(t=g)=>{d=!0,g=t;let r=h();if(r!==null&&r>1200){n.innerHTML=`<span class="eyebrow" style="color:var(--ash-2)">3D view: this stone would take ${J(r)} here, too long for this computer</span>`;return}let i=r===null?`from under a minute to several minutes`:J(r);n.innerHTML=`${t?`<span class="eyebrow" style="color:var(--ash-2)">${t}</span>`:``}<button class="btn" id="build3d">Build its 3D view</button><span class="eyebrow" style="color:var(--ash-2)">Takes ${i} on this computer</span>`,O(`#build3d`,e).addEventListener(`click`,()=>void y())},v=(t,r)=>{let i=t.forecastS,a=ze(t.seconds,i,r);return a===`ask`?new Promise(t=>{n.innerHTML=`<span class="eyebrow">The rest takes ${J(i)} on this computer</span><button class="btn primary" id="go3d">Go on</button><button class="btn quiet" id="nogo3d">Not now</button>`,O(`#go3d`,e).addEventListener(`click`,()=>{n.innerHTML=`<span class="eyebrow" id="b3">Cutting it into slices…</span><button class="btn quiet" id="stop3d">Stop</button>`,O(`#stop3d`,e).addEventListener(`click`,()=>z.cancel()),t(!0)}),O(`#nogo3d`,e).addEventListener(`click`,()=>t(!1))}):Promise.resolve(a===`go`)},y=async()=>{if(z.busy){X(`The stone maker is busy with another stone. Try again when it is done.`);return}let r=c(t.id);if(!r)return;let i=h(),l=z.heldId===t.id;o=!0,d=!1,n.innerHTML=`<span class="eyebrow" id="b3">Starting the stone maker…</span><button class="btn quiet" id="stop3d">Stop</button>`,O(`#stop3d`,e).addEventListener(`click`,()=>z.cancel());let u=performance.now(),f=new Ie,p=`Starting the stone maker`,g=null,y=()=>{let t=O(`#b3`,e);if(!t)return;let n=E(f.current(performance.now()));t.textContent=`${p}… · ${T((performance.now()-u)/1e3)}${n?` · ${n}`:``}`};s=window.setInterval(y,500);try{let n=await z.volume(r,t.recipe_json,e=>{p=e.boot===`ready`?Fe(e.label||`Growing the stone`):e.boot?He[e.boot]:`Starting the stone maker`,e.boot===`ready`&&f.update(e.eta,performance.now()),y()},async e=>{e.forecastS>1200&&(g=e.seconds+e.forecastS);let t=await v(e,i);return p=`Cutting it into slices`,f=new Ie,f.update(e.forecastS,performance.now()),t});if(j()){let e=async e=>[...new Uint8Array(await crypto.subtle.digest(`SHA-256`,e))].map(e=>e.toString(16).padStart(2,`0`)).join(``).slice(0,16),r=Math.round((z.wasmBytes.at(-1)??0)/2**20);console.info(`3d ${t.id} ${JSON.stringify({s:+n.seconds.toFixed(1),dims:n.meta.dims,est:i,held:l,heap_mb:r,rgba:await e(n.rgba),t:await e(n.t)})}`)}if(!e.isConnected)return;lt(n,await z.generatorId().catch(()=>``));let o=ct(n);await a.get(t.id)&&await sn(t.id,o),m(o),O(`#cutit`,e)?.click()}catch(t){if(!e.isConnected)return;g===null?t instanceof ee?_(``):/NOT_THIS_STONE/.test(String(t?.message))?n.innerHTML=`<span class="eyebrow" style="color:var(--ash-2)">3D view: Nodule has changed since this stone was drawn, so its number now grows a different stone</span>`:(console.warn(t),_(`The 3D view could not be built`)):n.innerHTML=`<span class="eyebrow" style="color:var(--ash-2)">3D view: this stone would take ${J(g)} here, too long for this computer</span>`}finally{o=!1,clearInterval(s)}};return dt(t.id).then(t=>{e.isConnected&&(t?m(t):_(``))}),()=>r}async function an(e){let t=await $(Z(e)),n=document.createElement(`canvas`);n.width=t.naturalWidth,n.height=t.naturalHeight;let r=n.getContext(`2d`,{willReadFrequently:!0});r.drawImage(t,0,0);let i=r.getImageData(0,0,n.width,n.height).data;return[...new Uint8Array(await crypto.subtle.digest(`SHA-256`,i))].map(e=>e.toString(16).padStart(2,`0`)).join(``).slice(0,16)}var $=e=>new Promise((t,n)=>{let r=new Image;r.onload=()=>t(r),r.onerror=n,r.src=e});async function on(e){try{let t=await $(Z(e.png)),n=null;if(e.polish&&e.box){let r=await $(Z(e.polish)),i=document.createElement(`canvas`);i.width=t.naturalWidth,i.height=t.naturalHeight;let a=i.getContext(`2d`);a.fillStyle=`#000`,a.fillRect(0,0,i.width,i.height),a.drawImage(r,Math.max(0,e.box[0]-4),Math.max(0,e.box[1]-4)),n=await $(i.toDataURL(`image/png`))}return{atMm:0,look:t,lit:null,polish:n}}catch(e){return console.warn(e),null}}async function sn(e,t){try{await ut(e,t,await z.generatorId())}catch(e){ft(e)?X(`This device is out of room for the 3D view: it stays for this visit only`):console.warn(e)}}function cn(e){let{name:t,traits:n}=S(e.summary,e.type??null),r=document.createElement(`section`);r.className=`folio`,r.dataset.mode=`face`;let i=nn(e);r.innerHTML=`
    <div class="stage">
      <img class="face look" src="${Z(e.cutout)}" alt="The cut face of ${D(t)}, a quick preview drawn in this browser">
      <canvas aria-label="The same stone in 3D. Drag, or use the arrow keys, to turn it."></canvas>
      <div class="stage-rail" hidden>${Mt()}</div>
      <div class="stage-note meta" id="facenote"></div>
      <span class="scale eyebrow" id="scale"><i></i>10 mm</span>
      <div class="controls">
        <span class="tag lamp"><span class="dot"></span>Quick preview · drawn on this device</span>
        <span class="d3" id="d3" style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">${i?`<span class="eyebrow" style="color:var(--ash-2)">${i}</span>`:``}</span>
      </div>
    </div>
    <aside>
      <div class="reveal">
        <div class="no num">${u(e.id)}</div>
        <h1 style="margin-top:12px">${D(t)}</h1>
      </div>
      ${Xt(e.palette)}
      ${Zt(w(e.summary,e.size_mm,e.type,n))}
      <div class="provenance reveal" style="animation-delay:.35s">${U()}<div><strong>Drawn by Nodule, not found.</strong> A quick preview, grown in your browser: flat colors, no light passing through. It is not a photograph, and nothing in it is evidence of how a real stone formed.</div></div>
      <div class="eyebrow recipe reveal" style="animation-delay:.45s">Recipe · <span class="num">${D(b(e.summary))}</span></div>
      <div class="actions reveal" style="animation-delay:.5s">
        <button class="btn primary" id="keep">Keep in your drawer</button>
        <button class="btn" id="save">Save the picture</button>
        <button class="btn quiet" id="share">Share its number</button>
        <a class="btn quiet" href="#/drawer">Your drawer →</a>
      </div>
    </aside>`;let o=O(`img.face`,r);o.onload=()=>{o.classList.add(`made`),o.style.width=`min(${(o.naturalWidth*1.6).toFixed(0)}px, 84%)`,o.style.height=`min(${(o.naturalHeight*1.6).toFixed(0)}px, 76%)`;let t=o.getBoundingClientRect(),n=Math.min(t.width/o.naturalWidth,t.height/o.naturalHeight);O(`#scale i`,r).style.width=`${(10/e.mm_per_px*n).toFixed(1)}px`};let s=i?()=>null:rn(r,e),c=O(`#keep`,r);return a.get(e.id).then(e=>{e&&(c.textContent=`Remove from your drawer`,c.dataset.kept=`1`,c.classList.remove(`primary`))}),c.addEventListener(`click`,async()=>{if(c.dataset.kept)await a.remove(e.id),c.textContent=`Keep in your drawer`,delete c.dataset.kept,c.classList.add(`primary`),X(`Taken out of your drawer`);else{await a.keep(e),c.textContent=`Remove from your drawer`,c.dataset.kept=`1`,c.classList.remove(`primary`),X(`${u(e.id)} kept in your drawer`);let t=s();t&&await sn(e.id,t)}document.dispatchEvent(new CustomEvent(`drawer-changed`))}),O(`#share`,r).addEventListener(`click`,()=>void Ge(e.id)),O(`#save`,r).addEventListener(`click`,()=>{Vt(e,Z(e.cutout),t).catch(e=>X(`The picture could not be saved: ${String(e?.message??e)}`))}),r}var ln={"":{view:Gt,nav:`home`,title:`Nodule · the light inside stone`},cabinet:{view:Ne,nav:`cabinet`,title:`The cabinet · Nodule`},stone:{view:Yt,nav:`cabinet`,title:`A drawn stone · Nodule`},make:{view:Xe,nav:`make`,title:`Make a stone · Nodule`},drawer:{view:et,nav:`drawer`,title:`Your drawer · Nodule`},about:{view:le,nav:`about`,title:`About · Nodule`}};function un(){document.body.innerHTML=`
    <a class="skip" href="#view">Skip to content</a>
    <header class="top">
      <a class="wordmark" href="#/" aria-label="Nodule, home">${V(24)}Nodule</a>
      <nav class="nav" aria-label="Main">
        <a href="#/cabinet" data-route="cabinet">Cabinet</a>
        <a href="#/make" data-route="make">Make a stone</a>
        <a href="#/drawer" data-route="drawer">Drawer<span class="badge num" id="drawerCount" hidden></span></a>
        <a href="#/about" data-route="about">About</a>
      </nav>
      <div class="right"><span class="drawn eyebrow">${U()}Drawn, not found</span></div>
    </header>
    <main id="view" tabindex="-1"></main>
    <footer class="foot">
      <span class="eyebrow">${U()}Nodule · drawn, not found</span>
      <nav aria-label="More"><a class="eyebrow" href="#/about">About</a><a class="eyebrow" href="#/about/credits">Credits</a></nav>
    </footer>`,M()&&document.documentElement.classList.add(`still`),addEventListener(`scroll`,()=>O(`.top`)?.classList.toggle(`scrolled`,scrollY>40),{passive:!0}),document.addEventListener(`drawer-changed`,()=>void dn()),O(`.nav a[data-route="make"]`)?.addEventListener(`pointerenter`,()=>{ne()||z.warm().catch(()=>{})}),dn()}async function dn(){let e=await a.count().catch(()=>0),t=O(`#drawerCount`);t&&(t.hidden=e===0,t.textContent=String(e))}var fn=0;async function pn(){let e=++fn;F();let[t=``,n]=(location.hash.replace(/^#\/?/,``).split(`?`)[0]??``).split(`/`),r=ln[t]??ln[``];document.querySelectorAll(`.nav a`).forEach(e=>e.removeAttribute(`aria-current`));let i=t===`stone`&&location.hash.includes(`?made`)?`drawer`:r.nav;document.querySelector(`.nav a[data-route="${i}"]`)?.setAttribute(`aria-current`,`page`),document.title=r.title;let a=await r.view(n);if(e!==fn)return;if(typeof a==`string`){location.replace(a);return}let o=O(`#view`);o.replaceChildren(a),M()||window.scrollTo(0,0),mn||o.focus({preventScroll:!0}),mn=!1}var mn=!0;un(),addEventListener(`error`,e=>$e({error:`window: ${e.message}`})),addEventListener(`unhandledrejection`,e=>$e({error:`promise: ${String(e.reason)}`})),addEventListener(`hashchange`,()=>void pn()),j()&&(globalThis.noduleMaker=z),O(`a.skip`)?.addEventListener(`click`,e=>{e.preventDefault(),O(`#view`)?.focus()}),pn(),`serviceWorker`in navigator&&!new URLSearchParams(location.search).has(`nosw`)&&navigator.serviceWorker.register(`./sw.js`).then(hn).catch(e=>$e({error:`service worker: ${String(e)}`}));function hn(e){let t=navigator.serviceWorker,n=!!t.controller,r=e=>{if(!n||O(`.update`))return;let t=document.createElement(`div`);t.className=`update`,t.setAttribute(`role`,`status`),t.innerHTML=`<span>A new version of Nodule is ready.</span><button class="btn quiet" id="upLater">Later</button><button class="btn primary" id="upNow">Reload</button>`,document.body.append(t),O(`#upNow`,t).addEventListener(`click`,()=>e.postMessage({type:`skip-waiting`})),O(`#upLater`,t).addEventListener(`click`,()=>t.remove())};e.waiting&&r(e.waiting),e.addEventListener(`updatefound`,()=>{let t=e.installing;t?.addEventListener(`statechange`,()=>{t.state===`installed`&&r(t)})});let i=!1;t.addEventListener(`controllerchange`,()=>{if(!n||i)return;let e=()=>{if(z.busy)return void setTimeout(e,2e3);i=!0,location.reload()};e()}),document.addEventListener(`visibilitychange`,()=>{document.visibilityState===`visible`&&e.update().catch(()=>{})})}