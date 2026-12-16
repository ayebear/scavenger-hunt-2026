// Small enamel-style illustrations, shared by cards, diagrams and the matrix.
function icon(i){
 const drawings=[
 '<path fill="#b56438" d="M13 44V34Q13 19 30 19H69Q86 19 86 35V44Z"/><path fill="#934425" d="M13 46H86V76H13Z"/><path d="M15 34H85M16 57H84M16 66H84" stroke="#63371e"/><path stroke="#322724" stroke-width="4" stroke-linecap="round" d="M21 29h.1M78 29h.1M21 40h.1M78 40h.1M21 51h.1M78 51h.1M21 61h.1M78 61h.1M21 71h.1M78 71h.1"/>',
 '<path fill="#ed703f" d="M50 40Q31 33 45 19L48 25Q56 15 52 7Q74 33 50 40Z"/><path fill="#ffe188" d="M50 37L53 25L57 35Z"/><path fill="#88989a" d="M32 52V40H66V52Z"/><rect x="30" y="50" width="38" height="34" rx="5" fill="#bc4934"/><path d="M36 55V77M42 44H52M59 44H61"/>',
 '<path fill="#95c0c9" d="M42 68H58L62 81L72 85V90H28V85L38 81Z"/><ellipse fill="#43dfdc" cx="50" cy="52" rx="41" ry="9"/><path fill="#098cae" d="M9 52Q50 67 91 52Q85 75 50 76Q15 75 9 52Z"/><path fill="#ffbf24" d="M9 50Q50 63 91 50L90 57Q50 70 10 57Z"/><path fill="#43dfdc" stroke="#b8faf3" d="M46 49C44 23 29 15 20 39C17 15 37 11 46 27L44 14Q50 2 56 14L54 27C63 11 83 15 80 39C71 15 56 23 54 49Q50 53 46 49ZM21 42Q13 51 21 51Q29 51 21 42ZM79 42Q71 51 79 51Q87 51 79 42Z"/>',
 '<path fill="#716459" d="M34 32V12H66V32L82 49V83H18V49Z"/><path d="M30 12H70M34 23H66M15 83H85M20 49H80M32 36H68M20 63H80"/><path fill="#1d2627" d="M30 81V63A20 20 0 0 1 70 63V81Z"/><path fill="#ee6941" d="M49 78Q34 76 40 60L46 66L52 48Q72 78 49 78Z"/><path fill="#ffc64d" d="M44 77L52 65L55 77Z"/>',
 '<g transform="rotate(39 50 50)"><rect fill="#a4643b" x="45" y="18" width="11" height="73" rx="3"/><path fill="#99b6ba" d="M7 42Q24 9 69 20L89 33L85 41L65 33Q33 25 7 42Z"/><path fill="#bd813b" d="M41 18H59V35H41Z"/><path d="M45 68L55 64M45 76L55 72M45 84L55 80"/></g>',
 '<path fill="#354050" d="M14 69L24 40L48 26L76 40L87 69L60 78H36Z"/><path d="M24 40L46 52L76 40M46 52L60 78" stroke="#9ca8b2"/>',
 '<path fill="#ebad30" d="M10 63L17 37L39 23L69 28L88 56L76 73L37 80Z"/><path fill="#a96c19" d="M10 63L35 49L62 58L76 73L37 80Z"/><path fill="#ffe482" d="M17 37L39 23L69 28L56 39L35 49Z"/><path d="M56 39L62 58L88 56M35 49L37 80M74 9V23M67 16H81"/>',
 '<path fill="#8f6851" d="M18 31H80L69 75Q50 86 30 75Z"/><path fill="#c78e55" d="M23 47Q50 57 76 47L73 56Q50 68 26 56Z"/><path fill="#3e3733" d="M18 31Q42 12 80 27L91 28L80 36Q44 49 18 31Z"/><path d="M29 30Q48 24 71 30M35 66L37 72"/>',
 '<rect x="8" y="26" width="84" height="52" fill="#bc6444"/><rect x="8" y="21" width="84" height="50" fill="#ffce95"/><path fill="#57372a" stroke="none" fill-rule="evenodd" d="M44 42H85V61H78V50H69V57H62V50H44A15 15 0 1 1 44 42ZM37 46A8 8 0 1 0 21 46A8 8 0 1 0 37 46"/>',
 '<g transform="rotate(-35 50 50)" stroke="#efbf5c" stroke-width="8"><circle cx="25" cy="50" r="15"/><path d="M41 50H87V64M72 50V60"/></g>'
 ]
 return '<svg aria-hidden="true" class="icon" viewBox="0 0 100 100" fill="none" stroke="#f1ce86" stroke-width="2.3" stroke-linejoin="round" stroke-linecap="round">'+drawings[i]+'</svg>'
}

// Keep the chest's finish and the writing on its lid legible at card size.
function chestArt(s){
 const c=s.chest
 let art=icon(0)
 let detail=''
 if(c===0||c>=7&&c!==10){
   art=art.slice(0,art.indexOf('<path'))+`<path fill="${c===0?'#958875':c===7?'#353337':'#adbfcc'}" stroke="#475364" d="M13 76V36Q13 19 30 19H69Q86 19 86 36V76ZM13 44H86"/><path fill="#171719" stroke="none" d="M47 53a5 5 0 1 1 6 0l2 9H45Z"/></svg>`
 }else{
   detail='<path stroke="#180f0c" d="M32 29H68M39 38H61"/>'
 }
 if(c>0&&c<=6){
   const color=['','#966039','#8e7c36','#678c33','#518337','#378448','#19854a'][c]
   for(let j=0;j<20;j++){
     const x=16+(j%5)*17,y=23+Math.floor(j/5)*17
     detail+=`<g transform="translate(${x} ${y}) rotate(${Math.sin(j*7)*45})" stroke="#362f1d" stroke-width="1"><path fill="${color}" d="M-16 11Q-15 -16 15 -13Q14 14 -16 11Z"/><path stroke="#e0ce84" d="M-14 10L10 -9"/></g>`
   }
   if(c===6)detail+='<path fill="#15522a" stroke="#a3cf48" d="M13 53Q38 14 87 42Q58 84 13 53ZM13 53L87 42"/>'
 }
 if(c===0)detail='<path stroke="#463e37" stroke-width="4" d="M38 25L31 38M51 25L44 38M64 25L57 38"/>'
 if(s.writing===1||s.writing===2){
   const color=s.writing===1?'#161a1e':'#efb848'
   detail=Array.from({length:24},(_,k)=>'<circle cx="'+(27+k*2)+'" cy="'+(30+Math.sin(k*.8)*4)+'" r="2" fill="'+color+'" stroke="none"/>').join('')
 }
 if(s.writing===3)detail='<path stroke="#ffac16" stroke-width="4" d="M28 34Q45 36 44 25T38 33T57 29T72 34"/>'
 if(c===9)detail='<path fill="#58422e" d="M14 40V21Q50 -3 85 21V40Z"/><path fill="#ffce52" d="M13 42L29 29L38 38L61 19L86 42Z"/><path fill="#fffad1" d="M48 5L51 16L63 19L51 22L48 34L45 22L33 19L45 16Z"/>'
 return art.replace('</svg>',detail+'</svg>')
}

function markerArt(s,i){
 if(i===0)return chestArt(s)
 if(i===8){
   if(s.gold>=6)return icon(9).replace('#efbf5c',s.gold===6?'#8a5732':'#efbf5c')
   const block=icon(8)
   if(s.broken){
     const pieces=Array.from({length:13},(_,j)=>`<path transform="translate(${50+36*Math.cos(j*2.4)} ${50+24*Math.sin(j*2.4)}) rotate(${j*54})" fill="${s.clean?'#d99660':'#68432e'}" d="M-9 0L0 -9L10 4L-6 8Z"/>`).join('')
     return block.slice(0,block.indexOf('<rect'))+pieces+(s.gold===4?'<ellipse cx="50" cy="50" rx="28" ry="15" fill="#ff6512"/>':'')+'</svg>'
   }
   if(!s.clean){
     const dirt=Array.from({length:36},(_,j)=>`<circle cx="${14+j%9*9}" cy="${27+Math.floor(j/9)*12}" r="${6+Math.sin(j)}" fill="${j%3?'#734529':'#4c301e'}"/>`).join('')
     return block.replace('</svg>','<g stroke="none"><rect x="7" y="20" width="86" height="52" fill="#55331f"/>'+dirt+'</g></svg>')
   }
   return block.replace('#57372a',s.gold===4?'#ff6112':s.gold===5?'#be831e':'#57372a')
 }
 if(i===7){
   const fill=s.water?'#43dfdc':s.gold===3?'#ff6312':s.gold===2?'#f2bf37':'#3e3733'
   return icon(7).replace('#3e3733',fill)
 }
 if(i===3){
   let stove=icon(3).replace('#716459',s.soot?'#2b2928':'#b75b3b')
   if(s.coal!==2||!s.glow)stove=stove.slice(0,stove.indexOf('<path fill="#ee6941'))+'</svg>'
   if(s.coal===2&&!s.glow)stove=stove.replace('</svg>','<path fill="#41404b" stroke="#79778c" d="M31 78L38 68L46 73L56 66L68 78Z"/></svg>')
   if(s.bay){
     const item=s.bay===1?chestArt(s):markerArt(s,7)
     stove=stove.replace('</svg>',item.replace('<svg ','<svg x="29" y="35" width="42" height="42" ')+'</svg>')
   }
   return stove
 }
 if((i===5&&s.coal>0)||(i===6&&s.gold>0)){
   const grains=Array.from({length:55},(_,k)=>{
     const y=44+Math.floor(k/10)*6,x=50+(k%10-4.5)*(2+Math.floor(k/10))
     return '<circle cx="'+x+'" cy="'+(y+Math.sin(k)*2)+'" r="4"/>'
   }).join('')
   return '<svg class="icon" aria-hidden="true" viewBox="0 0 100 100" fill="'+(i===6?'#e8ad32':s.glow?'#f35224':'#11171a')+'" stroke="'+(i===6?'#ffe29a':'#899396')+'">'+grains+'</svg>'
 }
 return icon(i)
}
globalThis.icon = icon
