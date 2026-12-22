/**
 * Original product illustrations for the sample catalog, drawn as SVG and stored as WebP.
 * They are neutral placeholders, to be replaced with real photography from the media library.
 */
const W = 800;
const metal = (id, tone = ['#5d636b', '#e9edf1', '#8d949d', '#f7f9fa', '#70767e']) =>
  `<linearGradient id="${id}">${tone.map((color, i) => `<stop offset="${i / (tone.length - 1)}" stop-color="${color}"/>`).join('')}</linearGradient>`;
const plastic = (id, color) =>
  `<linearGradient id="${id}"><stop offset="0" stop-color="#000" stop-opacity=".55"/><stop offset=".14" stop-color="#fff" stop-opacity=".22"/><stop offset=".3" stop-color="#fff" stop-opacity=".02"/><stop offset=".78" stop-color="#000" stop-opacity=".12"/><stop offset="1" stop-color="#000" stop-opacity=".5"/></linearGradient><linearGradient id="${id}v" x2="0" y2="1"><stop offset="0" stop-color="${color}"/><stop offset="1" stop-color="${color}" stop-opacity=".88"/></linearGradient>`;
const shadow = (cx, cy, rx) =>
  `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${rx * 0.07}" fill="url(#sh)"/>`;
const wrap = (defs, body) =>
  Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${W}" width="1200" height="1200"><defs><radialGradient id="sh"><stop offset="0" stop-color="#000" stop-opacity=".42"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>${defs}</defs>${body}</svg>`,
  );
const text = (x, y, size, content, { fill = '#fff', weight = 700, anchor = 'start', spacing = 0 } = {}) =>
  `<text x="${x}" y="${y}" font-family="Arial, Helvetica, sans-serif" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}" letter-spacing="${spacing}">${content}</text>`;
const shard = (x, y, scale, color) =>
  `<path transform="translate(${x} ${y}) scale(${scale})" fill="${color}" d="M62 0 24 32 0 116 38 83 55 25 25 78Z"/>`;

const label = (x, y, w, h, { accent, title, line, volume }) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="#f6f6f4"/><path d="M${x} ${y + h * 0.62} ${x + w} ${y + h * 0.4}V${y + h - 6}q0 6-6 6H${x + 6}q-6 0-6-6Z" fill="${accent}"/>${shard(x + 20, y + 20, 0.42, accent)}${text(x + 60, y + 48, 20, line, { fill: '#222', spacing: 1 })}${text(x + 20, y + h * 0.36 + 28, title.length > 4 ? 46 : 58, title, { fill: '#17181a', weight: 800 })}${text(x + w - 18, y + h - 22, 32, volume, { anchor: 'end' })}`;

function canister({ color = '#1d1f22', accent = '#d7141f', title, line, volume }) {
  const body =
    'M210 250Q210 214 246 210L470 168Q500 162 520 184L578 246Q592 262 592 284V670Q592 704 558 704H244Q210 704 210 670Z';
  const handle =
    'M300 262 470 232Q492 228 505 244L524 268Q534 284 514 288L316 316Q292 320 288 298 284 266 300 262Z';
  return wrap(
    plastic('p', color) + metal('c', ['#6e0a10', accent, '#ff6b70', accent, '#6e0a10']),
    `${shadow(400, 712, 240)}<path fill-rule="evenodd" d="${body}${handle}" fill="url(#pv)"/><path fill-rule="evenodd" d="${body}${handle}" fill="url(#p)"/><path d="${handle}" fill="none" stroke="#000" stroke-opacity=".35" stroke-width="5"/><g transform="rotate(-10.5 290 190)"><rect x="252" y="128" width="84" height="66" rx="8" fill="url(#c)"/><path d="M262 132V190M276 132V190M290 132V190M304 132V190M318 132V190" stroke="#000" stroke-opacity=".22" stroke-width="4"/></g>${label(240, 366, 322, 290, { accent, title, line, volume })}`,
  );
}

function bottle({ color = '#24272b', accent = '#d7141f', title, line, volume }) {
  const body =
    'M352 196H448V236Q520 262 520 330V676Q520 706 490 706H310Q280 706 280 676V330Q280 262 352 236Z';
  return wrap(
    plastic('p', color) + metal('c', ['#6e0a10', accent, '#ff6b70', accent, '#6e0a10']),
    `${shadow(400, 714, 170)}<path d="${body}" fill="url(#pv)"/><path d="${body}" fill="url(#p)"/><rect x="344" y="112" width="112" height="92" rx="9" fill="url(#c)"/><path d="M360 116V200M378 116V200M396 116V200M414 116V200M432 116V200" stroke="#000" stroke-opacity=".22" stroke-width="5"/>${label(296, 372, 208, 270, { accent, title, line, volume })}`,
  );
}

function sprayCan({ accent = '#d7141f', title, line, volume }) {
  return wrap(
    plastic('p', '#ecebe8') + metal('m'),
    `${shadow(400, 726, 130)}<path d="M302 250Q302 214 340 206H460Q498 214 498 250V700Q498 718 480 718H320Q302 718 302 700Z" fill="url(#pv)"/><path d="M302 420 498 340V700Q498 718 480 718H320Q302 718 302 700Z" fill="${accent}"/><path d="M302 250Q302 214 340 206H460Q498 214 498 250V700Q498 718 480 718H320Q302 718 302 700Z" fill="url(#p)"/><rect x="336" y="184" width="128" height="26" rx="4" fill="url(#m)"/><path d="M352 186V126Q352 110 368 110H432Q448 110 448 126V186Z" fill="#1c1e21"/><rect x="384" y="82" width="32" height="32" rx="5" fill="${accent}"/>${shard(326, 262, 0.55, accent)}${text(400, 520, 44, title, { anchor: 'middle', weight: 800 })}${text(400, 560, 20, line, { anchor: 'middle', spacing: 1 })}${text(400, 680, 26, volume, { anchor: 'middle' })}`,
  );
}

function oilFilter({ accent = '#d7141f' }) {
  const flutes = Array.from(
    { length: 13 },
    (_, i) => `<path d="M${264 + i * 22.6} 600V690" stroke="#000" stroke-opacity=".32" stroke-width="7"/>`,
  ).join('');
  return wrap(
    plastic('p', '#1d1f22') + metal('m'),
    `${shadow(400, 706, 190)}<path d="M250 226H550V680Q550 704 526 704H274Q250 704 250 680Z" fill="url(#pv)"/>${flutes}<rect x="250" y="350" width="300" height="168" fill="#f6f6f4"/><path d="M250 470 550 412V518H250Z" fill="${accent}"/>${shard(274, 366, 0.55, accent)}${text(330, 412, 34, 'OIL FILTER', { fill: '#17181a', weight: 800 })}<path d="M250 226H550V680Q550 704 526 704H274Q250 704 250 680Z" fill="url(#p)"/><ellipse cx="400" cy="226" rx="150" ry="42" fill="url(#m)"/><ellipse cx="400" cy="224" rx="124" ry="32" fill="#141517"/><ellipse cx="400" cy="226" rx="104" ry="25" fill="url(#m)"/><ellipse cx="400" cy="226" rx="42" ry="11" fill="#0d0e0f"/>${Array.from(
      { length: 8 },
      (_, i) => {
        const a = (i * Math.PI) / 4;
        return `<ellipse cx="${400 + 74 * Math.cos(a)}" cy="${226 + 18 * Math.sin(a)}" rx="9" ry="4" fill="#0d0e0f"/>`;
      },
    ).join('')}`,
  );
}

function panelFilter({ media = '#f3efe4', frame = '#1d1f22' }) {
  const pleats = Array.from({ length: 24 }, (_, i) => {
    const x = 170 + i * 19.4;
    return `<path d="M${x} 320 ${x + 9.7} 340 ${x + 19.4} 320 ${x + 19.4 - 70} 590 ${x + 9.7 - 70} 612 ${x - 70} 590Z" fill="${i % 2 ? '#000' : '#fff'}" fill-opacity="${i % 2 ? 0.1 : 0.16}"/>`;
  }).join('');
  return wrap(
    '',
    `${shadow(400, 664, 330)}<g transform="translate(20 10)"><path d="M150 286H664Q684 286 680 306L614 622Q610 642 590 642H76Q56 642 60 622L126 306Q130 286 150 286Z" fill="${frame}"/><path d="M150 266H664Q684 266 680 286L614 602Q610 622 590 622H76Q56 622 60 602L126 286Q130 266 150 266Z" fill="${frame}"/><path d="M150 266H664Q684 266 680 286L676 306H122L126 286Q130 266 150 266Z" fill="#fff" fill-opacity=".12"/><path d="M166 302H640L586 586H106Z" fill="${media}"/><g transform="translate(-4 -18)">${pleats}</g></g>`,
  );
}

const ring = (cx, cy, radius, count, render) =>
  Array.from({ length: count }, (_, i) => render((i / count) * 2 * Math.PI, i))
    .map((f) => f(cx, cy, radius))
    .join('');
const hole =
  (r, phase = 0) =>
  (a) =>
  (cx, cy, radius) =>
    `<circle cx="${(cx + radius * Math.cos(a + phase)).toFixed(1)}" cy="${(cy + radius * Math.sin(a + phase)).toFixed(1)}" r="${r}" fill="#0f1011"/>`;

/** Drilled, ventilated disc. */
function discMarkup(cx = 400, cy = 400, r = 300) {
  const k = r / 300;
  const grain = Array.from(
    { length: 26 },
    (_, i) =>
      `<circle cx="${cx}" cy="${cy}" r="${(162 + i * 5.2) * k}" fill="none" stroke="${i % 2 ? '#fff' : '#000'}" stroke-opacity="${i % 2 ? 0.1 : 0.07}" stroke-width="${1.6 * k}"/>`,
  ).join('');
  return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#33373c"/><circle cx="${cx}" cy="${cy}" r="${294 * k}" fill="#a9afb6"/>${grain}<defs><filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="${26 * k}"/></filter><clipPath id="face"><circle cx="${cx}" cy="${cy}" r="${294 * k}"/></clipPath></defs><g clip-path="url(#face)"><g filter="url(#soft)"><path d="M${cx} ${cy}L${cx - 250 * k} ${cy - 160 * k}A${297 * k} ${297 * k} 0 0 1 ${cx - 90 * k} ${cy - 283 * k}Z M${cx} ${cy}L${cx + 250 * k} ${cy + 160 * k}A${297 * k} ${297 * k} 0 0 1 ${cx + 90 * k} ${cy + 283 * k}Z" fill="#fff" fill-opacity=".6"/><path d="M${cx} ${cy}L${cx + 283 * k} ${cy - 90 * k}A${297 * k} ${297 * k} 0 0 0 ${cx + 160 * k} ${cy - 250 * k}Z M${cx} ${cy}L${cx - 283 * k} ${cy + 90 * k}A${297 * k} ${297 * k} 0 0 0 ${cx - 160 * k} ${cy + 250 * k}Z" fill="#000" fill-opacity=".42"/></g></g>${[182, 214, 246, 274].map((radius, i) => ring(cx, cy, radius * k, 18, hole(7 * k, i * 0.09))).join('')}<circle cx="${cx}" cy="${cy}" r="${156 * k}" fill="#1c1e21"/><circle cx="${cx}" cy="${cy}" r="${148 * k}" fill="#4a4f56"/><circle cx="${cx}" cy="${cy}" r="${140 * k}" fill="#2b2e33"/>${ring(cx, cy, 98 * k, 5, hole(15 * k, -Math.PI / 2))}${ring(cx, cy, 98 * k, 10, hole(5 * k, 0.31))}<circle cx="${cx}" cy="${cy}" r="${58 * k}" fill="#6b7179"/><circle cx="${cx}" cy="${cy}" r="${52 * k}" fill="#0f1011"/>`;
}
const brakeDisc = () => wrap('', `${shadow(400, 724, 250)}${discMarkup(400, 400, 310)}`);

function brakePads({ accent = '#d7141f' }) {
  const pad = (dx, dy, face) =>
    `<g transform="translate(${dx} ${dy})"><path d="M150 300Q400 190 650 300L672 330V470Q660 500 630 500H560Q400 440 240 500H170Q140 500 128 470V330Z" fill="#24272b"/><path d="M190 312Q400 226 610 312V462Q590 476 560 468 400 416 240 468 210 476 190 462Z" fill="${face}"/><path d="M396 250H404V432H396Z" fill="#111"/><circle cx="160" cy="400" r="15" fill="#0f1011"/><circle cx="640" cy="400" r="15" fill="#0f1011"/></g>`;
  return wrap(
    '',
    `${shadow(400, 690, 300)}${pad(0, -60, '#50555c')}${pad(0, 150, accent === '#d7141f' ? '#6c5a4e' : '#5c6168')}<g transform="translate(330 566)">${shard(0, 0, 0.5, '#f6f6f4')}</g>`,
  );
}

function battery({ title, line }) {
  return wrap(
    plastic('p', '#1d1f22') + metal('m'),
    `${shadow(400, 672, 330)}<rect x="110" y="290" width="580" height="370" rx="14" fill="url(#pv)"/><rect x="100" y="236" width="600" height="76" rx="12" fill="#2e3237"/><rect x="100" y="236" width="600" height="20" rx="10" fill="#fff" fill-opacity=".1"/><rect x="164" y="190" width="70" height="50" rx="6" fill="url(#m)"/><rect x="566" y="190" width="70" height="50" rx="6" fill="url(#m)"/><rect x="156" y="222" width="86" height="18" rx="4" fill="#d7141f"/><rect x="558" y="222" width="86" height="18" rx="4" fill="#0d0e0f"/><path d="M280 236Q280 200 316 200H484Q520 200 520 236" fill="none" stroke="#3b4046" stroke-width="18"/><rect x="150" y="360" width="500" height="240" rx="6" fill="#f6f6f4"/><path d="M150 520 650 424V594q0 6-6 6H156q-6 0-6-6Z" fill="#d7141f"/>${shard(180, 384, 0.7, '#d7141f')}${text(250, 452, 66, title, { fill: '#17181a', weight: 800 })}${text(630, 574, 34, line, { anchor: 'end' })}<rect x="110" y="290" width="580" height="370" rx="14" fill="url(#p)"/>`,
  );
}

function sparkPlug() {
  return wrap(
    metal('m') + metal('w', ['#c9c9c5', '#ffffff', '#efefec', '#ffffff', '#b8b8b4']),
    `<g transform="rotate(28 400 400)">${shadow(400, 0, 0)}<rect x="378" y="70" width="44" height="54" rx="8" fill="url(#m)"/><path d="M362 124H438L446 330H354Z" fill="url(#w)"/><path d="M360 170H440M358 200H442M357 230H443" stroke="#000" stroke-opacity=".18" stroke-width="7"/><path d="M362 270H438L441 296H359Z" fill="#d7141f"/><path d="M330 330H470V410H330Z" fill="url(#m)"/><path d="M365 330V410M435 330V410" stroke="#000" stroke-opacity=".28" stroke-width="4"/><rect x="342" y="410" width="116" height="36" fill="#d9b765"/><rect x="342" y="410" width="116" height="36" fill="url(#m)" fill-opacity=".45"/><rect x="354" y="446" width="92" height="170" fill="url(#m)"/>${Array.from({ length: 11 }, (_, i) => `<path d="M352 ${456 + i * 15} 448 ${450 + i * 15}" stroke="#2c2f33" stroke-width="5"/>`).join('')}<rect x="384" y="616" width="32" height="34" fill="#f4f4f1"/><rect x="396" y="648" width="8" height="22" fill="#a9afb6"/><path d="M438 616V684H396" fill="none" stroke="#8d949d" stroke-width="13"/></g>`,
  );
}

function shockAbsorber() {
  const coil = Array.from(
    { length: 7 },
    (_, i) =>
      `<path d="M292 ${196 + i * 44}C300 ${236 + i * 44} 500 ${206 + i * 44} 508 ${240 + i * 44}" fill="none" stroke="#7a0b12" stroke-width="30" stroke-linecap="round"/><path d="M292 ${192 + i * 44}C300 ${232 + i * 44} 500 ${202 + i * 44} 508 ${236 + i * 44}" fill="none" stroke="#d7141f" stroke-width="22" stroke-linecap="round"/><path d="M310 ${208 + i * 44}C350 ${222 + i * 44} 440 ${212 + i * 44} 480 ${220 + i * 44}" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="5" stroke-linecap="round"/>`,
  ).join('');
  return wrap(
    metal('m') + plastic('p', '#1d1f22'),
    `<g transform="rotate(14 400 400)"><rect x="386" y="52" width="28" height="120" fill="url(#m)"/><rect x="374" y="80" width="52" height="24" rx="4" fill="#33373c"/><rect x="282" y="146" width="236" height="32" rx="10" fill="#2b2e33"/><rect x="378" y="176" width="44" height="200" fill="url(#m)"/><rect x="344" y="330" width="112" height="330" rx="12" fill="url(#pv)"/><rect x="344" y="330" width="112" height="330" rx="12" fill="url(#p)"/>${coil}<path d="M270 512H530L510 546H290Z" fill="#2b2e33"/><circle cx="400" cy="694" r="42" fill="url(#m)"/><circle cx="400" cy="694" r="20" fill="#0f1011"/></g>`,
  );
}

export const ARTWORK = {
  canister,
  bottle,
  sprayCan,
  oilFilter,
  panelFilter,
  brakeDisc,
  brakePads,
  battery,
  sparkPlug,
  shockAbsorber,
};
