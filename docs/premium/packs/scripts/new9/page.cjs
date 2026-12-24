const fs = require('fs');
const { data, NAMES } = require('./packs.cjs');
const SOUND = { 18: 'Grand ballroom waltz: strings, harpsichord and a glockenspiel run', 14: 'Koto in a Japanese scale, soft taiko and wind chimes', 15: 'New: champagne celebration with a cork pop, fizz, harp glissando, strings and celesta', 12: 'New: temple bells, a santoor melody over dhol and bursting fireworks', 8: 'Volcano rumble, war drums and a huge brass hit with sparks', 9: 'New: a kalimba melody echoing through deep water, sonar pings and bubbles', 6: 'New: synth riser, then a dance drop with a supersaw hook and pumping bass', 2: 'New: santoor and tabla raga over a tanpura drone, with bells', 16: 'New: pidugulu — five thunderbolts strike one after another: a tearing crack, a huge boom and a long roll, with storm wind' };
const order = ['theme', 'ring', 'badge', 'win', 'ticket', 'ludo', 'rush', 'biz', 'draw', 'show', 'spy'];
const wide = new Set(['ticket', 'rush']);
const sec = data.map(({ t, out }, i) => `<section id="t${t.no}" style="--a:${t.acc};--m:${t.metal[1]}">
<div class="hd"><span class="no">${String(t.no).padStart(2, '0')}</span><div><h2>${t.n}</h2><p>${t.d}</p></div>
<button class="play" data-s="n${t.no}_win.wav" aria-label="Play the ${t.n} winner sound">▶ Winner sound</button></div>
<p class="snd">${SOUND[t.no]}</p>
<div class="grid">${order.map((k) => `<figure class="${wide.has(k) ? 'w' : ''}">${out[k].s.replace(/ width="\d+" height="\d+"/, '')}<figcaption>${NAMES[k]}</figcaption></figure>`).join('')}</div></section>`).join('');
const nav = data.map(({ t }) => `<a href="#t${t.no}">${String(t.no).padStart(2, '0')} ${t.n}</a>`).join('');
fs.writeFileSync('packs/index.html', `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>9 new ultra packs</title>
<meta name="claude:search" content="Nine full premium theme packs for a Housie and party games app: for each theme the app screen, photo ring, name badge, winner card, Housie ticket, Home Run board, Colour Rush cards, Business board, Draw and Guess screen, card back and spy card, plus a playable winner sound. Like a skin or cosmetic pack catalogue.">
<style>
:root{color-scheme:dark}*{box-sizing:border-box;min-width:0}body{margin:0;background:#0a0910;color:#f3efe6;font:16px/1.5 'Segoe UI',system-ui,sans-serif;overflow-x:clip}
header{max-width:1240px;margin:auto;padding:28px 18px 6px}h1{margin:0 0 6px;font:700 32px/1.1 Georgia,serif}header p{margin:0;color:#b8b2a6;max-width:72ch}
nav{position:sticky;top:0;z-index:5;background:#0a0910e6;border-bottom:1px solid #2a2633;display:flex;gap:6px;overflow-x:auto;padding:10px 18px}nav a{flex:none;color:#e9e4d8;text-decoration:none;font-size:13px;padding:6px 10px;border-radius:999px;border:1px solid #3a3446}
section{max-width:1240px;margin:auto;padding:34px 18px 10px;border-bottom:1px solid #221f2a}
.hd{display:flex;gap:14px;align-items:center;flex-wrap:wrap}.no{background:var(--m);color:#120c06;font-weight:800;border-radius:12px;padding:4px 11px;font-size:17px}
h2{margin:0;font:700 26px/1.1 Georgia,serif}.hd p{margin:2px 0 0;color:#b8b2a6;font-size:14px}
.play{margin-left:auto;min-height:44px;padding:0 18px;border-radius:999px;border:1.5px solid var(--a);background:#16131e;color:#fff;font:700 15px 'Segoe UI';cursor:pointer}.play.on{background:var(--a);color:#120c06}.play:focus-visible{outline:2px solid #fff;outline-offset:2px}
.snd{margin:8px 0 14px;color:#cfc8ba;font-size:14px}
.grid{display:grid;align-items:start;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:16px}figure{margin:0;background:#121019;border:1px solid #26222f;border-radius:16px;padding:12px;display:flex;flex-direction:column;align-items:center;justify-content:space-between}
figure.w{grid-column:span 2}@media(max-width:480px){figure.w{grid-column:span 1}}
figure svg{width:100%;height:auto;max-height:420px}figcaption{margin-top:8px;font-size:14px;color:#d9d3c6;font-weight:600}
footer{max-width:1240px;margin:auto;padding:24px 18px 40px;color:#9c968b;font-size:14px}
</style></head><body>
<header><h1>9 new ultra packs</h1><p>Round 9: Diwali uses D147 (gold and ruby temple lamp); Home Run coin places now sit fully inside every corner shape. Round 8: Home Run boards rebuilt in the approved ultra style — dark board, a big shaped home in each corner (octagon, flower, cushion, scallop, studded ring, porthole, cut-corner, arch, diamond), clean path squares, metal safe squares, arrow start squares, jewelled middle and a dice tray; Molten Lava frames are ember gold-red instead of silver. Round 6: every Show card back redrawn like the approved ultra packs (big emblem in a polished ring, faint symbol pattern, corner symbols, name plate); Housie ticket symbols a bit smaller so they stay inside their squares; Molten Lava is now crimson ember with dark silver and the F04 flame. Symbols: Deep Glow O51 (sea turtle), Diwali D147 (temple lamp), Molten Lava F04 (crimson flame), Peacock P41 (tail mandala). Round 4: Rose Gold Luxe winner card and ticket also show the diamond ring on its own; Thunder Storm is now real thunderbolts. Round 3: Rose Gold Luxe ring and badge show the diamond ring on its own (no coin circle behind it). Molten Lava has a new solid flame with sparks. Deep Glow has a new symbol: a glowing pearl in an open shell. New winner sounds for Diwali, Deep Glow, Peacock and Thunder Storm. Tap ▶ to hear each pack.</p></header>
<nav>${nav}</nav>${sec}
<footer>Sounds are about 6 seconds long and play from this page.</footer>
<script>{let cur=null,btn=null;document.querySelectorAll('.play').forEach(b=>b.addEventListener('click',()=>{if(cur){cur.pause();btn.classList.remove('on');btn.textContent='▶ Winner sound';}if(btn===b){cur=null;btn=null;return;}const a=new Audio(b.dataset.s);cur=a;btn=b;b.classList.add('on');b.textContent='■ Stop';a.play().catch(()=>{b.classList.remove('on');b.textContent='▶ Winner sound';cur=null;btn=null;});a.onended=()=>{b.classList.remove('on');b.textContent='▶ Winner sound';cur=null;btn=null;};}));}</script>
</body></html>`);
console.log(fs.statSync('packs/index.html').size);
