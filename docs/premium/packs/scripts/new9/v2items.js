
  // ===== v2 (2026-12-24): rings, Business, Show back and Spy card at the approved ultra packs' level =====
  const D2 = `<linearGradient id="${id}en" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${t.hero[1]}"/><stop offset="1" stop-color="${t.page[0]}"/></linearGradient>
<radialGradient id="${id}gem" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff"/><stop offset=".35" stop-color="${t.acc}"/><stop offset="1" stop-color="${t.sa[2]}"/></radialGradient>
<radialGradient id="${id}coin" cx=".4" cy=".35" r=".75"><stop offset="0" stop-color="${t.hero[2]}"/><stop offset="1" stop-color="${t.page[0]}"/></radialGradient>
<linearGradient id="${id}bev" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></linearGradient>
<linearGradient id="${id}tile" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${t.hero[1]}"/><stop offset="1" stop-color="${t.page[0]}"/></linearGradient>
<linearGradient id="${id}paper" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FBF3DF"/><stop offset="1" stop-color="#E9D7AE"/></linearGradient>`;
  const svg2 = (W, H, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><defs>${defs}${D2}</defs>${body}</svg>`;
  // a big embossed coin: metal rim, bevel, a dark raised face and the symbol
  const coin = (x, y, rr, s = 1) => `<g transform="translate(${x} ${y})"><circle r="${rr * 1.7}" fill="${u('gl')}"/><g filter="url(#${id}sh)"><circle r="${rr + 5}" fill="${u('m')}"/></g><circle r="${rr + 5}" fill="${u('bev')}" opacity=".55"/><circle r="${rr + 1.5}" fill="none" stroke="${m[2]}" stroke-width="1.2"/>${Array.from({ length: 36 }, (_, i) => { const a = (i / 36) * Math.PI * 2; return `<circle cx="${Math.cos(a) * (rr + 3.2)}" cy="${Math.sin(a) * (rr + 3.2)}" r=".75" fill="${m[0]}" opacity=".9"/>`; }).join('')}<circle r="${rr}" fill="${u('coin')}"/><circle r="${rr}" fill="none" stroke="#000" stroke-opacity=".5" stroke-width="1"/><circle r="${rr - 2.5}" fill="none" stroke="${m[1]}" stroke-opacity=".5" stroke-width=".7"/></g>` + sym(x, y + rr * .04, (rr / 17) * .95 * s);
  const gem = (x, y, rr) => `<g transform="translate(${x} ${y})"><g filter="url(#${id}sh)"><circle r="${rr + 2.6}" fill="${u('m')}"/></g>${[0, 1, 2, 3, 4, 5].map((i) => { const a = (i / 6) * Math.PI * 2; return `<circle cx="${Math.cos(a) * (rr + 2.4)}" cy="${Math.sin(a) * (rr + 2.4)}" r="1.3" fill="${m[0]}"/>`; }).join('')}<circle r="${rr}" fill="${u('gem')}"/><path d="M${-rr * .45} ${-rr * .2} L0 ${-rr * .6} L${rr * .45} ${-rr * .2}" stroke="#fff" stroke-opacity=".7" stroke-width=".7" fill="none"/><circle cx="${-rr * .35}" cy="${-rr * .4}" r="${rr * .22}" fill="#fff" opacity=".85"/></g>`;
  // the wreath round the top of a ring: the theme's own pieces along the arc
  const wreath = (cx, cy, R) => {
    let o = '';
    const piece = (a, k, side) => {
      const x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R, rot = (a * 180) / Math.PI + 90, sc = 1 - k * .1;
      switch (t.orn) {
        case 'petals': return `<g transform="translate(${x} ${y}) rotate(${rot + side * 20}) scale(${sc})">${[0, 72, 144, 216, 288].map((d) => `<path d="M0 0 C-3.5 -4 -3 -9 0 -10 C3 -9 3.5 -4 0 0Z" transform="rotate(${d})" fill="${u('sa')}" stroke="${m[2]}" stroke-width=".4"/>`).join('')}<circle r="1.6" fill="${m[0]}"/></g>`;
        case 'feathers': return `<g transform="translate(${x} ${y}) rotate(${rot + side * 32}) scale(${sc * .9})"><path d="M0 4 C5 -4 5 -16 0 -26 C-5 -16 -5 -4 0 4Z" fill="${k % 2 ? u('m') : u('sa')}" stroke="#000" stroke-opacity=".3" stroke-width=".5"/><path d="M0 4 V-24" stroke="${m[2]}" stroke-width=".7"/><ellipse cy="-17" rx="2.6" ry="3.6" fill="${t.yards[k % 4]}" stroke="${m[0]}" stroke-width=".6"/></g>`;
        case 'wings': return `<g transform="translate(${x} ${y}) rotate(${rot + side * 40}) scale(${sc})"><path d="M0 4 C6 -2 6 -14 0 -24 C-4 -14 -3 -2 0 4Z" fill="${u('m')}" stroke="#000" stroke-opacity=".3" stroke-width=".5"/><path d="M0 2 C2 -6 2 -14 0 -20" stroke="#fff" stroke-opacity=".6" stroke-width=".6" fill="none"/></g>`;
        case 'rays': return `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${sc})"><path d="M0 2 C-5 -4 -4 -12 0 -18 C4 -12 5 -4 0 2Z" fill="${u('m')}" stroke="${m[2]}" stroke-width=".5"/><path d="M0 -1 C-2 -5 -1.5 -10 0 -13 C1.5 -10 2 -5 0 -1Z" fill="${t.yards[k % 4]}"/></g>`;
        case 'flames': return `<g transform="translate(${x} ${y}) rotate(${rot + side * 10}) scale(${sc * .95})"><path d="M0 4 C-8 0 -7 -10 -2 -15 C-2 -10 0 -9 1 -11 C1 -16 4 -19 6 -22 C6 -14 11 -9 8 -2 C7 2 4 4 0 4Z" fill="${u('sb')}"/><path d="M0 3 C-4 1 -4 -5 -1 -8 C0 -5 2 -5 2 -7 C4 -4 4 1 0 3Z" fill="#FFF3B0"/></g>`;
        case 'tentacles': return `<g transform="translate(${x} ${y}) rotate(${rot})"><path d="M0 2 C-4 -6 4 -10 0 -18 C-3 -23 2 -26 0 -29" stroke="${k % 2 ? '#C4B5FD' : t.pink}" stroke-width="${2 - k * .2}" fill="none" stroke-linecap="round" filter="url(#${id}glw)"/><circle cy="-30" r="1.6" fill="#E0F2FE"/></g>`;
        case 'circuit': return `<g transform="translate(${x} ${y}) rotate(${rot})"><path d="M0 2 V-10 L${side * 6} -16 V-24" stroke="${u('m')}" stroke-width="1.6" fill="none"/><circle cx="${side * 6}" cy="-25" r="2.2" fill="${t.yards[k % 4]}" filter="url(#${id}glw)"/></g>`;
        case 'bolts': return `<g transform="translate(${x} ${y}) rotate(${rot + side * 12}) scale(${sc})"><path d="M2 -24 L-6 -9 L-1 -9 L-4 3 L6 -12 L1 -12Z" fill="${u('sa')}" stroke="#E0F2FE" stroke-width=".5" filter="url(#${id}glw)"/></g>`;
      }
      return '';
    };
    for (let k = 0; k < 5; k++) { const d = .32 + k * .2; o += piece(-Math.PI / 2 - d, k, -1) + piece(-Math.PI / 2 + d, k, 1); }
    return o;
  };

  items.ring = () => {
    const W = 300, H = 340, cx = 150, cy = 184, R = 98;
    let b = `<circle cx="${cx}" cy="${cy}" r="${R + 40}" fill="${u('gl')}" opacity=".85"/>` + wreath(cx, cy, R + 4);
    b += `<g filter="url(#${id}sh)"><circle cx="${cx}" cy="${cy}" r="${R}" fill="${u('m')}"/></g><circle cx="${cx}" cy="${cy}" r="${R}" fill="${u('bev')}" opacity=".5"/>`;
    b += `<circle cx="${cx}" cy="${cy}" r="${R - 4}" fill="none" stroke="${m[2]}" stroke-width="1"/><circle cx="${cx}" cy="${cy}" r="${R - 7}" fill="${u('en')}"/>`;
    // enamel band: the theme's symbol all round, metal beads between
    for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2 - Math.PI / 2, rr = R - 16; if ([0, 5, 10, 15].includes(i)) continue; b += i % 2 ? `<circle cx="${cx + Math.cos(a) * rr}" cy="${cy + Math.sin(a) * rr}" r="1.6" fill="${m[0]}"/>` : sym(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, .26, (a * 180) / Math.PI + 90); }
    b += `<circle cx="${cx}" cy="${cy}" r="${R - 25}" fill="${u('m')}"/><circle cx="${cx}" cy="${cy}" r="${R - 25}" fill="${u('bev')}" opacity=".4" transform="rotate(180 ${cx} ${cy})"/><circle cx="${cx}" cy="${cy}" r="${R - 29}" fill="${u('ph')}"/>`;
    b += `<circle cx="${cx}" cy="${cy - 15}" r="21" fill="#776D80"/><path d="M${cx - 42} ${cy + 50} C${cx - 38} ${cy + 13} ${cx + 38} ${cy + 13} ${cx + 42} ${cy + 50}Z" fill="#776D80"/><circle cx="${cx}" cy="${cy}" r="${R - 29}" fill="none" stroke="#000" stroke-opacity=".45" stroke-width="1.4"/>`;
    b += gem(cx - R + 10, cy, 6) + gem(cx + R - 10, cy, 6);
    b += `<path d="M${cx} ${cy + R + 22} L${cx - 6} ${cy + R + 12} L${cx + 6} ${cy + R + 12}Z" fill="${u('gem')}" stroke="${m[1]}" stroke-width=".8"/>` + coin(cx, cy + R + 2, 10, .9);
    b += coin(cx, cy - R - 2, 27, 1.15) + sparkle(cx + 44, cy - R - 26, 6) + sparkle(cx - 92, cy - 54, 3.5) + sparkle(cx + 98, cy + 40, 3);
    return [svg2(W, H, b), W, H];
  };

  items.show = () => {
    const W = 200, H = 290;
    let b = frame(6, 6, 188, 278, 16, 10);
    b += `<rect x="22" y="22" width="156" height="246" rx="9" fill="none" stroke="${u('m')}" stroke-width="1.4"/><rect x="27" y="27" width="146" height="236" rx="7" fill="none" stroke="${m[0]}" stroke-opacity=".35" stroke-width=".7"/>`;
    for (const [x, y, sx, sy] of [[30, 30, 1, 1], [170, 30, -1, 1], [30, 260, 1, -1], [170, 260, -1, -1]]) b += `<path d="M${x} ${y + sy * 18} V${y} H${x + sx * 18}" stroke="${u('m')}" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M${x + sx * 4} ${y + sy * 4} L${x + sx * 12} ${y + sy * 12}" stroke="${m[0]}" stroke-width="1.4" stroke-linecap="round"/>`;
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; b += `<path d="M${100 + Math.cos(a) * 52} ${132 + Math.sin(a) * 52} L${100 + Math.cos(a + .07) * 74} ${132 + Math.sin(a + .07) * 74} L${100 + Math.cos(a - .07) * 74} ${132 + Math.sin(a - .07) * 74}Z" fill="${u('m')}" opacity="${i % 2 ? .35 : .7}"/>`; }
    b += coin(100, 132, 44, 1.2);
    b += `<g filter="url(#${id}sh)"><path d="M44 222 H156 L166 236 L156 250 H44 L34 236Z" fill="${u('m')}"/></g><path d="M47 225 H153 L161 236 L153 247 H47 L39 236Z" fill="${t.page[0]}"/>` + mtext(100, 236.5, t.word, t.word.length > 6 ? 12 : 14, 3.5);
    return [svg2(W, H, b), W, H];
  };

  items.spy = () => {
    const W = 320, H = 220;
    let b = frame(6, 6, W - 12, H - 12, 16, 9);
    b += `<text x="160" y="32" text-anchor="middle" font-family="${F}" font-style="italic" font-size="12.5" fill="${m[0]}" opacity=".95">by order of ${t.order}</text>`;
    // the dossier scroll with a wax seal
    b += `<g filter="url(#${id}sh)"><rect x="92" y="44" width="136" height="102" rx="3" fill="${u('paper')}"/></g><rect x="86" y="40" width="148" height="10" rx="5" fill="${u('m')}"/><rect x="86" y="140" width="148" height="10" rx="5" fill="${u('m')}"/>`;
    for (let i = 0; i < 6; i++) b += `<path d="M106 ${62 + i * 12} H${i === 5 ? 170 : 214}" stroke="#9A8358" stroke-width="1.1" opacity=".55"/>`;
    b += `<path d="M168 150 L160 172 L170 166 L176 176 L182 150Z" fill="${t.sa[1]}" stroke="${m[2]}" stroke-width=".6"/><path d="M196 150 L204 172 L194 166 L188 176 L182 150Z" fill="${t.sa[2]}" stroke="${m[2]}" stroke-width=".6"/>`;
    b += `<g transform="translate(182 128)"><circle r="20" fill="${t.sa[1]}"/><circle r="20" fill="${u('bev')}" opacity=".35"/>${Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * Math.PI * 2; return `<circle cx="${Math.cos(a) * 19}" cy="${Math.sin(a) * 19}" r="3" fill="${t.sa[1]}"/>`; }).join('')}<circle r="14" fill="none" stroke="${t.sa[2]}" stroke-width="1.2"/></g>` + sym(182, 128, .62);
    const ry = 186;
    for (const mm of [1, -1]) { const Xx = (x) => 160 + mm * (x - 160); b += `<path d="M${Xx(84)} ${ry - 9} L${Xx(50)} ${ry - 11} L${Xx(60)} ${ry} L${Xx(50)} ${ry + 11} L${Xx(84)} ${ry + 9}Z" fill="${t.sa[2]}" stroke="${m[0]}" stroke-width=".8"/><path d="M${Xx(84)} ${ry - 9} L${Xx(76)} ${ry - 4} L${Xx(84)} ${ry + 9}" fill="#000" opacity=".35"/>`; }
    b += `<g filter="url(#${id}sh)"><rect x="76" y="${ry - 16}" width="168" height="32" rx="8" fill="${u('m')}"/></g><rect x="79" y="${ry - 13}" width="162" height="26" rx="6" fill="${t.page[0]}"/>` + mtext(160, ry + .5, 'TOP SECRET', 14, 4.5);
    return [svg2(W, H, b), W, H];
  };

  items.biz = () => {
    const W = 440, H = 440, x0 = 14, s0 = W - 28, cor = s0 * .135, side = (s0 - 2 * cor) / 9;
    let b = frame(6, 6, W - 12, H - 12, 22, 8);
    const G = [t.yards[0], t.yards[1], t.yards[2], t.yards[3], t.acc, t.sa[1], t.create[1], m[1]];
    const tile = (x, y, w, h, edge, k, special) => {
      let o = `<rect x="${x + 1}" y="${y + 1}" width="${w - 2}" height="${h - 2}" rx="3" fill="${u('tile')}" stroke="#fff" stroke-opacity=".16" stroke-width=".8"/><rect x="${x + 1.5}" y="${y + 1.5}" width="${w - 3}" height="${(h - 3) * .45}" rx="2.5" fill="#fff" opacity=".05"/>`;
      if (special) return o + sym(x + w / 2, y + h / 2, Math.min(w, h) / 46);
      const p = 3.2, th = 5.2, col = G[k % 8];
      if (edge === 'T') o += `<rect x="${x + p}" y="${y + p}" width="${w - 2 * p}" height="${th}" rx="${th / 2}" fill="${col}"/>`;
      if (edge === 'B') o += `<rect x="${x + p}" y="${y + h - p - th}" width="${w - 2 * p}" height="${th}" rx="${th / 2}" fill="${col}"/>`;
      if (edge === 'L') o += `<rect x="${x + p}" y="${y + p}" width="${th}" height="${h - 2 * p}" rx="${th / 2}" fill="${col}"/>`;
      if (edge === 'R') o += `<rect x="${x + w - p - th}" y="${y + p}" width="${th}" height="${h - 2 * p}" rx="${th / 2}" fill="${col}"/>`;
      o += `<circle cx="${x + w / 2}" cy="${y + h / 2}" r="1.3" fill="#fff" opacity=".5"/>`;
      return o;
    };
    for (let i = 0; i < 9; i++) {
      const g = Math.floor(i / 3), sp = i === 1 || i === 4 || i === 7;
      b += tile(x0 + cor + i * side, x0, side, cor, 'T', g, sp);
      b += tile(x0 + s0 - cor, x0 + cor + i * side, cor, side, 'R', g + 2, sp);
      b += tile(x0 + cor + (8 - i) * side, x0 + s0 - cor, side, cor, 'B', g + 4, sp);
      b += tile(x0, x0 + cor + (8 - i) * side, cor, side, 'L', g + 6, sp);
    }
    [[x0, x0], [x0 + s0 - cor, x0], [x0 + s0 - cor, x0 + s0 - cor], [x0, x0 + s0 - cor]].forEach(([x, y], k) => {
      b += `<defs><linearGradient id="${id}cor${k}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${t.yards[k]}"/><stop offset="1" stop-color="${t.sa[2]}"/></linearGradient></defs><rect x="${x + 1}" y="${y + 1}" width="${cor - 2}" height="${cor - 2}" rx="7" fill="url(#${id}cor${k})"/><rect x="${x + 1}" y="${y + 1}" width="${cor - 2}" height="${(cor - 2) / 2}" rx="7" fill="#fff" opacity=".14"/><circle cx="${x + cor / 2}" cy="${y + cor / 2}" r="${cor * .3}" fill="${t.page[0]}" stroke="#fff" stroke-width="2"/>` + sym(x + cor / 2, y + cor / 2, cor / 62);
    });
    // centre: an oval medallion with marquee lights, the symbol and a script title
    const cx = W / 2, cy = H / 2, rx = 104, ry = 118;
    b += `<ellipse cx="${cx}" cy="${cy}" rx="${rx + 22}" ry="${ry + 22}" fill="${u('gl')}"/><g filter="url(#${id}sh)"><ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${u('m')}"/></g><ellipse cx="${cx}" cy="${cy}" rx="${rx - 9}" ry="${ry - 9}" fill="${u('gr')}"/>`;
    b += `<clipPath id="${id}ov"><ellipse cx="${cx}" cy="${cy}" rx="${rx - 9}" ry="${ry - 9}"/></clipPath><g clip-path="url(#${id}ov)"><g transform="translate(${cx - rx} ${cy - ry}) scale(${(2 * rx) / 300} ${(2 * ry) / 600})">${pattern(t, 300, 600, pi + 50)}</g></g>`;
    for (let i = 0; i < 22; i++) { const a = (i / 22) * Math.PI * 2; b += `<circle cx="${cx + Math.cos(a) * (rx - 4.5)}" cy="${cy + Math.sin(a) * (ry - 4.5)}" r="2.3" fill="#FFF7D6" filter="url(#${id}glw)"/>`; }
    b += `<text x="${cx}" y="${cy - 52}" text-anchor="middle" dominant-baseline="central" font-family="'Brush Script MT','Segoe Script',cursive" font-style="italic" font-size="40" fill="${u('mv')}" stroke="#000" stroke-opacity=".5" stroke-width="1.6" paint-order="stroke">Business</text>`;
    b += sym(cx, cy + 6, 2.2);
    const die = (x, y, P, rot) => { let o = `<g transform="rotate(${rot} ${x} ${y})"><g filter="url(#${id}sh)"><rect x="${x - 15}" y="${y - 15}" width="30" height="30" rx="7" fill="${u('m')}"/></g><rect x="${x - 13}" y="${y - 13}" width="26" height="26" rx="5.5" fill="${t.page[0]}"/>`; for (const [a, d] of P) o += `<circle cx="${x + a * 7}" cy="${y + d * 7}" r="2.6" fill="${t.acc}"/>`; return o + '</g>'; };
    b += die(cx - 22, cy + 70, [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], -10) + die(cx + 22, cy + 70, [[-1, -1], [0, 0], [1, 1]], 12);
    return [svg2(W, H, b), W, H];
  };
