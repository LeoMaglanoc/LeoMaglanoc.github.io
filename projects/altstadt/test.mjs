import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
try{
for(const [width,height] of [[1366,768],[384,824],[824,384]]){
 const touch=width<1000,p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch})
 const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e)});p.on('console',m=>{if(m.type()==='error')console.error(m.text())})
 await p.goto(process.env.URL||'http://127.0.0.1:8080/')
 await p.waitForSelector('#route:not(:empty)',{timeout:15000})
 // Confirm the central scene contains detail, not just overlays or clear color.
 async function sceneShot(suffix){
   for(let i=0;i<8;i++){
     await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true)))))
     const pixels=await p.screenshot({clip:{x:width/2-80,y:height/2-70,width:160,height:140},type:'png'})
     if(pixels.length>6500){
       await p.screenshot({path:width+suffix+'.jpg',quality:90})
       return
     }
   }
   throw Error('Empty central render at '+width)
 }
 await sceneShot('')
 console.log(width,await p.locator('#route').innerText())
 if(process.env.QUICK)break
 const tap=async s=>touch?p.tap(s):p.click(s)
 await tap('#swap');await p.waitForSelector('[aria-label="Enter car"]')

 let c=await p.context().newCDPSession(p)
 async function press(k){
 if(!touch)return p.keyboard.down(k)
 let b=await p.locator('[data-k="'+k+'"]').boundingBox()
 await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+12,y:b.y+12}]})
 }
 async function up(k){if(touch)await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});else await p.keyboard.up(k)}
 const first=await p.locator('#route').innerText()
 await press('w')
 await p.waitForFunction(t=>document.getElementById('route').innerText!==t,first)
 await up('w')
 await sceneShot('-walk')
 await tap('#swap');await p.waitForSelector('[aria-label="Exit car"]')
 await press('w');await p.waitForFunction(()=>+document.getElementById('speed').textContent>4);await up('w')
 await tap('#pause');await tap('#reset');await p.waitForFunction(()=>document.getElementById('speed').textContent==='0')
 assert.equal(errors.length,0);console.log('PASS',width);await p.close()
}
}finally{await browser.close()}
