import {TRACKER_INCHES} from './consts.js'
import './rules.js'
import PDF from 'pdfkit'
import QR from 'qrcode'
import {target} from './targets.mjs'
import {createWriteStream,mkdirSync,writeFileSync} from 'node:fs'

mkdirSync('public/targets',{recursive:true})
const doc=new PDF({pdfVersion:'1.6',size:'LETTER',margin:0,autoFirstPage:false,info:{Title:'Winter Forge • Hunt cards'}})
doc._root.data.ViewerPreferences=doc.ref({PrintScaling:'None'})
doc.pipe(createWriteStream('public/cards.pdf'))

// Adjacent frames meet at the center cuts. Only the QR needs a white margin.
const width=TRACKER_INCHES*72
const qr=await QR.toBuffer('https://ayebear.com/scavenger-hunt-2026',{errorCorrectionLevel:'Q',scale:12,margin:4})
const images=Forge.targets.map(id=>{
  const png=target(id)
  writeFileSync('public/targets/'+id+'.png',png)
  return png
})
for(const [index,image] of images.entries()){
  if(index%4===0)doc.addPage()
  const x=doc.page.width/2+(index%2-1)*width
  const y=doc.page.height/2+(Math.floor(index%4/2)-1)*width
  doc.image(image,x,y,{width})
}
// Use the bottom and right paper edges as two sides of the 5½-inch cover.
const cover=doc.page.height/2
const inset=(cover-width)/2
doc.image(qr,doc.page.width-cover+inset,doc.page.height-cover+inset,{width})
doc.end()
