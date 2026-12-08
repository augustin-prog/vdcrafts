import { useEffect, useRef, useState } from "react";
import { useLang } from "@/lib/i18n/LanguageContext";

const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const ease=x=>{x=clamp(x);return x*x*(3-2*x);};
const mix=(a,b,t)=>a+(b-a)*t;
const C={blue:"#60a5fa",cyan:"#22d3ee",green:"#4ade80",yellow:"#facc15",orange:"#fb923c",pink:"#f472b6",purple:"#a78bfa",white:"#f8fafc",muted:"#94a3b8",dark:"#111827"};
const palette=[C.blue,C.green,C.yellow,C.purple,C.orange,C.pink];
const Txt=({x=320,y=310,children,size=16,color=C.white,anchor="middle"})=><text x={x} y={y} fontSize={size} textAnchor={anchor} fill={color} fontWeight="600">{children}</text>;
const Line=({x1,y1,x2,y2,color=C.muted,width=2,dash})=><line {...{x1,y1,x2,y2}} stroke={color} strokeWidth={width} strokeDasharray={dash} strokeLinecap="round"/>;
const Box=({x,y,w,h,fill=C.dark,stroke=C.muted,r=12,children})=><g><rect x={x} y={y} width={w} height={h} rx={r} fill={fill} stroke={stroke}/>{children}</g>;
const Dot=({x,y,r=8,color=C.cyan})=><circle cx={x} cy={y} r={r} fill={color}/>;
const Arrow=({x,y,dx,dy,color=C.cyan})=>{const angle=Math.atan2(dy,dx)*180/Math.PI;return <g><Line x1={x} y1={y} x2={x+dx} y2={y+dy} color={color} width={3}/><path d="M0 0 L-10 -5 L-10 5 Z" fill={color} transform={`translate(${x+dx} ${y+dy}) rotate(${angle})`}/></g>};
const Pill=({x,y,children,color=C.cyan})=><g><rect x={x-76} y={y-20} width="152" height="32" rx="16" fill={color} fillOpacity=".15" stroke={color}/><Txt x={x} y={y+1} size={13} color={color}>{children}</Txt></g>;
const stage=(p,a,b)=>ease((p-a)/(b-a));
const PLOT={left:85,right:550,top:70,bottom:260};

export const MOTION_SLUGS=[
"lentille-convergente","dispersion-lumineuse","chute-resistance-air",
"groenland-afrique","logos-simplification","taille-soleil","plier-papier","sang-rouge","cables-sous-marins","shrinkflation","etoiles-passe","effet-leurre","illusions-optique","pangee","adn-cellule","monty-hall","anniversaires","cleopatre-pyramides","annee-sans-ete","rift-africain","tutoriel-carte","tutoriel-graphique","decouverte-vdcrafts","quatre-representations","centraliser-creations"];
const TITLES={
"lentille-convergente":["Les rayons convergent","Rays converge"],
"dispersion-lumineuse":["La lumière se sépare","Light separates"],
"chute-resistance-air":["Deux chutes, deux vitesses","Two falls, two speeds"],
"groenland-afrique":["Comparer les surfaces","Compare areas"],
"logos-simplification":["Du détail à la silhouette","From detail to silhouette"],
"taille-soleil":["Comparer les diamètres","Compare diameters"],
"plier-papier":["Une croissance exponentielle","Exponential growth"],
"sang-rouge":["Le sang reste rouge","Blood stays red"],
"cables-sous-marins":["Un signal traverse l’océan","A signal crosses the ocean"],
"shrinkflation":["Moins de produit, même prix","Less product, same price"],
"etoiles-passe":["La lumière voyage","Light travels"],
"effet-leurre":["Comparer les offres","Compare offers"],
"illusions-optique":["Mesurer plutôt que croire","Measure rather than assume"],
"pangee":["Des continents mobiles","Moving continents"],
"adn-cellule":["Déplier l’ADN","Unpack DNA"],
"monty-hall":["Trois portes, deux stratégies","Three doors, two strategies"],
"anniversaires":["La probabilité augmente","Probability grows"],
"cleopatre-pyramides":["Voyager dans le temps","Travel through time"],
"annee-sans-ete":["Une chaîne climatique","A climate chain"],
"rift-africain":["Deux blocs s’écartent","Two blocks move apart"],
"tutoriel-carte":["Construire une carte","Build a map"],
"tutoriel-graphique":["Des données aux barres","From data to bars"],
"decouverte-vdcrafts":["Une idée devient un visuel","An idea becomes a visual"],
"quatre-representations":["Quatre façons de représenter","Four ways to represent"],
"centraliser-creations":["Classer ses supports","Organise projects"]};
const rects=["M65 70L155 58L190 110L155 158L72 145Z","M155 58L245 72L272 135L190 110Z","M190 110L272 135L250 190L155 158Z","M72 145L155 158L250 190L198 234L88 218Z"];
function Scene({slug,p,en}){
 const L=(a,b)=>en?b:a;
 const q=stage(p,0.12,0.85);
 switch(slug){
 case "lentille-convergente":{
 const d=mix(210,150,q),f=70,v=f*d/(d-f),height=60,ih=-v/d*height;
 const ox=320-d,ix=320+v,y=180;
 return <><Line x1={35} y1={y} x2={605} y2={y} dash="5 6"/><ellipse cx="320" cy={y} rx="13" ry="115" fill={C.cyan} fillOpacity=".14" stroke={C.cyan} strokeWidth="2"/>{[-f,0,f].map((n,i)=><g key={i}><Dot x={320+n} y={y} r={3}/><Txt x={320+n} y={y+22} size={12}>{["F","O","F′"][i]}</Txt></g>)}<Arrow x={ox} y={y} dx={0} dy={-height} color={C.orange}/><Arrow x={ix} y={y} dx={0} dy={-ih} color={C.green}/><path d={`M${ox} ${y-height} H320 L${ix} ${y-ih}`} stroke={C.yellow} strokeWidth="3" fill="none" strokeDasharray="12 5" strokeDashoffset={-p*140}/><path d={`M${ox} ${y-height} L320 ${y} L${ix} ${y-ih}`} stroke={C.blue} strokeWidth="3" fill="none" strokeDasharray="12 5" strokeDashoffset={-p*140}/><Txt x={ox} y={y-height-15}>{L("Objet","Object")}</Txt><Txt x={ix} y={y-ih+24}>{L("Image renversée","Inverted image")}</Txt></>;
 }
 case "dispersion-lumineuse":{
 const colors=["#ef4444","#fb923c","#facc15","#4ade80","#22d3ee","#818cf8","#c084fc"];
 return <><path d="M305 65 L215 265 H400 Z" fill={C.cyan} fillOpacity=".12" stroke={C.cyan} strokeWidth="2"/><Line x1={40} y1={150} x2={mix(40,267,stage(p,0,.26))} y2={150} color={C.white} width={7}/>{colors.map((c,i)=>{const a=stage(p,.2,.9),y=170+i*17;return <path key={c} d={`M267 150 L355 173 L${mix(355,597,a)} ${mix(173,y,a)}`} fill="none" stroke={c} strokeWidth="3" opacity={a}/>;})}<Txt x={125} y={127}>{L("Lumière blanche","White light")}</Txt><Txt x={305} y={292}>{L("Prisme · schéma","Prism · schematic")}</Txt><Txt x={522} y={140}>{L("Spectre","Spectrum")}</Txt></>;
 }
 case "chute-resistance-air":{
 const t=p*5,g=9.81,vt=Math.sqrt(g/.1),h=50;
 const vac=Math.min(h,.5*g*t*t),air=Math.min(h,vt*vt/g*Math.log(Math.cosh(g*t/vt)));
 return <>{[170,470].map((x,i)=><g key={x}><Line x1={x} y1={65} x2={x} y2={265} dash="5 7"/><Dot x={x} y={65+200*(i?air:vac)/h} r={13} color={i?C.green:C.blue}/><Txt x={x} y={42}>{i?L("Avec air","With air"):L("Dans le vide","In vacuum")}</Txt><Txt x={x} y={292} color={i?C.green:C.blue}>{(i?air:vac).toFixed(1)} m</Txt></g>)}<Line x1={60} y1={280} x2={580} y2={280}/><Txt x={320} y={326}>t = {t.toFixed(1)} s</Txt></>;
 }
 case "groenland-afrique":{
 const side=mix(160,160*Math.sqrt(2.17/30),q);
 return <><rect x="95" y="95" width="160" height="160" rx="6" fill={C.green}/><rect x={425-side/2} y={175-side/2} width={side} height={side} rx="6" fill={C.blue}/><Txt x={175} y={80}>{L("Afrique","Africa")}</Txt><Txt x={425} y={80}>{L("Groenland","Greenland")}</Txt><Txt x={175} y={282}>30 M km²</Txt><Txt x={425} y={282}>2,17 M km²</Txt><Txt y={326} color={C.yellow}>{L("Comparaison de surfaces · ≈ 14 fois","Area comparison · ≈ 14 times")}</Txt></>;
 }
 case "logos-simplification":{
 return <><g transform={`translate(320 175) scale(${mix(1,.52,q)})`}><path d="M-100 70 L0 -100 L100 70 L40 70 L0 0 L-40 70 Z" fill={C.cyan}/><g opacity={1-q}>{Array.from({length:12},(_,i)=><circle key={i} cx={Math.cos(i*Math.PI/6)*123} cy={Math.sin(i*Math.PI/6)*123} r="9" fill={palette[i%6]}/>)}<circle r="142" fill="none" stroke={C.purple} strokeWidth="4"/><path d="M-75 40L0 -60L75 40" fill="none" stroke={C.white} strokeWidth="5"/></g></g><Txt y={327}>{L("Préserver les signes distinctifs","Keep distinctive cues")}</Txt></>;
 }
 case "taille-soleil":{
 const sunR=mix(22,120,q),earthR=120/109;
 return <><circle cx="255" cy="172" r={sunR} fill={C.yellow}/><circle cx="255" cy="172" r={sunR+8} fill="none" stroke={C.orange} strokeOpacity=".6" strokeWidth="2"/><Dot x={505} y={172} r={mix(22,earthR,q)} color={C.blue}/><Txt x={255} y={325}>{L("Soleil","Sun")} · 1,39 M km</Txt><Txt x={505} y={213}>{L("Terre","Earth")}</Txt><Txt x={505} y={233} size={13}>12 742 km</Txt><Txt x={505} y={265} color={C.yellow}>109 : 1</Txt></>;
 }
 case "plier-papier":{
 const n=Math.floor(p*42),distance=.1*2**n/1e6;
 const logH=190*n/42;
 return <><Line x1={85} y1={265} x2={570} y2={265}/><rect x="130" y={265-Math.max(2,logH)} width="110" height={Math.max(2,logH)} fill={C.cyan} rx="3"/><Line x1={90} y1={265-190*Math.log2(384400*1e6/.1)/42} x2={560} y2={265-190*Math.log2(384400*1e6/.1)/42} color={C.yellow} dash="5 5"/><Txt x={425} y={110} size={34} color={C.cyan}>2^{n}</Txt><Txt x={425} y={150}>{n} {L("pliages","folds")}</Txt><Txt x={425} y={185}>{distance>=.01?distance.toLocaleString(en?"en":"fr",{maximumFractionDigits:2})+" km":(.1*2**n).toLocaleString(en?"en":"fr",{maximumFractionDigits:1})+" mm"}</Txt><Txt y={310} size={14}>{L("Échelle logarithmique · modèle idéal","Logarithmic scale · ideal model")}</Txt><Txt y={331} size={13} color={C.yellow}>{L("Repère : distance Terre–Lune","Reference: Earth–Moon distance")}</Txt></>;
 }
 case "sang-rouge":{
 const x=80+480*p;
 return <><rect x="50" y="100" width="540" height="135" rx="65" fill="#450a0a" stroke="#f87171" strokeWidth="2"/>{Array.from({length:9},(_,i)=>{const xx=70+((i*63+p*480)%500);return <g key={i} transform={`translate(${xx} ${150+20*Math.sin(i*2+p*8)}) rotate(${i*35})`}><ellipse rx="23" ry="12" fill={xx<320?"#ef4444":"#991b1b"} stroke="#f87171" strokeWidth="1.5"/><ellipse rx="9" ry="5" fill="#450a0a" opacity=".55"/></g>;})}<Line x1={320} y1={85} x2={320} y2={250} dash="4 5"/><Txt x={165} y={70}>{L("Riche en O₂","O₂-rich")}</Txt><Txt x={475} y={70}>{L("Moins oxygéné","Less oxygenated")}</Txt><Txt y={307} color={C.orange}>{L("Rouge vif → rouge sombre","Bright red → dark red")}</Txt><Dot x={x} y={270} r={4}/></>;
 }
 case "cables-sous-marins":{
 const x=65+510*p,y=190+52*Math.sin(Math.PI*p);
 return <><rect x="32" y="112" width="576" height="165" rx="10" fill="#0c4a6e"/><path d="M32 112 H115 L150 220 H32Z M608 112H525L490 220H608Z" fill="#166534"/><path d="M65 190 Q320 294 575 190" stroke={C.yellow} strokeWidth="4" fill="none"/>{[.25,.5,.75].map(t=><Dot key={t} x={65+510*t} y={190+104*t*(1-t)*2} r={4} color={C.orange}/>)}<Dot x={x} y={190+208*p*(1-p)} r={7} color={C.white}/><Txt x={100} y={90}>{L("Station A","Station A")}</Txt><Txt x={540} y={90}>{L("Station B","Station B")}</Txt><Txt y={315}>{L("Signal lumineux dans la fibre","Light signal in the fibre")}</Txt></>;
 }
 case "shrinkflation":{
 const mass=Math.round(mix(500,400,q));
 return <><Box x={80} y={65} w={170} h={195} stroke={C.cyan}/><rect x="100" y={240-150} width="130" height="150" rx="5" fill={C.blue}/><Txt x={165} y={55}>500 g</Txt><Box x={390} y={65} w={170} h={195} stroke={C.cyan}/><rect x="410" y={240-150*mass/500} width="130" height={150*mass/500} rx="5" fill={C.orange}/><Txt x={475} y={55}>{mass} g</Txt><Txt x={165} y={290}>3 € · 6 €/kg</Txt><Txt x={475} y={290}>3 € · {(3000/mass).toFixed(2)} €/kg</Txt><Txt y={327} color={C.yellow}>+{((500/mass-1)*100).toFixed(0)} % / kg</Txt></>;
 }
 case "etoiles-passe":{
 const x=mix(105,535,p);
 return <><circle cx="85" cy="170" r="37" fill={C.yellow}/><circle cx="555" cy="170" r="24" fill={C.blue}/><path d="M55 170H575" stroke={C.muted} strokeDasharray="5 8" fill="none"/><Dot x={x} y={170} r={8} color={C.white}/><circle cx={x} cy="170" r="18" stroke={C.yellow} strokeOpacity=".5" fill="none"/><Txt x={85} y={115}>{L("Étoile","Star")}</Txt><Txt x={555} y={115}>{L("Terre","Earth")}</Txt><Txt y={235} color={C.cyan}>{Math.round(p*100)} {L("ans de trajet (exemple)","years of travel (example)")}</Txt><Txt y={315}>{L("Distance : 100 années-lumière","Distance: 100 light-years")}</Txt></>;
 }
 case "effet-leurre":{
 const y=mix(365,82,stage(p,.3,.7));
 return <><Box x={65} y={82} w={150} h={180} stroke={C.blue}><Txt x={140} y={113}>{L("Petit","Small")}</Txt><Txt x={140} y={170} size={30}>3 €</Txt><Txt x={140} y={220}>300 ml</Txt></Box><g transform={`translate(0 ${y-82})`}><Box x={245} y={82} w={150} h={180} stroke={C.orange}><Txt x={320} y={113}>{L("Leurre","Decoy")}</Txt><Txt x={320} y={170} size={30}>6 €</Txt><Txt x={320} y={220}>450 ml</Txt></Box></g><Box x={425} y={82} w={150} h={180} stroke={q>.5?C.green:C.muted}><Txt x={500} y={113}>{L("Grand","Large")}</Txt><Txt x={500} y={170} size={30}>6 €</Txt><Txt x={500} y={220}>600 ml</Txt></Box><Txt y={320}>{L("Exemple fictif · le grand domine le leurre","Fictional example · large dominates decoy")}</Txt></>;
 }
 case "illusions-optique":{
 const a=mix(30,0,q);
 return <>{[115,230].map((y,i)=><g key={y}><Line x1={160} y1={y} x2={480} y2={y} width={4} color={C.white}/>{[160,480].map((x,j)=>{const d=(i===0?1:-1)*(j===0?1:-1);return <path key={x} d={`M${x+d*a} ${y-30} L${x} ${y} L${x+d*a} ${y+30}`} stroke={C.cyan} strokeWidth="3" fill="none"/>;})}</g>)}<g opacity={q}><Line x1={160} y1={68} x2={160} y2={278} color={C.yellow} dash="5 5"/><Line x1={480} y1={68} x2={480} y2={278} color={C.yellow} dash="5 5"/><Txt y={316} color={C.yellow}>{L("Même longueur","Same length")}</Txt></g></>;
 }
 case "pangee":{
 const chunks=[[-75,-40, -160,-65],[-10,10,-70,60],[55,-36,125,-85],[60,38,150,78]];
 return <><ellipse cx="320" cy="175" rx="270" ry="130" fill="#0c4a6e" stroke={C.blue}/>{chunks.map(([x,y,dx,dy],i)=><g key={i} transform={`translate(${320+x+dx*q*.62} ${175+y+dy*q*.62}) rotate(${(i-1.5)*q*22})`}><path d="M-50 -40L12 -52L58 -20L42 34L-15 47L-62 12Z" fill={palette[i]} stroke={C.dark} strokeWidth="2"/></g>)}<Txt y={310}>{L("Représentation schématique de la fragmentation","Schematic representation of breakup")}</Txt><Txt y={331} size={12} color={C.muted}>{L("Pas une carte paléogéographique","Not a palaeogeographic map")}</Txt></>;
 }
 case "adn-cellule":{
 const amp=mix(13,50,q),span=mix(100,460,q),x0=320-span/2;
 const pts=Array.from({length:81},(_,i)=>{const x=x0+i*span/80,y=amp*Math.sin(i*Math.PI/10);return [x,175+y];});
 return <><circle cx="320" cy="175" r={mix(110,135,q)} stroke={C.purple} strokeWidth="3" fill="none" opacity={1-q}/><circle cx="320" cy="175" r="50" stroke={C.blue} fill="none" opacity={1-q}/><polyline points={pts.map(([x,y])=>x+","+y).join(" ")} fill="none" stroke={C.cyan} strokeWidth="4"/><polyline points={pts.map(([x,y])=>x+","+(350-y)).join(" ")} fill="none" stroke={C.pink} strokeWidth="4"/>{pts.filter((_,i)=>i%5===0).map(([x,y],i)=><Line key={i} x1={x} y1={y} x2={x} y2={350-y} color={C.muted}/>)}<Txt y={320}>{L("ADN compacté → ADN déroulé (schéma)","Packed DNA → unpacked DNA (schematic)")}</Txt></>;
 }
 case "monty-hall":{
 const opening=stage(p,.26,.56),reveal=stage(p,.65,.95);
 return <>{[115,320,525].map((x,i)=><g key={x}><Box x={x-63} y={75} w={126} h={185} stroke={i===0?C.blue:i===2?C.green:C.muted}><Txt x={x} y={170} size={35}>{i===2?"★":"●"}</Txt></Box><rect x={x-63} y={75} width={126*(1-(i===1?opening:i===2?reveal:0))} height="185" fill={palette[i]} stroke={C.white} rx="8"/><Txt x={x} y={55}>{i+1}</Txt></g>)}<Txt x={115} y={289} color={C.blue}>{L("Garder : 1/3","Stay: 1/3")}</Txt><Txt x={525} y={289} color={C.green}>{L("Changer : 2/3","Switch: 2/3")}</Txt><Txt y={326} size={13}>{L("Exemple d’une partie · règles standard","One example game · standard rules")}</Txt></>;
 }
 case "anniversaires":{
 const n=Math.max(2,Math.round(2+48*p));let no=1;for(let i=0;i<n;i++)no*=(365-i)/365;
 const prob=1-no;
 return <>{Array.from({length:n},(_,i)=><Dot key={i} x={75+(i%10)*28} y={83+Math.floor(i/10)*36} r={7} color={C.blue}/>)}<Txt x={475} y={105} size={36}>{n}</Txt><Txt x={475} y={130}>{L("personnes","people")}</Txt><rect x="365" y="160" width="220" height="22" rx="11" fill={C.dark} stroke={C.muted}/><rect x="365" y="160" width={220*prob} height="22" rx="11" fill={C.green}/><Txt x={475} y={226} size={35} color={C.green}>{(prob*100).toFixed(1)} %</Txt><Txt y={315}>{L("Au moins un anniversaire partagé · modèle à 365 jours","At least one shared birthday · 365-day model")}</Txt></>;
 }
 case "cleopatre-pyramides":{
 const x0=65,x1=575,mid=x0+(x1-x0)*(2560-69)/(2560+1969);
 return <><Line x1={x0} y1={190} x2={x1} y2={190}/><path d="M45 155L65 117L85 155Z" fill={C.yellow}/><Dot x={mid} y={190} color={C.pink}/><Dot x={x1} y={190} color={C.cyan}/><Txt x={x0+30} y={230} size={14}>≈ −2560</Txt><Txt x={mid} y={155} color={C.pink}>{L("Cléopâtre","Cleopatra")}</Txt><Txt x={mid} y={230}>−69</Txt><Txt x={x1-25} y={155}>Apollo 11</Txt><Txt x={x1-25} y={230}>1969</Txt><Dot x={mix(x0,x1,p)} y={190} r={10} color={C.white}/><Txt y={310}>{L("Frise proportionnelle · années approximatives","Proportional timeline · approximate years")}</Txt></>;
 }
 case "annee-sans-ete":{
 const a=stage(p,.1,.6);
 return <><path d="M50 250L140 125L230 250Z" fill="#475569"/><path d="M115 160L140 125L165 160" fill={C.orange}/>{Array.from({length:25},(_,i)=>{const v=(p*2+i/25)%1;return <Dot key={i} x={140+v*(210+40*Math.sin(i))} y={145-v*95+10*Math.sin(i)} r={3+i%3} color={C.muted}/>;})}<circle cx="510" cy="74" r="29" fill={C.yellow}/>{[430,480,530].map((x,i)=><g key={x}><Arrow x={x} y={112} dx={-20} dy={85*(1-a*.75)} color={C.yellow}/><g opacity={a}><Arrow x={x-20} y={150} dx={25} dy={-40} color={C.muted}/></g></g>)}<path d="M370 250H580" stroke={C.green} strokeWidth="3"/>{[390,440,490,540].map(x=><path key={x} d={`M${x} 250 v-${mix(50,18,a)}`} stroke={C.green} strokeWidth="7"/>)}<Txt x={140} y={285}>1815</Txt><Txt x={475} y={285}>1816</Txt><Txt y={327}>{L("Aérosols → moins de rayonnement au sol","Aerosols → less sunlight at the surface")}</Txt></>;
 }
 case "rift-africain":{
 const gap=20+q*75;
 return <><g transform={`translate(${-gap/2} 0)`}><path d="M55 125H310L275 195L275 265H55Z" fill="#a16207" stroke={C.orange}/><path d="M55 125H310L275 195H55Z" fill="#166534"/><Arrow x={210} y={95} dx={-70*q-20} dy={0}/></g><g transform={`translate(${gap/2} 0)`}><path d="M330 125H585V265H365V195Z" fill="#a16207" stroke={C.orange}/><path d="M330 125H585V195H365Z" fill="#166534"/><Arrow x={430} y={95} dx={70*q+20} dy={0}/></g><path d={`M${275-gap/2} 265 L${320} ${mix(270,170,q)} L${365+gap/2} 265Z`} fill={C.orange} fillOpacity=".5"/><Txt y={310}>{L("Extension lithosphérique · coupe simplifiée","Lithospheric extension · simplified cross-section")}</Txt></>;
 }
 case "tutoriel-carte":{
 return <><g transform="translate(40 15) scale(1.05)">{rects.map((d,i)=><path key={i} d={d} fill={palette[i]} fillOpacity={stage(p,.05+i*.13,.27+i*.13)} stroke={C.white} strokeWidth="2"/>)}</g>{[0,1,2,3].map(i=><g key={i} opacity={stage(p,.3+i*.12,.5+i*.12)}><rect x="410" y={90+i*42} width="20" height="20" rx="4" fill={palette[i]}/><Txt x={445} y={105+i*42} anchor="start" size={14}>{L("Catégorie","Category")} {i+1}</Txt></g>)}<Txt y={315}>{L("Fond fictif → figurés → légende","Fictional base → symbols → legend")}</Txt></>;
 }
 case "tutoriel-graphique":{
 const vals=[24,45,32,62];return <><Line x1={70} y1={260} x2={570} y2={260}/><Line x1={70} y1={260} x2={70} y2={65}/>{vals.map((v,i)=>{const h=v*2.7*stage(p,.06+i*.14,.38+i*.14);return <g key={i}><rect x={100+i*116} y={260-h} width="70" height={h} rx="4" fill={palette[i]}/><Txt x={135+i*116} y={250-h} size={14}>{Math.round(h/2.7)}</Txt><Txt x={135+i*116} y={285}>{["A","B","C","D"][i]}</Txt></g>;})}<Txt y={327}>{L("Valeurs fictives · comparaison de catégories","Fictional values · compare categories")}</Txt></>;
 }
 case "decouverte-vdcrafts":{
 const cards=[["Carte","Map"],["Graphique","Chart"],["Schéma","Diagram"],["Frise","Timeline"]];
 return <><Box x={32} y={55} w={576} h={220}><Txt x={100} y={82}>VDCrafts</Txt><Line x1={55} y1={100} x2={585} y2={100}/>{cards.map((v,i)=>{const a=stage(p,.05+i*.16,.4+i*.16),x=70+i*135;return <g key={i} transform={`translate(${x} ${mix(220,130,a)})`} opacity={a}><Box x={0} y={0} w={110} h={100} stroke={palette[i]}/>{i===0?<path d="M15 16L90 12L75 55L26 63Z" fill={C.green}/>:i===1?<g>{[24,44,32].map((h,j)=><rect key={j} x={18+j*26} y={60-h} width="18" height={h} fill={palette[j]}/>)}</g>:i===2?<g><Dot x={30} y={35}/><Dot x={80} y={35}/><Line x1={38} y1={35} x2={72} y2={35}/></g>:<g><Line x1={15} y1={35} x2={95} y2={35}/>{[20,55,90].map(x=><Dot key={x} x={x} y={35} r={4}/>)}</g>}<Txt x={55} y={86} size={13}>{v[en?1:0]}</Txt></Box></g>;})}</Box><Txt y={322}>{L("Une même plateforme, plusieurs créations","One platform, several creations")}</Txt></>;
 }
 case "quatre-representations":{
 const positions=[[100,100],[420,100],[100,220],[420,220]];
 return <><Dot x={320} y={170} r={23} color={C.yellow}/><Txt x={320} y={175} size={13} color={C.dark}>{L("Idée","Idea")}</Txt>{positions.map(([x,y],i)=>{const a=stage(p,.05+i*.16,.4+i*.16),xx=mix(320,x,a),yy=mix(170,y,a);return <g key={i} opacity={a}><Line x1={320} y1={170} x2={xx} y2={yy} color={palette[i]}/><Box x={xx-65} y={yy-29} w={130} h={58} stroke={palette[i]}><Txt x={xx} y={yy+5}>{[L("Carte","Map"),L("Graphique","Chart"),L("Frise","Timeline"),L("Schéma","Diagram")][i]}</Txt></Box></g>;})}<Txt y={320}>{L("Choisir le visuel selon la question","Choose the visual according to the question")}</Txt></>;
 }
 case "centraliser-creations":{
 return <>{[0,1,2].map(i=><g key={i}><path d={`M${365} ${62+i*79} h48 l12 12 h145 v56 H365 Z`} fill={palette[i]} fillOpacity=".23" stroke={palette[i]} strokeWidth="2"/><Txt x={465} y={103+i*79} size={14}>{[L("Sciences","Science"),L("Cartes","Maps"),L("Graphiques","Charts")][i]}</Txt></g>)}{Array.from({length:6},(_,i)=>{const a=stage(p,.04+i*.1,.38+i*.1),target=i%3,x=mix(70+(i%2)*90,390+Math.floor(i/3)*40,a),y=mix(70+Math.floor(i/2)*75,80+target*79,a);return <g key={i} opacity={1-a*.65}><rect x={x} y={y} width="53" height="39" rx="5" fill={palette[target]} stroke={C.white}/><Line x1={x+8} y1={y+12} x2={x+45} y2={y+12} color={C.dark}/><Line x1={x+8} y1={y+23} x2={x+36} y2={y+23} color={C.dark}/></g>;})}<Txt y={320}>{L("Des supports classés par dossier","Projects organised by folder")}</Txt></>;
 }
 default:return null;
 }
}

const DURATION=16;
export default function LessonMotion({slug}){
 const {lang}=useLang(),en=lang==="en",L=(a,b)=>en?b:a;
 const [time,T]=useState(0),[playing,P]=useState(false),[speed,S]=useState(1);
 const clock=useRef(0);
 useEffect(()=>{if(!playing)return;let raf,previous=null;const tick=now=>{if(previous!==null)clock.current=Math.min(DURATION,clock.current+Math.min(.1,(now-previous)/1000)*speed);previous=now;T(clock.current);if(clock.current>=DURATION){P(false);return;}raf=requestAnimationFrame(tick);};raf=requestAnimationFrame(tick);return()=>cancelAnimationFrame(raf);},[playing,speed]);
 const seek=v=>{clock.current=clamp(v,0,DURATION);T(clock.current);};
 if(!MOTION_SLUGS.includes(slug))return null;
 const play=()=>{if(time>=DURATION)seek(0);P(v=>!v);};
 return <section className="overflow-hidden rounded-2xl border border-border bg-card" aria-label={L("Animation explicative","Explanatory animation")}>
 <div className="flex items-center justify-between gap-2 p-4"><div><p className="text-xs font-semibold text-primary">{L("Animation explicative","Explanatory animation")}</p><h2 className="font-bold">{TITLES[slug][en?1:0]}</h2></div><span className="text-xs text-muted-foreground">0:{DURATION}</span></div>
 <div className="bg-slate-950"><svg viewBox="0 0 640 360" role="img" aria-label={TITLES[slug][en?1:0]} className="block h-auto w-full"><rect width="640" height="360" fill="#0f172a"/><Scene slug={slug} p={time/DURATION} en={en}/></svg></div>
 <div className="space-y-3 p-4"><div className="flex items-center gap-3"><span className="text-xs tabular-nums">{time.toFixed(1)} s</span><input type="range" min={0} max={DURATION} step={.05} value={time} onChange={e=>{P(false);seek(Number(e.target.value));}} aria-label={L("Position dans l’animation","Animation position")} className="min-w-0 flex-1"/><span className="text-xs">{DURATION} s</span></div>
 <div className="flex flex-wrap gap-2"><button type="button" onClick={play} className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">{playing?L("Pause","Pause"):L("Lire l’animation","Play animation")}</button><button type="button" onClick={()=>{P(false);seek(0);}} className="rounded-lg border border-border px-3 py-2 text-sm">{L("Recommencer","Restart")}</button><select value={speed} onChange={e=>S(Number(e.target.value))} aria-label={L("Vitesse de lecture","Playback speed")} className="rounded-lg border border-border bg-background px-2 text-sm">{[.5,1,1.5,2].map(x=><option key={x} value={x}>{x}×</option>)}</select></div>
 <p className="text-xs text-muted-foreground">{L("Animation originale VDCrafts, sans audio. Les schémas sont simplifiés ; les légendes précisent les comparaisons.","Original VDCrafts animation, without audio. Diagrams are simplified; labels explain comparisons.")}</p></div></section>;
}
