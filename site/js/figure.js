// The drawn outfit. One light from the left; each garment gets a base, a shade and an edge.
const shade=(hex,k)=>{const n=parseInt(hex.slice(1),16),f=v=>Math.max(0,Math.min(255,Math.round(k<0?v*(1+k):v+(255-v)*k)));return '#'+[n>>16,n>>8&255,n&255].map(v=>f(v).toString(16).padStart(2,'0')).join('')};
const mir=s=>s+`<g transform="translate(300 0) scale(-1 1)">${s}</g>`;
function garment(kind,col){
  const c=col,d=shade(c,-.22),l=shade(c,.18),ln=shade(c,-.4);
  const p=(a,f=c,x='')=>`<path d="${a}" fill="${f}" ${x}/>`, k=(a,s=ln,w=1.6)=>`<path d="${a}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round"/>`;
  const LONG='M108 112Q150 126 192 112Q211 117 215 142L234 322Q222 331 209 328L193 196L194 306Q150 313 106 306L107 196L91 328Q78 331 66 322L85 142Q89 117 108 112Z';
  const longB=p(LONG)+p('M192 112Q211 117 215 142L234 322Q222 331 209 328L193 196L194 306Q178 310 168 310L176 118Z',d)+k('M107 196L104 160')+k('M193 196L196 160');
  const cuffs=k('M68 312Q80 320 92 317')+k('M232 312Q220 320 208 317');
  const collar=p('M132 108L150 132L128 144L118 114Z',l,`stroke="${ln}"`)+p('M168 108L150 132L172 144L182 114Z',l,`stroke="${ln}"`);
  const btn=(x,ys)=>ys.map(y=>`<circle cx="${x}" cy="${y}" r="2.2" fill="${ln}"/>`).join('');
  const panel=(hem,flare=0,x='')=>mir(p(`M124 104L104 110Q85 116 81 142L60 326Q73 337 90 333L99 236L${96-flare} ${hem}Q116 ${hem+6} 137 ${hem+3}L139 190Z`)+k(`M139 190L137 ${hem+3}`)+k('M99 236L105 165')+x)
    +p(`M176 104L196 110Q215 116 219 142L240 326Q227 337 210 333L201 236L${204+flare} ${hem}Q192 ${hem+5} 184 ${hem+5}L192 190Z`,d,'opacity=".55"');
  const lapel=mir(p('M124 103L106 116L112 142L106 148L139 196L141 176Z',l,`stroke="${ln}"`));
  const pockets=y=>mir(k(`M103 ${y}L128 ${y+3}`,ln,3));
  const g={
   tee:()=>p('M110 112Q150 128 190 112Q209 117 214 134L229 196Q214 206 198 203L193 180L194 306Q150 313 106 306L107 180L102 203Q86 206 71 196L86 134Q91 117 110 112Z')+p('M190 112Q209 117 214 134L229 196Q214 206 198 203L193 180L194 306Q178 310 168 310L176 119Z',d)+k('M126 112Q150 134 174 112',ln,3),
   knit:()=>longB+k('M126 112Q150 134 174 112',ln,4)+cuffs+k('M107 296Q150 303 193 296'),
   sweat:()=>longB+k('M126 112Q150 136 174 112',l,5)+cuffs+k('M107 292Q150 299 193 292')+k('M144 128L150 136L156 128'),
   roll:()=>longB+p('M130 86Q150 94 170 86L173 116Q150 128 127 116Z',l)+k('M129 98Q150 106 171 98')+cuffs,
   shirt:()=>longB+collar+k('M150 134L150 309')+btn(154,[156,188,220,252,284])+cuffs,
   linen:()=>longB+p('M136 108L150 160L164 108Z','var(--sk)')+p('M132 106L150 160L126 146L118 114Z',l,`stroke="${ln}"`)+p('M168 106L150 160L174 146L182 114Z',l,`stroke="${ln}"`)+k('M150 160L150 309')+btn(154,[188,220,252,284])+k('M72 296L94 300')+k('M228 296L206 300'),
   polo:()=>g.tee()+p('M138 110L150 146L162 110Z','var(--sk)')+p('M132 106L150 146L126 136L118 114Z',l,`stroke="${ln}"`)+p('M168 106L150 146L174 136L182 114Z',l,`stroke="${ln}"`)+k('M107 296Q150 303 193 296'),
   dress:()=>p('M122 108Q132 146 150 148Q168 146 178 108L190 112Q196 170 184 226Q186 260 226 474Q150 492 74 474Q114 260 116 226Q104 170 110 112Z')+p('M178 108L190 112Q196 170 184 226Q186 260 226 474Q200 481 180 483Q172 300 168 226Z',d)+k('M116 226Q150 234 184 226')+k('M132 260Q120 380 112 470')+k('M158 262Q160 380 164 478'),
   coat:()=>panel(478,8,k('M96 300L122 306',ln,3))+lapel+btn(133,[230,268]),
   trench:()=>panel(462,14)+lapel+p('M98 262L202 262L203 279L97 279Z',d)+`<rect x="140" y="258" width="22" height="25" rx="3" fill="none" stroke="${ln}" stroke-width="4"/>`+btn(124,[215,240,305,340])+mir(k('M92 132L112 128',ln,3)),
   blazer:()=>panel(338,3)+lapel+pockets(284)+btn(134,[222,250]),
   suit:()=>panel(334,2)+lapel+pockets(282)+btn(134,[224,250]),
   leather:()=>panel(300)+lapel+mir(k('M112 210L124 250',l,3)+k('M97 292L136 296'))+k('M136 196L134 298',l,3),
   suede:()=>panel(306)+mir(p('M126 100L112 112L130 136L141 120Z',l,`stroke="${ln}"`)+k('M104 262L126 266',ln,3)+k('M97 296L136 299'))+btn(133,[170,205,240,275]),
   bomber:()=>g.suede(),
   overshirt:()=>panel(322)+mir(p('M126 100L112 112L130 136L141 120Z',l,`stroke="${ln}"`)+`<rect x="106" y="172" width="25" height="30" fill="${l}" stroke="${ln}"/>`)+btn(134,[160,215,250,285]),
   shell:()=>panel(320)+mir(p('M122 84L110 112L134 132L142 116Z',l,`stroke="${ln}"`)+k('M106 220L118 256',ln,3))+k('M137 130L136 320',l,3),
   puffer:()=>mir(p('M126 92L108 106Q78 112 72 146L52 322Q70 342 94 334L100 240L92 318Q114 330 139 324L141 118Z')+k('M74 168Q106 178 140 168')+k('M68 212Q104 222 140 210')+k('M62 256Q80 262 98 258')+k('M98 256Q118 262 139 252')+k('M57 296Q76 302 94 298')+k('M95 294Q118 300 139 292')+k('M80 130Q110 138 140 128'))+p('M174 92L192 106Q222 112 228 146L248 322Q230 342 206 334L200 240L208 318Q196 324 184 325L190 118Z',d,'opacity=".5"'),
   wide:()=>p('M108 288L192 288L209 566Q182 572 157 566L150 356L143 566Q118 572 91 566Z')+p('M150 288L192 288L209 566Q182 572 157 566L150 356Z',d)+k('M126 304L116 562')+k('M174 304L184 562')+k('M108 300L192 300'),
   straight:()=>p('M108 288L192 288L191 564Q174 568 158 564L150 356L142 564Q126 568 109 564Z')+p('M150 288L192 288L191 564Q174 568 158 564L150 356Z',d)+k('M126 304L126 560')+k('M174 304L174 560')+k('M108 300L192 300'),
   jeans:()=>p('M108 288L192 288L193 562Q174 566 157 562L150 356L143 562Q126 566 107 562Z')+p('M150 288L192 288L193 562Q174 566 157 562L150 356Z',d)+p('M118 330L136 330L134 470L116 470Z',l,'opacity=".35"')+k('M108 548L143 549','#d9a35a',1.3)+k('M157 549L192 548','#d9a35a',1.3)+k('M112 302Q118 322 134 318','#d9a35a',1.3)+k('M188 302Q182 322 166 318','#d9a35a',1.3),
   jogger:()=>p('M108 288L192 288L186 540L184 562L160 562L150 356L140 562L116 562L114 540Z')+p('M150 288L192 288L186 540L184 562L160 562L150 356Z',d)+k('M112 300L117 548','#fff',2.4)+k('M188 300L183 548','#fff',2.4)+k('M114 544L140 544')+k('M160 544L186 544'),
   shorts:()=>p('M107 288L193 288L203 424Q178 431 154 425L150 352L146 425Q122 431 97 424Z')+p('M150 288L193 288L203 424Q178 431 154 425L150 352Z',d)+k('M107 300L193 300'),
   skirt:()=>p('M110 288L190 288Q206 380 219 486Q150 503 81 486Q94 380 110 288Z')+p('M166 288L190 288Q206 380 219 486Q196 492 178 494Z',d)+k('M130 304Q118 400 112 488')+k('M154 304Q154 400 152 496')
  };
  const sole='#efece4', foot=(up,s,extra='')=>mir(p(`M${up?'112 528L142 528':'112 558L142 558'}L144 586Q124 594 101 587Q104 572 112 562Z`)+p('M100 583Q122 592 145 583L145 591Q122 599 99 591Z',s)+extra)+p(`M${up?'158 528L188 528':'158 558L188 558'}L188 562Q196 572 199 587Q190 591 180 591Z`,d,'opacity=".5"');
  Object.assign(g,{
   loafer:()=>foot(0,shade(c,-.45),k('M110 568Q126 562 142 568',l,4)), derby:()=>foot(0,shade(c,-.5),k('M120 566L136 566',l)+k('M119 572L136 572',l)),
   sneaker:()=>foot(0,c==='#fbfaf7'?'#d6d2c8':sole,k('M118 564L138 564')+k('M116 570L138 570')+k('M114 576L138 576')),
   trail:()=>foot(0,'#d8572c',k('M118 564L138 570',l,2.4)+k('M138 564L116 572',l,2.4)), boot:()=>foot(1,shade(c,-.5),k('M112 540L142 540',l)+k('M127 530L127 556',l)),
   sandal:()=>mir(p('M112 556L142 556L144 584L102 584Z','var(--sk)')+p('M100 582L145 582L145 590L99 590Z')+p('M108 566L143 562L144 571L104 577Z')),
   heel:()=>mir(p('M116 556L142 556L141 584L108 586Z','var(--sk)')+p('M106 576Q124 568 143 574L142 588L104 588Z')+k('M112 556Q127 562 142 556',c,3)+p('M132 586L141 586L140 598L134 598Z'))
  });
  return (g[kind]||g.tee)();
}
function accessory(kind,c){
  const d=shade(c,-.25),l=shade(c,.2);
  return ({
   scarf:`<path d="M122 96Q150 118 178 96L186 118Q150 146 114 118Z" fill="${c}"/><path d="M122 122L146 130L140 262L112 258Z" fill="${d}"/><path d="M112 258L140 262M118 262v10M126 263v10M134 264v10" stroke="${l}" stroke-width="2"/><path d="M120 106Q150 128 180 106" stroke="${l}" stroke-width="2" fill="none"/>`,
   beanie:`<path d="M124 48Q124 16 150 16Q176 16 176 48Z" fill="${c}"/><path d="M121 42Q150 34 179 42L179 56Q150 48 121 56Z" fill="${d}"/>`,
   cap:`<path d="M125 46Q124 20 150 20Q176 20 175 46Z" fill="${c}"/><path d="M122 44Q150 34 178 44Q182 54 176 57Q150 45 124 57Q118 54 122 44Z" fill="${d}"/>`,
   glasses:`<g fill="${c}"><rect x="129" y="57" width="18" height="12" rx="5"/><rect x="153" y="57" width="18" height="12" rx="5"/><path d="M146 60h8v3h-8z"/></g>`,
   tote:`<path d="M226 334Q229 300 240 300Q251 300 254 334" fill="none" stroke="${d}" stroke-width="4"/><path d="M212 366L268 366L274 446L206 446Z" fill="${c}"/><path d="M222 368Q226 326 240 326Q254 326 258 368" fill="none" stroke="${d}" stroke-width="5"/><path d="M212 366L268 366L269 376L211 376Z" fill="${d}"/>`.replace(/<path d="M226[^>]*>/,''),
   clutch:`<rect x="208" y="334" width="54" height="34" rx="4" fill="${c}"/><path d="M208 336L235 354L262 336" fill="none" stroke="${d}" stroke-width="2.5"/>`,
   belt:`<path d="M108 288L192 288L192 299L108 299Z" fill="${c}"/><rect x="143" y="286" width="14" height="15" rx="2" fill="none" stroke="#d9b45b" stroke-width="3"/>`,
   watch:`<path d="M62 317L88 321L87 330L61 326Z" fill="${d}"/><circle cx="74" cy="323" r="7.5" fill="${l}" stroke="${d}" stroke-width="2"/>`,
   tie:`<path d="M144 124L156 124L154 136L162 230L150 246L138 230L146 136Z" fill="${c}"/><path d="M144 124L156 124L154 136L146 136Z" fill="${d}"/>`,
   square:`<path d="M180 176L198 174L196 184L181 185Z" fill="${c}"/>`,
   necklace:`<path d="M134 108Q150 138 166 108" fill="none" stroke="${c}" stroke-width="2.6"/><circle cx="150" cy="125" r="3.6" fill="${c}"/>`,
   gloves:`<ellipse cx="72" cy="338" rx="13" ry="17" fill="${c}"/><ellipse cx="228" cy="338" rx="13" ry="17" fill="${c}"/>`,
   pack:`<path d="M112 112Q106 170 112 240M188 112Q194 170 188 240" fill="none" stroke="${c}" stroke-width="10"/><path d="M110 176L190 176" stroke="${d}" stroke-width="4"/>`
  })[kind]||'';
}
const label=([k,c])=>{const s=C[c][0]+' '+T[k];return s};
const ACCN={scarf:'scarf',beanie:'beanie',cap:'cap',glasses:'sunglasses',tote:'tote',clutch:'clutch',belt:'belt',watch:'watch',tie:'tie',square:'pocket square',necklace:'necklace',gloves:'gloves',pack:'backpack'};
const METAL={butter:'Gold',grey:'Steel'};
const accLabel=([k,c])=>(k==='watch'||k==='necklace'?METAL[c]||C[c][0]:C[c][0])+' '+ACCN[k];
function figure(L,skin){
  const h=([k,c])=>garment(k,C[c][1]), dress=L.t[0]==='dress';
  const pre=L.a.filter(a=>['tie','belt','necklace'].includes(a[0])), post=L.a.filter(a=>!['tie','belt','necklace'].includes(a[0]));
  const A=a=>accessory(a[0],C[a[1]][1]);
  const rows=[]; const add=(txt,x,y)=>rows.push([txt,x,y]);
  if(L.o)add(label(L.o),222,190); add(label(L.t),L.o?163:206,L.o?150:180); if(!dress)add(label(L.b),L.b[0]==='shorts'?192:180,L.b[0]==='shorts'?380:L.o&&['coat','trench'].includes(L.o[0])?515:450); add(label(L.s),192,578);
  const ys=L.o?{0:200,1:140}:{0:170};
  const labs=rows.map(([t,x,y],i)=>{const ly=L.o&&i<2?ys[i]:i===0?170:y; const [a,...r]=t.split(' ');const two=t.length>17;const w=t.split(' ');const m=Math.ceil(w.length/2);
    return `<path d="M${x} ${y}L286 ${ly}" stroke="currentColor" stroke-width="1.2" fill="none"/><circle cx="${x}" cy="${y}" r="3.4" fill="currentColor"/><text x="292" y="${two?ly-3:ly+6}">${two?`${w.slice(0,m).join(' ')}<tspan x="292" dy="20">${w.slice(m).join(' ')}</tspan>`:t}</text>`}).join('');
  const sk=skin||'#d9a683',sd=shade(sk,-.16);
  return `<svg class="fig" viewBox="30 0 410 606" role="img" aria-label="Drawn outfit: ${rows.map(r=>r[0]).join(', ')}" style="--sk:${sk}">
  <ellipse cx="150" cy="593" rx="96" ry="9" fill="#000" opacity=".16"/>
  <g fill="${sk}"><path d="M138 80L162 80L165 114L135 114Z" fill="${sd}"/><path d="M110 112Q150 100 190 112L192 300L108 300Z"/><path d="M110 112Q88 118 84 146L62 330L88 334L108 180Z"/><path d="M190 112Q212 118 216 146L238 330L212 334L192 180Z" fill="${sd}"/><path d="M112 290L188 290L184 560L160 560L150 360L140 560L116 560Z"/>
  <ellipse cx="72" cy="337" rx="11" ry="15"/><ellipse cx="228" cy="337" rx="11" ry="15" fill="${sd}"/><path d="M126 54Q126 26 150 26Q174 26 174 54Q174 88 150 94Q126 88 126 54Z"/><path d="M160 28Q174 34 174 54Q174 88 150 94Q166 76 160 28Z" fill="${sd}"/></g>
  ${L.a.some(a=>a[0]==='beanie'||a[0]==='cap')?'':'<path d="M124 58Q118 18 150 18Q182 18 176 58Q172 42 160 38Q136 40 128 44Q125 50 124 58Z" fill="#2a1f1c"/>'}
  ${h(L.s)}${dress?'':h(L.b)}${pre.filter(a=>a[0]==='belt').map(A).join('')}${h(L.t)}${pre.filter(a=>a[0]!=='belt').map(A).join('')}${pre.some(a=>a[0]==='belt')?A(pre.find(a=>a[0]==='belt')):''}${L.o?h(L.o):''}${post.map(A).join('')}
  <g font-size="17" fill="currentColor">${labs}</g></svg>`;
}
// stand-in picture for closet items saved without a photo
function icon(cat,hex,name=''){ // name picks a closer drawing than the category alone
  const m={Tops:['tee','56 96 188 222'],Knitwear:['knit','50 96 200 244'],Outerwear:['coat','46 90 208 400'],Bottoms:['straight','70 274 160 304'],Dresses:['dress','56 96 188 398'],Shoes:['sneaker','84 540 132 66']};
  const J='46 86 208 262',B='70 274 160 304',F='84 520 132 84',by={
   Tops:[[/hood|sweat|fleece/i,'sweat','50 96 200 244'],[/polo|rugby/i,'polo','56 96 188 222'],[/shirt/i,'shirt','50 96 200 244']],
   Outerwear:[[/puffer|down|parka/i,'puffer',J],[/trench/i,'trench','46 90 208 390'],[/blazer|suit/i,'blazer',J],[/leather|biker/i,'leather',J],[/shell|rain|anorak|windbreaker/i,'shell',J],[/jacket|bomber|chore|overshirt|varsity|fleece/i,'overshirt',J]],
   Bottoms:[[/short/i,'shorts','70 274 160 170'],[/skirt/i,'skirt','60 274 180 236'],[/jean|denim/i,'jeans',B],[/wide|baggy/i,'wide',B],[/track|sweat|jogger/i,'jogger',B]],
   Shoes:[[/boot/i,'boot',F],[/loafer/i,'loafer',F],[/sandal|slide/i,'sandal',F],[/heel|pump/i,'heel',F],[/derby|oxford|brogue/i,'derby',F]]}[cat];
  if(cat==='Accessories'){const a=[[/beanie|knit hat/i,'beanie','110 8 80 56'],[/cap|hat/i,'cap','110 12 80 54'],[/scarf/i,'scarf','96 90 108 190'],[/glasses|shades/i,'glasses','118 46 64 34'],[/belt/i,'belt','96 268 108 50'],[/watch/i,'watch','50 304 50 38'],[/tie\b/i,'tie','124 116 52 140'],[/clutch|pouch|wallet/i,'clutch','200 326 70 50'],[/necklace|chain/i,'necklace','124 98 52 40'],[/glove/i,'gloves','46 312 208 50'],[/./,'tote','190 310 100 150']].find(x=>x[0].test(name||'x'));return `<svg viewBox="${a[2]}" aria-hidden="true">${accessory(a[1],hex)}</svg>`}
  const hit=(cat==='Tops'&&/t-?shirt|tee\b/i.test(name))?null:list(by).find(x=>x[0].test(name)),[k,v]=hit?[hit[1],hit[2]]:m[cat]||m.Tops;return `<svg viewBox="${v}" aria-hidden="true" style="--sk:transparent">${garment(k,hex)}</svg>`;
}
