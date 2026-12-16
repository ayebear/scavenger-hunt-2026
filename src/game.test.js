import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import './rules.js'
import {contacts} from './tracking.js'

test('every pair in every reachable state, forward and reverse routes, ordered clue discovery',()=>{
  const explore=runInNewContext(readFileSync(new URL('./graph.js',import.meta.url),'utf8')+'\nexplore')
  const graph=explore(Forge)
  assert.equal(graph.errors.length,0,graph.errors.join('\n'))
  assert.equal(graph.checks,graph.states.length*36)
  assert.equal(graph.used.size,Object.keys(Forge.moves).length)
  console.log(graph.states.length,'states,',graph.checks,'pair checks')
})
test('held pairs each fire once and rearm only after separation',()=>{
  const check=contacts(),pairs=[[0,1],[4,5]]
  assert.equal(check(pairs,0),undefined)
  assert.deepEqual(check(pairs,80),[0,1])
  assert.deepEqual(check(pairs,90),[4,5])
  assert.equal(check(pairs,500),undefined)
  assert.equal(check(pairs,80+INTERACTION_MS),undefined)
  assert.deepEqual([...check.together],[0,1,4,5])
  check([],1300)
  check([],1410)
  assert.equal(check.together.size,0)
  check(pairs,1420)
  assert.deepEqual(check(pairs,1500),[0,1])
})

test('restart suppresses touching pairs until separation',()=>{
  const check=contacts(),pairs=[[0,1]]
  check(pairs,0,true)
  assert.equal(check(pairs,3000),undefined)
  check([],3100)
  check([],3200)
  check(pairs,3300)
  assert.deepEqual(check(pairs,3400),[0,1])
})

import {hint} from './hints.js'
test('optional hints lead to victory without requiring a hidden card',()=>{
  let s=Forge.start
  const seen=[]
  for(let i=0;i<80&&s.chest!==9;i++){
    const pair=[...hint(s,seen).matchAll(/AR (\d)/g)].map(m=>Number(m[1]))
    assert.equal(pair.length,2)
    assert.ok(pair.every(id=>id<2||seen.includes(id)))
    s=Forge.contact(s,...pair).next
    const clue=Forge.chestClue(s)
    if(clue&&!seen.includes(clue))seen.push(clue)
  }
  assert.deepEqual(seen,[2,4,3,5,6,7,8,9])
})

import {nativeTracking,imageWidth} from './tracking.js'
import {Box3,BoxGeometry,Group,Mesh,Quaternion,Vector3} from 'three'
test('native poses preserve metric distance and the ARCore image plane at every angle',()=>{
  for(const angle of [Math.PI/2,.71,0]){
    const anchors=[{root:new Group()},{root:new Group()}]
    const locate=nativeTracking(anchors)
    const frame={
      getViewerPose:()=>({transform:{position:new Vector3()}}),
      getImageTrackingResults:()=>anchors.map((_,index)=>({index,imageSpace:index,trackingState:'tracked'})),
      getPose:id=>({transform:{position:new Vector3(id*.127,0,-.32),
        orientation:new Quaternion().setFromAxisAngle(new Vector3(1,0,0),angle)}})
    }
    const points=locate(frame,{},100)
    assert.ok(Math.abs(points.get(1)[0]*imageWidth-.127)<1e-6)
    const expected=new Quaternion().setFromAxisAngle(new Vector3(1,0,0),angle-Math.PI/2)
    assert.ok(anchors[0].root.quaternion.angleTo(expected)<1e-6)
    frame.getImageTrackingResults=()=>[{index:1,trackingState:'emulated'}]
    assert.equal(locate(frame,{},200).size,0)
    assert.equal(anchors[1].last,100)
    frame.getImageTrackingResults=()=>[{index:1,imageSpace:1,trackingState:'tracked'}]
    locate(frame,{},300)
    assert.equal(anchors[0].last,100,'occlusion beside another card preserves the pose')
    frame.getImageTrackingResults=()=>[{index:1,imageSpace:0,trackingState:'tracked'}]
    const replacement=locate(frame,{},400)
    assert.equal(anchors[0].last,-Infinity,'a replacement starts folding the lost object immediately')
    assert.equal(anchors[0].active,false)
    assert.deepEqual([...replacement.keys()],[1])
    frame.getImageTrackingResults=()=>[]
    locate(frame,{},2399)
    assert.equal(anchors[1].active,true,'the last pose stays interactive for the full hold')
    locate(frame,{},2400)
    assert.equal(anchors[1].active,false,'interaction ends on the first fold frame')
  }
})

import {INTERACTION_MS,OBJECT_OFFSETS,UPRIGHT,INITIAL_OBJECT_ANGLE_DEG,OBJECT_HEIGHT,HOVER_AMPLITUDE,CONTACT_LIFT} from './consts.js'
import {mount,present} from './presentation.js'
test('all nine models follow their marker offsets, angles and hover clearance',()=>{
  for(const id of Forge.targets){
    const a={pivot:new Group(),mesh:new Group(),id}
    const body=new Mesh(new BoxGeometry(1,.8,.4).translate(0,.1,id*.05))
    body.userData.baked=true
    a.mesh.add(body,new Mesh(new BoxGeometry(2,2,2)))
    mount(a,id)
    const axis=new Vector3(0,1,0)
    for(const time of [0,900,2700]){
      present(a,time,0)
      a.pivot.updateMatrixWorld()
      const up=axis.clone().transformDirection(a.mesh.matrixWorld)
      const angle=(UPRIGHT.includes(Object.keys(OBJECT_OFFSETS)[id])?90:INITIAL_OBJECT_ANGLE_DEG)*Math.PI/180
      const right=new Vector3(1,0,0).transformDirection(a.mesh.matrixWorld)
      assert.ok(right.distanceTo(new Vector3(1,0,0))<1e-6)
      assert.ok(up.distanceTo(new Vector3(0,Math.cos(angle),Math.sin(angle)))<1e-6)
      if(id===0){
        assert.deepEqual(a.pivot.position.toArray(),OBJECT_OFFSETS.chest)
        assert.ok(a.pivot.position.z<0)
        assert.equal(a.mesh.position.z,0)
        assert.equal(angle,0)
        continue
      }
      assert.ok(Math.abs(a.pivot.position.z-OBJECT_HEIGHT)<=HOVER_AMPLITUDE+1e-8)
      assert.deepEqual(a.pivot.position.toArray().slice(0,2),Object.values(OBJECT_OFFSETS)[id].slice(0,2))
      const height=a.pivot.position.z
      assert.ok(Math.abs(new Box3().setFromObject(body,true).min.z-height)<1e-6)
      present(a,time,-1)
      assert.equal(a.pivot.position.z,height+CONTACT_LIFT)
    }
  }
})

import {Matrix4} from 'three'
import {hitbox,orientFlame,overlap,firstImpact} from './collision.js'
import {flame,fountainFlow} from './elements.js'

const identity=new Matrix4()
function block(x,y,z,id=0,size=.25){
  const mesh=new Mesh(new BoxGeometry(size,size,size))
  mesh.position.set(x,y,z)
  mesh.userData.baked=true
  return hitbox({id,mesh},identity)
}
test('only the tilted plume lights objects, with its base fixed to the wick',()=>{
  const mesh=new Group()
  mesh.rotation.z=Math.PI/2
  const plume=mesh.userData.plume=flame(mesh,0,.5,0,1)
  orientFlame(plume)
  const fire=hitbox({id:1,mesh},identity)
  const base=new Vector3(0,-.5,0).applyMatrix4(plume.matrixWorld)
  assert.ok(base.distanceTo(new Vector3(-.5,0,0))<1e-6)
  assert.ok(Math.abs(plume.quaternion.angleTo(new Quaternion())-Math.PI/8)<1e-6)
  assert.equal(overlap(fire,block(0,0,0)),false)
  assert.equal(overlap(fire,block(-.95,.2,0)),true)
})
test('collision uses visible geometry, including the first surface crossed by falling water',()=>{
  const a=block(0,0,0),b=block(0,.5,0,3)
  assert.equal(overlap(a,b),false)
  assert.equal(overlap(a,block(0,0,0,4,.06)),true)
  assert.equal(overlap(a,block(.22,0,0)),true)
  assert.equal(firstImpact([a,b],new Vector3(0,2,0),new Vector3(0,-1,0)),3)
  const flow=fountainFlow(new Group()),target=block(0,-1,0)
  const hits=matrix=>Array.from({length:30},()=>flow.tick(matrix,1/60,[target]).has(0)).some(Boolean)
  assert.equal(hits(identity),false)
  assert.equal(hits(new Matrix4().makeRotationX(Math.PI)),true)
})

test('one drop is enough and a short gap cannot undo a toggle mid-animation',()=>{
  const check=contacts(),wet=[[2,8]]
  assert.deepEqual(check(wet,0),[2,8])
  check([],10)
  assert.equal(check(wet,40),undefined)
  assert.equal(check(wet,INTERACTION_MS),undefined)
  check([],1300)
  check([],1410)
  assert.deepEqual(check(wet,1420),[2,8])
})

test('animation gaps and brief occlusion cannot retrigger a held pair',()=>{
  const anchors=[0,1].map(()=>({active:true,last:100,root:new Group()}))
  const check=contacts(),touch=[[0,1]]
  const sample=(t,pairs=touch)=>check(pairs,t,false,anchors)
  sample(0)
  assert.deepEqual(sample(80),[0,1])
  sample(200,[])
  sample(650,[])
  assert.equal(sample(1500),undefined)
  anchors[1].active=false
  sample(1600,[])
  assert.equal(check.together.size,0)
  anchors[1].active=true
  assert.equal(sample(1700),undefined)
  anchors[1].root.position.x+=.06
  sample(1800,[])
  sample(1910,[])
  assert.equal(check.together.size,0)
  sample(2000)
  assert.deepEqual(sample(2100),[0,1])
})

import {synthesize} from './sound.js'
import {invitation} from './plaque.js'
test('sound bank covers every action with bounded, audible samples',()=>{
  const sounds=new Set()
  for(const id of ['collision','appear','fold',...Object.keys(Forge.moves)]){
    const samples=synthesize(id)
    const peak=samples.reduce((m,x)=>Math.max(m,Math.abs(x)),0)
    assert.ok(peak>.15&&peak<1,id)
    assert.ok(samples.length>2400,id)
    sounds.add(Buffer.from(samples.buffer).toString('base64'))
  }
  assert.equal(sounds.size,3+Object.keys(Forge.moves).length)
  assert.deepEqual(synthesize('crushGold').reverse(),synthesize('joinGold'))
})

test('stone, wood and metal each communicate a different next step',()=>{
  const rock={...Forge.start,chest:0}
  for(const tool of [1,3])assert.equal(Forge.contact(rock,0,tool).blocked,true)
  assert.match(invitation(rock,[2,4]),/pickaxe/)
  const wood=Forge.contact(rock,0,4).next
  assert.equal(Forge.chestClue(wood),3)
  assert.equal(Forge.contact(wood,0,4).blocked,true)
  assert.deepEqual(Forge.contact(wood,0,2).next,rock)
  assert.match(invitation(wood,[]),/furnace/)
  const metal={...rock,chest:8}
  const seen=[2,4,3,5]
  for(const [tool,material,phrase] of [[5,{coal:1},/coal dust/],[6,{gold:1},/gold dust/],[7,{gold:3,coal:3},/molten gold/]]){
    const state={...metal,...material}
    assert.match(invitation(state,seen),phrase)
    const applied=Forge.contact(state,0,tool).next
    seen.push(Forge.chestClue(applied))
    assert.match(invitation(applied,seen),/ghost/)
    const take=Forge.contact(applied,0,tool)
    assert.ok(Forge.moves[take.id].rewind)
    assert.deepEqual(take.next,state)
  }
  assert.match(invitation(metal,seen),/key/)
})
