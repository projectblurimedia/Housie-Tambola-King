// Builds admin-web/public/play/<kind>.html — one invite page per party game, so a shared party link
// shows that game's name in the WhatsApp preview (join.html is Housie's). Run: node scripts/make-party-join-pages.cjs
const fs = require('fs');
const path = require('path');
const GAMES = {
  draw: { name: 'Draw & Guess', te: 'బొమ్మ గీయి - కనిపెట్టు', emoji: '🎨', colors: ['#3B0764', '#7E22CE'] },
  spy: { name: 'Find the Spy', te: 'గూఢచారిని పట్టుకో', emoji: '🕵️', colors: ['#4A0D2E', '#9F1239'] },
  biz: { name: 'Business', te: 'వ్యాపారం', emoji: '🏦', colors: ['#2A0B4D', '#7E22CE'] },
  snakes: { name: 'Snakes & Ladders', te: 'పాము నిచ్చెన', emoji: '🐍', colors: ['#4A044E', '#C026D3'] },
  chamma: { name: 'Ashta Chamma', te: 'అష్ట చమ్మ', emoji: '🌰', colors: ['#3B1A06', '#9A3412'] },
  show: { name: 'Show', te: 'షో', emoji: '🃏', colors: ['#0B1E5B', '#2563EB'] },
};
const src = fs.readFileSync(path.join(__dirname, '../admin-web/public/join.html'), 'utf8');
const out = path.join(__dirname, '../admin-web/public/play');
fs.mkdirSync(out, { recursive: true });
for (const [kind, g0] of Object.entries(GAMES)) {
  const g = { ...g0, name: g0.name.replace(/&/g, '&amp;') };
  let h = src
    .replace(/<title>.*<\/title>/, `<title>Play ${g.name} · Housie Tambola King</title>`)
    .replace(/(<meta name="description" content=")[^"]*/, `$1You're invited to play ${g.name} in Housie Tambola King.`)
    .replace(/(<meta property="og:title" content=")[^"]*/, `$1Play ${g.name} with me! ${g.emoji}`)
    .replace(/(<meta property="og:description" content=")[^"]*/, `$1Tap to open Housie Tambola King and join my ${g.name} game.`)
    .replace(/background:radial-gradient\([^;]*;/, `background:radial-gradient(circle at 50% 35%,${g.colors[1]} 0%,${g.colors[0]} 70%,#0b0614 100%);`)
    .replace('<div style="font-size:44px">👑</div>', `<div style="font-size:44px">${g.emoji}</div>`)
    .replace('<p>Join this Housie room in Housie Tambola King.</p>', `<p>Join my <b>${g.name}</b> game (${g.te}) in Housie Tambola King.</p>`)
    .replace('tap <b>Join Room</b>', `open <b>${g.name}</b>, tap <b>Join game</b>`)
    // /play/<kind>/ABC123 → the code is the third part.
    .replace("location.pathname.split('/').filter(Boolean)[1]", "location.pathname.split('/').filter(Boolean)[2]");
  fs.writeFileSync(path.join(out, `${kind}.html`), h);
}
console.log('wrote', Object.keys(GAMES).length, 'pages');
