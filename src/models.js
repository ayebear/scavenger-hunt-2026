import {perimeter,bow} from './key-profile.js'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {bake} from './finish.js'
import {FLAME_SCALE,OBJECT_SCALES,INTERACTION_MS} from './consts.js'
import {flame,basin} from './elements.js'
import {flare} from './magic.js'

const brass=0xd78320,gold=0xffc336,ember=0xff4812,water=0x23cfff,iron=0x35405d,
  coal=0x151327,silver=0xbcd9ed,clay=0xc06545,wood=0x8e3821,jade=0x10bd98,
  blue=0x1253a3,ruby=0xb71239
// A folded leaf with a raised spine and pointed holly margins.
function holly(){
  const vertices=[]
  const outline=[0,.71,.94,1,.82,.46,0]
  for(let i=0;i<6;i++){
    const y=i/6-.5,v=(i+1)/6-.5
    const left=[-.5*outline[i],y,-y*y],right=[.5*outline[i],y,-y*y]
    const nextL=[-.5*outline[i+1],v,-v*v],nextR=[.5*outline[i+1],v,-v*v]
    const a=[0,y,.15-y*y],b=[0,v,.15-v*v]
    vertices.push(...left,...a,...nextL,...nextL,...a,...b,...a,...right,...b,...b,...right,...nextR)
  }
  // A turned leaf still has a visible underside.
  for(let i=vertices.length-9;i>=0;i-=9)
    vertices.push(...vertices.slice(i+6,i+9),...vertices.slice(i+3,i+6),...vertices.slice(i,i+3))
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geo.computeVertexNormals()
  return geo
}
const shapes={
  holly:holly(),
  box:new RoundedBoxGeometry(1,1,1,1,.09),gem:new T.DodecahedronGeometry(.5),
  rock:new T.IcosahedronGeometry(.5),ring:new T.TorusGeometry(.43,.07,8,32),
  disc:new T.CylinderGeometry(.5,.5,1,24).rotateX(Math.PI/2),
  rod:new T.CylinderGeometry(.5,.5,1,16),
  clod:stone(0,4)
}
function part(parent,shape,color,x,y,z,w,h=w,d=w,angle=0){
  const mesh=new T.Mesh(shapes[shape]||shape,null)
  mesh.userData.tint=color
  mesh.position.set(x,y,z);mesh.scale.set(w,h,d);mesh.rotation.z=angle
  parent.add(mesh)
  return mesh
}
function turned(g,color,z,points){
  const profile=points.map(([r,y])=>new T.Vector2(r,y))
  return part(g,new T.LatheGeometry(profile,32),color,0,0,z,1)
}
function relief(g,color,z,path,thickness=.05){
  const shape=new T.Shape()
  path(shape)
  const geo=new T.ExtrudeGeometry(shape,{depth:thickness,bevelThickness:.009,bevelSize:.008,bevelSegments:2,curveSegments:9})
  return part(g,geo,color,0,0,z,1)
}
function group(parent,x=0,y=0,z=0,scale=1){
  const g=new T.Group()
  parent.add(g)
  g.position.set(x,y,z)
  g.scale.setScalar(scale)
  return g
}
// The garden's largest leaf has a raised midrib and scalloped margins.
function gardenLeaf(g){
  const leaf=new T.PlaneGeometry(1,1,40,12)
  const p=leaf.attributes.position
  for(let i=0;i<p.count;i++){
    const x=p.getX(i)*2,z=-p.getY(i)*2
    const breadth=(1-x*x)**.74*(1+.043*Math.cos(x*36))
    p.setXYZ(i,x*.585,.745-.082*Math.abs(z)-.065*x*x+.022*Math.sin(x*5),.04+z*breadth*.29)
  }
  leaf.computeVertexNormals()
  part(g,leaf,0x116537,0,0,0,1).userData.writing={width:.875,depth:.41,center:.04}
}
function treasure(g){
  // The stacks sit on a solid bed and fit below the recessed lid lining.
  const pile=group(g,0,.018,.04)
  part(pile,'box',brass,0,-.165,0,.875,.33,.54)
  for(let row=-2;row<=2;row++)for(let col=-3;col<=3;col++){
    const x=col*.117+.006*Math.sin(row*13+col),z=row*.105
    const count=Math.max(1,Math.round(4-.2*col*col-.45*row*row+.48*Math.sin(row*31+col)))
    for(let i=0;i<count;i++){
      part(pile,'rod',i%2?0xffaf21:gold,x+.004*Math.sin(i+row),.010+i*.02,z,.116,.02,.116)
    }
    if((row*3+col)%5===0){
      const tint=[ruby,jade,blue][(row+col+6)%3]
      part(pile,'gem',tint,x,.021+count*.02,z,.103,.068,.103,col)
    }
  }
}
// Each layer keeps its own placement as the layers above it burn away.
const foliage=[
  [0x704027,0x91532d,0xac7438,0xb9904b],
  [0x776025,0x917831,0x928334,0x676321],
  [0x17652a,0x65932a,0x94b731,0x397731],
  [0x285919,0x467d23,0x78a72a,0x589431],
  [0x13602e,0x388e35,0x64ae36,0x228142],
  [0x126640,0x26974c,0x78bf38,0x48a832]
]
function thicket(g,layer){
  let seed=547+layer
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const leaf=(parent,x,y,z,angle,w,h)=>{
    const blade=part(parent,'holly',foliage[layer][Math.floor(random()*4)],x,y,z,w,h,.14,angle)
    blade.userData.leaf=true
    blade.rotation.x=(random()-.5)*.22
    blade.rotation.y=(random()-.5)*.27
  }
  // Wrap the barrel from front to back. Local +Z points out of the canopy.
  const radius=.368+.036*layer
  for(let row=-3;row<=3;row++){
    const a=row*.44+(random()-.5)*.1
    const band=group(g,0,.066+radius*Math.cos(a),.04+radius*Math.sin(a))
    band.rotation.x=a-Math.PI/2
    for(let j=-3;j<=3;j++){
      const x=j*.158+(random()-.5)*.06
      leaf(band,x,(random()-.5)*.066,random()*.032,
        (random()-.5)*2.5,.32+random()*.07,.42+random()*.12)
    }
  }
  for(let side=0;side<4;side++){
    const wall=group(g,0,-.12,.04)
    wall.rotation.y=side*Math.PI/2
    const n=side%2?2:3,d=(side%2?.523:.342)+layer*.033
    for(let j=-n;j<=n;j++)for(let row=-1;row<=1;row++){
      const x=j*.159+(random()-.5)*.09,y=row*.177+random()*.075
      leaf(wall,x,y,d+random()*.04,Math.PI+(random()-.5)*2.8,.275,.37+random()*.14)
    }
    if(side%2)for(let j=-1;j<=1;j++)leaf(wall,j*.153,.34,d,.8*j,.32,.44)
    // Longer shoots break up the silhouette beyond the dense leaf litter.
    for(let j=-n;j<=n;j+=2){
      const shoot=group(wall,j*.16,.2+random()*.14,d+.032)
      shoot.rotation.z=(random()-.5)*1.7
      shoot.rotation.x=.24+random()*.34
      for(const sign of [-1,1])leaf(shoot,sign*.05,.11,0,-sign*.44,.091,.37)
    }
    if(layer===5)for(const sign of [-1,1]){
      const flower=group(wall,sign*n*.132,.19+random()*.14,d+.075)
      for(let i=0;i<6;i++){
        const a=i*Math.PI/3
        part(flower,'gem',sign<0?0xff6685:0xfff2c5,.05*Math.sin(a),.05*Math.cos(a),0,.055,.094,.04,-a)
      }
      part(flower,'gem',0xffad18,0,0,.023,.065)
    }
  }
  const bottom=group(g,0,-.407-layer*.033,.04)
  bottom.rotation.x=Math.PI/2
  for(let i=-3;i<=3;i++)for(let j=-2;j<=2;j++){
    leaf(bottom,i*.159,j*.144,random()*.028,random()*Math.PI,.33,.43)
  }
}
function chest(g,s,ghost=false){
  const c=s.chest,stone=c<=6,timber=c===10,body=stone?0x726b65:timber?wood:c===7?coal:silver
  const box=(...args)=>part(g,'box',...args)
  box(body,0,-.347,.04,1,.07,.64)
  for(const sign of [-1,1]){
    if(!timber){
      box(body,sign*.47,-.138,.04,.06,.408,.554)
      box(body,0,-.138,.04+sign*.299,1,.408,.05)
      continue
    }
    for(let i=0;i<4;i++){
      const y=-.296+i*.104,tone=i%2?0xa94824:body
      box(tone,sign*.47,y,.04,.06,.105,.554)
      box(tone,0,y,.04+sign*.299,1,.105,.05)
      for(const x of [-.464,.464])part(g,'disc',iron,x,y,.04+sign*.326,.029,.029,.009)
    }
  }
  const hinge=group(g,0,.066,-.27)
  const lid=group(hinge,0,0,.31)
  const clue=Forge.chestClue(s)
  // Bake a coated, closed chest together so the finish spans the lid and body.
  const coated=c===8&&!!s.writing
  if(!coated)hinge.name='lid'
  if(stone&&!ghost)hinge.userData.clue=2
  if(timber&&!ghost)hinge.userData.clue=3
  if(clue&&!timber&&!stone)(coated?g:hinge).userData.clue=clue
  if(!timber){
    // A continuous metal shell beneath the wooden planks.
    const dome=new T.CylinderGeometry(.32,.32,1,48,1,true,0,Math.PI)
    dome.rotateZ(Math.PI/2)
    const top=part(lid,dome,body,0,0,0,1)
    if(c!==9)top.userData.writing={width:.825,depth:.455,center:coated?.04:.31}
  }else for(let j=0;j<12;j++){
    const a=(j+.5)*Math.PI/12
    const slat=part(lid,'box',j%2?0xcf8649:0xc17a41,0,.29*Math.sin(a),.29*Math.cos(a),.998,.081,.06)
    slat.rotation.x=-a
    if(hinge.userData.clue&&j>=2&&j<=9)slat.userData.writing={width:.825,depth:.455,center:.31}
    for(const x of [-.46,.46])
      part(lid,'disc',iron,x,.321*Math.sin(a),.321*Math.cos(a),.03,.03,.008).rotation.x=-a
  }
  for(const x of [-.49,.45]){
    const r=timber?.28:.312
    const side=relief(lid,body,0,p=>p.moveTo(-r,0).absarc(0,0,r,0,Math.PI,false).closePath(),.04)
    side.rotation.y=Math.PI/2
    side.position.x=x
  }
  if(stone){
    // Staggered blocks with a split running down the facing stones.
    for(let row=0;row<3;row++){
      const seam=[-.07,.04,-.03][row]
      for(const side of [-1,1]){
        const w=.49-side*seam
        box([0x968b7b,0x867f79,0xa69a8b][row],seam+side*w/2,-.293+row*.142,.366,w-.019,.137,.08)
      }
    }
    for(const [x,y,a] of [[-.04,-.23,-.72],[.008,-.086,.5],[-.015,.04,-.28],[.06,-.106,-1.05]])
      box(0x24212c,x,y,.409,.018,.157,.012,a)
    for(const x of [-.45,.45])for(let j=0;j<9;j++){
      const a=(j+.5)*Math.PI/9
      part(lid,'box',0x928577,x,.318*Math.sin(a),.318*Math.cos(a),.104,.11,.065).rotation.x=-a
    }
  }else if(!timber){
    const plate=c===7?iron:gold
    box(brass,0,.066,.376,.098,.226,.044)
    part(g,'ring',plate,0,.046,.411,.148,.17,.17)
    box(plate,0,-.064,.419,.216,.19,.059)
    part(g,'disc',coal,0,-.039,.454,.073,.073,.015)
    box(coal,0,-.085,.455,.032,.081,.015)
    if(c===8){
      // Three brass-rimmed sample wells, filled as material is applied.
      for(const [i,tint] of [coal,gold,ember].entries()){
        const x=(i-1)*.27,filled=s.writing===i+1
        part(g,'ring',filled?gold:brass,x,-.249,.38,.169,.169,.14)
        part(g,'disc',iron,x,-.249,.375,.142,.142,.026)
        if(i===2){
          part(g,'gem',tint,x,-.26,.402,.079,.089,.04)
          part(g,'rock',tint,x,-.224,.402,.043,.068,.028)
        }else for(let j=-1;j<=1;j++)part(g,'rock',tint,x+j*.031,-.238-Math.abs(j)*.027,.405,.044)
        if(filled)part(g,'disc',tint,x,-.249,.399,.135,.135,.027)
      }
    }
  }
  if(c===9){
    // The underside faces -Y, with the far edge (+Z) at the top when open.
    part(lid,'box',brass,0,.12,0,.93,.02,.58)
    for(const sign of [-1,1])
      part(lid,'box',brass,0,.055,sign*.295,.92,.119,.021).rotation.x=-sign*.21
    const lining=part(lid,new T.PlaneGeometry(.88,.535),0x20162f,0,.108,0,1)
    lining.rotation.x=Math.PI/2
    lining.userData.writing={width:.862,depth:-.51,center:.31}
    for(const x of [-.445,.445])for(const z of [-.272,.272])
      part(lid,'rod',gold,x,.106,z,.022,.013,.022)
    treasure(g)
    const inserted=group(g,0,-.034,.494,.4)
    inserted.rotation.y=Math.PI/2
    key(inserted,gold,0)
  }
}
// Keep a solid contact volume through the gaps between drifting particles.
const powderHull=new T.IcosahedronGeometry(1,2).scale(.39,.35,.275)
const mote=new T.OctahedronGeometry(.5)
function powder(g,color){
  const accent=color===gold?brass:color===ember?gold:iron
  g.userData.lift=.09
  for(let i=0;i<640;i++){
    const a=i*2.4,z=2*((i*.754877666)%1)-1
    const radius=Math.sqrt((i+.5)/640),r=radius*Math.sqrt(1-z*z)
    const size=(.034+.031*Math.sin(i*13.71)**2)*(1.15-.42*radius)
    const grain=part(g,mote,i%4?color:accent,.39*r*Math.cos(a),.35*r*Math.sin(a),.275*radius*z,size,size,size,a)
    grain.userData.phase=i*1.618%6.283
  }
}
function grains(g,color,y=0){
  for(let i=1;i<=65;i++){
    const r=.048*Math.sqrt(i)
    part(g,'rock',i%3?color:color===gold?brass:color===ember?gold:iron,r*Math.cos(i*2.4),y+r*.64*Math.sin(i*2.4),.31-r*.6,.102,.084,.112,i)
  }
}
function pot(g,s){
  turned(g,clay,.3,[[0,-.4],[.17,-.4],[.3,-.29],[.38,.22],[.41,.25],[.41,.29],[.34,.29],[.28,-.19],[0,-.22]])
  for(const y of [-.37,-.31,.2,.29]){
    const d=y<0?.51:.84
    part(g,'ring',y===.29?gold:brass,0,y,.3,d,d,.46).rotation.x=-Math.PI/2
  }
  for(const sign of [-1,1]){
    part(g,'ring',brass,.39*sign,.085,.3,.29,.25,.25)
  }
  turned(g,0x331e28,.3,[[.327,.287],[.259,-.181],[0,-.19]])
  if(s.gold===2){
    const heap=group(g,0,.155,.3,.78)
    heap.rotation.x=-Math.PI/2
    grains(heap,gold)
  }else if(s.gold===3||s.water){
    const color=s.water?water:ember
    part(g,'disc',color,0,.303,.3,.72,.72,.02).rotation.x=-Math.PI/2
    flare(g,color,0,.34,.45,.97)
  }

}
function keyOutline(){
  return new T.Shape(perimeter.map(([x,y])=>new T.Vector2(x,y)))
}
function key(g,color,z){
  const shape=keyOutline()
  shape.holes.push(new T.Path().absarc(bow.x,0,bow.r,0,Math.PI*2))
  part(g,new T.ExtrudeGeometry(shape,{depth:.083,bevelEnabled:false}),color,0,0,z,1)
}
function lighter(g){
  const box=(...args)=>part(g,'box',...args)
  box(ruby,0,-.184,.16,.447,.53,.27)
  for(const y of [-.449,-.397,.046,.099])box(y<0?brass:gold,0,y,.165,.49,.042,.31)
  box(iron,0,.16,.16,.39,.14,.244)
  for(let i=-2;i<=2;i++)box(brass,i*.069,.16,.291,.032,.09,.022)
  part(g,'disc',brass,-.166,.198,.26,.146,.146,.097)
  part(g,'disc',iron,-.166,.198,.32,.086,.086,.036)
  g.userData.plume=flame(g,.046,.21,.196,.82*FLAME_SCALE/OBJECT_SCALES.lighter)
}
function fountain(g){
  turned(g,blue,0,[[0,-.437],[.235,-.437],[.235,-.397],[.14,-.363],[.09,-.29],[.15,-.25],
    [.32,-.21],[.42,-.132],[.435,-.076],[.402,-.076],[.36,-.144],[0,-.19]])
  for(const [y,r,h] of [[-.41,.242,.036],[-.35,.142,.026],[-.269,.15,.034],[-.166,.397,.021],[-.082,.445,.038]])
    part(g,'rod',gold,0,y,0,2*r,h,2*r)
  turned(g,brass,0,[[0,-.085],[.115,-.085],[.069,-.036],[.048,.032],[0,.032]])
  basin(g)
  part(g,'rod',gold,0,.019,0,.125,.032,.125)
}
function furnace(g,s){
  const trim=s.soot?coal:iron
  const brick=j=>s.soot?(j%2?0x221d1d:0x312b29):(j%2?0x934331:0xb45839)
  const box=(...args)=>part(g,'box',...args)
  // Recess the firebrick lining behind the arch.
  for(let row=0;row<5;row++)for(let col=-1;col<=1;col++)
    box((row+col)%2?0xce7049:0xe69762,col*.27,-.31+row*.13,-.25,.265,.126,.09)
  box(0xcb835d,0,-.375,.038,.81,.046,.727)
  for(const sign of [-1,1])box(0xc26a45,sign*.391,-.078,.027,.044,.605,.561)
  for(const side of [-1,1]){
    for(let j=0;j<5;j++){
      box(brick(j),side*.45,-.327+j*.133,-.02,.08,.123,.574)
    }
    for(const z of [-.271,.227])box(trim,side*.47,-.07,z,.073,.732,.062)
    box(brick(1),side*.324,.282,-.024,.336,.13,.581)
  }
  for(const y of [-.442,.282])box(trim,0,y,-.021,1.033,.07,.638)
  box(brick(0),0,.397,.024,.43,.35,.444)
  for(const y of [.37,.51,.564])box(trim,0,y,.024,.514,.044,.514)
  box(coal,0,.59,.024,.345,.017,.345)
  for(const y of [-.455,-.39,.3])box(trim,0,y,.212,1.03,.054,.426)
  for(const sign of [-1,1]){
    for(let j=0;j<5;j++)box(brick(j),.414*sign,-.294+.108*j,.35,.145,.105,.156)
    for(let j=0;j<5;j++){
      const a=(j+.5)*.314
      box(brick(j),.401*sign*Math.cos(a),.045+.31*Math.sin(a),.366,.148,.121,.174,sign*a)
    }
  }
  if(s.bay===1)chest(group(g,0,.002,.106,.59),s)
  if(s.bay===2)pot(group(g,0,.012,-.076,.617),s)
  if(s.coal===2){
    const fuel=group(g,0,-.346,.46,.68)
    fuel.rotation.x=-Math.PI/2
    grains(fuel,s.glow?ember:coal)
  }
  for(let j=-3;j<=3;j++){
    if(s.coal===2&&s.glow)flame(g,j*.077,-.334,.405,.38+.135*Math.cos(j*2))
    box(iron,j*.1,-.307,.57,.043,.15,.054)
  }
}
function pick(g){
  const extension=.12
  const head=group(g,0,extension)
  g.userData.strikeY=.31+extension
  part(g,'rod',wood,0,-.08+extension/2,.145,.105,.97+extension,.105)
  for(let j=0;j<8;j++)part(g,'rod',j%2?0x542b21:0x703925,0,-.491+j*.039,.145,.132,.04,.132,.21)
  for(const y of [-.56,-.176,.16+extension,.423+extension])part(g,'rod',iron,0,y,.145,.161,.05,.161)
  for(const sign of [-1,1]){
    const blade=group(head)
    blade.scale.x=sign
    relief(blade,silver,.107,p=>p.moveTo(.04,.36).quadraticCurveTo(.38,.34,.54,.05)
      .quadraticCurveTo(.32,.21,.04,.207).closePath(),.093)
    relief(blade,iron,.21,p=>p.moveTo(.056,.316).quadraticCurveTo(.292,.309,.415,.175)
      .quadraticCurveTo(.26,.25,.056,.244).closePath(),.011)
  }
  part(head,'box',iron,0,.282,.153,.144,.18,.151)
}
// Uneven mineral surfaces with broad cleavage planes and smaller pits.
// Deform from the original positions to keep shared edges watertight.
function stone(detail,seed){
  const geo=new T.IcosahedronGeometry(.5,detail)
  const pos=geo.attributes.position
  for(let j=0;j<pos.count;j++){
    const x=pos.getX(j),y=pos.getY(j),z=pos.getZ(j)
    const radius=1+.155*Math.sin(8*x+seed)*Math.cos(9*z+4*y)
      +.095*Math.sin(17*y-6*x)*Math.sin(15*z+seed)+.048*Math.cos(37*z+23*x-26*y)
    pos.setXYZ(j,radius*x,radius*y,Math.max(-.385,radius*z))
  }
  geo.computeVertexNormals()
  return geo
}
function mineral(g,isGold){
  if(isGold){
    const nugget=stone(9,5)
    part(g,nugget,gold,-.012,0,.3,.884,.71,.761,.28)
    for(let j=0;j<10;j++){
      const a=j*2.4,r=.34+.049*Math.sin(j*4)
      const h=.23+.169*Math.cos(j*1.85)
      part(g,nugget,j%3?gold:brass,r*Math.cos(a),.81*r*Math.sin(a),.113+h*.5,.284,.342,.253+h*.67,a)
    }
  }else{
    const chunk=stone(2,1)
    part(g,chunk,0x141623,0,0,.293,.932,.83,.736,.42)
    for(let j=0;j<27;j++){
      const a=j*2.4,r=.084*Math.sqrt(j)
      const chip=part(g,chunk,j%4?0x202337:0x414461,r*Math.sin(a),.88*r*Math.cos(a),.628-r*1.022,.372,.274,.19,a)
      chip.rotation.x=.67*Math.sin(a)
      chip.rotation.y=.52*Math.cos(j)
    }
  }
}
function dirt(g){
  // A continuous packed surface hides the whole cavity beneath the clods.
  part(g,'box',0x543322,0,0,.221,1.06,.66,.097)
  for(let j=0;j<140;j++){
    const x=.978*((j*.61803)%1-.5),y=.59*((j*.3819+j*j*.1321)%1-.5)
    const size=.06+.096*Math.sin(7*j)**2
    part(g,'clod',[0x593523,0x452819,0x75442a,0x623820][j%4],x,y,.261,size,size,.07,j)
  }
}
function mold(g,s){
  if(s.gold>=6){
    const k=group(g,0,0,0,1.112)
    k.rotation.z=.38
    key(k,s.gold>=7?gold:0x79512c,0)
    return
  }
  if(s.broken){
    for(let j=0;j<21;j++){
      const a=j*2.4,r=(s.gold===4?.51:.08)+.51*Math.sin(7.892*j)**2
      const shade=s.clean?(j%2?clay:0xffbc83):(j%2?0x543322:0x75442a)
      const shard=part(g,'rock',shade,.527*r*Math.sin(a),.366*r*Math.cos(a),.045,.14+.14*Math.cos(j)**2,.17,.094,a)
      shard.rotation.y=.42*Math.cos(a)
    }
    if(s.gold===4){
      part(g,'disc',ember,0,0,.132,.636,.35,.08)
      flare(g,ember,0,0,.204,.871)
    }
    return
  }
  part(g,'box',clay,0,0,.065,1.047,.642,.13)
  const slab=new T.Shape()
  slab.moveTo(-.515,-.312).lineTo(.515,-.312).lineTo(.515,.312).lineTo(-.515,.312).closePath()
  slab.holes.push(keyOutline())
  const core=new T.Shape().absarc(bow.x,0,bow.r,0,Math.PI*2)
  const ceramic=new T.ExtrudeGeometry([slab,core],{depth:.087,bevelThickness:.006,bevelSize:.006,bevelSegments:2})
  part(g,ceramic,0xffc588,0,0,.13,1)
  if(!s.clean)dirt(g)
  else if(s.gold===4||s.gold===5)key(g,s.gold===4?ember:brass,.133)
}
export function model(i,s){
  const g=new T.Group()
  const ghost=Forge.status(s,i).includes('ghost')
  const loosePowder=(i===5&&s.coal>0)||(i===6&&s.gold>0)
  switch(i){
    case 0:chest(g,s,ghost);break
    case 1:lighter(g);break
    case 2:fountain(g);break
    case 3:furnace(g,s);break
    case 4:pick(g);break
    case 5:case 6:
      if(loosePowder)powder(g,i===6?gold:s.glow?ember:coal)
      else mineral(g,i===6)
      break
    case 7:pot(group(g,0,0,-.3),s);break
    case 8:mold(g,s)
  }
  function rigid(assembly){
    const mesh=bake(assembly,ghost,[gold,brass,silver,iron],[water,ember,jade,0xce7049,0xe69762,0xcb835d,0xc26a45])
    // Baked parts share materials. Set the rim for each draw, including new leaves.
    mesh.onBeforeRender=()=>{
      mesh.material.uniforms.together.value=!!g.userData.together
      mesh.material.uniforms.blocked.value=!!g.userData.blocked
      mesh.material.uniformsNeedUpdate=true
    }
    return mesh
  }
  const moving=[]
  g.traverse(m=>{
    if(m.name==='lid')moving.push(m)
    if(ghost&&m.userData.flare)m.visible=false
  })
  moving.forEach(rigid)
  const body=rigid(g)
  if(loosePowder)body.userData.contactGeometry=powderHull
  // Burns and watering only change the canopy. Bake each layer once,
  // keeping the engraved lid and its GPU resources across these moves.
  let reveal
  if(i===0&&!ghost&&s.chest<=6){
    const layers=[]
    g.userData.setFoliage=count=>{
      while(layers.length<count){
        const layer=new T.Group()
        thicket(layer,layers.length)
        if(layers.length===5){
          gardenLeaf(layer)
          layer.userData.clue=4
        }
        const mesh=rigid(layer)
        g.add(mesh)
        layers.push(mesh)
      }
      layers.forEach((mesh,j)=>mesh.visible=j<count)
      reveal=layers[count-1]?.material.userData.reveal
      if(reveal)reveal.reset()
    }
    g.userData.setFoliage(s.chest)
  }else if(i===0)g.traverse(m=>{
    if(m.material?.userData.reveal&&m.material.uniforms.clue.value===Forge.chestClue(s))reveal=m.material.userData.reveal
  })
  const lid=s.chest===9&&moving.find(m=>m.name==='lid')
  let openingStart
  g.userData.animate=now=>{
    if(lid){
      // Open once. Later contacts with the chest must not restart the hinge.
      openingStart??=now
      lid.rotation.x=-1.91*T.MathUtils.smoothstep(now-openingStart,0,INTERACTION_MS)
    }
    if(reveal)reveal(now)
  }
  return g
}
export function dispose(g){
  g.traverse(m=>{
    if(m.material?.uniforms?.letters)m.material.dispose()
    if(m.isInstancedMesh)m.dispose()
    if(m.userData.baked)m.geometry.dispose()
    else if(m.userData.flare)m.material.dispose()
    else if(m.material?.map){m.material.map.dispose();m.material.dispose();m.geometry.dispose()}
  })
}
