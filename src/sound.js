// Render short mono samples once, keeping even a shower of grains to one
// Web Audio source. Reverse transformations reuse the actual sound backwards.
const rate=24000
const backwards={
  fold:'appear',petrify:'crack',repair:'shatter',restore:'strip',
  joinCoal:'crushCoal',joinGold:'crushGold',dim:'light',unfuel:'fuel',
  unload:'load',unmelt:'melt',uncast:'cast',reheat:'cool',replace:'release',
  dust:'rinse',takeCoal:'charcoal',takeGold:'sprinkle',takeMelt:'drip'
}
export function synthesize(action){
  const pour=action.startsWith('pour')
  const name=pour?action==='pourClean'?'rinse':action[4].toLowerCase()+action.slice(5):action
  const id=backwards[name]||name
  const data=new Float32Array(rate*3)
  let end=0,seed=7423
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  function layer(time,duration,volume,attack,sample){
    const start=Math.round(rate*time),length=Math.round(rate*duration)
    end=Math.max(end,start+length)
    for(let i=0;i<length;i++){
      const u=i/length
      const env=Math.min(1,i/(rate*attack))*Math.exp(-5*Math.max(0,u-attack/duration))*Math.min(1,(1-u)*25)
      data[start+i]+=volume*env*sample(u)
    }
  }
  function tone(t,f,d,v,to=f,attack=.002){
    let phase=0
    layer(t,d,v,attack,u=>Math.sin(phase+=2*Math.PI/rate*(to+(f-to)*(1-u)**4)))
  }
  // Band of filtered noise with independently controlled attack and tail.
  function noise(t,low,high,d,v,attack=.002){
    let bass=0,treble=0
    const lo=1-Math.exp(-6.28*low/rate),hi=1-Math.exp(-6.28*high/rate)
    layer(t,d,v,attack,()=>{
      const x=random()*2-1
      bass+=lo*(x-bass);treble+=hi*(x-treble)
      return treble-bass
    })
  }
  function knock(t,f,v){
    noise(t,510,5900,.055,.72*v)
    tone(t,f*1.52,.19,v,f*.78)
    tone(t,f*2.37,.105,v*.35)
  }
  function ring(t,f,v,d=.8){
    for(const [ratio,gain] of [[1,1],[1.007,.33],[2.71,.42],[4.13,.2],[5.39,.09]])
      tone(t,f*ratio,d/Math.sqrt(ratio),v*gain)
  }
  function scatter(t,n,span,f,bright=false){
    for(let i=0;i<n;i++){
      const at=t+span*random()**1.5,p=f*(.7+random()),v=.04+.14*random()
      noise(at,p,6800,.016+random()*.054,v*2)
      if(bright)tone(at,p,.16,v*.38)
      else tone(at,p,.057,v,p*.65)
    }
  }
  function water(t,n,span){
    noise(t,600,5700,span+.22,.39,.065)
    for(let i=0;i<n;i++){
      const f=320+random()*570
      tone(t+random()*span,f,.095,.12,f*1.76,.01)
    }
  }
  function fire(d){
    noise(0,65,590,d,1.85,d*.18)
    noise(.035,950,5600,d*.76,.31,.07)
    scatter(.08,27,d*.79,480)
  }
  switch(id){
    case 'collision':
      knock(0,245,.88);noise(0,1200,7600,.03,.5)
      tone(.005,493,.096,.28,347);knock(.073,163,.26)
      break
    case 'appear':
      noise(0,920,4300,.38,.17,.097);tone(0,270,.32,.14,680,.079);ring(.11,990,.052,.35)
      break
    case 'burn': fire(.6);scatter(0,28,.36,1070);break
    case 'grow':
      noise(0,1100,7100,.7,.34,.12)
      ;[392,587,784,988].forEach((f,i)=>tone(i*.092,f*.85,.56,.18,f,.024))
      break
    case 'crack':case 'crushCoal':case 'crushGold':
      knock(0,175,.81);knock(.042,110,.54)
      noise(.02,110,1700,.48,1.1)
      if(id==='crack'){knock(.18,125,.7);scatter(.21,36,.68,240)}
      if(id==='crushCoal')scatter(.06,55,.48,390)
      if(id==='crushGold'){ring(.012,753,.41);scatter(.11,36,.44,1930,true)}
      break
    case 'insert':case 'remove':
      noise(0,170,1440,.51,1,.12)
      tone(.04,198,.34,.22,id==='insert'?93:339)
      knock(.32,148,.83);ring(.33,373,.19,.36)
      break
    case 'dock':case 'lift':
      knock(0,296,.7);ring(.01,id==='dock'?405:608,.37)
      ring(.091,id==='dock'?300:812,.17,.48);break
    case 'strip':case 'melt':
      fire(1.53);tone(0,86,1.23,.43,183,.35)
      if(id==='strip'){knock(.26,190,.6);knock(.42,152,.58);scatter(.44,44,.67,315)}
      else {water(.54,14,.38);ring(.84,523,.33,1.15);ring(.97,784,.25)}
      break
    case 'charcoal':case 'sprinkle':case 'load':
      for(let i=0;i<3;i++)noise(.16*i,950,6500,.29,.37,.038)
      scatter(0,76,.62,id==='charcoal'?520:1900,id!=='charcoal')
      if(id==='load')ring(.23,421,.25)
      if(id==='sprinkle')ring(.48,1318,.11)
      break
    case 'drip':case 'cast':
      water(0,14,.52)
      ;(id==='drip'?[659,988,1318]:[392,494,587]).forEach((f,i)=>{
        tone(i*.19,190,.18,.3,380);ring(i*.19+.025,f,.2)
      })
      break
    case 'fuel':scatter(0,24,.42,260);ring(.093,315,.36,.41);knock(.21,185,.48);break
    case 'light':knock(0,638,.5);fire(.44);break
    case 'scrub':for(let i=0;i<3;i++)noise(i*.15,420,4400,.24,.68,.046);break
    case 'wash':case 'rinse':case 'shine':case 'fill':
      water(0,id==='fill'?29:12,id==='fill'?.74:.39)
      if(id==='fill')tone(.09,230,.76,.15,544,.31)
      else ring(.28,{wash:740,rinse:1046,shine:1175}[id],.2)
      if(id==='shine'||id==='wash')ring(.39,id==='shine'?1760:1109,.14)
      break
    case 'dry':case 'cool':case 'quench':
      noise(0,1800,8100,id==='cool'?1.2:.67,.83,.026)
      noise(.05,390,2100,.79,.54,.13)
      if(id==='dry')tone(.07,890,.76,.12,1640,.21)
      if(id==='cool')ring(.04,698,.2)
      if(id==='quench')scatter(.01,24,.25,1100)
      break
    case 'spill':case 'shatter':case 'release':
      knock(0,264,.79);ring(.015,925,.36,.28);scatter(.045,22,.58,1570,true)
      if(id==='spill')noise(.09,1100,7200,1.05,.81,.043)
      if(id==='release'){ring(.17,587,.4,1.22);ring(.32,880,.27)}
      break
    case 'close':knock(0,137,.88);knock(.107,564,.51);ring(.12,720,.13,.26);break
    case 'unlock':
      knock(0,480,.67);knock(.15,206,.82);noise(.14,160,1010,.56,.73,.11)
      ;[294,440,587,740,880,1175].forEach((f,i)=>ring(.24+i*.121,f,.22,1.55))
      scatter(.74,61,.97,1740,true);break
    default: throw Error('Missing sound for '+action)
  }
  if(backwards[name])data.subarray(0,end).reverse()
  if(pour)water(0,10,.27)
  let peak=0
  for(let i=0;i<end;i++)peak=Math.max(peak,Math.abs(data[i]))
  const level=id==='appear'?.19:id==='collision'?.58:.76
  return data.slice(0,end).map(x=>x*level/peak)
}

let context,bus
const cache=new Map(),active=new Set()
export function enableAudio(){
  if(!window.AudioContext)return
  if(!context){
    context=new AudioContext()
    bus=context.createDynamicsCompressor()
    bus.threshold.value=-12
    bus.ratio.value=5
    bus.connect(context.destination)
  }
  if(context.state==='suspended')return context.resume().catch(()=>{})
}
export function play(id){
  if(context?.state!=='running')return
  if(!cache.has(id)){
    const data=synthesize(id),buffer=context.createBuffer(1,data.length,rate)
    buffer.copyToChannel(data,0)
    cache.set(id,buffer)
  }
  const source=context.createBufferSource()
  source.buffer=cache.get(id)
  source.connect(bus)
  active.add(source)
  source.onended=()=>active.delete(source)
  source.start()
}
export function silence(){
  for(const source of active)source.stop()
}
