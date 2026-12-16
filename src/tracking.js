import {TRACKER_INCHES} from './consts.js'
import {Quaternion,Vector3} from 'three'

export const grace=2000

// Compare the relative pose before hover and reaction animations. Animation
// alone can pull a pickaxe out of a target and swing it straight back in.
function relativePose(a,b){
  const inverse=a.quaternion.clone().invert()
  return {
    offset:b.position.clone().sub(a.position).applyQuaternion(inverse),
    rotation:inverse.multiply(b.quaternion)
  }
}
function moved(previous,current){
  return previous.offset.distanceToSquared(current.offset)>.025**2||
    previous.rotation.angleTo(current.rotation)>.04
}

// Each pair stays latched until a visible gap persists through tracking jitter
// and the gaps between successive drops. Losing sight is not a separation.
export function contacts(){
  const held=new Map()
  function check(pairs,now,suppress=false,anchors){
    let ready
    check.together.clear()
    for(const [a,b] of pairs){
      const key=a*10+b
      let entry=held.get(key)
      if(!entry){
        entry={a,b,due:now+(a===2||b===2?0:65)}
        held.set(key,entry)
      }
      entry.last=now
      if(suppress)entry.fired=true
    }
    for(const [key,entry] of held){
      const {a,b,last,due,fired}=entry
      if(anchors&&(!anchors[a].active||!anchors[b].active)){
        if(!fired||now-Math.min(anchors[a].last,anchors[b].last)>=grace)held.delete(key)
        continue
      }
      if(last!==now){
        if(!fired){held.delete(key);continue}
        if(entry.pose&&!moved(entry.pose,relativePose(anchors[a].root,anchors[b].root))){
          entry.gap=undefined
        }else entry.gap??=now
        if(now-entry.gap>=100){
          held.delete(key)
          continue
        }
      }else{
        entry.gap=undefined
        if(!fired&&now>=due&&!ready){
          entry.fired=true
          ready=[a,b]
        }
      }
      if(entry.fired&&anchors&&!entry.pose)entry.pose=relativePose(anchors[a].root,anchors[b].root)
      check.together.add(a)
      check.together.add(b)
    }
    return ready
  }
  check.together=new Set()
  return check
}

export const imageWidth=TRACKER_INCHES*.0254

export async function loadTargets(ids){
  return Promise.all(ids.map(async id=>{
    const response=await fetch(import.meta.env.BASE_URL+'targets/'+id+'.png',{cache:'no-cache'})
    if(!response.ok)throw Error('Missing reference image for AR '+id)
    return {image:await createImageBitmap(await response.blob()),widthInMeters:imageWidth}
  }))
}

export function requestHunt(images,root){
  if(!window.isSecureContext)throw Error('Open the HTTPS address to start WebXR.')
  if(!navigator.xr)throw Error('WebXR is unavailable. Use Android Chrome with ARCore and WebXR Incubations enabled.')
  return navigator.xr.requestSession('immersive-ar',{
    requiredFeatures:['image-tracking','dom-overlay'],
    optionalFeatures:['light-estimation'],
    domOverlay:{root},trackedImages:images
  })
}

// Android ARCore reports +Y out of the image and -Z toward its top.
// Normalize to marker XY once, independently of the viewer or acquisition pose.
const imagePlane=new Quaternion().setFromAxisAngle(new Vector3(1,0,0),-Math.PI/2)
export function nativeTracking(anchors){
  return (frame,space,now)=>{
    if(!frame.getViewerPose(space))return null
    const points=new Map()
    for(const result of frame.getImageTrackingResults()){
      const id=result.index,a=anchors[id]
      if(!a||result.trackingState!=='tracked')continue
      const pose=frame.getPose(result.imageSpace,space)
      if(!pose||pose.emulatedPosition)continue
      const {position,orientation}=pose.transform
      a.root.quaternion.copy(orientation).multiply(imagePlane)
      a.root.position.copy(position).divideScalar(imageWidth)
      a.last=now
      points.set(id,a.root.position.toArray())
    }
    // A card moved into a lost card's spot replaces its lingering model.
    // Adjacent flat cards have centers at least one image width apart.
    for(const a of anchors){
      // Keep the last pose interactive until the first frame of the fold.
      a.active=now-a.last<grace
      if(!a.active||a.last===now)continue
      for(const id of points.keys()){
        if(a.root.position.distanceToSquared(anchors[id].root.position)<.75**2){
          a.active=false
          a.last=-Infinity
          break
        }
      }
    }
    return points
  }
}
