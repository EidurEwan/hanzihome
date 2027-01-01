/* practiceart.js — the pictures on the Practice page's cards (practice.js), one for each kind of
 * practice: flat shapes in a 300 by 260 box, drawn on past its sides (the ground, the sky) for a
 * wide card or the whole screen. Only the character tiles are raised, on a solid darker edge.
 * The Chinese in them follows the script chosen in Settings.
 *
 * prArt(key) gives one as markup. */

'use strict';

const prArt = (() => {
const INK = '#14202c', W = '#ffffff', Y = '#ffc53d', n = v => +(+v).toFixed(1);
const han = (x, y, s, size, fill = INK) => `<text class="han" x="${n(x)}" y="${n(y)}" font-size="${n(size)}" fill="${fill}">${zhOne(s)}</text>`;
const lat = (x, y, s, size, fill = INK) => `<text x="${n(x)}" y="${n(y)}" font-size="${n(size)}" fill="${fill}">${s}</text>`;
const F = (d, fill, x = '') => `<path d="${d}" fill="${fill}" ${x}></path>`;
const L = (d, c, w, x = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x}></path>`;
const C = (x, y, r, f) => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${f}"></circle>`;
const B = (x, y, w, h, r, f) => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${r}" fill="${f}"></rect>`;
const G = (t, s) => `<g transform="${t}">${s}</g>`;
/* a character tile: its face on a solid darker edge, straight down */
const tile = (cx, cy, w, h, s, size, { face = W, edge = '#00000038', ink = INK, rot = 0, r = 16, e = 8 } = {}) =>
  G(`rotate(${rot} ${cx} ${cy})`, B(cx - w / 2, cy - h / 2 + e, w, h, r, edge) + B(cx - w / 2, cy - h / 2, w, h, r, face) + (s ? han(cx, cy, s, size, ink) : ''));

/* the English in a thought cloud, and the Chinese it calls to mind */
const cloud=(x,y,s,f)=>`<path transform="translate(${x} ${y}) scale(${s})" fill="${f}" d="M7.3 15.6a4.7 4.7 0 0 1-.8-9.3 6.1 6.1 0 0 1 11.3-.2 4.8 4.8 0 0 1-.4 9.5z"></path>`;
const recall = ()=>`
${cloud(-116,78,4,'#ffdc85')}${cloud(324,62,3.8,'#ffdc85')}
${cloud(-16,-22,12.4,W)}${lat(136,108,'water',52)}
${C(112,196,13,W)}${C(148,217,8.5,W)}
${tile(228,192,98,98,'水',64,{face:'#ee6063',edge:'#c2434a',ink:W,rot:7,r:20,e:9})}`;

/* the four tones as a voice moving up and down: a small face (the star and flame's eyes) rides each one, top of the panel = high */
const T=[['mā','M-20 70H10',12,70],['má','M-20 146 10 78',12,74],['mǎ','M-22 116C-20 178-2 184 10 108',12,98],['mà','M-20 64 10 158',12,164]];
const eye=(x,y)=>`<ellipse cx="${x}" cy="${y}" rx="2.6" ry="4.7" transform="rotate(18 ${x} ${y})" fill="#3f3f3f"></ellipse>`;
const tones = ()=>T.map(([t,d,x,y],i)=>`<g transform="translate(${34.5+i*77} 0)">${B(-34.5,40,69,156,22,'#0b5f82')}${L(d,W,14)}${C(x,y,17,'#ffc53d')}${eye(x-4.5,y)}${eye(x+5.5,y)}${lat(0,226,t,32,INK)}</g>`).join('');

/* the character wears the headphones, a voice runs in from both sides */
const listen=()=>{
  const H=[26,60,96,54,120,76,34,88,48,20,64,104,42],c=134;
  let l='',r='';
  for(let i=0;i<72;i++){const h=H[i%13]/2;l+=`M${24-i*20} ${c-h}v${h*2}`;r+=`M${276+i*20} ${c-h}v${h*2}`;}
  return L(l+r,'#4cc3f1',9)
  +`<g transform="rotate(-6 150 140)">`+L('M66 140V112a84 74 0 0 1 168 0v28','#ffc53d',18)
  +tile(150,146,128,128,'听',84,{edge:'#0a3442',r:22,e:11})
  +B(76,104,16,84,8,'#0a3442')+B(208,104,16,84,8,'#0a3442')
  +B(46,96,40,100,19,'#ffc53d')+B(214,96,40,100,19,'#ffc53d')+`</g>`;
};

/* twins under the glass: yellow marks the one place they differ */
const look=()=>{
  const o={edge:'#372483',r:24,e:11},X=214,Z=112;
  return tile(74,134,120,156,'',0,{...o,rot:-6})+G('rotate(-6 74 134)',C(75,98,22,'#ffc53d')+han(74,136,'人',100))
   +tile(218,122,124,156,'',0,{...o,rot:6,face:'#d9ceff'})
   +C(X,Z,72,INK)+C(X,Z,60,W)+C(X,82,21,'#ffc53d')+han(X,111,'八',86)
   +G(`translate(${X} ${Z}) rotate(-27)`,B(-9,68,18,20,4,'#ffc53d')+B(-14,84,28,62,14,INK));
};

/* 会 or 能: level on a beam, over the gap they are both up for (so neither looks like the answer) */
const choose = ()=>`
${B(-1400,240,3100,8,0,'#6b55bd')}
${tile(55,196,94,72,'我们',40,{edge:'#6b55bd',r:15})}${tile(245,196,94,72,'游泳',40,{edge:'#6b55bd',r:15})}
<rect x="112.5" y="161.5" width="75" height="76" rx="15" fill="#d9ceff" stroke="${INK}" stroke-width="5" stroke-dasharray="11 8.3" stroke-linecap="round"></rect>${lat(150,201,'?',46)}
<path d="M150 128 166 150H134z" fill="${INK}" stroke="${INK}" stroke-width="6" stroke-linejoin="round"></path>
${B(14,118,272,12,6,INK)}
${tile(62,70,80,80,'会',52,{face:'#ffc53d',edge:'#b07c08',r:17})}${tile(238,70,80,80,'能',52,{face:'#ffc53d',edge:'#b07c08',r:17})}`;

const piece=(x,y,w,h,l,r,b)=>{const R=14,k=10,c=14,my=y+h/2-k,mx=x+w/2;
  const side=(up,s)=>s?`v${up?-(h/2-R-k):h/2-R-k}a${c} ${c} 0 1 ${s>0?1:0} 0 ${up?-2*k:2*k}v${up?-(h/2-R-k):h/2-R-k}`:`v${up?-(h-2*R):h-2*R}`;
  return `M${x+R} ${y}h${w-2*R}a${R} ${R} 0 0 1 ${R} ${R}${side(0,r)}a${R} ${R} 0 0 1 ${-R} ${R}`+(b?`h${-(w/2-R-k)}a${c} ${c} 0 1 0 ${-2*k} 0h${-(w/2-R-k)}`:`h${-(w-2*R)}`)+`a${R} ${R} 0 0 1 ${-R} ${-R}${side(1,l)}a${R} ${R} 0 0 1 ${R} ${-R}z`;};
/* 的 comes down onto the last free knob between 我 and 书 */
const grammar=()=>{
  const D='#0b4630',pc=(x,y,w,l,r,f,t,tx,e=D)=>F(piece(x,y,w,112,l,r,0),e,'transform="translate(0 10)"')+F(piece(x,y,w,112,l,r,0),f)+han(tx,y+56,t,w>90?58:62);
  let base=B(-1400,218,3100,36,0,'#2f9a70');
  for(let x=-1300;x<1700;x+=100)base+=L(`M${x} 218v10a9 9 0 1 1 0 14v12`,'#1f7f5a',4);
  return base+pc(8,96,98,0,-1,W,'我',44)+pc(194,96,98,-1,0,W,'书',256)+G('rotate(-7 150 70)',pc(107,16,86,1,1,'#4be3a8','的',150));
};

const HILL='#182250',GLOW='#36478f';
const tw=(x,y,r)=>F(`M${x} ${y-r}Q${x} ${y} ${x+r} ${y}Q${x} ${y} ${x} ${y+r}Q${x} ${y} ${x-r} ${y}Q${x} ${y} ${x} ${y-r}z`,'#ffe9a8'),dot=(x,y,r=3)=>C(x,y,r,'#8fa3ea');
/* a night out: the star and the flame on a hill, the flame lighting it up */
const phrases = ()=>`
${C(224,176,92,GLOW)}
${tw(8,112,11)}${dot(150,98)}${dot(296,128)}${dot(-6,176)}${dot(152,150,2.5)}
${tw(-120,60,13)}${dot(-70,130)}${dot(-190,150)}${dot(-250,40)}${tw(-330,110,10)}${dot(-420,60)}${tw(420,150,13)}${dot(366,70)}${dot(500,90)}${tw(590,40,10)}${dot(650,140)}${dot(-540,130)}${dot(770,80)}
${F('M-1400 262C-700 262-200 232 150 232S1000 262 1700 262V2400H-1400z',HILL)}
<image href="img/star.svg" x="15" y="117" width="123.2" height="120.4"></image>
<image href="img/flame.svg" x="166" y="106" width="117" height="133"></image>
${F('M26 8H134a18 18 0 0 1 18 18V54a18 18 0 0 1-18 18H90L78 88 70 72H26A18 18 0 0 1 8 54V26A18 18 0 0 1 26 8z',W)}${han(87,40,'你好吗？',34)}
<g transform="translate(0 -14)">${F('M180 38H275a18 18 0 0 1 18 18V76a18 18 0 0 1-18 18H236L225 108 214 94H180a18 18 0 0 1-18-18V56a18 18 0 0 1 18-18z',Y)}${han(227.5,66,'我很好',35)}</g>`;

const R='#b8431c',D='#7a2608',O='#e27a2c',P='#ffe2c4';
/* engine and four words crossing a viaduct that stands in water */
const read=()=>{
  const wheel=(x,y,r)=>C(x,y,r,INK)+C(x,y,r*.66,Y)+C(x,y,r*.28,INK);
  let cars='';
  ['我','在','看','书'].forEach((t,i)=>{const x=97+i*49.6,c=x+23;
    cars+=L(`M${n(x-6)} 163H${n(x+6)}`,INK,5)+tile(n(c),130,46.5,54,t,38,{r:10,e:7,edge:R})+B(x-.5,161,47,8,4,INK);});
  /* the eight carriage wheels are round dots on a dashed line */
  for(const[w,c]of[[16,INK],[10.6,Y],[4.6,INK]])cars+=L('M108 174H282',c,w,'stroke-dasharray="0 24.8"');
  /* piers every 72 units; footings and ripples are dashed lines on the same beat */
  const x0=-1362,run=(x,y,on,c,w)=>L(`M${x} ${y}H1690`,c,w,`stroke-dasharray="${on} ${72-on}"`);
  const arches=`M${x0} 186V240${'h16v-14a28 28 0 0 1 56 0v14'.repeat(42)}h16V186z`;
  const feet=run(x0,239,16,D,10)+run(x0+32,244,26,P,4)+run(x0+62,252,22,P,4);
  return `${[[29,58,8],[39,45,12],[58,34,17],[84,28,21],[111,36,17],[136,37,16],[159,42,11],[179,46,7],[197,48,5]].map(([x,y,r])=>C(x,y,r,W)).join('')}${B(41,39,126,14,7,W)}
${F(arches,O)}${feet}${B(-1400,182,3100,9,0,D)}
${F('M18 158 4 178a3 3 0 0 0 3 4H48V158z',D)}${L('M16 167 11 178M24 167 21 178',Y,3)}
${F('M20 112 15 78H39L34 112z',D)}${B(11,69,32,11,5.5,Y)}
${F('M43 112V104a8.5 8.5 0 0 1 17 0V112z',Y)}
${B(16,108,60,44,10,R)}${F('M26 108H36V152H26a12 12 0 0 1-12-12V120a12 12 0 0 1 12-12z',D)}${B(48,112,5,40,0,Y)}
${B(5,118,13,15,5,Y)}
${B(64,84,27,70,4,R)}${F('M55 88a4 4 0 0 1-3-6Q58 73 70 73H88Q95 73 96 82a5 5 0 0 1-5 6z',D)}${B(69,95,17,22,5,P)}
${B(13,147,80,11,5,D)}
${wheel(23,173.5,8.5)}${wheel(47,166,16)}${wheel(78,166,16)}${B(41,162,43,8,4,W)}${C(47,166,2,INK)}${C(78,166,2,INK)}
${cars}`;};
/* tower crane lowering the first word into its gap */
const make=()=>{
  const X=214,T={edge:D,r:12,e:8};let j='',m='';
  for(let x=28,u=1;x<X-10;x+=16,u^=1)j+=`${x===28?'M':'L'}${x} ${u?36:60}`;
  for(let y=66,u=0;y<200;y+=22,u^=1)m+=`${y===66?'M':'L'}${u?X+15:X-15} ${y}`;
  return `${L(`M100 36 ${X} 9 278 60`,P,4)}
${L(m,O,5)}${L(`M${X-15} 60V200M${X+15} 60V200`,Y,7)}
${L(j,O,5)}${L(`M${X-9} 36H28L12 60H290`,Y,7)}
${L(`M${X-15} 60 ${X} 9 ${X+15} 60`,Y,7)}
${B(256,52,34,40,7,INK)}${B(262,64,22,5,2.5,O)}${B(262,75,22,5,2.5,O)}
${F('M158 66H200a5 5 0 0 1 5 5V103a6 6 0 0 1-6 6H170a7 7 0 0 1-7-5L153 73a5 5 0 0 1 5-7z',W)}${F('M164 75H179V94H171a3 3 0 0 1-3-2L162 78a2 2 0 0 1 2-3z',INK)}${B(185,75,13,19,3,INK)}
${B(32,55,32,12,6,INK)}${L('M48 67V84',W,4.5)}${L('M20 106 48 87 76 106',W,4.5)}${C(48,86,7,INK)}${C(48,86,2.5,Y)}
${tile(48,130,80,52,'因为',33,{...T,face:Y})}
${B(-1400,244,3100,9,0,D)}
${L('M48 188H75a11 11 0 0 1 11 11V229a11 11 0 0 1-11 11H21a11 11 0 0 1-11-11V199a11 11 0 0 1 11-11z',P,4,'stroke-dasharray="9 7.94" stroke-dashoffset="4.5"')}
${tile(133,210,80,52,'下雨',33,T)}${tile(235,210,113,52,'我没去',33,T)}`;};

/* one practice square: solid frame, dashed cross */
const sq=(x,y,s)=>`<rect x="${x}" y="${y}" width="${s}" height="${s}" rx="6" fill="#fff" stroke="#e79ab8" stroke-width="3"></rect>${L(`M${x+s/2} ${y+7}V${y+s-6}M${x+7} ${y+s/2}H${x+s-6}`,'#efb4cb',2,'stroke-dasharray="5 6"')}`;
/* calligraphy brush, tip at 0 0, handle straight up: loop, cap, bamboo with two joints, ferrule, pale hair with an inked point */
const brush=(x,y,r)=>`<g transform="translate(${x} ${y}) rotate(${r})">${L('M0-141c-10-5-9-16 0-16s10 11 0 16',W,3.5)}${B(-6.5,-138,13,80,3,'#ffc53d')}${B(-7.5,-115,15,4,2,'#d98f0c')}${B(-7.5,-88,15,4,2,'#d98f0c')}${B(-8,-144,16,10,4,'#7d1038')}${F('M-8-56H8Q13-44 11-32H-11Q-13-44-8-56z','#e79ab8')}${F('M-12.4-38C-5-33 5-43 12.4-38 13-24 7-10 0 0-7-10-13-24-12.4-38z',INK)}${B(-9.5,-66,19,14,4,'#7d1038')}</g>`;
const rod=x=>`${B(x+3,103,14,146,5,'#7d1038')}${B(x+3,97,14,146,5,'#ffc53d')}${B(x,115,20,120,5,'#7d1038')}${B(x,107,20,120,5,'#ffd3e4')}`;
const write = ()=>`${B(30,32,92,56,16,'#7d1038')}${B(30,24,92,56,16,'#3b4b59')}${B(39,32,74,40,10,INK)}${F('M76 32h27a10 10 0 0 1 10 10v20a10 10 0 0 1-10 10H76c-9-12-9-28 0-40z','#5d7081')}
<g transform="translate(8 0) rotate(-9 156 54)">${B(134,46,46,20,4,'#7d1038')}${B(134,40,46,20,4,INK)}${B(164,40,7,20,0,'#ffc53d')}</g>
${B(24,127,252,96,4,'#7d1038')}${B(24,119,252,96,4,'#ffe9f1')}${rod(10)}${rod(270)}
${sq(37,131,72)}${sq(114,131,72)}${sq(191,131,72)}${han(73,167,'我',58)}${han(150,167,'有',58)}
${F('M201 168C205 165 210 169 216 171 225 173 233 171 240 169 247 166 256 171 256 177 255 182 248 183 240 182 230 181 221 182 213 185 207 187 204 183 202 178 200 174 198 170 201 168z',INK)}${brush(247,161,15)}`;
const talk = ()=>`${B(-1400,230,3100,10,0,'#a81a50')}${B(-1400,240,3100,14,0,'#e8659a')}
${L('M66 170V224',INK,10)}${B(32,218,68,14,7,INK)}
${F('M126 10H232a16 16 0 0 1 16 16V42a16 16 0 0 1-16 16H132L114 70Q110 72 110 68V26a16 16 0 0 1 16-16z','#cf2768')}${han(179,34,'大家好',31,W)}
${F('M148 70H268a22 22 0 0 1 22 22V186a22 22 0 0 1-22 22H148a22 22 0 0 1-22-22V148L109 131Q106 128 110 126L126 120V92a22 22 0 0 1 22-22z',W)}
${han(208,101,'我的家',44)}${L('M146 137H270M146 159H270','#ff9cc2',10)}${L('M146 181H212','#ffc53d',10)}
<g transform="rotate(-8 66 176)">${B(24,60,80,118,40,'#a81a50')}${B(24,53,80,118,40,'#cf2768')}${L('M44 76V98M57 68V98M71 68V98M84 76V98',W,6)}${B(24,105,80,14,0,'#ffc53d')}${L('M44 126V148M57 126V156M71 126V156M84 126V148',W,6)}</g>`;

/* Weak spots: a cracked tile with a plaster over it */
const weak = () => {
  const E = '#a83a41', dots = a => C(a, -5, 2, '#b07c08') + C(a, 5, 2, '#b07c08');
  return B(-1400, 232, 3100, 10, 0, '#b8474d') + B(-1400, 242, 3100, 900, 0, '#e46c70')
   + tile(52, 176, 92, 96, '国', 58, { edge: E, r: 18, e: 10 }) + tile(262, 176, 92, 96, '设', 58, { edge: E, r: 18, e: 10 })
   + tile(154, 112, 124, 128, '月', 82, { edge: E, r: 24, e: 11, rot: -9 }) + L('M200 54 188 74 198 84 184 98', INK, 4)
   + G('translate(194 76) rotate(38)', B(-46, -14, 92, 28, 14, Y) + B(-17, -14, 34, 28, 0, '#ffe19a') + [-8, 0, 8].map(dots).join(''));
};
/* a word's width, in characters as wide as it is high (a Latin letter is about .6 of one) */
const wide = s => [...s].reduce((w, c) => w + (/[\u2e80-\uffef]/.test(c) ? 1 : .6), 0);
const fit = (s, room, most) => Math.min(most, room / Math.max(1, wide(s)));
/* Grammar's page: the next pattern coming down between the words round it. w: [before, pattern, after] */
const next = (a, k, b) => {
  const E = '#0b4630', pc = (x, y, w, l, r, f, t) => F(piece(x, y, w, 104, l, r, 0), E, 'transform="translate(0 10)"') + F(piece(x, y, w, 104, l, r, 0), f)
    + han(x + w / 2 + (l < 0 ? 12 : r < 0 ? -12 : 0), y + 52, t, fit(t, w - (l < 0 || r < 0 ? 40 : 26), 54));
  let base = B(-1400, 214, 3100, 46, 0, '#2f9a70');
  for (let x = -1300; x < 1700; x += 100) base += L(`M${x} 214v12a9 9 0 1 1 0 14v22`, '#1f7f5a', 4);
  const aw = a ? 106 : 0, kw = wide(k) > 2 ? 110 : 86, kx = 135 - kw / 2;
  // (its knobs hold the two words apart: none beside it, and that side is plain ground)
  return base + (a ? pc(72 - aw, 102, aw, 0, -1, W, a) : '') + (b ? pc(198, 102, 146, -1, 0, W, b) : '') + G('rotate(-6 135 62)', pc(kx, 8, kw, 1, 1, '#4be3a8', k));
};
/* Phrases' page: the star saying the next pattern, and what could go in its gap */
const say = (pattern, gap) => {
  const s = phrases(), star = s.slice(0, s.indexOf('<path d="M26 8H134')).replace(/<path d="M-(?!1400)\d+ [^>]*><\/path>/g, '').replace(/<circle cx="-[^>]*><\/circle>/g, '');
  const gw = Math.min(150, Math.max(84, wide(gap) * 28 + 32)), x = 306 - gw;
  return star + F('M10 4H176a18 18 0 0 1 18 18V54a18 18 0 0 1-18 18H92L80 90 72 72H10A18 18 0 0 1-8 54V22A18 18 0 0 1 10 4z', W) + han(93, 38, pattern, fit(pattern, 176, 30))
    + (gap ? F(`M${x + 18} 50H288a18 18 0 0 1 18 18V80a18 18 0 0 1-18 18H246L235 112 226 98H${x + 18}a18 18 0 0 1-18-18V68a18 18 0 0 1 18-18z`, Y) + han(x + gw / 2, 74, gap, fit(gap, gw - 24, 29)) : '');
};
/* one tone as a voice, on its own (the Tones page) */
const VOICE = [null, ['M-26 24H8', 12, 24], ['M-22 108 12 34', 14, 30], ['M-26 74C-22 138-2 140 12 70', 14, 60], ['M-22 26 12 112', 14, 118], ['', 0, 72]];
const voice = t => { const [d, x, y] = VOICE[t]; return (d ? L(d, W, 15) : '') + C(x, y, 18, Y) + eye(x - 5, y) + eye(x + 5, y); };

const ART = { recall, tones, listen, look, choose, grammar, phrases, read, make, write, talk, weak, next, say, voice };
/* what each picture fills, for a page's own card (its box on the Practice page is 300 by 260) */
const BOX = { listen: '-10 20 320 210', look: '0 20 300 220', read: '0 10 300 250', make: '0 0 300 254', write: '0 0 300 254', talk: '0 0 300 254',
  choose: '0 20 300 234', weak: '0 20 300 240', next: '-38 0 386 260', say: '-8 0 316 244', voice: '-60 0 120 144' };
const svg = (box, body) => `<svg class="pr-art" viewBox="${box}" aria-hidden="true">${body}</svg>`;
return Object.assign(key => svg('0 0 300 260', ART[key]()), { own: (key, ...more) => svg(BOX[key] || '0 0 300 260', ART[key](...more)) });
})();

/* ---------------------------------------------------------------- the pages of each practice
 * Their shared pieces. Each page leads with one card in its practice's colour (style.css .k-…),
 * its picture beside what it is and Start; under it, what there is to practise.
 *   ppHero(key, {title, line, acts, under, art, cls, tag})   the card across the top
 *   ppScene(key, …)                                          a smaller one, its picture above
 *   ppGo(where, say)   Start: a link, or with '#id' a button the page wires (Enter presses the first)
 *   ppPills([[value, name, count]], at)                      a choice of one
 * A tile says by its colour how it stands, as on the Characters page: pp-k known, pp-l in
 * progress, pp-n new. */
const ppGo = (where, say = 'Start', first = true) => where[0] === '/' ? `<a class="pp-start${first ? ' hero-go' : ''}" href="#${where}">${say}</a>`
  : `<button type="button" class="pp-start${first ? ' hero-go' : ''}" id="${where}">${say}</button>`;
const ppHero = (key, o) => `<section class="pp pp-hero k-${key}${o.cls ? ` ${o.cls}` : ''}"><div class="pp-pic">${o.art || prArt.own(key)}</div>
  <div class="pp-say"><h1>${o.title}</h1><p>${o.line}</p>${o.acts ? `<div class="pp-acts">${o.acts}</div>` : ''}${o.under || ''}</div></section>`;
const ppScene = (key, title, line, acts) => `<section class="pp pp-scene k-${key}"><div class="pp-pic">${prArt.own(key)}</div>
  <div class="pp-say"><h2>${title}</h2><p>${line}</p><div class="pp-acts">${acts}</div></div></section>`;
const ppHead = (title, right = '') => `<div class="pp-h"><h2>${title}</h2>${right ? `<span>${right}</span>` : ''}</div>`;
const ppPills = (list, at, label) => `<div class="pp-pills" role="group" aria-label="${label}">${list.map(([v, name, n]) =>
  `<button type="button" data-v="${v}" aria-pressed="${v === at}">${name}${n == null ? '' : ` <span>${num(n)}</span>`}</button>`).join('')}</div>`;
const ppBar = (share, cls = '') => `<span class="pp-bar${cls ? ` ${cls}` : ''}" aria-hidden="true"><i style="width:${Math.round(100 * Math.max(0, Math.min(1, share || 0)))}%"></i></span>`;
const ppMore = (left, id = 'pp-more') => left > 0 ? `<p class="pp-more"><button type="button" class="btn quiet" id="${id}">Show more</button></p>` : '';
/* the sound of a sentence, drawn: bars, the same each time for the same seed */
const ppWave = (n, seed) => `<svg class="pp-wave" viewBox="0 0 ${n * 5} 40" aria-hidden="true">${Array.from({ length: n }, (_, i) => {
  const h = 5 + Math.round(13 * Math.abs(Math.sin(seed + i * .9) * Math.cos(seed * 2 + i * .37)));
  return `<rect x="${i * 5}" y="${20 - h}" width="3" height="${h * 2}" rx="1.5"></rect>`; }).join('')}</svg>`;

/* a round's question: its card in the practice's colour, what is asked for along its foot, and
   along its top, if need be, the steps or what kind of thing it is */
const ppAsk = (key, body, icon, prompt, top = '') => `<div class="pq k-${key}">${top ? `<div class="pq-top">${top}</div>` : ''}<div class="pq-body">${body}</div>
  <div class="pq-foot" id="pq-foot">${miAsk(icon, prompt)}</div></div>`;
