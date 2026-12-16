import {Box3} from 'three'
import {OBJECT_OFFSETS,UPRIGHT,OBJECT_SCALE,OBJECT_SCALES,INITIAL_OBJECT_ANGLE_DEG,OBJECT_HEIGHT,HOVER_AMPLITUDE,CONTACT_LIFT} from './consts.js'

const models=['chest','lighter','fountain','furnace','pickaxe','coal','gold','crucible','mold']

export function mount({mesh,pivot},id){
  // All models face +Z, with their tops along +Y on the marker.
  mesh.rotation.x=(UPRIGHT.includes(models[id])?90:INITIAL_OBJECT_ANGLE_DEG)*Math.PI/180
  mesh.scale.setScalar(OBJECT_SCALE*OBJECT_SCALES[models[id]])
  // AR 0 is vertical. The shell sits inside the gift, with the lock
  // just outside the card. Foliage and opening the lid never move the box.
  if(id===0){
    pivot.add(mesh)
    return
  }
  // Measure before attaching so the tracked marker pose can't affect clearance.
  mesh.removeFromParent()
  mesh.position.z=0
  mesh.updateMatrixWorld(true)
  // Shader effects such as the fountain jets use oversized placeholder geometry.
  const bounds=new Box3()
  mesh.traverseVisible(part=>{
    if(part.userData.baked)bounds.expandByObject(part,true)
  })
  if(!bounds.isEmpty())mesh.position.z=-bounds.min.z+(mesh.userData.lift??0)*mesh.scale.z
  pivot.add(mesh)
}
export function present({id,pivot,mesh},now,swing){
  pivot.position.fromArray(OBJECT_OFFSETS[models[id]])
  if(id===0)return
  pivot.position.z+=OBJECT_HEIGHT+HOVER_AMPLITUDE*Math.sin(now*.002+id)+CONTACT_LIFT*Math.abs(swing)
  mesh.rotation.z=id===7?0:swing*(id===4?.68:.09)
}
