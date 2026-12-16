// Exercise the actual production bundle with simulated XR poses and check the printed faces.
import {chromium} from 'playwright-core'
import {preview} from 'vite'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {mkdtempSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {PNG} from 'pngjs'
import jsQR from 'jsqr'
import './rules.js'
import {TRACKER_INCHES} from './consts.js'

const route='01 01 01 02 02 02 02 02 02 01 01 01 01 01 01 04 03 13 03 02 45 05 05 46 06 06 67 37 35 13 37 07 07 28 78 28 48 28 08'.split(' ')
// At 72 dpi a point is one pixel. Check the margins and unused cells for stray ink.
const side=TRACKER_INCHES*72
assert.match(execFileSync('pdfinfo',['dist/cards.pdf'],{encoding:'utf8'}),/^Pages:\s+3$/m)
for(let page=1;page<=3;page++){
  const sheet=PNG.sync.read(execFileSync('pdftoppm',['-f',String(page),'-r','72','-singlefile','-png','dist/cards.pdf']))
  assert.deepEqual([sheet.width,sheet.height],[612,792])
  if(page===3){
    const cover=new PNG({width:396,height:396})
    PNG.bitblt(sheet,cover,216,396,396,396,0,0)
    const code=jsQR(cover.data,cover.width,cover.height)
    assert.equal(code.data,'https://ayebear.com/scavenger-hunt-2026')
    const {topLeftCorner:a,bottomRightCorner:b}=code.location
    assert.ok(Math.abs((a.x+b.x)/2-198)<2&&Math.abs((a.y+b.y)/2-198)<2)
  }
  for(let y=0;y<792;y++)for(let x=0;x<612;x++){
    if(page===3&&x>=270&&x<=558&&y>=450&&y<=738)continue
    const col=Number(x>=306),row=Number(y>=396)
    const dx=x-306+(1-col)*side,dy=y-396+(1-row)*side
    const pixel=sheet.data[4*(612*y+x)]
    // Poppler can paint the far boundary pixel on both axes.
    if(dx<0||dy<0||dx>side||dy>side||(page===3&&(x>306||y>396)))assert.equal(pixel,255)
    else if(dx===side||dy===side||(page===3&&(row||col)))continue
    else if(dx===0||dy===0||dx===side-1||dy===side-1)assert.equal(pixel,0)
  }
}
const directory=mkdtempSync(join(tmpdir(),'forge-print-'))
try{
  execFileSync('pdfimages',['-png','dist/cards.pdf',join(directory,'face')])
  for(let i=0;i<9;i++){
    const printed=PNG.sync.read(readFileSync(join(directory,'face-00'+i+'.png')))
    const reference=PNG.sync.read(readFileSync('dist/targets/'+i+'.png'))
    assert.ok(printed.data.equals(reference.data),'Printed pixels differ for AR '+i)
  }
}finally{rmSync(directory,{recursive:true})}
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--enable-unsafe-swiftshader']})
const server=await preview({configFile:'src/vite.config.js',preview:{host:'127.0.0.1',https:false}})
try{
  const page=await browser.newPage({viewport:{width:390,height:820}})
  page.setDefaultTimeout(8000)
  const errors=[]
  page.on('console',m=>{if(m.type()==='error'){console.error(m.text());errors.push(m.text())}})
  page.on('pageerror',error=>{console.error(error);errors.push(error.message)})
  // No native ARCore device is attached in CI. Mock the WebXR boundary only,
  // so the real Three.js XR manager, shader, session and contacts still run.
  await page.addInitScript(expectedWidth=>{
    window.feed='empty'
    window.reads=0
    window.attempted=0
    window.samples=[]
    window.uploaded=0
    const bufferData=WebGL2RenderingContext.prototype.bufferData
    WebGL2RenderingContext.prototype.bufferData=function(target,data,...args){
      window.uploaded+=data.byteLength??data
      return bufferData.call(this,target,data,...args)
    }
    window.angle=Math.PI/2
    const clear=WebGL2RenderingContext.prototype.clear
    WebGL2RenderingContext.prototype.clear=function(mask){
      clear.call(this,mask)
      if(feed==='empty'&&samples.length<3){
        const rgba=new Uint8Array(4)
        this.readPixels(1,1,1,1,this.RGBA,this.UNSIGNED_BYTE,rgba)
        samples.push([...rgba])
      }
    }
    window.pair='01'
    window.XRWebGLBinding=undefined
    WebGL2RenderingContext.prototype.makeXRCompatible=async()=>{}
    window.XRWebGLLayer=class{
      framebufferWidth=390
      framebufferHeight=820
      getViewport(){return {x:0,y:0,width:390,height:820}}
    }
    const view={
      transform:{matrix:[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],position:{x:0,y:0,z:0}},
      projectionMatrix:[4.2,0,0,0,0,2,0,0,0,0,-1.01,-1,0,0,-.1,0]
    }
    const frame={
      getViewerPose:()=>({views:[view],transform:view.transform}),
      getImageTrackingResults:()=>feed==='empty'?[]:Array.from(feed==='all'?'012345678':feed==='chest'?'0':feed==='lighter'?'1':pair,id=>({
        index:Number(id),imageSpace:Number(id),trackingState:feed==='hide'?'emulated':'tracked'
      })),
      getPose:id=>{
        window.reads++
        const i=pair.indexOf(id)
        const parked=feed==='all'||feed==='far'
        // Approach the front of the upright chest with the flame, not the case.
        let [x,y,z]=parked?[(id%3-1)*4,(Math.floor(id/3)-1)*4,-8]:[i*.22,0,0]
        if(feed==='display')[x,y,z]=[(i-.5)*1.55,0,0]
        else if(!parked&&id===1)[x,y,z]=[0,-1.17,.32]
        if(feed!=='display'&&!parked&&id===2)[x,y,z]=[0,1.2,pair==='28'?.31:.4]
        if(!parked&&id===4)y=-.4
        // Approach the vertical box from below or tip the flame toward it.
        let tilt=angle
        if(!parked&&feed!=='display'&&pair.startsWith('0')&&id){
          if(id===1){tilt-=.79;z=.43}
          else if(id===2)z=.12
          else if(id===8){tilt=0;y=-.36;z=.07}
          else if(id===4){tilt=0;y=-.47;z=.94}
          else{tilt=0;y=-.75;z=.15}
        }
        return {transform:{
          position:{x:x*expectedWidth,y:y*expectedWidth,z:-.78+z*expectedWidth},
          orientation:id===2&&!parked&&feed!=='display'?{x:0,y:0,z:1,w:0}:{x:Math.sin(tilt/2),y:0,z:0,w:Math.cos(tilt/2)}
        }}
      }
    }
    class Session extends EventTarget{
      renderState={}
      supportedFrameRates=[30,60]
      frameRate=30
      async updateTargetFrameRate(rate){this.frameRate=rate}
      updateRenderState(fields){Object.assign(this.renderState,fields)}
      requestReferenceSpace=async()=>({})
      requestAnimationFrame=callback=>requestAnimationFrame(t=>callback(t,frame))
      cancelAnimationFrame=id=>cancelAnimationFrame(id)
      getTrackedImageScores=async()=>Array(9).fill('trackable')
      async end(){this.dispatchEvent(new Event('end'))}
    }
    Object.defineProperty(navigator,'xr',{value:{requestSession:async(mode,options)=>{
      if(!location.search.includes('auto')&&!window.attempted++)throw new DOMException('Tap required','SecurityError')
      if(window.unsupported)throw new DOMException('unavailable','NotSupportedError')
      if(mode!=='immersive-ar'||!options.requiredFeatures.includes('image-tracking')||
         options.domOverlay.root.id!=='game'||options.trackedImages.length!==9||
         !options.trackedImages.every(t=>t.image.width===576&&t.widthInMeters===expectedWidth))
        throw Error('Unexpected WebXR configuration')
      return window.session=new Session()
    }}})
  },TRACKER_INCHES*.0254)
  const url=server.resolvedUrls.local[0]
  const key='winter-forge-v1-hunt'
  const show=mode=>page.evaluate(value=>window.feed=value,mode)
  const saved=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k))?.state,key)
  const chest=n=>page.waitForFunction(([key,n])=>JSON.parse(localStorage.getItem(key))?.state.chest===n,[key,n])
  await page.goto(url)
  await page.waitForSelector('#start:enabled')
  assert.equal((await page.innerText('body')).trim(),'')
  await page.evaluate(()=>window.unsupported=true)
  await page.click('#start')
  await page.getByText(/Enable WebXR Incubations/).waitFor()
  await page.evaluate(()=>window.unsupported=false)
  await page.click('#start')
  await page.waitForFunction(()=>samples.length===3)
  assert.deepEqual(await page.evaluate(()=>samples),Array(3).fill([0,0,0,0]),'The camera must remain visible before any image is found')
  assert.equal((await page.innerText('body')).trim(),'?')
  const hints=page.getByRole('button',{name:'Move hints'})
  assert.equal(await hints.getAttribute('aria-pressed'),'false')
  await hints.click()
  assert.equal(await hints.getAttribute('aria-pressed'),'true')
  await hints.click()
  assert.equal(await hints.getAttribute('aria-pressed'),'false')
  await page.evaluate(()=>window.angle=Math.PI/2)
  await show('all')
  await page.waitForFunction(()=>reads>=9)
  assert.equal(await page.evaluate(()=>window.session.frameRate),30)
  await show('far')
  await page.waitForTimeout(450)
  // Place the chest, then aim the flame at its last pose during the two-second hold.
  await show('chest')
  await page.waitForTimeout(300)
  await show('lighter')
  await chest(2)
  await show('near')
  await page.waitForTimeout(1600)
  assert.equal((await saved()).chest,2,'Holding the flame must only burn once')
  if(process.env.SNAPSHOTS)await page.screenshot({path:'/tmp/forge-held.png'})
  const afterBurn=await page.evaluate(()=>window.uploaded)
  await show('hide')
  await page.waitForTimeout(420)
  assert.equal((await saved()).chest,2)
  await show('far')
  await page.waitForTimeout(300)
  await show('near')
  await chest(1)
  assert.equal(await page.evaluate(()=>window.uploaded),afterBurn,'Burning another layer should reuse GPU buffers')
  async function snapshot(name){
    if(!process.env.SNAPSHOTS)return
    await page.waitForTimeout(name==='win'?2750:1150)
    await page.screenshot({path:'/tmp/forge-'+name+'.png'})
  }
  await show('far')
  await page.waitForTimeout(300)
  await page.evaluate(()=>{window.angle=.71;window.feed='display'})
  await snapshot('oblique')
  await page.evaluate(()=>window.angle=Math.PI/2)
  await snapshot('overhead')
  if(process.env.SNAPSHOTS){
    await page.evaluate(()=>{window.pair='12';window.angle=1.15})
    await snapshot('elements')
    await snapshot('flow')
    await page.evaluate(()=>window.angle=0)
    await snapshot('jets')
    await page.evaluate(()=>window.angle=Math.PI/2)
  }
  if(process.env.FULL_HUNT){
    const seen=new Set()
    for(const pair of route.slice(2)){
      await show('far')
      await page.waitForTimeout(300)
      const before=await page.evaluate(([pair,key])=>{
        window.pair=pair
        window.feed='near'
        return localStorage.getItem(key)
      },[pair,key])
      await page.waitForFunction(([key,before])=>localStorage.getItem(key)!==before,[key,before])
      await show('far')
      const state=await saved(),clue=Forge.chestClue(state)
      console.log(pair,state.chest,clue)
      if(['05','06','07'].includes(pair)&&!state.writing){
        assert.ok(await page.evaluate(()=>document.querySelector('#rewind').getAnimations().length))
      }
      if(process.env.SNAPSHOTS&&clue&&pair.includes('0')&&!seen.has(clue)){
        seen.add(clue)
        await show('display')
        await page.waitForTimeout(780)
        await page.screenshot({path:'/tmp/forge-reveal-'+clue+'.png'})
        await snapshot('clue-'+clue)
      }
    }
    assert.equal((await saved()).chest,9)
    await show('display')
    await snapshot('win')
  }
  assert.equal((await page.innerText('body')).trim(),'?')
  await page.click('#back')
  await page.waitForSelector('#start:enabled')
  await page.goto(url+'?auto')
  await page.waitForSelector('#game')
  assert.equal((await saved()).chest,process.env.FULL_HUNT?9:1)
  await page.evaluate(()=>document.querySelector('#world').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext())
  await page.getByText(/Graphics interrupted/).waitFor()
  await page.click('#start')
  await page.waitForSelector('#game')
  assert.equal((await saved()).chest,process.env.FULL_HUNT?9:1)
  const beforeRestart=await saved()
  await page.evaluate(()=>{window.originalSession=window.session})
  await page.click('#reset')
  await page.click('#cancel')
  assert.deepEqual(await saved(),beforeRestart)
  await page.click('#reset')
  await show('near')
  await page.waitForFunction(()=>reads>=4)
  await page.waitForTimeout(400)
  assert.deepEqual(await saved(),beforeRestart)
  await page.click('#confirm')
  await page.waitForTimeout(500)
  assert.deepEqual(await saved(),Forge.start)
  assert.equal(await page.isVisible('#game'),true)
  assert.equal(await page.isVisible('#start'),false)
  assert.equal(await page.evaluate(()=>window.session===window.originalSession),true)
  await show('far')
  await page.waitForTimeout(350)
  await show('near')
  await chest(2)
  await page.click('#reset')
  await page.click('#confirm')
  await chest(3)
  await page.evaluate(()=>window.session.end())
  await page.waitForSelector('#start:enabled')
  assert.deepEqual(errors,[])
  console.log('QR, target pixels, direct launch, gesture fallback, transparent XR, contacts, save and reset passed.')
}finally{
  await browser.close()
  server.httpServer.close()
}
