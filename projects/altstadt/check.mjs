import {chromium} from 'playwright'
import {readFileSync} from 'node:fs'
import {build} from 'esbuild'
const test=await build({stdin:{contents:readFileSync('main.js','utf8')+`
window.inspectCity=(x,z,a,t)=>{
 paused=true;car.position.set(x,0,z);car.rotation.y=yaw=a;look=0;tilt=t;animate(0);follow();hud();renderer.render(scene,camera)
}
window.testMap=()=>{
 const seen=new Set(),queue=[[29,14]]
 while(queue.length){
  const [x,z]=queue.pop(),k=x*1000+z
  if(seen.has(k)||blocked(x,z,2.16))continue
  seen.add(k)
  queue.push([x+1,z],[x-1,z],[x,z+1],[x,z-1])
 }
 for(const [x,z,n] of route)if(!seen.has(x*1000+z))throw new Error('inaccessible '+n)
 for(const {a,b,dx,dz,end} of lanes){
  const start=lanes[lanes.findIndex(l=>l.end===end)-1]?.end||0
  for(let u=0;u<end-start;u+=.25)if(blocked(a-u*dx,b-u*dz,1))throw new Error('Traffic '+[a-u*dx,b-u*dz])
 }
 return seen.size
}
`,resolveDir:process.cwd()},bundle:true,write:false})
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--no-sandbox','--enable-unsafe-swiftshader']})
try{
const p=await browser.newPage({viewport:{width:720,height:440}})
await p.route('**/game.js',r=>r.fulfill({contentType:'text/javascript',body:test.outputFiles[0].text}))
p.on('pageerror',e=>console.log(e))
await p.goto(process.env.URL||'http://127.0.0.1:8080/')
console.log("Accessible square-metre grid points",await p.evaluate(()=>window.testMap()))
for(const [n,...args] of [['domes',-232,-154,-1.47,.56],['market',81,181,1.58,.18],['peter',-4,62,-2.43,.57],['east',43,13,-2.1,.24]]){
 await p.evaluate(args=>window.inspectCity(...args),args)
 await p.screenshot({path:n+'.jpg'})
}
}finally{await browser.close()}
