import {MAGIC_PLATFORM_ALPHA,INTERACTION_MS} from './consts.js'
import * as T from 'three'

const plane=new T.PlaneGeometry()
function texture(draw){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=512
  const c=canvas.getContext('2d')
  c.translate(256,256)
  draw(c)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  return map
}
function halo(c,stops){
  const gradient=c.createRadialGradient(0,0,0,0,0,256)
  stops.forEach(([r,color])=>gradient.addColorStop(r,color))
  c.fillStyle=gradient
  c.fillRect(-256,-256,512,512)
}
const veil=texture(c=>{
  halo(c,[[0,'#071125bd'],[.74,'#070e20d0'],[.84,'#081429ee'],[.88,'#0d153300'],[1,'#0d153300']])
  c.strokeStyle='#ffdf89'
  c.lineWidth=3
  c.beginPath();c.arc(0,0,221,0,Math.PI*2);c.stroke()
  for(let i=0;i<64;i++){
    c.rotate(Math.PI/32)
    c.fillStyle=i%4?'#e29a47':'#fff8d8'
    c.beginPath();c.arc(0,229,i%4?1.9:4,0,Math.PI*2);c.fill()
  }
})
const glow=texture(c=>halo(c,[[0,'#fff'],[.18,'#ffffffa0'],[.5,'#ffffff38'],[1,'#ffffff00']]))
const seal=texture(c=>{
  c.strokeStyle='#fff';c.fillStyle='#fff'
  c.shadowBlur=8;c.shadowColor='white'
  for(const r of [170,208,216]){
    c.lineWidth=r===208?3:1.6
    c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.stroke()
  }
  for(let j=0;j<48;j++){
    c.rotate(Math.PI/24)
    c.lineWidth=2.6
    if(j%6===0){
      c.beginPath();c.moveTo(0,154);c.lineTo(-10,204);c.lineTo(0,247);c.lineTo(10,204);c.closePath();c.fill()
    }else{
      c.beginPath();c.moveTo(-6,195);c.lineTo(0,179+j%3*4);c.lineTo(6,195);c.stroke()
      if(j%2)c.fillRect(-2,195,4,5)
      else c.fillRect(-1,223,2,6)
    }
  }
})
const stars=texture(c=>{
  for(let j=0;j<23;j++){
    c.rotate(2.4)
    c.save();c.translate(128+95*Math.sin(j*7)**2,0)
    const r=4+(j%4)*4
    c.fillStyle='#fff';c.shadowColor='white';c.shadowBlur=8
    c.beginPath()
    for(let k=0;k<8;k++){
      const a=k*Math.PI/4,l=k%2?r*.22:r
      c.lineTo(Math.cos(a)*l,Math.sin(a)*l*1.4)
    }
    c.fill();c.restore()
  }
})
function layer(parent,map,color,size,z,opacity=1){
  const material=new T.MeshBasicMaterial({map,color,transparent:true,opacity,depthWrite:false,blending:map===veil?T.NormalBlending:T.AdditiveBlending})
  const mesh=new T.Mesh(plane,material)
  mesh.scale.setScalar(size);mesh.position.z=z
  parent.add(mesh)
  return mesh
}
export function aura(parent,i){
  const hue=[0xffdc72,0xff7c31,0x52ecff,0xff9959,0x94faff,0xbba1ff,0xffcf4d,0xff9b4a,0xffdfac][i]
  const base=layer(parent,veil,0xffffff,1.23,0,MAGIC_PLATFORM_ALPHA)
  base.renderOrder=-2
  const circle=layer(parent,seal,hue,1.23,.008)
  circle.renderOrder=-1
  const light=layer(parent,glow,hue,1.38,.023)
  const dust=layer(parent,stars,hue,1.31,.14)
  if(i===0)dust.position.z=-.44
  const wave=layer(parent,seal,hue,1,.46)
  const contact=new T.Mesh(new T.TorusGeometry(.64,.016,6,72),
    new T.MeshBasicMaterial({color:0x53ffe8,transparent:true,depthWrite:false}))
  contact.position.z=.055
  parent.add(contact)
  return (t,pulse,valid,together)=>{
    const blocked=together&&valid===false
    contact.material.color.setHex(blocked?0xff414a:0x53ffe8)
    circle.material.color.setHex(blocked?0xff6868:hue)
    light.material.color.setHex(blocked?0x92333b:hue)
    dust.material.color.setHex(blocked?0x92929c:hue)
    contact.visible=together
    contact.material.opacity=.87+.13*Math.sin(t*3)
    circle.rotation.z=t*.07
    circle.material.opacity=Math.min(1,MAGIC_PLATFORM_ALPHA*(1+.3125*Math.sin(t)))
    light.material.opacity=MAGIC_PLATFORM_ALPHA*(.53125+.1875*Math.sin(t)+pulse*.65)
    dust.rotation.z=-t*.14
    dust.material.opacity=MAGIC_PLATFORM_ALPHA*(1+.44*Math.sin(t*1.7))
    wave.visible=valid&&pulse>0
    wave.scale.setScalar(2.16-1.6*pulse)
    wave.rotation.z=pulse
    wave.material.opacity=pulse*MAGIC_PLATFORM_ALPHA*1.5
  }
}
export function flare(parent,color,x,y,z,size){
  const mesh=layer(parent,glow,color,size,z,.72)
  mesh.position.set(x,y,z)
  mesh.userData.flare=true
  return mesh
}

// Streams follow both moving endpoints, even when a marker tilts mid-pour.
export function spell(scene){
  const droplets=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial(),144)
  droplets.frustumCulled=false
  droplets.visible=false
  scene.add(droplets)
  const dot=new T.Object3D(),start=new T.Vector3(),end=new T.Vector3()
  const impact=layer(scene,glow,0xffffff,1,0)
  impact.visible=false
  let action
  function begin(from,to,tool,color,id,blocked){
    const count=id?144:24
    const liquid=/cast|drip|Melt|pour|fill/.test(id)||tool===2
    const strike=tool===4
    const fire=tool===1
    const reverse=/^(take|unfuel|unload|uncast|remove|lift|close|dim)/.test(id)
    const tip=fire?[.04,.38,.28]:tool===2?[0,.43,0]:tool===7?[0,.29,.35]:strike?[0,(reverse?to:from).mesh.userData.strikeY,.2]:[0,0,.44]
    const hue=new T.Color(color)
    action={from,to,count,liquid,strike,fire,reverse,tip,blocked,time:performance.now(),duration:id==='unlock'?INTERACTION_MS*1.5:id?INTERACTION_MS:780}
    droplets.count=count
    for(let j=0;j<count;j++)droplets.setColorAt(j,hue.clone().lerp(new T.Color(0xfff8dc),j%5*.175))
    droplets.instanceColor.needsUpdate=true
    impact.material.color.copy(hue)
  }
  function tick(now){
    if(action&&(!action.from.active||!action.to.active))action=null
    const t=action?Math.max(0,(now-action.time)/action.duration):1
    droplets.visible=impact.visible=t<1
    if(t>=1)return
    const {from,to,count,liquid,strike,fire,reverse,tip,blocked}=action
    from.mesh.updateWorldMatrix(true,false)
    to.mesh.updateWorldMatrix(true,false)
    const center=[0,0,.37]
    const scale=1/scene.scale.x
    start.set(...(reverse?center:tip)).applyMatrix4(from.mesh.matrixWorld).multiplyScalar(scale)
    end.set(...(reverse?tip:center)).applyMatrix4(to.mesh.matrixWorld).multiplyScalar(scale)
    if(fire){
      const plume=(reverse?to:from).mesh.userData.plume
      plume.updateWorldMatrix(true,false)
      const origin=reverse?end:start
      origin.set(0,.14,0).applyMatrix4(plume.matrixWorld).multiplyScalar(scale)
    }
    impact.position.copy(end)
    impact.material.opacity=Math.sin(Math.PI*t)*.8
    impact.scale.setScalar((strike?1.65:1.19)*Math.sin(Math.PI*t))
    for(let j=0;j<count;j++){
      const a=j*2.4,r=.065+.016*(j%9)
      const f=T.MathUtils.clamp(t*2-j/Math.min(count,64),0,1)
      const arch=Math.sin(f*Math.PI)
      dot.position.lerpVectors(start,end,f)
      if(blocked){
        dot.position.copy(end)
        dot.position.x+=(j%12-5.5)*.054
        dot.position.y+=(j%12-5.5)*.054*(j<12?-1:1)
      }else if(strike){
        const orbit=Math.sin(Math.PI*t)*r*3
        dot.position.copy(end)
        dot.position.x+=orbit*Math.sin(a)
        dot.position.y+=orbit*Math.cos(a)
      }else{
        const radius=liquid?.034:r*arch
        dot.position.x+=radius*Math.sin(a+f*9)
        dot.position.y+=(liquid?.35:fire?.23:.12)*arch+radius*Math.cos(a+f*9)
        dot.position.z+=arch*.23
      }
      // Orbit both participants for the entire spell, including slow transfers.
      if(j>=64){
        const phase=a+t*7
        const radius=(.49+.22*Math.sin(a*17))*Math.sin(Math.PI*t)**.35
        dot.position.copy(j%2?start:end)
        dot.position.x+=radius*Math.cos(phase)
        dot.position.z+=radius*Math.sin(phase)
        dot.position.y+=.55*Math.sin(a*13+t*5)
        const size=(.025+.021*Math.sin(phase*4))*Math.sin(Math.PI*t)
        dot.scale.set(size,size*2.6,size)
        dot.rotation.z=phase
      }else{
        const size=(blocked||strike?Math.sin(t*Math.PI):arch)*(liquid?.044:fire?.056:.036)
        dot.scale.set(size,size*(fire||strike?2:1.16),size)
        dot.rotation.z=a+t*(liquid?3:9)
      }
      dot.updateMatrix()
      droplets.setMatrixAt(j,dot.matrix)
    }
    droplets.instanceMatrix.needsUpdate=true
  }
  function clear(){action=null;tick(0)}
  return {begin,tick,clear}
}
