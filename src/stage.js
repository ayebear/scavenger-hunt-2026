import * as T from 'three'
import {Body,World,Sphere,Vec3} from 'cannon-es'
import {model,dispose} from './models.js'
import {INTERACTION_MS} from './consts.js'
import {hitbox,orientFlame,overlap} from './collision.js'
import {fountainFlow} from './elements.js'
import {contacts,nativeTracking,imageWidth} from './tracking.js'

import {mount,present} from './presentation.js'
import {lens} from './finish.js'
import {aura,spell} from './magic.js'

import {play,silence} from './sound.js'
import {plaque} from './plaque.js'

export function stage(canvas,onContact){
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:false})
  renderer.xr.enabled=true
  renderer.xr.setReferenceSpaceType('local')
  renderer.xr.setFramebufferScaleFactor(.7)
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(48,1,.05,60)
  const cameraEffect=lens(renderer),trail=spell(scene),flow=fountainFlow(scene)
  const stats=new URLSearchParams(location.search).has('stats')?document.createElement('output'):null
  if(stats)document.querySelector("#game").append(stats)
  let displays=0,stamp=performance.now(),lightProbe
  const world=new World({gravity:new Vec3(0,-3,0)})
  world.defaultContactMaterial.restitution=.58
  const anchors=Forge.targets.map(i=>{
    const root=new T.Group()
    scene.add(root)
    const pivot=new T.Group()
    root.add(pivot)
    return {id:i,pivot,aura:aura(root,i),root,last:-Infinity,size:0,active:false}
  })
  let state,check=contacts(),previous=performance.now(),locate
  const updatePlaque=plaque(anchors[0].root)
  const rewind=document.querySelector('#rewind')
  let animation
  function refresh(s,seen,showHints){
    updatePlaque(s,seen,showHints)
    for(const [i,a] of anchors.entries()){
      if(state&&Forge.status(s,i)===Forge.status(state,i))continue
      if(a.mesh?.userData.setFoliage&&s.chest<=6&&s.bay!==1){
        a.mesh.userData.setFoliage(s.chest)
        mount(a,i)
        continue
      }
      if(a.mesh){a.pivot.remove(a.mesh);dispose(a.mesh)}
      a.mesh=model(i,s)
      mount(a,i)
    }
    state=s
  }
  let paused=false,ignoreHeld=false
  function pauseContacts(value){
    paused=value
    ignoreHeld=true
  }
  function clearEffects(){
    silence()
    animation?.cancel()
    if(sparks.length)navigator.vibrate?.(0)
    trail.clear()
    flow.clear()
    for(const p of sparks)world.removeBody(p.body)
    sparks.length=0
    fragments.count=0
    for(const a of anchors)a.hit=a.valid=a.swing=undefined
  }
  async function enter(session){
    lightProbe=null
    cameraEffect.light(null)
    clearEffects()
    paused=ignoreHeld=false
    check=contacts()
    displays=0;stamp=performance.now()
    for(const a of anchors){
      a.last=-Infinity
      a.size=0
      a.active=false
    }
    locate=nativeTracking(anchors)
    scene.scale.setScalar(imageWidth)
    await renderer.xr.setSession(session)
    // Before any mesh is rendered Three's GL clear alpha defaults to 1.
    // Empty tracking frames must leave the native camera fully visible.
    renderer.setClearColor(0x000000,0)
    if(session.requestLightProbe){
      session.requestLightProbe().then(probe=>{
        if(renderer.xr.getSession()===session)lightProbe=probe
      }).catch(()=>{}) // Light estimation is optional.
    }
  }
  function receive(frame,now){
    const points=locate(frame,renderer.xr.getReferenceSpace(),now)
    if(!points)return false
    if(lightProbe){
      const light=frame.getLightEstimate(lightProbe)
      if(light){
        const {x,y,z}=light.primaryLightIntensity
        const scale=150/Math.max(1,(x+y+z)/3)
        cameraEffect.light([x*scale,y*scale,z*scale])
      }
    }
    return points
  }
  function interact(now,dt){
    const inverse=scene.matrixWorld.clone().invert()
    const boxes=anchors.filter(a=>a.active&&a.size>0).map(a=>hitbox(a,inverse))
    const pairs=[]
    for(const a of boxes)for(const b of boxes){
      if(a.id>=b.id)continue
      // The flame can touch the fountain itself. Water actions require a drop.
      if(a.id===2||(b.id===2&&a.id!==1))continue
      if(overlap(a,b))pairs.push([a.id,b.id])
    }
    const fountain=anchors[2]
    if(fountain.active&&fountain.size>0){
      const wet=flow.tick(inverse.multiply(fountain.mesh.matrixWorld),dt,boxes.filter(b=>b.id!==2))
      for(const id of wet)pairs.push(id<2?[id,2]:[2,id])
    }else flow.clear()
    const pair=check(pairs,now,paused||ignoreHeld,anchors)
    ignoreHeld=false
    if(pair)onContact(...pair)
  }
  const sparks=[],particle=new T.Object3D()
  const fragments=new T.InstancedMesh(new T.OctahedronGeometry(.042),new T.MeshBasicMaterial(),160)
  fragments.frustumCulled=false
  scene.add(fragments)
  function react(a,b,result){
    const move=Forge.moves[result.id],valid=!!move
    play(result.id||'collision')
    if(move?.rewind){
      animation?.cancel()
      animation=rewind.animate([
        {opacity:0,translate:'24px 0'},
        {opacity:1,translate:'0 0',offset:.09},
        {opacity:1,translate:'-8px 0',offset:.73},
        {opacity:0,translate:'-26px 0'}
      ],2400)
    }
    if(valid)navigator.vibrate?.(move.pulse)
    const id=result.id||''
    const reverse=/^(take|unfuel|unload|uncast|remove|lift|close|dim)/.test(id)
    const source=[1,2,4,6,7,5,8,0].find(i=>a===i||b===i)
    const target=source===a?b:a
    const [from,to]=(reverse?[target,source]:[source,target]).map(i=>anchors[i])
    const burst=/^(crack|unlock|release|spill|shatter|crush|melt|strip|burn|dry|cool|grow)/.test(id)
    const gather=/^(petrify|pourPetrify|join|repair|restore|replace|unmelt)/.test(id)
    const steam=/cool|dry|quench/i.test(id)
    const color=!valid?0xff5864:steam?0xd5f5ff:/grow/i.test(id)?0x79fc8c:
      source===2||id.startsWith('pour')?0x42dfff:source===1?0xff6c23:
      source===5||/coal/i.test(id)?0x817388:/spill|shatter|repair/.test(id)?0xe99c68:0xffce54
    trail.begin(from,to,source,color,id,!valid)
    const tint=new T.Color(color)
    const count=Math.min(fragments.instanceMatrix.count-sparks.length,id==='unlock'?56:valid?24:7)
    const center=anchor=>scene.worldToLocal(anchor.mesh.localToWorld(new T.Vector3(0,0,.37)))
    const end=center(to),origin=center(from)
    for(let i=0;i<count;i++){
      const body=new Body({mass:.03,shape:new Sphere(.046),collisionFilterGroup:2,collisionFilterMask:1})
      const angle=i*2.4,k=burst?(id==='unlock'?2.7:1.5):gather?.06:valid?.55:.35
      const start=burst||gather?end.clone():origin
      if(gather)start.add(new T.Vector3(Math.cos(angle),Math.sin(angle),.2))
      const delta=end.clone().sub(start)
      body.position.copy(start)
      body.velocity.set(delta.x*2+k*Math.cos(angle),delta.y*2+(steam?1.6:.75)+k*Math.sin(angle),delta.z*2+Math.random()*.6)
      world.addBody(body)
      sparks.push({tint,body,life:1,i,gather})
    }
    from.valid=to.valid=valid
    from.hit=to.hit=performance.now()
    const direction=from.root.position.x<to.root.position.x?-1:1
    from.swing=direction;to.swing=-direction
  }
  renderer.setAnimationLoop((now,frame)=>{
    if(!frame)return
    const points=receive(frame,now)
    if(!points)return
    scene.updateWorldMatrix(false,false)
    const dt=Math.max(0,Math.min(.06,(now-previous)/1000))
    previous=now
    for(const [i,a] of anchors.entries()){
      const {root,mesh}=a
      if(points.has(i)){
        if(!a.size)play('appear')
        a.size=Math.min(1,a.size+dt*3)
      }else if(!a.active){
        if(a.size===1)play('fold')
        a.size=Math.max(0,a.size-dt*3)
      }
      root.visible=a.size>0
      if(!root.visible)continue
      const pulse=Math.max(0,1-(now-(a.hit??-Infinity))/INTERACTION_MS)
      const swing=Math.sin(pulse*Math.PI)*(a.swing||0)*(a.valid?1:.47)
      a.pulse=pulse
      mesh.userData.animate(now,pulse)
      present(a,now,swing)
      root.scale.set(a.size,a.size,a.size**3)
      if(mesh.userData.plume)orientFlame(mesh.userData.plume)
    }
    interact(now,dt)
    for(const a of anchors)if(a.root.visible){
      const together=check.together.has(a.id)
      if(!together&&!a.pulse)a.valid=undefined
      a.mesh.userData.blocked=together&&a.valid===false
      a.mesh.userData.together=together
      a.aura(now*.002+a.id,a.pulse,a.valid,together)
    }
    trail.tick(now)
    if(sparks.length)world.step(1/60,dt,4)
    fragments.count=0
    for(let j=sparks.length-1;j>=0;j--){
      const p=sparks[j]
      p.life-=dt*(p.gather?2:1)
      if(p.life<=0){
        world.removeBody(p.body)
        sparks.splice(j,1)
        continue
      }
      particle.position.copy(p.body.position)
      particle.rotation.z=p.i+p.life*5
      particle.scale.setScalar(p.life*1.4)
      particle.updateMatrix()
      fragments.setMatrixAt(fragments.count,particle.matrix)
      fragments.setColorAt(fragments.count++,p.tint)
    }
    if(fragments.count){
      fragments.instanceMatrix.needsUpdate=true
      fragments.instanceColor.needsUpdate=true
    }
    if(stats){
      displays++
      const elapsed=(now-stamp)/1000
      if(elapsed>=1){
        stats.textContent='XR · '+Math.round(displays/elapsed)+' fps'
        stamp=now;displays=0
      }
    }
    if(anchors.some(a=>a.root.visible)||sparks.length)cameraEffect.render(scene,camera,now)
    else {
      renderer.setClearAlpha(0)
      renderer.clear()
    }
  })
  return {enter,refresh,react,clearEffects,pauseContacts}
}
