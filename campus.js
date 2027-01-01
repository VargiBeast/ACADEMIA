// Layered terrain and pitch in a single orthographic landscape.
function campus(level, layout) {
  let seed = 34,
    rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join("");
  let tree = (x, y, h) =>
    `<g transform="translate(${x} ${y}) scale(${h})"><path d="M-9 0L-25 7H9Z" fill="#08221c77"/><path d="M0 -46L-10 -20H-6L-15 -4H-2V1H2V-4H15L6 -20H10Z" fill="#123f34"/><path d="M0 -46L-10 -20H-6L-15 -4L-1 -10Z" fill="#56805a"/></g>`;
  let block = (x, y, w, h) =>
    `<g transform="translate(${x} ${y})"><path fill="#112e29" d="M0 0h${w}v-${h}H0Z"/><path fill="#a66d44" d="M0 0l-18 -13v-${h}l18 13"/><path d="M0 -${h}l-18 -13h${w}l18 13Z" fill="#c5c9ac"/>${repeat(Math.floor(w / 14), (i) => `<rect x="${5 + i * 14}" y="-${h - 5}" width="9" height="${h - 12}" fill="#ffcc80"/>`)}</g>`;
  let colors = level === 0 ? ["#b8824b", "#c18a50"] : ["#497d3c", "#639846"];
  return `<svg viewBox="0 0 1200 460" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Illustrated academy campus">
 <defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#62949a"/><stop offset=".36" stop-color="#ffda93"/></linearGradient><radialGradient id="light"><stop stop-color="#fff2b6"/><stop offset="1" stop-color="#ffd289" stop-opacity="0"/></radialGradient><pattern id="grain" width="119" height="91" patternUnits="userSpaceOnUse">${repeat(260, () => `<circle cx="${rand() * 119}" cy="${rand() * 91}" r="1" fill="#fff3"/>`)}</pattern></defs>
 <path fill="url(#sky)" d="M0 0H1200V460H0Z"/><circle cx="453" cy="96" r="153" fill="url(#light)"/><circle cx="453" cy="96" r="36" fill="#fffacc"/>
 <path d="M0 50L150 104 263 48 400 129 490 107 560 137 805 28 876 76 974 14 1200 95V190H0Z" fill="#708e86"/><path d="M0 110L125 72 320 155 538 143 770 98 890 122 1200 64V220H0Z" fill="#416d62"/>
 ${level >= 4 ? repeat(45, (i) => block(280 + i * 17, 148, 20 + rand() * 25, 22 + rand() * 105)) : ""}
 <path d="M0 154H1200V223H0Z" fill="#82a69a"/><path d="M300 154h295l-82 36h-51Z" fill="#fbe2a788"/>
 <path d="M0 145L380 196 830 162 1200 110V460H0Z" fill="#587c42"/><path d="M0 270L1200 135V460H0Z" fill="#3d6636"/>
 ${repeat(240, () => tree(rand() * 1200, 173 + rand() * 39, 0.4 + rand() * 0.65))}
 <path fill="none" stroke="#beac7b" stroke-width="15" d="M0 434L333 337 446 194H755L936 330 1200 392"/>
 ${level >= 2 ? block(layout === 1 ? 450 : 655, 198, 110, 38) : ""}${level >= 3 ? block(562, 184, 80, 59) : ""}${level >= 4 ? block(layout === 1 ? 670 : 430, 197, 94, 52) : ""}
 <g transform="translate(600 207)"><path d="M-142 -5H142L282 175H-282Z" fill="#193c2a"/>
 ${repeat(12, (i) => {
   let x = i * 22 - 132;
   return `<path d="M${x} 0h22L${(x + 22) * 2} 167h-44Z" fill="${colors[i % 2]}"/>`;
 })}
 <g stroke="#f6f0cb" fill="none" stroke-width="1.9"><path d="M-126 4H126L246 158H-246ZM0 4V158M-149 34H-108L-162 113H-211 M149 34H108L162 113H211"/><ellipse cy="68" rx="40" ry="22"/><path stroke-width="4" d="M-165 54v-20l-31 42v20M165 54v-20l31 42v20"/></g>
 ${repeat(14, (i) => {
   let x = rand() * 223 - 110,
     y = rand() * 125 + 13;
   return `<g transform="translate(${x} ${y})"><path d="M0 0l15 7" stroke="#16261f66" stroke-width="3"/><path d="M-2 0l2 -6 3 7" stroke="#1a251f" stroke-width="2"/><rect x="-3" y="-11" width="6" height="7" rx="1" fill="${i % 2 ? "#ffd26b" : "#f6fff9"}"/><circle cy="-13" r="2.7" fill="#583621"/></g>`;
 })}<circle cy="68" r="3" fill="white"/></g>
 ${level >= 2 ? [432, 768, 336, 864].map((x, i) => `<g transform="translate(${x} ${i < 2 ? 205 : 360})"><path stroke="#293530" stroke-width="4" d="M0 0V-93"/><rect x="-15" y="-102" width="30" height="14" fill="#ffffda"/><circle cy="-95" r="39" fill="url(#light)" opacity=".65"/></g>`).join("") : ""}
 ${repeat(78, (i) => tree(i % 2 ? rand() * 330 : 870 + rand() * 330, 246 + rand() * 207, rand() * 2 + 1))}
 <rect width="1200" height="460" fill="url(#grain)" opacity=".43"/></svg>`;
}
