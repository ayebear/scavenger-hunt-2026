import * as T from 'three'

// Discovery affects the invitation on the front, never which moves are legal.
export function invitation(s,seen){
  if(s.bay===1)return s.chest===10?'Light the furnace':'Retrieve from furnace'
  if(s.chest===9)return ''
  if(s.chest===10)return 'Burn wood in furnace'
  if(s.chest===7)return 'Wash away soot'
  if(s.chest<=6){
    if(!s.chest)return seen.includes(4)?'Strike stone with pickaxe':'Water to grow a garden'
    if(s.chest===6||seen.includes(4))return 'Burn down to stone'
    return seen.includes(2)?'Grow garden · '+s.chest+'/6':'Burn the leaves'
  }
  if(s.writing)return ['','Reclaim with coal ghost','Reclaim with gold ghost','Use crucible ghost'][s.writing]
  if(s.gold>=4||seen.includes(8))return 'Fit the polished key'
  if(!seen.includes(6))return 'Rub coal dust into lid'
  if(!seen.includes(7))return 'Rub gold dust into lid'
  return 'Pour molten gold on lid'
}

export function plaque(parent){
  const canvas=document.createElement('canvas')
  canvas.width=768;canvas.height=240
  const ctx=canvas.getContext('2d'),map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  const sign=new T.Mesh(new T.PlaneGeometry(1.68,.525),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}))
  sign.position.set(0,-.83,.18)
  sign.renderOrder=4
  parent.add(sign)
  let previous
  return (s,seen,showHints)=>{
    const cue=showHints?invitation(s,seen):''
    sign.visible=!!cue
    if(!cue||cue===previous)return
    previous=cue
    ctx.clearRect(0,0,768,240)
    ctx.beginPath()
    ctx.roundRect(8,62,752,116,28)
    ctx.fillStyle='#09191ff5';ctx.fill()
    ctx.lineWidth=6;ctx.strokeStyle='#d79c51';ctx.stroke()
    ctx.textAlign='center';ctx.textBaseline='middle'
    ctx.fillStyle='#8dffec'
    ctx.font='bold 55px sans-serif'
    ctx.fillText(cue,384,120,704)
    map.needsUpdate=true
  }
}
