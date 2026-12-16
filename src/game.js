import '@fontsource/almendra/latin-700.css'
import '@fontsource/almendra/latin-700-italic.css'
import './rules.js'
import {loadClueFonts} from './inscriptions.js'
import {enableAudio} from './sound.js'
import {stage} from './stage.js'
import {loadTargets,requestHunt} from './tracking.js'

const $=s=>document.querySelector(s)
const start=$('#start'),game=$('#game'),error=$('#error')
const restart=$('#restart'),hints=$('#hints')
const storageKey='winter-forge-v1-hunt'
let view,session,images,state=Forge.start
let seen=[]
try{
  const saved=JSON.parse(localStorage.getItem(storageKey))
  if(saved?.state){
    state=saved.state
    if(saved.seen)seen=saved.seen
    else{
      // Before the stone shell, 0 was wood and inscription 1 was a pick mark.
      if(state.chest===0)state.chest=10
      state.writing=Math.max(0,state.writing-1)
      if(state.chest>=7)seen.push(2,4)
    }
  }
}catch{}

function refreshView(){
  view.refresh(state,seen,hints.ariaPressed==='true')
}
function commit(next){
  state=next
  const clue=Forge.chestClue(state)
  if(clue&&!seen.includes(clue))seen.push(clue)
  try{localStorage.setItem(storageKey,JSON.stringify({state,seen}))}catch{}
  refreshView()
}
function act(a,b){
  const result=Forge.contact(state,a,b)
  view.react(a,b,result)
  if(result.next)commit(result.next)
}
function exit(message=''){
  const current=session
  session=null
  current?.end().catch(()=>{})
  restart.hidden=true
  game.hidden=true
  start.hidden=start.disabled=false
  error.textContent=message
}
async function enter(automatic=false){
  if(session)return
  start.disabled=true
  error.textContent=''
  try{
    // Keep requestSession synchronous with a tap when activation is required.
    const pending=requestHunt(images,game)
    if(!automatic)enableAudio()
    const active=session=await pending
    if(automatic)enableAudio()
    active.addEventListener('end',()=>{
      if(session===active){session=null;exit()}
    },{once:true})
    view??=stage($('#world'),act)
    refreshView()
    await view.enter(active)
    if(session!==active)return
    start.hidden=true
    game.hidden=false
    active.getTrackedImageScores?.().then(scores=>{
      if(active!==session)return
      const missing=Forge.targets.filter(i=>scores[i]==='untrackable')
      if(missing.length)exit('ARCore could not load cards '+missing.join(', ')+'. Tap to retry.')
    }).catch(()=>{})
  }catch(e){
    if(automatic&&!session&&['SecurityError','NotAllowedError','InvalidStateError'].includes(e.name)){
      exit()
      return
    }
    exit(e.name==='NotSupportedError'?'Enable WebXR Incubations in Android Chrome, relaunch Chrome and check Google Play Services for AR.':
      ['NotAllowedError','SecurityError'].includes(e.name)?'Allow AR access and tap to retry.':e.message)
  }
}
// A lost context invalidates the XR layer. Recreate both on the next tap.
$('#world').addEventListener('webglcontextlost',()=>{
  images=null
  exit('Graphics interrupted. Tap the camera to reload and resume.')
})
game.addEventListener('pointerdown',enableAudio)
start.onclick=()=>images?enter():location.reload()
$('#back').onclick=()=>exit()
hints.onclick=()=>{
  hints.ariaPressed=hints.ariaPressed==='true'?'false':'true'
  refreshView()
}
$('#reset').onclick=()=>{
  view.pauseContacts(true)
  restart.hidden=false
  $('#cancel').focus()
}
function closeRestart(){
  restart.hidden=true
  view.pauseContacts(false)
  $('#reset').focus()
}
$('#cancel').onclick=closeRestart
$('#confirm').onclick=()=>{
  view.clearEffects()
  seen=[]
  commit(Forge.start)
  closeRestart()
}
Promise.all([loadTargets(Forge.targets),loadClueFonts()]).then(([targets])=>{
  images=targets
  return enter(true)
}).catch(()=>exit('Could not load the cards. Tap to retry.'))
