// Haircuts drawn on a 200x260 head: eyes at y112, chin y190, cheeks x48-152.
const FACES={oval:'M50 104C50 62 70 40 100 40C130 40 150 62 150 104C150 146 128 190 100 190C72 190 50 146 50 104Z',
 round:'M46 108C46 62 68 40 100 40C132 40 154 62 154 108C154 156 130 188 100 188C70 188 46 156 46 108Z',
 square:'M49 104C49 62 68 40 100 40C132 40 151 62 151 104C151 134 149 156 140 170C130 184 116 190 100 190C84 190 70 184 60 170C51 156 49 134 49 104Z',
 heart:'M46 98C46 60 68 40 100 40C132 40 154 60 154 98C152 136 122 170 100 194C78 170 48 136 46 98Z',
 oblong:'M53 104C53 60 72 36 100 36C128 36 147 60 147 104C147 154 128 202 100 202C72 202 53 154 53 104Z'};
const H={
 buzz:{f:'M49 108C45 58 66 35 100 35C134 35 155 58 151 108L146 104C147 88 142 76 134 71C120 65 80 65 66 71C58 76 53 88 54 104Z',fade:1},
 crop:{f:'M48 106C40 54 64 24 98 24C136 22 160 54 152 106L146 104C147 92 144 84 140 79L132 88L123 78L114 90L104 79L94 90L85 79L76 88L68 78L60 82C56 88 54 96 54 104Z',o:[104,26]},
 taper:{f:'M49 108C42 70 50 36 82 26C122 12 160 38 151 108L146 104C147 90 142 76 136 69C112 71 86 64 72 50C68 64 56 76 54 104Z',o:[70,44]},
 twoblock:{f:'M43 100C34 48 64 18 100 18C137 18 166 50 157 100C155 107 150 109 147 104C146 98 142 95 137 97C122 90 108 93 95 99C82 92 68 92 59 98C55 100 53 105 50 108C45 109 43 105 43 100Z',o:[104,22]},
 curtains:{f:'M98 40C92 60 72 72 62 85C54 96 53 112 50 128C40 120 36 100 40 76C45 38 72 18 99 23C128 17 156 38 160 76C164 100 160 120 150 128C147 112 146 96 138 85C128 72 106 60 98 40Z',o:[98,24]},
 flow:{b:'M46 86C32 130 38 166 46 190C56 196 64 186 66 172L134 172C136 186 144 196 154 190C162 166 168 130 154 86Z',f:'M47 118C38 60 60 22 100 20C140 22 162 60 153 118C150 124 148 112 147 100C144 78 126 62 98 56C74 62 56 78 53 100C52 112 50 124 47 118Z',o:[98,58]},
 mullet:{b:'M50 96C40 140 46 176 38 214C52 224 64 212 72 188L128 188C136 212 148 224 162 214C154 176 160 140 150 96Z',f:'M48 108C40 54 64 22 99 22C136 22 160 54 152 108L146 106C147 94 143 86 138 82L128 92L117 80L106 93L95 81L84 92L74 80L62 86C56 90 54 98 54 106Z',o:[100,26]},
 frenchbob:{f:'M100 20C58 18 36 50 37 100C34 132 37 156 44 172C55 176 65 170 67 160C58 140 56 116 57 97C76 90 124 90 143 97C144 116 142 140 133 160C135 170 145 176 156 172C163 156 166 132 163 100C164 50 142 18 100 20Z',o:[100,24]},
 bixie:{b:'M50 100C44 140 50 162 56 178C64 180 68 174 70 166L130 166C132 174 136 180 144 178C150 162 156 140 150 100Z',f:'M46 126C34 66 50 26 92 21C138 14 168 54 156 120C155 134 150 138 147 126C146 108 144 92 134 80C108 88 82 78 70 60C66 78 58 90 56 108C54 126 50 138 46 126Z',o:[70,40]},
 shag:{b:'M48 80C28 130 36 170 24 214C38 220 46 212 52 222C62 214 68 214 72 196L128 196C132 214 138 214 148 222C154 212 162 220 176 214C164 170 172 130 152 80Z',f:'M100 20C58 18 34 52 38 98C36 122 32 142 26 156C40 158 50 146 55 128C57 116 57 104 60 94L70 102L80 90L90 101L100 90L111 101L121 90L131 102L140 94C143 104 143 116 145 128C150 146 160 158 174 156C168 142 164 122 162 98C166 52 142 18 100 20Z',o:[100,24]},
 lob:{b:'M46 80C30 130 34 172 34 212C46 220 62 216 72 208L128 208C138 216 154 220 166 212C166 172 170 130 154 80Z',f:'M100 38C94 62 76 78 66 98C60 114 58 132 48 146C44 164 46 190 44 210C36 212 32 206 33 196C32 150 32 110 38 80C44 38 72 18 100 22C128 18 156 38 162 80C168 110 168 150 167 196C168 206 164 212 156 210C154 190 156 164 152 146C142 132 140 114 134 98C124 78 106 62 100 38Z',o:[100,24]},
 long:{b:'M46 80C26 140 34 200 24 252C44 262 64 258 74 246L126 246C136 258 156 262 176 252C166 200 174 140 154 80Z',f:'M92 43C88 60 68 72 58 96C53 120 54 150 46 176C44 204 48 230 40 254C28 256 24 248 26 236C30 180 26 120 38 78C46 36 72 16 100 20C130 16 156 38 162 78C174 120 170 180 174 236C176 248 172 256 160 254C152 230 156 204 154 176C146 150 147 120 142 96C134 72 108 62 92 43Z',o:[92,24]}
};
const clampHex=(h,d)=>/^#[0-9a-f]{6}$/i.test(h||'')?h:d;
let HID=0;
function curls(col){ // soft perm: overlapping coils along the crown
  let s='';const R=(a,b,n,r,k)=>{for(let i=0;i<n;i++){const t=Math.PI*(1.04+i/(n-1)*.92),x=100+a*Math.cos(t),y=96+b*Math.sin(t),j=(i*7%5)-2;s+=`<circle cx="${(x+j).toFixed(1)}" cy="${(y+j).toFixed(1)}" r="${r}" fill="${k}"/><path d="M${(x-r*.5).toFixed(1)} ${(y+j).toFixed(1)}a${r*.5} ${r*.5} 0 1 1 ${r*.7} ${r*.45}" fill="none" stroke="${shade(col,.28)}" stroke-width="1.5" stroke-linecap="round"/>`}};
  s+=`<path d="M48 106C40 50 66 22 100 22C134 22 160 50 152 106L146 100C146 84 138 74 100 72C62 74 54 84 54 100Z" fill="${shade(col,-.2)}"/>`;
  R(51,64,13,12,shade(col,-.12));R(41,50,11,12,col);R(30,36,8,11.5,shade(col,-.05));R(40,20,8,10,col);return s;
}
function strands(o,col){const [x,y]=o,e=[];for(let i=0;i<34;i++){const a=Math.PI*(-.12+i/33*1.24),ex=100+Math.cos(a)*92,ey=100+Math.sin(a)*150-10;e.push(`<path d="M${x} ${y}Q${(x+(ex-x)*.75).toFixed(0)} ${(y+(ey-y)*.12).toFixed(0)} ${ex.toFixed(0)} ${ey.toFixed(0)}" stroke="${shade(col,i%3?-.28:.26)}" stroke-width="${i%3?1.1:1.5}" opacity="${i%3?.55:.5}"/>`)}
  for(let i=0;i<12;i++){const X=30+i*12.6;e.push(`<path d="M${X} 90Q${X-3} 170 ${X+(i%2?3:-3)} 262" stroke="${shade(col,i%2?-.25:.22)}" stroke-width="1.2" opacity=".4"/>`)}return e.join('')}
function hairLayers(id,col,cut){ // cut: mask the back layer around the face, for photos
  if(id==='perm')return{b:'',f:curls(col)};
  const h=H[id]||H.taper,n=++HID,o=h.o||[100,30],g=`<linearGradient id="g${n}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${shade(col,.14)}"/><stop offset="1" stop-color="${shade(col,-.2)}"/></linearGradient>`;
  const f=`<defs>${g}<clipPath id="c${n}"><path d="${h.f}"/></clipPath></defs><path d="${h.f}" fill="url(#g${n})" ${h.fade?'opacity=".82"':''}/>${h.fade?'':`<g clip-path="url(#c${n})" fill="none">${strands(o,col)}</g>`}`;
  const mask=cut?`<mask id="m${n}"><rect width="200" height="300" fill="#fff"/><path d="${FACES.oval}" fill="#000"/><path d="M76 160L124 160L128 262L72 262Z" fill="#000"/></mask>`:'';
  const b=h.b?`<defs>${mask}<clipPath id="k${n}"><path d="${h.b}"/></clipPath></defs><g ${cut?`mask="url(#m${n})"`:''}><path d="${h.b}" fill="${shade(col,-.25)}"/><g clip-path="url(#k${n})" fill="none">${strands([100,30],shade(col,-.2))}</g></g>`:'';
  return{b,f};
}
function head(id,{hair='#3a261d',skin='#d9a683',shape='oval',bare}={}){
  const L=bare?{b:'',f:''}:hairLayers(id,hair),d=shade(skin,-.17),ln=shade(skin,-.55);
  return `<svg viewBox="10 6 180 254" aria-hidden="true">${L.b}<path d="M80 168L120 168L124 214Q160 222 182 262L18 262Q40 222 76 214Z" fill="${skin}"/><path d="M80 176Q100 206 121 178L124 214Q100 226 78 208Z" fill="${d}"/><ellipse cx="48" cy="120" rx="7" ry="14" fill="${d}"/><ellipse cx="152" cy="120" rx="7" ry="14" fill="${d}"/><path d="${FACES[shape]||FACES.oval}" fill="${skin}"/>
  <path d="M66 100Q77 93 88 99M112 99Q123 93 134 100" fill="none" stroke="${shade(hair,-.1)}" stroke-width="3.4" stroke-linecap="round"/><path d="M68 113Q77 106 87 113M113 113Q123 106 132 113" fill="none" stroke="${ln}" stroke-width="2.4" stroke-linecap="round"/><circle cx="78" cy="113" r="3.4" fill="${ln}"/><circle cx="122" cy="113" r="3.4" fill="${ln}"/><path d="M102 116Q96 134 95 141Q100 146 107 142" fill="none" stroke="${d}" stroke-width="2.6" stroke-linecap="round"/><path d="M86 160Q100 153 114 160Q100 170 86 160Z" fill="${shade(skin,-.3)}"/>${L.f}</svg>`;
}
