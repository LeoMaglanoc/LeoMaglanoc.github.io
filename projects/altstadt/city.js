import * as T from 'three'
import data from './munich.json'
export const {buildings,roads,trees}=data
export const bounds=[-308,-206,310,222]
const {min,max,hypot,round}=Math
const cells=new Map()
const cell=x=>Math.floor(x/12)
function index(x,z){return x*1000+z}
function register(a,b,c,d){
 const u=c-a,v=d-b,l=u*u+v*v
 if(!l)return
 const test=(x,z,r)=>{
  const t=min(1,max(0,((x-a)*u+(z-b)*v)/l))
  return (x-a-u*t)**2+(z-b-v*t)**2<r*r
 }
 for(let i=cell(min(a,c)-3);i<=cell(max(a,c)+3);i++)
 for(let j=cell(min(b,d)-3);j<=cell(max(b,d)+3);j++){
  const k=index(i,j)
  if(!cells.has(k))cells.set(k,[])
  cells.get(k).push(test)
 }
}
// Continuous movement starts outside. Only nearby edges can be crossed.
export function touches(x,z,r){
 return cells.get(index(cell(x),cell(z)))?.some(test=>test(x,z,r))||false
}
export function trace(ctx,points){
 ctx.beginPath()
 for(const [x,z] of points)ctx.lineTo(x,z)
}
export function city({scene,tex,put,plane,box,panel,sign,pick,rand,arch,staticRoot}){
 const paving=tex(4096,4096,c=>{
  c.scale(5,5);c.translate(409.6,409.6)
  c.lineJoin=c.lineCap='round'
  for(const [t,,p] of roads){
   if(t==='pedestrian')continue
   const lane=t==='residential'
   trace(c,p)
   c.strokeStyle= '#cabfb1';c.lineWidth=lane?10:6;c.stroke()
   c.strokeStyle=lane?'#595962':'#888580';c.lineWidth-=.6;c.stroke()
  }
 })
 const overlay=new T.MeshLambertMaterial({map:paving,transparent:true,depthWrite:false})
 put(plane,overlay,0,.018,0,819.2,819.2,1).rotation.x=-Math.PI/2
 // Repeated window bays and ground-floor displays share one mesh per texture.
 const layers=[]
 function layer(draw){
  const map=draw&&tex(256,256,draw)
  if(map)map.wrapS=map.wrapT=T.RepeatWrapping
  const layer={map,pos:[],uv:[],rgb:[]}
  layers.push(layer);return layer
 }
 const floors=layer(c=>{
  function rect(col,...args){c.fillStyle=col;c.fillRect(...args)}
  rect('#fff',0,0,256,256);rect('#ad9b89',0,0,256,6)
  rect('#a59b93',56,32,144,186);rect('#fff',62,36,132,174)
  rect('#303c49',72,44,112,159);rect('#7f9aa3',76,48,104,46)
  rect('#556976',77,104,101,93);rect('#eee',124,43,7,160);rect('#eee',72,94,112,7)
  rect('#958374',46,213,164,9);rect('#fff',43,205,170,9)
 })
 const shops=layer(c=>{
  c.fillStyle='#efe8da';c.fillRect(0,0,256,256)
  const g=c.createLinearGradient(0,40,0,256)
  g.addColorStop(0,'#1c2431');g.addColorStop(.62,'#526573');g.addColorStop(1,'#28252a')
  c.fillStyle=g;c.fillRect(9,32,238,218)
  c.fillStyle='#151f29';c.fillRect(124,32,8,218);c.fillRect(9,80,238,6)
  c.fillStyle='#ffd592';for(let i=0;i<4;i++)c.fillRect(26+i*60,50,24,4)
  c.fillStyle='#af896b';c.fillRect(0,0,256,9)
 })
 const roofs=layer(null)
 function vertex(l,x,y,z,u,v,col){
  l.pos.push(x,y,z);l.uv.push(u,v);l.rgb.push(col.r,col.g,col.b)
 }
 const names=['KONDITOREI','BUCHHANDLUNG','WEINSTUBE','APOTHEKE','KAFFEEHAUS','BÄCKEREI','MODEHAUS','FEINKOST']
 const signs=names.map(n=>sign(n,pick(['#254738','#662e29','#283747']),'#ffe8b9','bold 52px Georgia'))
 const market=['OBST & GEMÜSE','KÄSE','BLUMEN','VIKTUALIENMARKT','HONIG'].map(n=>sign(n,'#1f5843'))
 const produce=tex(512,128,c=>{
  for(let i=0;i<6;i++){
   c.fillStyle='#885637';c.fillRect(i*86,0,85,128)
   c.fillStyle='#382d24';c.fillRect(i*86+4,4,77,120)
   for(let j=0;j<28;j++){
    c.fillStyle=['#a3b740','#d64228','#ffba24','#5e9934','#e8751b','#a9343d'][i]
    c.beginPath();c.arc(i*86+12+20*(j%4),12+17*Math.floor(j/4),9,0,7);c.fill()
    c.fillStyle='#fff7';c.fillRect(i*86+8+20*(j%4),8+17*Math.floor(j/4),4,4)
   }
  }
 })
 const crates=new T.MeshLambertMaterial({map:produce})
 for(const [id,height,p,tris] of buildings){
  const church=[225698612,228534603,3810527].includes(id)
  const h=({225698612:36,228534603:25,3810527:22,23632633:21,291585566:30})[id]||min(32,height||pick([16,19,22,23]))
  const stall=h<=5
  const col=new T.Color(id===225698612?0xbb7355:church||id===4054817?0xffefcf:id===23632633?0xd4c7b3:pick([0xffdbac,0xe8a68e,0xb0ccbf,0xe8d8bc,0xe9bc7a,0xffefcf,0xfff6ea]))
  const tile=new T.Color(stall?0x467c69:id===23632633?0x52636c:pick([0x9c4331,0x964333,0xb85837,0x6e4940]))
  for(let i=0;i<tris.length;i+=3)vertex(roofs,tris[i],h+tris[i+2]*(stall?.45:church?3:1.15),tris[i+1],0,0,tile)
  for(let i=0;i<p.length;i++){
   const [x,z]=p[i],[a,b]=p[(i+1)%p.length]
   register(x,z,a,b)
   const w=hypot(a-x,b-z),angle=Math.atan2(z-b,a-x)
   if(w<.01)continue
   const bays=max(1,round(w/3.3)),u=(a-x)/w,v=(b-z)/w
   // Shapely emits clockwise exteriors in x,z. Left normal faces the street.
   const cx=(x+a)/2,cz=(z+b)/2
   function strip(l,y,Y,n,m,color=col){
    for(const [s,t] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]])
     vertex(l,s?a:x,t?Y:y,s?b:z,s*n,t*m,color)
   }
   if(church){
    strip(roofs,0,h,1,1)
    for(let j=0;j<Math.floor(w/5);j++){
     const off=5*(j-(Math.floor(w/5)-1)/2)
     panel(arch,cx+u*off-v*.08,h*.53,cz+v*off+u*.08,3.8,h*.74,angle)
    }
   }else{
    strip(shops,0,min(h,4),bays,1)
    if(h>4)strip(floors,4,h,bays,max(1,round((h-4)/3.45)))
    if(w>6&&id!==23632633){
     const awning=stall?0x236954:pick([0x863c34,0x284837,0x334052,0xb07d4f])
     if(stall){
      const size=min(w-1,5)
      box(0x875738,cx-v*.34,.43,cz+u*.34,size,.86,.64,staticRoot,angle)
      const display=panel(crates,cx-v*.51,1.05,cz+u*.51,size,.92,angle)
      display.rotation.order='YXZ';display.rotation.x=-.8
     }
     panel(stall?market[id%market.length]:pick(signs),cx-v*.1,stall?2.91:3.47,cz+u*.1,min(w-.5,8),.9,angle)
     if(stall||rand()<.52){
      const o=box(awning,cx-v*.64,stall?2.42:2.88,cz+u*.64,w-.3,.14,1.35,staticRoot,angle)
      o.rotation.order='YXZ';o.rotation.x=.24
      box(awning,cx-v*1.25,stall?2.19:2.65,cz+u*1.25,w-.3,.27,.1,staticRoot,angle)
     }
    }
   }
   if(w>3)box(0xffedd2,cx,h-.15,cz,w,.35,.55,staticRoot,angle)
  }
 }
 for(const {map,pos,uv,rgb} of layers){
  const geo=new T.BufferGeometry()
  for(const [name,arr,size] of [['position',pos,3],['uv',uv,2],['color',rgb,3]])geo.setAttribute(name,new T.Float32BufferAttribute(arr,size))
  geo.computeVertexNormals()
  const mesh=new T.Mesh(geo,new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide}))
  mesh.castShadow=mesh.receiveShadow=true;scene.add(mesh)
 }
}
