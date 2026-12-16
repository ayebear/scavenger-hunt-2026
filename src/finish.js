import * as T from 'three'
import {OBJECT_OPACITY,GHOST_ALPHA} from './consts.js'
import {inscriptionShader,writingMaterial} from './inscriptions.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// A small seamless noise texture supplies material detail without sampling
// the camera or requiring an environment-map download.
function patina(){
  const size=256,pixels=new Uint8Array(size*size*4)
  let seed=8751
  const noise=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const maps=[8,16,32,64,128,256].map(n=>{
    const field=Float32Array.from({length:n*n},noise)
    return (x,y)=>{
      x*=n/size;y*=n/size
      const i=Math.floor(x),j=Math.floor(y),u=x-i,w=y-j
      const a=j*n,b=(j+1)%n*n,k=(i+1)%n
      return (1-w)*((1-u)*field[a+i]+u*field[a+k])+w*((1-u)*field[b+i]+u*field[b+k])
    }
  })
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const i=(y*size+x)*4
    pixels[i]=maps.reduce((a,f)=>a+42*f(x,y),0)
    pixels[i+1]=noise()*255
    pixels[i+2]=noise()*255
    pixels[i+3]=255
  }
  const map=new T.DataTexture(pixels,size,size)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.minFilter=T.LinearMipmapLinearFilter
  map.magFilter=T.LinearFilter
  map.generateMipmaps=map.needsUpdate=true
  return map
}

const enamel=new T.ShaderMaterial({
  vertexColors:true,
  uniforms:{together:{value:false},blocked:{value:false},clock:{value:0},grain:{value:patina()}},
  vertexShader:`
    attribute vec3 finish;
    uniform float clock;
    #ifdef WRITING
      varying vec2 scriptUV;
    #endif
    varying vec3 n,v,tint,local,surface;
    void main(){
      vec3 pos=position;
      // All vertices of a powder grain share a phase, keeping its facets rigid.
      if(finish.z>1.){
        float a=finish.z+clock*1.35;
        pos+=vec3(.026*cos(a),.026*sin(a),.035*sin(2.*finish.z+clock*1.8));
      }
      vec4 p=modelViewMatrix*vec4(pos,1.);
      v=-p.xyz;
      n=normalMatrix*normal;
      tint=color;
      local=position;
      #ifdef WRITING
        scriptUV=uv;
      #endif
      surface=finish;
      gl_Position=projectionMatrix*p;
    }`,
  fragmentShader:`
    uniform bool together,blocked;
    uniform float clock;
    #ifdef GHOST
      uniform float ghostAlpha;
    #endif
    uniform sampler2D grain;
    #ifdef WRITING
      ${inscriptionShader}
    #endif
    varying vec3 n,v,tint,local,surface;
    void main(){
      vec2 uv=local.xy+local.z*vec2(.57,.68);
      vec3 wear=texture2D(grain,uv*1.83).rgb-.5;
      // Leaves use the two finish channels for coordinates along the blade.
      bool leaf=surface.z<-.5;
      float metal=leaf?0.:surface.x;
      vec3 N=normalize(normalize(n)+wear.yzx*.075),V=normalize(v);
      vec3 R=reflect(-V,N);
      vec3 L=normalize(vec3(-.55,.79,.34));
      float light=max(0.,dot(N,L));
      float rim=pow(1.-clamp(dot(N,V),0.,1.),3.);
      vec3 pigment=tint*(1.+wear.x*.68+wear.y*.13);
      if(leaf){
        float x=abs(surface.x),y=surface.y;
        float branch=abs(fract((y-x*.59)*5.+.5)-.5);
        float vein=1.-smoothstep(.006,.023,min(x,branch*.32+.01));
        pigment*=.9+.43*y+.12*sin(x*6.);
        pigment+=vec3(.22,.21,.04)*vein;
      }
      if(surface.z>.5&&surface.z<1.5){
        float line=local.y+sin(local.x*14.+local.z*16.)*.003;
        float fibre=texture2D(grain,vec2(local.x*.78+local.z*.4,line*12.)).x;
        pigment*=.47+fibre*fibre*2.22;
      }
      // Warm key, cool skylight and a narrow reflected softbox on polished edges.
      vec3 sky=mix(vec3(.072,.041,.028),vec3(.63,.77,1.),smoothstep(-.3,.6,R.y));
      float panel=smoothstep(.96,1.,dot(R,normalize(vec3(-.77,.36,.51))));
      float edge=smoothstep(.84,.99,dot(R,normalize(vec3(.81,.38,-.48))));
      float strip=1.-smoothstep(.0,.07,abs(R.y-.32*R.x-.20+.06*sin(clock)));
      vec3 env=sky+vec3(3.8*panel+1.68*strip+2.75*edge);
      vec3 fill=vec3(.095,.107,.16)+vec3(.34,.41,.51)*max(N.y,0.);
      vec3 c=pigment*(fill+vec3(1.25,1.07,.82)*light)*(1.-.78*metal);
      c+=env*mix(vec3(.037),pigment*1.52,metal)*(.55+.45*rim);
      if(!leaf)c+=vec3(.48,.62,.89)*(rim*.39+max(0.,N.x-.81)*.61);
      if(!leaf)c+=pigment*surface.y*(1.08+.24*sin(clock*5.));
      c=c*(1.+c*.13)/(1.+c*.64);
      #ifdef WRITING
        c=inscribe(c,local);
      #endif
      if(together){
        float edgeLight=smoothstep(.08,.67,rim)*(.86+.14*sin(clock*6.));
        c=mix(c,blocked?vec3(1.,.048,.046):vec3(.08,1.,.82),edgeLight);
      }
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
      #ifdef GHOST
        gl_FragColor *= ghostAlpha;
      #endif
    }`
})
// Write depth and premultiplied colour once, even where ghost parts overlap.
const recall=new T.ShaderMaterial({
  vertexColors:true,defines:{GHOST:1},
  vertexShader:enamel.vertexShader,fragmentShader:enamel.fragmentShader,
  uniforms:{...enamel.uniforms,ghostAlpha:{value:GHOST_ALPHA}}
})
export const atmosphere=enamel.uniforms
export function bake(root,ghost,metals,hot){
  root.updateWorldMatrix(true,true)
  const inverse=root.matrixWorld.clone().invert()
  const pieces=[],remove=[]
  root.traverse(m=>{
    if(m.userData.tint==null)return
    const color=m.userData.tint
    const geo=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone()
    const transform=new T.Matrix4().multiplyMatrices(inverse,m.matrixWorld)
    const blade=m.userData.leaf?geo.attributes.position.clone():null
    geo.applyMatrix4(transform)
    // Mirrored blade halves need their front faces restored after merging.
    if(transform.determinant()<0){
      for(const attr of [geo.attributes.position,geo.attributes.normal]){
        const v=new T.Vector3()
        for(let j=0;j<attr.count;j+=3){
          v.fromBufferAttribute(attr,j)
          attr.copyAt(j,attr,j+1)
          attr.setXYZ(j+1,v.x,v.y,v.z)
        }
      }
    }
    if(root.userData.clue){
      const p=geo.attributes.position,uv=new T.BufferAttribute(new Float32Array(p.count*2),2)
      geo.setAttribute('uv',uv)
      const region=m.userData.writing
      for(let j=0;j<p.count;j++){
        if(region)uv.setXY(j,.5+p.getX(j)/region.width,.5-(p.getZ(j)-region.center)/region.depth)
        else uv.setXY(j,-1,-1)
      }
    }else geo.deleteAttribute('uv')
    const count=geo.attributes.position.count
    const rgb=new Float32Array(count*3),finish=new Float32Array(count*3)
    const shade=new T.Color(color),metal=metals.includes(color)?1:0,glow=hot.includes(color)?1:0
    // Transferred items retain their blue recall cue at low opacity.
    if(ghost)shade.multiplyScalar(.16).add(new T.Color(0x329dad))
    for(let j=0;j<count;j++){
      shade.toArray(rgb,j*3)
      if(blade){
        finish[j*3]=blade.getX(j)
        finish[j*3+1]=blade.getY(j)
        finish[j*3+2]=-1
        continue
      }
      finish[j*3]=metal
      finish[j*3+1]=glow
      finish[j*3+2]=m.userData.phase!=null?2+m.userData.phase:
        color===0x8e3821||color===0xa94824||color===0xcf8649||color===0xc17a41?1:0
    }
    geo.setAttribute('color',new T.BufferAttribute(rgb,3))
    geo.setAttribute('finish',new T.BufferAttribute(finish,3))
    pieces.push(geo);remove.push(m)
  })
  if(!pieces.length)return
  for(const m of remove)m.removeFromParent()
  const material=ghost?recall:root.userData.clue?writingMaterial(enamel,root.userData.clue):enamel
  const combined=new T.Mesh(mergeGeometries(pieces),material)
  combined.userData.baked=true
  root.add(combined)
  return combined
}

// Apply the lens response only to virtual pixels. Keep the native video on
// its compositor layer. Transparent edges are filtered in premultiplied RGBA.
export function lens(renderer){
  const target=new T.WebGLRenderTarget(1,1)
  const tint=new T.Vector3(1,1,1),balance=tint.clone()
  const uniforms={layer:{value:target.texture},pixel:{value:new T.Vector2()},tint:{value:tint},clock:enamel.uniforms.clock}
  uniforms.objectOpacity={value:OBJECT_OPACITY}
  const pass=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms,depthTest:false,depthWrite:false,
    vertexShader:`varying vec2 coord;
      void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`
      varying vec2 coord;
      uniform sampler2D layer;
      uniform float objectOpacity;
      uniform vec2 pixel;
      uniform vec3 tint;
      uniform float clock;
      void main(){
        vec2 d=pixel*.76;
        vec4 c=texture2D(layer,coord)*.6;
        c+=.1*(texture2D(layer,coord+d)+texture2D(layer,coord-d)
          +texture2D(layer,coord+vec2(d.x,-d.y))+texture2D(layer,coord+vec2(-d.x,d.y)));
        if(c.a<.002){gl_FragColor=vec4(0.);return;}
        vec3 rgb=c.rgb/c.a;
        rgb=mix(rgb,vec3(dot(rgb,vec3(.2126,.7152,.0722))),.065);
        float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))+clock))-.5;
        gl_FragColor=vec4(rgb*tint+.006, c.a);
        #include <colorspace_fragment>
        gl_FragColor.rgb=(gl_FragColor.rgb+noise*.028)*c.a;
        gl_FragColor*=objectOpacity;
      }`
  }))
  pass.frustumCulled=false
  return {
    light(rgb){
      if(!rgb)return balance.setScalar(1)
      const avg=(rgb[0]+rgb[1]+rgb[2])/3
      balance.fromArray(rgb).addScalar(2*avg).multiplyScalar(.00105).addScalar(.52)
    },
    render(scene,camera,now){
      // Three binds the native XR layer before each immersive animation tick.
      // Composite back into that same layer, with no second XR projection.
      const output=renderer.getRenderTarget()
      const {width,height}=output||renderer.domElement
      target.setSize(width,height)
      uniforms.pixel.value.set(1/width,1/height)
      uniforms.clock.value=now*.001
      tint.lerp(balance,.08)
      renderer.setRenderTarget(target)
      renderer.render(scene,camera)
      renderer.setRenderTarget(output)
      const enabled=renderer.xr.enabled
      renderer.xr.enabled=false
      try{renderer.render(pass,camera)}
      finally{renderer.xr.enabled=enabled}
    }
  }
}
