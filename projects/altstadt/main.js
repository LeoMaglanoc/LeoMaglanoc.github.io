import * as T from 'three'
const $=id=>document.getElementById(id),pi=Math.PI,{sin,cos,hypot,abs,min,max}=Math
let seed=1867
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),pick=a=>a[Math.floor(rand()*a.length)]
const renderer=new T.WebGLRenderer({canvas:$('view'),antialias:true,alpha:false}),scene=new T.Scene(),camera=new T.PerspectiveCamera(64,1,.12,450)
scene.fog=new T.FogExp2(0xffdfbf,.0054)
const sun=new T.DirectionalLight(0xffe2b9,2.55)
sun.position.set(-65,98,57);scene.add(sun,new T.HemisphereLight(0xfffaff,0xa2b4d7,1.33))
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;renderer.shadowMap.autoUpdate=false
sun.castShadow=true;sun.shadow.mapSize.setScalar(matchMedia('(pointer:coarse)').matches?1024:2048)
Object.assign(sun.shadow.camera,{left:-108,right:108,top:108,bottom:-108,near:.5,far:300});sun.shadow.normalBias=.09
function tex(w,h,draw){
 const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h)
 let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
}
const sky=tex(2048,1024,(c,w,h)=>{
 let g=c.createLinearGradient(0,40,0,550)
 for(let [n,v] of [[0,'#1f589d'],[.48,'#5295ce'],[.8,'#a8d7eb'],[.96,'#ffe0b9'],[1,'#ffd9b7']])g.addColorStop(n,v)
 c.fillStyle=g;c.fillRect(0,0,w,h)
 for(let i=0;i<62;i++){
 let x=rand()*w,y=220+rand()*243,r=12+rand()*95
 for(let j=0;j<90;j++){c.fillStyle=j<42?'#fef5ed15':'#fff7ef20';c.beginPath();c.ellipse(x+(rand()-.5)*r*3,y-r*rand()*.32-j*.09,r*rand()*.56,r*rand()*.13,0,0,7);c.fill()}
 }
})
sky.mapping=T.EquirectangularReflectionMapping;scene.background=sky
const cube=new T.BoxGeometry(),plane=new T.PlaneGeometry(),ball=new T.SphereGeometry(1,10,7),rock=new T.IcosahedronGeometry(1,0),mats=new Map(),geos=new Map(),staticRoot=new T.Group()
function mat(color){if(color.isMaterial)return color;if(!mats.has(color))mats.set(color,new T.MeshLambertMaterial({color}));return mats.get(color)}
function put(geo,color,x,y,z,w,h,d,parent=staticRoot,ry=0){
 const m=new T.Mesh(geo,mat(color));m.scale.set(w,h,d);m.position.set(x,y,z);m.rotation.y=ry;parent.add(m);return m
}
const box=(...a)=>put(cube,...a),orb=(...a)=>put(ball,...a)
function cyl(x,y,z,r,h,color,top=r,n=12,p=staticRoot){
 let k=top/r+':'+n;if(!geos.has(k))geos.set(k,new T.CylinderGeometry(top/r,1,1,n))
 return put(geos.get(k),color,x,y,z,r,h,r,p)
}
function paint(map,basic=false){return basic?new T.MeshBasicMaterial({map}):new T.MeshLambertMaterial({map})}
function sign(str,bg='#24394a',fg='#fff',font='bold 54px Arial'){
 return paint(tex(512,96,c=>{c.fillStyle=bg;c.fillRect(0,0,512,96);c.fillStyle=fg;c.font=font;c.textAlign='center';c.fillText(str,256,68,470)}))
}
const walls=[],blocks=[]
function wall(x,z,w,d,h,color){walls.push([x,z,w/2,d/2,h]);if(w>6)blocks.push(walls.at(-1));box(color,x,h/2,z,w,h,d)}
const stone=paint(tex(1024,1024,c=>{
 c.fillStyle='#817e7a';c.fillRect(0,0,1024,1024)
 for(let y=0;y<32;y++)for(let x=-1;x<16;x++){
 let v=160+rand()*22;c.fillStyle='rgb('+v+','+(v-4)+','+(v-9)+')';c.fillRect(x*64+(y%2)*32,y*32,63,31)
 c.fillStyle='#fffa';c.fillRect(x*64+(y%2)*32,y*32,63,1)}
 for(let i=0;i<140000;i++){c.fillStyle=rand()<.5?'#0002':'#fff3';c.fillRect(rand()*1024,rand()*1024,1.6,1.6)}
}))
stone.map.wrapS=stone.map.wrapT=T.RepeatWrapping;stone.map.repeat.set(28,28)
const ground=(color,x,z,w,d,y=0)=>{let o=put(plane,color,x,y,z,w,d,1);o.rotation.x=-pi/2}
ground(stone,0,0,360,360)
for(let s of [-1,1]){
 ground(0x555761,0,s*43,155,10,.015);ground(0x555761,s*73,0,10,96,.016)
 for(let j=-64;j<=64;j+=8)box(0xfaf3d9,j,.024,s*43,3,.01,.14)
 for(let j=-32;j<=32;j+=8)box(0xfaf3d9,s*73,.025,j,.14,.01,3)
 for(let j=-4;j<=4;j++){ground(0xeee7d7,s*61,43+j,3,.58,.03);ground(0xeee7d7,s*61,-43+j,3,.58,.03)}
 for(let j=0;j<6;j++)ground(0x897f73,0,s*(6+j*5),133,.14,.01)
}
function facade(gothic=false){
 return paint(tex(256,512,(c,w,h)=>{
 c.fillStyle=gothic?'#b8ab96':'#e6d7bd';c.fillRect(0,0,w,h)
 for(let y=0;y<512;y+=16)for(let x=-32;x<256;x+=64){c.fillStyle='rgba(50,34,20,'+rand()*.13+')';c.fillRect(x+(y%32?32:0),y,63,15)}
 function arch(x,y,r,b,fill){
 c.beginPath();c.moveTo(x-r,b);c.lineTo(x-r,y+r)
 c.quadraticCurveTo(x-r,y+r*.48,x,y);c.quadraticCurveTo(x+r,y+r*.48,x+r,y+r);c.lineTo(x+r,b);c.closePath();c.fillStyle=fill;c.fill()
 }
 for(let i=0;i<4;i++){let k=i*7;arch(128,12+k,110-k,484-k,['#675d52','#eee1c8','#8e8171','#4a413c'][i])}
 for(let i=-1;i<=1;i++){
 let x=128+i*54,y=134+abs(i)*39
 arch(x,y,26,451,'#dfcfb3');arch(x,y+9,21,450,pick(['#405261','#253749','#454343','#364755']))
 for(let j=0;j<7;j++){c.fillStyle='#ccd3c844';c.fillRect(x-16,y+39+j*40,13,28);c.fillStyle='#182630';c.fillRect(x-21,y+34+j*40,42,4)}
 }
 for(let [x,y,r] of [[128,95,34],[77,137,17],[179,137,17]]){
 for(let j=0;j<8;j++){c.beginPath();c.arc(x+cos(j*pi/4)*r*.58,y+sin(j*pi/4)*r*.58,r*.35,0,7);c.fillStyle='#36404a';c.fill();c.strokeStyle='#e7d6bc';c.lineWidth=4;c.stroke()}}
 for(let y of [318,328,454,480,490]){c.fillStyle='#726556';c.fillRect(0,y,256,7);c.fillStyle='#efe4ce';c.fillRect(0,y,256,4)}
 }))
}
const arch=facade(true),cream=0xcabda8,roof=0x46525c,copper=0x40877b,gold=0xf2b848
function panel(m,x,y,z,w,h,a=0,p=staticRoot){return put(plane,m,x,y,z,w,h,1,p,a)}
const clock=paint(tex(256,256,c=>{
 c.fillStyle='#afa18e';c.fillRect(0,0,256,256)
 for(let [r,col] of [[125,'#ede4ce'],[116,'#383d42'],[110,'#dfb661'],[105,'#263039']]){
 c.beginPath();c.arc(128,128,r,0,7);c.fillStyle=col;c.fill()}
 c.translate(128,128);c.fillStyle='#f7d184';c.font='bold 21px serif';c.textAlign='center'
 for(let i=0;i<12;i++){c.rotate(pi/6);c.fillText(['I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII'][i],0,-79)}
 c.rotate(.92);c.fillRect(-3,-74,6,90);c.rotate(-1.85);c.fillRect(-5,-52,10,60)
}))
function fin(x,y,z,h,r=.45){
 cyl(x,y+h*.32,z,r,h*.64,cream,r*.77,6)
 for(let f of [.12,.51,.64])cyl(x,y+h*f,z,r*1.23,.22,0xe3d7c0,r,6)
 cyl(x,y+h*.82,z,r*1.25,h*.36,roof,.02,6)
 orb(gold,x,y+h,z,.11,.13,.11)
}
function bands(x,z,w,d,levels,color=cream){for(let y of levels){box(0x887968,x,y-.25,z,w+.45,.32,d+.45);box(color,x,y,z,w+.82,.28,d+.82)}}
function spire(x,y,z,r,h){
 cyl(x,y+h*.5,z,r,h,roof,.16,8)
 for(let i=1;i<=4;i++)cyl(x,y+i*h/5,z,r*(1-i/5)+.28,.28,0x697678,undefined,8)
 cyl(x,y+h+1,z,.1,2.4,gold);orb(gold,x,y+h+.35,z,.4,.4,.4)
}
wall(0,-29,112,14,21,cream)
bands(0,-29,112,14,[5,12,20,21])
for(let i=-16;i<=16;i++){
 let x=i*3.35
 for(let [y,h] of [[2.55,4.95],[8.6,6.6],[16.1,7.6]])panel(arch,x,y,-21.95,3.28,h)
 box(cream,x-1.66,11,-21.72,.44,22,.86)
 fin(x-1.66,20,-21.6,i%3?4:7)
 if(i%2===0){box(0x663829,x,6.1,-21.4,2.9,.45,.65);for(let j=0;j<8;j++)put(rock,j%2?0xa82e38:0x527639,x-1.2+j*.34,6.46,-21.25,.36,.32,.4)}
}
for(let s of [-1,1]){let m=box(roof,0,24,-29+s*3.6,112,.45,10);m.rotation.x=s*.78}
for(let x of [-52,-36,13,34,51]){
 box(cream,x,13,-21,8,26,3)
 for(let j of [-1,0,1])for(let y of [4,12,20])panel(arch,x+j*2.44,y,-19.45,2.35,7.85)
 for(let j=-3;j<=3;j++){let h=8-abs(j)*2;box(cream,x+j*1.13,25+h/2,-21,1.16,h,3);fin(x+j*1.13,25+h,-19.6,3,.34)}
 for(let s of [-1,1])fin(x+s*4,20,-19.5,13,.75)
 bands(x,-21,8,3,[8,16,24])
}
const tx=-11
wall(tx,-22,11,11,43,cream);bands(tx,-22,11,11,[6,13,22,29,36,42,43])
for(let s of [-1,1])for(let t of [-1,1]){box(cream,tx+s*5.4,20,-22+t*5.4,1.3,40,1.3);fin(tx+s*5.4,37,-22+t*5.4,15,1)}
for(let j=-1;j<=1;j++)for(let y of [3.3,9.7,17,25.4,39])panel(arch,tx+j*3,y,-16.44,2.98,6.55)
panel(clock,tx,32.5,-16.4,6,6)
for(let s of [-1,1]){panel(clock,tx+s*5.52,32.5,-22,6,6,s*pi/2);for(let y of [20,26,39])panel(arch,tx+s*5.52,y,-22,5,6,s*pi/2)}
for(let y of [11,17,23]){
 cyl(tx,y,-16,3.28,.9,copper,3.4,10)
 for(let i=-3;i<=3;i++){
 let x=tx+sin(i*.46)*3,z=-16+cos(i*.46)*3
 cyl(x,y+2.9,z,.14,5.4,copper);cyl(x+.31,y+1.4,z-.45,.36,1.45,i%2?gold:0x983f30,.21)
 orb(cream,x+.31,y+2.35,z-.45,.27,.31,.27)
 }}
cyl(tx,25.9,-16,3.5,5,copper,.08,10)
cyl(tx,47,-22,5.6,8,cream,5,8);spire(tx,51,-22,6.3,16)
for(let j=0;j<8;j++){let a=j*pi/4;panel(arch,tx+sin(a)*5.35,47,-22+cos(a)*5.35,3.7,7,a);fin(tx+sin(a)*5,49,-22+cos(a)*5,7,.6)}
// Twin domes, city gate, column
for(let x of [-96,-76]){
 cyl(x,32,-62,7,64,0xad6951,7,12)
 for(let y of [10,23,36,49,60,64])cyl(x,y,-62,7.2,.65,0xd39872)
 for(let j=0;j<12;j++){let a=j*pi/6+pi/12;for(let y of [36,50,59])panel(arch,x+sin(a)*6.81,y,-62+cos(a)*6.81,2.1,8,a)}
 cyl(x,65,-62,7.3,2,copper,6.6);orb(copper,x,68,-62,7.1,6.8,7.1);cyl(x,75,-62,1,3,copper,.35);cyl(x,77,-62,.12,3,gold);box(gold,x,77.7,-62,1.8,.22,.21)
}
box(0xaa6041,-86,19,-72,35,38,19);box(0x753425,-86,42,-72,35,10,16)
wall(61,1,9,10,30,0xffefd6);bands(61,1,9,10,[17,23,29]);spire(61,30,6-5,6.5,15)
for(let s of [-1,1]){
 panel(clock,61+s*4.53,20,1,5,5,s*pi/2)
 for(let i of [-1,1])fin(61+s*4,28,1+i*4,9,.7)
}
panel(arch,56.48,4.2,1,5,8, -pi/2)
for(let i=0;i<5;i++)cyl(2,.18+i*.32,0,2.8-i*.32,.36,0xb5a497,undefined,8)
walls.push([2,0,2.65,2.65,14]);cyl(2,7,0,.57,11,0x985e50,.39)
for(let y of [1.9,2.3,12,12.5])cyl(2,y,0,.86,.38,gold)
cyl(2,14,0,.76,2.8,gold,.34);orb(gold,2,15.7,0,.42,.52,.43);cyl(2,16.3,0,.36,.48,gold,.58);cyl(1.3,15.4,0,.06,2.8,gold)
const shopNames=['KAFFEEHAUS','APOTHEKE','BUCHHANDLUNG','BÄCKEREI','WEINSTUBE','HOTEL ISAR','GELATO','KONDITOREI']
const signs=shopNames.map(n=>sign(n,pick(['#254738','#662e29','#283747']),'#ffe8b9','bold 52px Georgia'))
const windows=Array.from({length:5},()=>paint(tex(128,192,c=>{
 c.fillStyle='#ffefd5';c.fillRect(0,0,128,192)
 c.fillStyle=pick(['#3c4c58','#233547','#425369','#414249','#775b43']);c.fillRect(8,8,112,176)
 c.fillStyle='#a5d5ed44';c.beginPath();c.moveTo(8,8);c.lineTo(120,8);c.lineTo(8,140);c.fill()
 c.fillStyle='#dfdacc';c.fillRect(61,5,6,180);c.fillRect(4,58,120,6);c.fillRect(4,120,120,3)
})))
function shop(x,z,w,h,a){
 const u=cos(a),v=sin(a),color=pick([0xffdb9f,0xe8a68e,0xb0ccbf,0xe8d8bc,0xe9bc7a,0xffefcf])
 const detail=(dx,y,d,b,l,t,m)=>box(m,x+u*dx+v*d,y,z-v*dx+u*d,b,l,t,staticRoot,a)
 wall(x,z,abs(u)*w+abs(v)*14,abs(v)*w+abs(u)*14,h,color)
 detail(0,h,0,w+.3,.55,14.7,0xffe6c6)
 for(let s of [-1,1]){let o=detail(0,h+2.35,s*3.5,w,.46,8.85,pick([0xa45238,0x8e4735,0xa9462b]));o.rotation.order='YXZ';o.rotation.x=s*.57}
 detail(-3,h+4,0,1.3,4,1.3,0xbca48b)
 for(let i=-2;i<=2;i++){
 let dx=i*w/5
 for(let y=6;y<h-1;y+=3.6){
 panel(pick(windows),x+u*dx+v*7.03,y,z-v*dx+u*7.03,1.5,2.4,a)
 detail(dx,y-1.22,7.12,1.86,.19,.38,0xffecd3)
 }
 detail(dx,1.6,7.06,w/5-.17,3.2,.13,0x344453)
 }
 detail(0,4,7.1,w,.28,.46,0xffebcc)
 panel(pick(signs),x+v*7.32,3.53,z+u*7.32,8,.91,a)
 for(let j=-9;j<=9;j++)detail(j*w/19,2.91,7.73,w/19,.18,1.5,j%2?0xffebd5:0xb44936)
}
for(let s of [-1,1]){
 for(let i=-5;i<=5;i++)shop(i*16,s*60,16,15+Math.floor(rand()*3)*3.6,s>0?pi:0)
 for(let i=-3;i<=3;i++)shop(s*90,i*16,16,15+Math.floor(rand()*3)*3.6,-s*pi/2)
}
for(let x of [-47,22,44]){
 cyl(x,5.1,-19,.054,10.2,0x584237)
 for(let j=0;j<7;j++)box(j%2?0xf8f8ed:0x2785c5,x+.84,9.78-j*.45,-19,1.61,.456,.082)
}
const ubahn=sign('U   Marienplatz','#145389')
for(let s of [-1,1]){
 for(let i=-3;i<=3;i++){
 let x=i*18,z=s*35
 cyl(x,2.6,z,.11,5.2,0x222e36);cyl(x,5.4,z,.34,.86,0xffefd2,.5,6);cyl(x,6,z,.58,.45,0x25343c,0,6)
 walls.push([x,z,.22,.22,6])
 }
 for(let z of [-27,-12,13,28]){
 let x=63*s
 cyl(x,3,z,.31,6,0x634536,.2);walls.push([x,z,.5,.5,6])
 for(let i=0;i<33;i++)put(rock,pick([0x728838,0x576f35,0x8da047,0x446132]),x+rand()*5-2.5,4+rand()*4,z+rand()*5-2.5,1.7,2,1.7,staticRoot,rand()*6)
 }
 for(let i=0;i<4;i++){let x=s*(32+i*6),z=18
 cyl(x,1.6,z,.06,3.2,0x493834);cyl(x,3.3,z,2.65,.83,i%2?0xf9e7bc:0xb53225,.16,8)
 cyl(x,.85,z,1,.12,0x905331);walls.push([x,z,1.42,1.42,3.8])
 for(let t of [-1,1]){box(0x574236,x+t*1.35,.45,z,.56,.11,.68);box(0x574236,x+t*1.6,.6,z,.12,1.16,.65)}
 }}
for(let x of [-26,30]){cyl(x,1.9,-9,.09,3.8,0x394659);panel(ubahn,x,3.6,-8.89,4,.83);walls.push([x,-9,.2,.2,4])}
// Static geometry and moving actors share batched draws
const batches=new Map(),moving=[]
function batch(root,live=false){
 root.updateMatrixWorld()
 root.traverse(o=>{if(!o.isMesh)return
 let key=o.geometry.id+'-'+o.material.id+'-'+live
 if(!batches.has(key))batches.set(key,[])
 batches.get(key).push(o)})
}
function flush(live=false){
 for(let arr of batches.values()){
 let first=arr[0],m=new T.InstancedMesh(first.geometry,first.material,arr.length)
 m.castShadow=!live&&first.geometry!==plane;m.receiveShadow=true;m.frustumCulled=!live
 arr.forEach((o,i)=>m.setMatrixAt(i,o.matrixWorld));scene.add(m)
 if(live)moving.push([arr,m])
 }batches.clear()
}
batch(staticRoot);flush();renderer.shadowMap.needsUpdate=true
const shade= new T.MeshBasicMaterial({map:tex(64,64,c=>{let g=c.createRadialGradient(32,32,1,32,32,32);g.addColorStop(0,'#000c');g.addColorStop(.6,'#0007');g.addColorStop(1,'#0000');c.fillStyle=g;c.fillRect(0,0,64,64)}),transparent:true,depthWrite:false})
const red=new T.MeshBasicMaterial({color:0xff2620}),glass=new T.MeshPhongMaterial({color:0x192f44,specular:0x70849a,shininess:24})
function vehicle(color,hero=false){
 let p=new T.Group(),dark=0x171d24
 const part=(x,y,z,w,h,d,m)=>box(m,x,y,z,w,h,d,p)
 let body=new T.MeshPhongMaterial({color,shininess:26,specular:0xbb9671})
 part(0,.41,0,1.94,.26,4.2,dark)
 part(0,.39,2.1,1.96,.14,.23,dark)
 part(0,.68,0,2,.52,4.32,body);part(0,.94,0,1.86,.12,4.18,body)
 part(0,1.18,.12,1.69,.55,1.79,glass);part(0,1.48,.13,1.64,.11,1.73,body)
 for(let s of [-1,1]){
 part(0,1.205,.12+s*1.11,1.68,.105,.87,glass).rotation.x=.71*s
 for(let t of [-1,1]){
 part(.84*t,1.21,.13+s*1.11,.095,.135,.9,body).rotation.x=.71*s
 let tire=cyl(.965*t,.385,s*1.38,.387,.24,0x121417,.387,16,p);tire.rotation.z=pi/2
 cyl(1.09*t,.385,s*1.38,.234,.02,0x818893,.234,12,p).rotation.z=pi/2
 cyl(1.106*t,.385,s*1.38,.16,.02,dark,.16,10,p).rotation.z=pi/2
 }
 part(s*.85,1.21,.18,.065,.51,.1,dark);part(s*1,1.09,-.74,.32,.13,.22,body)
 part(s*.65,.75,2.17,.65,.215,.05,dark)
 for(let j=0;j<3;j++)part(s*(.48+j*.17),.765,2.2,.115,.15,.035,red)
 part(s*.64,.75,-2.17,.61,.16,.04,0xffffdb)
 cyl(s*.7,.345,2.19,.079,.17,0x969da0,.079,10,p).rotation.x=pi/2
 cyl(s*.7,.345,2.278,.062,.015,dark,.062,10,p).rotation.x=pi/2
 part(s*.94,.84,0,.2,.24,4.15,body)
 part(s*.55,.995,1.76,.04,.019,.66,dark)
 if(hero)for(let k=0;k<6;k++)part(s*.855,.29+k*.031,.13,.01,.021,1.88,dark)
 }
 part(0,.45,2.165,1.13,.09,.04,dark)
 part(0,.83,2.18,.65,.05,.04,0xd4d8dc)
 if(hero){
 let reflection=paint(tex(256,128,c=>{
 let grad=c.createLinearGradient(0,0,0,128)
 grad.addColorStop(0,'#42617e');grad.addColorStop(.68,'#7393a4');grad.addColorStop(1,'#203246')
 c.fillStyle=grad;c.fillRect(0,0,256,128)
 for(let i=0;i<16;i++){c.fillStyle='#192e43';c.fillRect(16*i,80+sin(i)*10,16,70)}
 for(let i=0;i<8;i++){c.fillStyle='#d5efff24';c.fillRect(0,12+i*14,256,1)}
 }),true)
 panel(reflection,0,1.25,1.28,1.58,.72,0,p).rotation.x=-.86
 panel(sign('M  •  LM  26','#f7f5eb','#191a1b','bold 74px Arial'),0,.624,2.208,.68,.155,0,p)
 part(0,1.02,2,1.93,.072,.28,dark)}
 put(plane,shade,0,.053,0,3.55,6.7,1,p).rotation.x=-pi/2
 batch(p,true);return p
}
const car=vehicle(0xffac07,true),traffic=[]
for(let i=0;i<8;i++)traffic.push({p:vehicle(pick([0xb13934,0xe8e5de,0x345384,0x424751,0x577a76])),u:i*58,s:i%2?1:-1})
function person(hero=false){
 let p=new T.Group(),skin=pick([0xd49770,0x975e44,0xf5c298]),coat=hero?0x147774:pick([0xc36932,0x7d3346,0x273b4e,0xe1b068,0x54897a,0xd9d3be]),limbs=[]
 orb(coat,0,1.12,0,.275,.435,.18,p);orb(skin,0,1.62,0,.149,.207,.158,p);orb(0x352821,0,1.734,.02,.165,.135,.17,p)
 if(hero){box(0x202734,0,1.17,.174,.37,.48,.21,p);box(gold,0,1.15,.29,.26,.05,.02,p)}
 for(let s of [-1,1])for(let arm of [0,1]){
 let g=new T.Group();p.add(g);g.position.set(s*(arm?.276:.119),arm?1.36:.83,0)
 cyl(0,-.335,0,arm?.075:.096,arm?.58:.69,arm?coat:0x273045,arm?.096:.12,7,g)
 orb(arm?skin:0x282324,0,arm?-.66:-.74,arm?0:-.04,.094,.1,arm?.086:.167,g)
 limbs.push([g,s*(arm?-1:1)])}
 put(plane,shade,0,.06,0,1.45,1.5,1,p).rotation.x=-pi/2
 batch(p,true);return {p,limbs}
}
const walker=person(true),people=Array.from({length:42},(_,i)=>({...person(),x:rand()*90-45,z:pick([-11,-6,7,12,24,31])+rand()*3,u:rand()*6}))
flush(true)
const route=[[-42,2,'Frauenkirche view'],[48,4,'Altes Rathaus'],[8,-7,'Glockenspiel']]
let step=0
try{step=min(3,max(0,parseInt(localStorage.altstadt)||0))}catch{}
const beacon=new T.Group();scene.add(beacon)
const glow=new T.MeshBasicMaterial({color:0xffcb25,transparent:true,opacity:.87})
let ring=new T.Mesh(new T.RingGeometry(2.94,3.2,42),glow);ring.rotation.x=-pi/2;beacon.add(ring)
let pin=new T.Mesh(new T.OctahedronGeometry(.83),glow);beacon.add(pin)
function checkpoint(n){
 step=n;try{localStorage.altstadt=n}catch{}
 beacon.visible=n<3
 if(n<3)beacon.position.set(route[n][0],.09,route[n][1])
}
checkpoint(step)
const keys=new Set(),map=$('map').getContext('2d')
let driving=true,yaw,v,look=0,tilt=0,drag=null,tm=0,toastTimer,paused=false,audio,gain,engine,quality=1
const active=()=>driving?car:walker.p
function reset(){
 car.position.set(26,0,32);yaw=.54;car.rotation.y=yaw;v=0;look=.19;tilt=0;driving=true;walker.p.position.y=-20;mode()
}
function mode(){
 $('swap').setAttribute('aria-label',driving?'Exit car':'Enter car')
 $('unit').textContent=driving?'km/h':'on foot';$('speed').hidden=!driving
}
reset()
function toast(t){$('toast').hidden=false;$('toast').textContent=t;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,2400)}
function blocked(x,z,r){
 return abs(x)>81-r||abs(z)>51-r||walls.some(([a,b,w,d])=>abs(a-x)<w+r&&abs(b-z)<d+r)
}
function swap(){
 if(paused)return
 let {x,z}=car.position
 if(driving){
 if(abs(v)>1.5)return toast('Stop to get out')
 let a=[2.6,-2.6,3.6,-3.6].find(i=>!blocked(x+i*cos(yaw),z-i*sin(yaw),.34))
 if(!a)return toast('Move away from the wall')
 walker.p.position.set(x+a*cos(yaw),0,z-a*sin(yaw))
 }else{
 if(walker.p.position.distanceTo(car.position)>4.8)return toast('Walk back to your car')
 walker.p.position.y=-20;yaw=car.rotation.y
 }
 driving=!driving;v=look=0;mode()
}
function mute(){if(!audio){audio=new AudioContext();engine=audio.createOscillator();gain=audio.createGain();engine.type='triangle';engine.connect(gain);gain.connect(audio.destination);gain.gain.value=0;engine.start()}
 audio.resume();$('sound').classList.toggle('on')}
function pause(){paused=true;keys.clear();drag=null;if(gain)gain.gain.value=0;$('menu').showModal()}
$('menu').onclose=()=>paused=false
$('resume').onclick=()=>$('menu').close()
$('reset').onclick=()=>{reset();$('menu').close()}
$('restart').onclick=()=>{checkpoint(0);$('reset').onclick()}
$('sound').onclick=mute;$('pause').onclick=pause;$('swap').onclick=swap
onkeydown=e=>{let k=e.key.toLowerCase();if(e.repeat||paused)return
 if(k==='e')swap();if(k==='r')reset();if(k==='escape'||k==='p'){e.preventDefault();pause()}keys.add(k)}
onkeyup=e=>keys.delete(e.key.toLowerCase())
for(let b of document.querySelectorAll('[data-k]')){
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys.add(b.dataset.k);b.classList.add('on')}
 b.onlostpointercapture=()=>{keys.delete(b.dataset.k);b.classList.remove('on')}
}
onblur=()=>{keys.clear();drag=null;if(gain)gain.gain.value=0}
$('view').onpointerdown=e=>{drag=[e.clientX,e.clientY,look,tilt];$('view').setPointerCapture(e.pointerId)}
$('view').onpointermove=e=>{if(drag){look=drag[2]+(drag[0]-e.clientX)*.009;tilt=max(-.24,min(.64,drag[3]+(e.clientY-drag[1])*.004))}}
$('view').onlostpointercapture=()=>drag=null
const down=(k,a)=>+(keys.has(k)||keys.has('arrow'+a))
function move(dt){
 const steer=down('a','left')-down('d','right'),pedal=down('w','up')-down('s','down')
 v=driving?max(-8,min(24,v+(pedal?(pedal*v<0?21:10)*pedal:-Math.sign(v)*min(abs(v)/dt,3.6))*dt)):pedal*4
 yaw+=steer*dt*(driving?(v<0?-1:1)*min(1.7,abs(v)*.46):2.65)
 const p=active(),q=p.position;p.rotation.y=yaw
 let x=q.x-v*sin(yaw)*dt,z=q.z-v*cos(yaw)*dt
 let hit=blocked(x,z,driving?2.16:.34)||(!driving&&hypot(x-car.position.x,z-car.position.z)<1.55)
 for(let t of traffic)if(hypot(x-t.p.position.x,z-t.p.position.z)<(driving?3.5:2.5))hit=true
 if(hit)v=0;else q.set(x,0,z)
 if(!drag&&(abs(v)>.2||(!driving&&steer))){look*=Math.exp(-dt*3);tilt*=Math.exp(-dt*2)}
 if(step<3&&hypot(q.x-route[step][0],q.z-route[step][1])<3.6){
 checkpoint(step+1);toast(step===3?'Route complete • Free roam':'Landmark found  '+step+' / 3')
 }
}
function animate(dt){
 tm+=dt
 for(let t of traffic){
 const a=73+2.25*t.s,b=43+2.25*t.s,l=4*(a+b),u=(t.u+dt*6.8*t.s+l)%l
 let [x,z,r]=u<2*a?[u-a,-b,-pi/2]:u<2*a+2*b?[a,u-2*a-b,pi]:u<4*a+2*b?[3*a+2*b-u,b,pi/2]:[-a,l-u-b,0]
 if([car,walker.p].some(o=>o.position.y===0&&hypot(o.position.x-x,o.position.z-z)<(o===car?4:3)))continue
 t.u=u;t.p.position.set(x,0,z);t.p.rotation.y=r+(t.s===1?0:pi)
 }
 for(let o of people){
 let a=tm*.114+o.u,x=o.x+sin(a)*10,z=o.z
 if(abs(x-2)<4&&abs(z)<4)z+=6
 let dist=hypot(car.position.x-x,car.position.z-z)
 if(dist<4)z+=(z>=car.position.z?1:-1)*(4-dist)
 for(let [wx,wz,w,d] of walls)if(w<3&&abs(wx-x)<w+.48&&abs(wz-z)<d+.48)z=wz+(z<wz?-1:1)*(d+.49)
 o.p.position.set(x,0,z);o.p.rotation.y=cos(a)>0?-pi/2:pi/2
 for(let [g,s] of o.limbs)g.rotation.x=s*sin(tm*5+o.u)*.44*abs(cos(a))
 }
 for(let [g,s] of walker.limbs)g.rotation.x=v?s*sin(tm*10)*.65:0
 for(let o of [car,walker.p,...traffic.map(t=>t.p),...people.map(t=>t.p)])o.updateMatrixWorld()
 for(let [arr,m] of moving){arr.forEach((o,i)=>m.setMatrixAt(i,o.matrixWorld));m.instanceMatrix.needsUpdate=true}
 pin.rotation.y=tm*1.6;pin.position.y=3+.27*sin(tm*3)
 if(audio){gain.gain.setTargetAtTime(driving&&$('sound').classList.contains('on')?.072:0,audio.currentTime,.04);engine.frequency.value=50+abs(v)*6}
}
function follow(){
 let q=active().position,a=yaw+look,r=driving?8.3:4.3,y=driving?1.05:1.38
 for(let i=.4;i<r;i+=.3)if(walls.some(([x,z,w,d,h])=>h>3&&abs(x-q.x-sin(a)*i)<w+.3&&abs(z-q.z-cos(a)*i)<d+.3)){r=max(.6,i-.4);break}
 camera.position.set(q.x+sin(a)*r,y+(driving?1.68:1.05)*r/(driving?8.3:4.3),q.z+cos(a)*r)
 camera.rotation.order='YXZ';camera.rotation.set((innerWidth<innerHeight?.085:.058)+tilt,a,0)
}
function hud(){
 let {x,z}=active().position
 $('speed').textContent=Math.round(abs(v)*3.6)
 $('place').textContent=x<-52?'Frauenkirche':x>52?'Altes Rathaus':z<-14?'Neues Rathaus':'Marienplatz'
 $('route').innerHTML=step<3?'<b>◆ '+(step+1)+'/3</b>　'+route[step][2]+' · '+Math.round(hypot(route[step][0]-x,route[step][1]-z))+' m':'<b>✓</b>　Free roam'
 map.fillStyle='#192532';map.fillRect(0,0,320,320);map.save();map.translate(160,160);map.scale(1.65,1.65)
 map.fillStyle='#526271';map.fillRect(-83,-52,166,104);map.fillStyle='#344552';map.fillRect(-68,-38,136,76)
 map.fillStyle='#1b2834';for(let [x,z,w,d] of blocks)map.fillRect(x-w,z-d,w*2,d*2)
 function dot(x,z,r,c){map.fillStyle=c;map.beginPath();map.arc(x,z,r,0,7);map.fill()}
 for(let t of traffic)dot(t.p.position.x,t.p.position.z,1.45,'#bec9d0')
 if(!driving)dot(car.position.x,car.position.z,5,'#48bdff')
 if(step<3){let [a,b]=route[step];dot(a,b,8,'#ffcb3944');dot(a,b,4,'#ffdc50')}
 map.fillStyle='#fff';map.font='bold 16px Arial';map.fillText('N',-6,-71)
 map.translate(x,z);map.rotate(-yaw);map.beginPath();map.moveTo(0,-10);map.lineTo(7,8);map.lineTo(0,5);map.lineTo(-7,8);map.closePath();map.strokeStyle='#13202a';map.lineWidth=2;map.stroke();map.fill();map.restore()
}
function resize(){camera.aspect=innerWidth/innerHeight;camera.fov=innerWidth<innerHeight?86:73;camera.updateProjectionMatrix();renderer.setPixelRatio(min(devicePixelRatio,1.6,Math.sqrt(1650000/(innerWidth*innerHeight)))*quality);renderer.setSize(innerWidth,innerHeight,false)}
onresize=resize;resize()
let last=0,count=0,since=0,prev=-1
function frame(t){
 requestAnimationFrame(frame)
 let delta=min(.1,(t-last)/1000);last=t;if(paused)return
 let n=Math.ceil(delta*60)
 for(let i=0;i<n;i++)move(delta/n)
 animate(delta);follow();if(t-prev>90||prev<0){hud();prev=t}
 renderer.render(scene,camera)
 count++;if(t-since>2200){let fps=count*1000/(t-since);if(since&&fps<36&&quality>.61){quality-=.14;resize()}since=t;count=0}
}
requestAnimationFrame(frame)
