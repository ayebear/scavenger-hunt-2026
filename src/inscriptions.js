import * as T from 'three'
import {CLUE_REVEAL_MS} from './consts.js'

const regular='bold 146px Almendra'
const italic='italic bold 146px Almendra'
// Canvas textures capture the font at draw time.
export function loadClueFonts(){
  return Promise.allSettled([regular,italic].map(font=>document.fonts.load(font)))
}

// Only the letter shapes are stored in this texture. The chest's own
// vertices carry the coordinates, including across the curved lid slats.
function lettering(id){
  const canvas=document.createElement('canvas')
  canvas.width=768;canvas.height=384
  const ctx=canvas.getContext('2d')
  const lines=['','','Middle floor|bathroom','Wood stove','Garage|tool bench',
    'Mark’s room|closet','Eric’s room|closet','Kitchen bowls|cabinet',
    'Under the first|QR code','The presents are|upstairs in the|present room!'][id].split('|')
  ctx.fillStyle='black'
  ctx.fillRect(0,0,768,384)
  ctx.textAlign='center'
  ctx.textBaseline='middle'
  ctx.lineJoin='round'
  ctx.font=(id===8?italic:regular)+', serif'
  ctx.lineWidth=id===5?12:7
  for(const [i,line] of lines.entries()){
    const y=202+(i-(lines.length-1)/2)*(id===9?118:162)
    ctx.save()
    ctx.translate(384,y)
    ctx.scale(Math.min(1,718/ctx.measureText(line).width),id===9?.81:1)
    if(id===6||id===7){
      ctx.save()
      ctx.lineWidth=32
      ctx.strokeStyle='blue';ctx.strokeText(line,0,0)
      ctx.restore()
    }
    ctx.strokeStyle='red';ctx.strokeText(line,0,0)
    ctx.fillStyle='white';ctx.fillText(line,0,0)
    ctx.restore()
  }
  return new T.CanvasTexture(canvas)
}

export function writingMaterial(base,id){
  const material=new T.ShaderMaterial({
    vertexColors:true,defines:{WRITING:1},
    vertexShader:base.vertexShader,fragmentShader:base.fragmentShader,
    uniforms:{...base.uniforms,letters:{value:lettering(id)},clue:{value:id},progress:{value:id===9?1:0}}
  })
  material.addEventListener('dispose',()=>material.uniforms.letters.value.dispose())
  // The final engraving is already inside the lid when it opens.
  if(id===9)return material
  let start
  material.userData.reveal=now=>{
    start??=now
    material.uniforms.progress.value=Math.min(1,(now-start)/CLUE_REVEAL_MS)
  }
  material.userData.reveal.reset=()=>{start=undefined}
  return material
}

// The texture's red channel includes a lip around the strokes, while
// green contains the cut itself. Advance the reveal in material space.
export const inscriptionShader=`
  varying vec2 scriptUV;
  uniform sampler2D letters;
  uniform int clue;
  uniform float progress;
  vec3 coat(vec3 base,vec3 pos){
    vec3 q=vec3(abs(pos.x),pos.y,pos.z-.04);
    bool side=q.x>.48&&abs(q.z)<.31;
    // Unroll the curved roof so flecks and trim follow the arch.
    float arc=.32*atan(q.z,max(.0001,q.y-.066));
    vec2 st=q.y<-.375?vec2(pos.x,q.z):side?q.zy:q.y>.066?vec2(pos.x,arc):pos.xy;
    vec2 noise=texture2D(grain,st*.165).gb;
    float shine=pow(max(0.,cos(13.*st.x+6.*st.y-clock*2.)),12.);
    vec3 gilding=vec3(1.,.48,.035)*(.83+.42*noise.y)+shine*vec3(.65,.58,.29);
    float amount;
    if(clue==8){
      float edge=side?.32-length(vec2(q.z,max(0.,q.y-.066))):.5-q.x;
      float seam=min(abs(q.y-.066),abs(q.y+.35));
      float border=min(edge,seam);
      // Double rails with a chain of diamonds inlaid between them.
      float along=st.y;
      float diamond=abs(fract(along*9.+.5)-.5)*.09+abs(edge-.062);
      float line=min(min(border-.024,abs(border-.101)-.006),abs(diamond-.028)-.007);
      if(q.y<.066){
        float across=side?q.z:pos.x;
        float braid=abs(q.y+.045+.032*cos(across*38.));
        line=min(line,braid-.009);
      }
      amount=1.-smoothstep(-.003,.003,line);
    }else{
      float fine=texture2D(grain,st*.36).g;
      amount=smoothstep(.65,.83,noise.x)+.75*smoothstep(.65,.85,fine);
      if(clue==6)gilding=vec3(.004,.005,.009)*(1.+noise.y);
    }
    float spread=smoothstep(.0,.22,progress-.48*(.39-q.y)-.17*noise.y);
    return mix(base,gilding,min(1.,amount)*spread);
  }
  vec3 inscribe(vec3 base,vec3 pos){
    vec2 p=scriptUV;
    vec3 finish=base;
    if(clue>=6&&clue<=8)finish=coat(base,pos);
    if(p.x<-.95)return finish;
    float x=p.x,y=1.-p.y;
    vec2 grit=texture2D(grain,p*vec2(.45,.23)).gb;
    float speck=grit.x;
    float delay=x;
    vec3 ink=base*.24,spark=vec3(.62,.68,.74);
    float gleam=pow(max(0.,cos(9.*x-3.*y-clock*2.2)),18.);
    if(clue==2){
      vec2 mask=texture2D(letters,p,-.45).rg;
      float edge=texture2D(letters,p+vec2(0.,.009)).g;
      vec3 wood=base*(1.-.25*mask.r+.42*max(0.,edge-mask.g));
      return mix(wood,base*.19,mask.g);
    }else if(clue==4){
      // New growth follows the midrib, then the branching veins.
      float vein=abs(y-.5);
      float ribs=abs(fract(x*6.-vein*1.7)-.5);
      base+=vec3(.025,.075,.012)*(1.-smoothstep(.0,.04,min(vein,ribs)));
      delay=.68*x+.68*vein+.16*ribs;
      ink=base*1.45+vec3(.026,.19,.038);spark=vec3(.14,.58,.12);
    }else if(clue==5){
      // A wave washes across the silver.
      delay=y+.075*sin(19.*x+progress*8.);
      ink=base*.53+vec3(.38,.51,.64)+gleam*vec3(.88,.93,1.);
      spark=vec3(.18,.65,.8);
    }else if(clue==3){
      // Chisel strikes arrive in a staggered series of slashes.
      delay=floor(x*6.+y*1.4)*.13+.10*y+.046*speck;
      p.x+=.004*sin(floor(y*45.)*7.);
      ink=base*.32;
    }else if(clue==6||clue==7){
      // Grains settle unevenly, with individual facets catching light.
      delay=.48*y+.58*speck+.12*(clue==6?x:1.-x);
      if(clue==6){
        ink=base*(.09+.14*speck);
      }else{
        ink=base*.1+vec3(.32,.15,.018)*(.72+.56*speck+gleam*.4);
        spark=vec3(1.,.83,.27);
      }
    }else if(clue==8){
      // Molten lettering flows one line at a time and cools to gold.
      delay=.48*x+.52*step(.5,y)+.07*sin(y*15.);
      ink=base*.08+vec3(.39,.19,.018)*(1.+gleam*.6);
      spark=vec3(1.,.24,.012);
    }else{
      // Iridescent highlights in the gold.
      vec3 rainbow=.5+.5*cos(6.283*(x+.24*y)+vec3(0.,4.19,2.09));
      ink=mix(vec3(1.,.56,.045),rainbow,.46)+gleam*vec3(.48,.41,.24);
      spark=vec3(1.,.78,.28);
    }
    float front=progress*1.64-.21-delay;
    float visible=smoothstep(-.045,.055,front);
    float flash=1.-smoothstep(.0,.18,abs(front));
    vec2 mask=smoothstep(vec2(.13),vec2(.86),texture2D(letters,p,-.45).rg);
    float bevel=texture2D(letters,p+vec2(.003,-.012)).g-mask.g;
    if(clue==6||clue==7){
      float halo=texture2D(letters,p).b;
      vec3 backing=clue==6?max(base,vec3(.19,.23,.28)):base;
      finish=mix(finish,backing,.94*halo);
    }
    vec3 letter=mix(finish,clue==5?vec3(.025,.05,.085):base*.68,mask.r);
    float cut=(clue==3||clue==9)?1.:-1.;
    letter=mix(letter,ink,mask.g);
    letter*=1.-.55*max(0.,-bevel*cut);
    letter+=base*max(0.,bevel*cut)*.35;
    if(clue==3||clue==5)letter*=1.-mask.r+mask.r*(.86+.14*min(1.,length(base)*2.));
    // Preserve the original lettering and its bevel over the decorated shell.
    return mix(finish,letter,visible)+spark*flash*.42*(.09+mask.r+step(.94,speck)*.56);
  }`
