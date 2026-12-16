import {Resvg} from '@resvg/resvg-js'
import {PNG} from 'pngjs'
import {printIcon} from './print-icons.mjs'

// Reproducible frost patterns give ARCore distinctive features at several
// scales. The PDF and the session use the exact same lossless reference.
export function target(id){
  let seed=1325873+id*74891
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const size=576
  const image=new PNG({width:size,height:size,colorType:0})
  const layers=[10,19,28,37,49,67].map(n=>{
    const grid=Float32Array.from({length:(n+1)**2},()=>random()-.5)
    return (x,y)=>{
      x*=n/size;y*=n/size
      const i=Math.floor(x)+(n+1)*Math.floor(y)
      x%=1;y%=1
      return (1-y)*((1-x)*grid[i]+x*grid[i+1])+y*((1-x)*grid[i+n+1]+x*grid[i+n+2])
    }
  })
  // Render the icon separately so even a new SVG with overflowing paths
  // cannot add features to the tracking field or touch the frame.
  const icon=printIcon(id).replace('<svg ','<svg x="172" y="172" width="232" height="232" ')
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="576" height="576">`
  const art=new Resvg(svg+icon+'</svg>').render().pixels
  const frame=svg+`
    <rect x="4" y="4" width="568" height="568" fill="none" stroke="black" stroke-width="8"/>
  </svg>`
  const border=new Resvg(frame).render().pixels
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const i=(y*size+x)*4
    let v=0
    for(let k=0;k<layers.length;k++)v+=layers[k](x,y)*(.94**k)
    const frost=Math.min(255,Math.max(0,128+v*1100))
    // Resvg returns premultiplied RGBA, so only the frost needs alpha weighting.
    const inside=(x+.5-size/2)**2+(y+.5-size/2)**2<=132**2
    if(!inside&&art[i+3])throw Error('Artwork exceeds clear zone on AR '+id)
    const overlay=inside?art:border
    const luminance=.2126*overlay[i]+.7152*overlay[i+1]+.0722*overlay[i+2]
    const value=luminance+(1-overlay[i+3]/255)*(inside?255:frost)
    image.data[i]=image.data[i+1]=image.data[i+2]=Math.round(value)
    image.data[i+3]=255
  }
  return PNG.sync.write(image,{colorType:0})
}
