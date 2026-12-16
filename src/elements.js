import * as T from 'three'
import {imageWidth} from './tracking.js'
import {firstImpact} from './collision.js'
import {atmosphere} from './finish.js'

// March through a small 3D volume so the flame still has depth when viewed
// down the wick. The green channel contains independent random samples.
const fire=new T.ShaderMaterial({
  uniforms:atmosphere,transparent:true,depthWrite:false,
  vertexShader:`
    varying vec3 entry,ray;
    varying float phase;
    void main(){
      entry=position;
      ray=position-inverse(modelViewMatrix)[3].xyz;
      phase=19.*modelMatrix[3].x+13.*modelMatrix[3].z;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
  fragmentShader:`
    uniform sampler2D grain;
    uniform float clock;
    varying float phase;
    varying vec3 entry,ray;
    float noise(vec3 p){
      vec3 i=floor(p),f=fract(p);
      f=f*f*(3.-2.*f);
      vec2 uv=i.xy+vec2(37.,17.)*i.z+f.xy+.5;
      return mix(textureLod(grain,uv/256.,0.).g,
                 textureLod(grain,(uv+vec2(37.,17.))/256.,0.).g,f.z)-.5;
    }
    void main(){
      vec3 d=normalize(ray);
      vec3 edge=(sign(d)*.5-entry)/(d+vec3(.000001));
      float stepSize=min(edge.x,min(edge.y,edge.z))/16.;
      float t=clock*2.7+phase;
      vec3 rgb=vec3(0.);
      float alpha=0.;
      for(int i=0;i<16;i++){
        vec3 p=entry+d*((float(i)+.5)*stepSize);
        float h=p.y+.5;
        vec3 q=p*vec3(4.,3.,4.)-vec3(0.,t,0.);
        p.xz+=h*vec2(noise(q*.65),noise(q*.65+6.))*.47;
        float curl=noise(q)*.205+noise(q*2.7)*.085;
        float width=.32*pow(max(0.,1.-h),.86)*smoothstep(0.,.14,h);
        float heat=width-length(p.xz)+curl*smoothstep(0.,.28,h);
        float density=smoothstep(-.065,.09,heat)*smoothstep(0.,.055,h)*(1.-smoothstep(.78,1.,h));
        vec3 color=mix(vec3(1.,.053,.003),vec3(1.,.54,.038),smoothstep(-.02,.13,heat));
        color=mix(color,vec3(1.,.98,.68),smoothstep(.072,.18,heat));
        color=mix(vec3(.08,.29,1.),color,smoothstep(.035,.16,h));
        float a=(1.-alpha)*(1.-exp(-density*stepSize*9.));
        rgb+=color*a;
        alpha+=a;
      }
      gl_FragColor=vec4(rgb/max(alpha,.001),alpha);
    }`
})
const volume=new T.BoxGeometry()
export function flame(parent,x,y,z,size){
  const plume=new T.Mesh(volume,fire)
  plume.scale.set(.43*size,.71*size,.43*size)
  plume.position.set(x,y+.34*size,z)
  plume.userData.wick=new T.Vector3(x,y,z)
  parent.add(plume)
  return plume
}

// Drops leave the moving nozzle in XR local space and retain their momentum.
const spray=new T.ShaderMaterial({
  vertexShader:`
    varying vec3 N,V;
    varying float highlight;
    void main(){
      vec4 eye=modelViewMatrix*instanceMatrix*vec4(position,1.);
      N=normalMatrix*mat3(instanceMatrix)*normal;
      V=-eye.xyz;
      highlight=.12;
      gl_Position=projectionMatrix*eye;
    }`,
  fragmentShader:`
    varying vec3 N,V;
    varying float highlight;
    void main(){
      vec3 n=normalize(N),v=normalize(V);
      float rim=1.-max(0.,dot(n,v));
      float glint=pow(max(0.,dot(reflect(-v,n),normalize(vec3(-.4,.7,.6)))),9.);
      vec3 c=mix(vec3(.012,.29,.74),vec3(.54,.98,1.),clamp(rim+highlight+.22*n.y,0.,1.));
      gl_FragColor=vec4(c+glint,1.);
    }`
})
const drop=new T.SphereGeometry(1,6,4)
const gravity=9.81/imageWidth
const up=new T.Vector3(0,1,0)
export function fountainFlow(scene){
  const streams=new T.InstancedMesh(drop,spray,1320)
  streams.frustumCulled=false
  scene.add(streams)
  const particle=new T.Object3D(),next=new T.Vector3(),local=new T.Vector3()
  const before=new T.Vector3()
  const drops=[]
  let elapsed=0
  function clear(){drops.length=streams.count=elapsed=0}
  clear()
  function tick(matrix,dt,targets){
    const wet=new Set()
    const inverse=matrix.clone().invert()
    const scale=new T.Vector3().setFromMatrixScale(matrix).y
    const down=new T.Vector3(0,-1,0).transformDirection(inverse)
    const slope=Math.hypot(down.x,down.z)
    const rim=new T.Vector3(down.x,0,down.z).normalize()
    elapsed+=dt
    const interval=1/180
    function emit(pos,v){
      if(drops.length>=streams.instanceMatrix.count)return
      const speed=v.length()*Math.sqrt(scale)
      const velocity=v.transformDirection(matrix).multiplyScalar(speed)
      drops.push({pos:pos.applyMatrix4(matrix),velocity,age:0,step:elapsed,radius:.019*scale})
    }
    while(elapsed>=interval){
      elapsed-=interval
      for(let j=0;j<8;j++){
        const angle=j*Math.PI/4,radial=new T.Vector3(Math.cos(angle),0,Math.sin(angle))
        const v=radial.clone().multiplyScalar(1.68).addScaledVector(up,j%2?8.1:9.55)
        emit(radial.multiplyScalar(.022).addScaledVector(up,.035),v)
      }
      if(slope>.16||down.y>0){
        if(!slope)rim.set(1,0,0)
        for(let j=-1;j<=1;j++){
          const edge=rim.clone().applyAxisAngle(up,j*.09)
          const v=edge.clone().multiplyScalar(1.2).addScaledVector(up,.42)
          emit(edge.multiplyScalar(.445).addScaledVector(up,-.044),v)
        }
      }
    }
    streams.count=0
    for(let i=drops.length-1;i>=0;i--){
      const d=drops[i],step=d.step??dt
      d.step=null
      d.age+=step
      next.copy(d.pos).addScaledVector(d.velocity,step)
      next.y-=gravity*step*step/2
      d.velocity.y-=gravity*step
      local.copy(next).applyMatrix4(inverse)
      // Test the crossing at the waterline, even on slow frames.
      let caught=false
      if(local.y<-.052){
        before.copy(d.pos).applyMatrix4(inverse)
        if(before.y>=-.052){
          before.lerp(local,(before.y+.052)/(before.y-local.y))
          caught=Math.hypot(before.x,before.z)<.435
          if(caught)next.copy(before).applyMatrix4(matrix)
        }
      }
      const hit=firstImpact(targets,d.pos,next)
      if(hit!==undefined)wet.add(hit)
      if(hit!==undefined||caught||d.age>.6){
        drops[i]=drops[drops.length-1]
        drops.pop()
        continue
      }
      d.pos.copy(next)
      particle.position.copy(next)
      particle.quaternion.setFromUnitVectors(up,local.copy(d.velocity).normalize())
      particle.scale.set(d.radius,Math.max(d.radius,d.velocity.length()*interval*.68),d.radius)
      particle.updateMatrix()
      streams.setMatrixAt(streams.count++,particle.matrix)
    }
    streams.instanceMatrix.needsUpdate=true
    return wet
  }
  return {tick,clear}
}

// Eight impact rings meet in the basin. Distort the reflections with
// moving capillary waves and brighten the foam at each landing point.
const pool=new T.ShaderMaterial({
  uniforms:atmosphere,
  vertexShader:`
    varying vec2 p;
    void main(){
      p=position.xy;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
  fragmentShader:`
    uniform float clock;
    varying vec2 p;
    void main(){
      float radius=length(p);
      float sector=.785398;
      float angle=mod(atan(p.y,p.x)+sector*.5,sector)-sector*.5;
      float d=length(radius*vec2(cos(angle),sin(angle))-vec2(.337,0.));
      float ripple=sin(d*132.-clock*13.+sin(p.x*49.+clock)*.7);
      float wave=sin(radius*74.+clock*5.+ripple)*.5+.5;
      vec3 c=mix(vec3(.005,.085,.26),vec3(.012,.54,.69),.25+wave*.36+radius);
      c+=vec3(.16,.45,.53)*smoothstep(.73,1.,ripple)*exp(-d*12.);
      c+=vec3(.55,.86,.99)*(1.-smoothstep(.008,.042,d))*(.4+.6*wave);
      gl_FragColor=vec4(c,1.);
    }`
})
const surface=new T.CircleGeometry(.407,48)
export function basin(parent){
  const mesh=new T.Mesh(surface,pool)
  mesh.rotation.x=-Math.PI/2
  mesh.position.y=-.052
  parent.add(mesh)
}
