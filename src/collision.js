import * as T from 'three'
import {MeshBVH} from 'three-mesh-bvh'
import {FLAME_GRAVITY} from './consts.js'

const up=new T.Vector3(0,1,0)
export function orientFlame(plume){
  const localUp=up.clone().applyQuaternion(plume.parent.getWorldQuaternion(new T.Quaternion()).invert())
  plume.quaternion.identity().slerp(new T.Quaternion().setFromUnitVectors(up,localUp),FLAME_GRAVITY)
  plume.position.copy(up).applyQuaternion(plume.quaternion)
    .multiplyScalar(plume.scale.y/2).add(plume.userData.wick)
}

// All collision queries use scene units (printed widths), including airborne water.
export function hitbox({id,mesh},worldToScene){
  mesh.updateWorldMatrix(true,true)
  const bounds=new T.Box3(),parts=[],balls=[]
  mesh.traverseVisible(m=>{
    if(m.userData.wick){
      const plume=m
      const transform=worldToScene.clone().multiply(plume.matrixWorld)
      const width=new T.Vector3().setFromMatrixColumn(transform,0).length()
      // Follow the dense core of the shader, tapering toward the flickering tip.
      for(let i=0;i<10;i++){
        const h=.1+.086*i
        const center=new T.Vector3(0,h-.5,0).applyMatrix4(transform)
        const radius=width*.31*(1-h)**.75
        const ball=new T.Sphere(center,radius)
        balls.push(ball)
        bounds.union(ball.getBoundingBox(new T.Box3()))
      }
      return
    }
    if(id===1)return // Never light anything with the case or wheel.
    if(!m.userData.baked)return
    const geometry=m.userData.contactGeometry??m.geometry
    const matrix=worldToScene.clone().multiply(m.matrixWorld)
    if(!geometry.boundingBox)geometry.computeBoundingBox()
    const box=geometry.boundingBox.clone().applyMatrix4(matrix)
    bounds.union(box)
    parts.push({geometry,matrix,inverse:matrix.clone().invert(),box})
  })
  return {id,bounds,parts,balls}
}

// Build lazily on first broad-phase overlap. Keep the render buffers unchanged.
function tree(geometry){
  return geometry.boundsTree??=new MeshBVH(geometry,{indirect:true})
}
function touches(part,ball){
  return part.box.intersectsSphere(ball)&&tree(part.geometry).intersectsSphere(ball.clone().applyMatrix4(part.inverse))
}
// Two surfaces can stop crossing when a small solid passes fully inside
// a larger one. Check for outward exits in both directions from a vertex.
const probe=new T.Ray(new T.Vector3(),new T.Vector3(.31,.73,.57).normalize())
function encloses(outer,inner){
  if(!outer.box.containsBox(inner.box))return false
  probe.origin.fromBufferAttribute(inner.geometry.attributes.position,0)
    .applyMatrix4(inner.matrix).applyMatrix4(outer.inverse)
  for(let i=0;i<2;i++){
    probe.direction.negate()
    const hit=tree(outer.geometry).raycastFirst(probe,T.DoubleSide)
    if(!hit||hit.face.normal.dot(probe.direction)<=0)return false
  }
  return true
}
export function overlap(a,b){
  if(!a.bounds.intersectsBox(b.bounds))return false
  if(a.balls.some(ball=>b.balls.some(other=>ball.intersectsSphere(other))))return true
  if(b.parts.some(p=>a.balls.some(ball=>touches(p,ball))))return true
  if(a.parts.some(p=>b.balls.some(ball=>touches(p,ball))))return true
  for(const p of a.parts)for(const q of b.parts){
    if(!p.box.intersectsBox(q.box))continue
    tree(q.geometry)
    if(tree(p.geometry).intersectsGeometry(q.geometry,p.inverse.clone().multiply(q.matrix)))return true
    if(encloses(p,q)||encloses(q,p))return true
  }
  return false
}

// Sweep between frames so even a fast drop cannot skip a thin leaf or key.
const segment=new T.Line3(),ray=new T.Ray(),path=new T.Box3(),point=new T.Vector3()
export function firstImpact(boxes,start,end){
  path.makeEmpty().expandByPoint(start).expandByPoint(end)
  segment.set(start,end)
  let nearest=Infinity,id
  for(const target of boxes){
    if(!path.intersectsBox(target.bounds))continue
    for(const ball of target.balls){
      segment.closestPointToPoint(ball.center,true,point)
      if(ball.containsPoint(point)&&point.distanceToSquared(start)<nearest){
        nearest=point.distanceToSquared(start)
        id=target.id
      }
    }
    for(const p of target.parts){
      if(!path.intersectsBox(p.box))continue
      ray.origin.copy(start).applyMatrix4(p.inverse)
      ray.direction.copy(end).applyMatrix4(p.inverse).sub(ray.origin)
      const length=ray.direction.length()
      if(!length)continue
      ray.direction.normalize()
      const hit=tree(p.geometry).raycastFirst(ray,T.DoubleSide,0,length)
      if(!hit)continue
      const d=hit.point.applyMatrix4(p.matrix).distanceToSquared(start)
      if(d<nearest){nearest=d;id=target.id}
    }
  }
  return id
}
