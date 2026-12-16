import {perimeter,bow} from './key-profile.js'
function goldNugget(){
  const ink='#153b40'
  const sun='#fff1a0',gold='#ffbf24'
  const amber='#e58809',shade='#a74a08'
  const outline='M9 63L14 47Q15 43 20 42L28 40L34 28Q36 25 40 24L51 21Q55 20 58 23L66 32L65 38L78 41L89 56Q91 59 89 63L82 76L66 82L56 80L44 86L26 81L22 76L13 73Z'
  return `<svg viewBox="0 0 100 100" fill="none" stroke="${ink}" stroke-linejoin="round" stroke-linecap="round">
    <g stroke="none">
      <path fill="${gold}" d="${outline}"/>
      <path fill="${sun}" d="M28 40L35 26L54 21L59 28L48 36L41 45ZM10 61L15 45L29 40L30 51ZM44 57L54 45L65 38L77 42L63 50L60 56Z"/>
      <path fill="${amber}" d="M11 62L29 53L39 60L44 85L25 80L21 74L13 73ZM54 22L66 32L65 39L53 45L41 45L48 36ZM59 57L78 41L88 57L72 65L56 80Z"/>
      <path fill="${shade}" d="M10 62L20 70L31 69L45 85L27 81L21 75L13 73ZM55 80L68 67L74 61L89 56L83 75L68 82Z"/>
    </g>
    <path stroke-width="2.6" d="M28 40L41 45L52 43L65 38M41 45L38 55L32 59M38 55L51 60L60 56L64 49M51 60L49 70L55 79M66 62L72 56L83 54"/>
    <path stroke-width="4" d="${outline}"/>
    <path stroke-width="2.6" fill="${sun}" d="M80 7Q81 18 91 20Q81 22 80 33Q78 22 68 20Q78 18 80 7Z"/>
    <path fill="${ink}" stroke="none" d="M19 13Q20 22 28 23Q20 25 19 33Q17 25 9 23Q17 22 19 13Z"/>
    <path fill="white" stroke="none" d="M25 44L27 50L33 52L27 54L25 60L23 54L17 52L23 50Z"/>
  </svg>`
}

// One drawing per tool. Use white reserves and solid shadow shapes for the
// line-art edition, so metallic edges survive even without toner halftones.
export function printIcon(i){
  if(i===6)return goldNugget()
  const ink='#153b40'
  const dark='#773919',wood='#bd5728',oak='#ee9050'
  const sun='#fff1a0',gold='#ffbf24'
  const mist='#e0f7fa',steel='#95c0c9',slate='#527385',night='#273647'
  const fire='#ff5527',red='#cb3032',wine='#891c2c'
  const ice='#b8faf3',aqua='#43dfdc',sea='#098cae'
  const clay='#e58c55',terracotta='#b84d2b',sand='#ffdaa0'
  // Use a heavy outside contour, fine interior seams and unlined color cuts.
  const path=(d,fill='none',width=0,stroke=ink)=>
    `<path d="${d}" fill="${fill}" stroke="${width?stroke:'none'}" stroke-width="${width}"/>`
  const line=(d,w=2.6,c=ink)=>path(d,'none',w,c)
  const shape=(d,c,w=4)=>path(d,c,w)
  const blaze=()=>shape('M49 44C35 43 30 32 36 20L42 26Q49 18 47 5Q62 12 59 25L65 20C71 34 62 44 49 44Z',fire)+
    path('M43 40Q38 35 44 29L47 32L54 19Q64 34 54 41Z',gold)+
    path('M47 41L52 31L54 41Z',sun)+line('M43 40Q38 35 44 29L47 32L54 19Q64 34 54 41',2.1)
  let art=''
  switch(i){
    case 0:{
      // Barrel lid and plank courses share the same receding edges.
      const lid='M9 41Q9 13 26 16L85 25Q70 22 70 50Z'
      art=shape('M9 41L70 50L91 38V71L70 83L9 74Z',wood,3.6)+
        shape('M70 50Q70 22 85 25Q91 27 91 38V71L70 83Z','#924422',3.2)+
        shape(lid,oak,3.5)+
        line('M11 30L71 39M16 21L75 30',2.1)+
        line('M9 41L70 50L91 38M9 52L70 61L91 49M9 63L70 72L91 60',2.5)+
        '<g transform="matrix(1 .1475 0 1 9 41)">'+
          line('M7 -5h.1M54 -5h.1M7 5.5h.1M54 5.5h.1M7 16.5h.1M54 16.5h.1M7 27.5h.1M54 27.5h.1',3.5)+
          shape('M21 4H40V21L36 25H25L21 21Z',steel,2.6)+
          path('M28 14A4.4 4.4 0 1 1 33 14L34.5 21H26.5Z',ink)+'</g>'
      break
    }
    case 1:{ // Ruby enamel lighter
      const tank='M25 54L64 50L75 54V82L66 89L31 91Q25 90 25 84Z'
      art=blaze()+shape('M29 55V43L40 39H65L71 45V56Z',steel,3.5)+
        path('M31 44L52 41L40 53H31Z',mist)+path('M62 42L70 46V54H62Z',slate)+
        line('M37 46V49M45 45V48M53 44V47',3)+
        shape('M61 50V39L69 37L75 41V50Z',gold,3)+line('M66 42L71 41',2)+
        path(tank,red)+path('M27 58L62 54L29 83Z',fire)+
        path('M64 53L74 56V81L65 87Z',wine)+
        path('M26 82L65 80V87L29 90Z',gold)+line('M27 82L65 80V57')+
        line(tank,4)+shape('M25 53L65 50L75 53L65 58L25 60Z',gold,3)+
        line('M31 65V74',3,'white')
      break
    }
    case 2:{
      art=shape('M42 64H58L60 78L70 84V90H30V84L40 78Z',steel,3.4)+
        line('M31 84H69',2.4)+
        shape('M8 48Q12 73 50 74Q88 73 92 48Z',sea,3.6)+
        shape('M8 47A42 18 0 1 0 92 47V51A42 18 0 0 1 8 51Z',gold,2.6)+
        '<ellipse cx="50" cy="47" rx="42" ry="18" fill="'+aqua+'" stroke="'+ink+'" stroke-width="3.4"/>'
      // A slightly elevated view separates the four rear jets from the four
      // landing in front. Each arch ends in its own splash in the basin.
      for(const [x,y,cx,cy] of [[36,35,37,-12],[17,42,16,-1],[19,52,26,14],[37,59,40,20]]){
        for(const side of [-1,1]){
          const mirror=u=>50+(u-50)*side
          const jet=`M${mirror(48)} 39Q${mirror(cx)} ${cy} ${mirror(x)} ${y}`
          art+=`<ellipse cx="${mirror(x)}" cy="${y}" rx="5" ry="2.2" fill="${ice}" stroke="${ink}" stroke-width="1.3"/>`+
            line(jet,6,ink)+line(jet,3.3,cy<0?ice:mist)
        }
      }
      art+=shape('M45 40H55V46L59 50Q50 54 41 50L45 46Z',steel,2.4)+
        shape('M43 38Q50 36 57 38V42Q50 45 43 42Z',gold,2.4)
      break
    }
    case 3:{ // Firebrick hearth
      const shell='M15 84V49L32 32V18H66V32L84 49V84Z'
      art=path(shell,terracotta)+path('M16 48L33 32H65L78 45L50 39L23 58V81H16Z',clay)+
        path('M65 33L83 50V83H75V51Z',night)+line(shell,4)+
        shape('M29 14H69V22H29ZM12 81H87V88H12Z',slate,3.5)+
        line('M33 31H65M17 61H26M17 71H26M73 61H83M73 71H83',2.5)+
        shape('M25 81V63A24 24 0 0 1 73 63V81Z',wood,3)+
        shape('M31 81V64A18 18 0 0 1 67 64V81Z',night,2.8)+
        '<g transform="translate(10 46) scale(.79)">'+blaze()+'</g>'+
        line('M26 59L32 61M31 47L36 52M66 47L62 52M72 59L66 61')
      break
    }
    case 4:{ // Frosted steel pick, bound grip
      const head='M7 54Q15 23 46 20H52Q83 23 91 54Q75 35 50 33H48Q23 35 7 54Z'
      art='<g transform="rotate(37 50 50)">'+
        shape('M43 14H55L54 89H42Z',wood,3.7)+path('M45 36H49L46 67H44Z',oak)+
        shape('M41 64H56V85H41Z',wood,3)+line('M42 73L55 68M42 81L55 76')+
        shape('M40 85H56V92H40Z',gold,3)+
        path(head,steel)+path('M9 51Q23 19 49 22Q75 19 89 51Q71 26 49 27Q27 26 9 51Z',mist)+
        path('M9 51Q26 29 49 29Q72 29 89 51Q72 35 49 33Q26 35 9 51Z',slate)+
        line(head,4)+
        shape('M40 18H58V36H40Z',slate,3)+'</g>'
      break
    }
    case 5:{ // Shattered anthracite with silver fracture lines
      const rock='M8 66L13 45L25 40L32 26L48 21L58 27L67 25L80 38L79 47L88 54L92 68L79 80L62 79L53 85L27 81Z'
      const shine='#b6ccdf'
      art=path(rock,night)+path('M13 46L25 40L32 26L47 22L40 37L53 51L31 56Z','#6c829d')+
        path('M40 37L48 22L58 29L67 26L80 39L53 51Z','#405270')+
        path('M9 66L15 46L31 56L27 81Z','#35455c')+
        path('M53 51L79 48L88 55L74 62L62 79Z','#697591')+
        path('M28 79L45 63L51 53L60 78L53 84Z','#121b2b')+
        path('M29 38L34 28L45 24L39 32ZM57 50L78 40L77 46Z',shine)+
        line('M14 46L31 56L53 51L78 39M40 37L53 51L62 78M31 56L27 79M60 72L74 62L87 55',2.8,shine)+
        line(rock,4)
      break
    }
    case 7:{ // Spouted copper crucible
      const cup='M12 34L83 33L73 73Q69 84 48 85Q26 84 23 74Z'
      art=path(cup,terracotta)+path('M15 39L37 45L41 83L24 75Z',clay)+
        path('M66 42L82 34L72 74L60 81Z',dark)+line(cup,4)+
        shape('M13 35C5 24 28 18 48 18Q69 18 77 25L92 27L82 36C69 47 25 47 13 35Z',clay,3.7)+
        shape('M20 32Q25 25 48 25Q66 25 73 30L79 31Q70 38 48 38Q29 38 20 32Z',night,2.6)+
        path('M28 32Q36 25 57 27L68 30Q42 28 34 34Z','#785039')+
        shape('M18 51Q47 62 79 51L76 61Q45 72 21 61Z',gold,3)+
        path('M22 54L36 57L37 63L24 60Z',sun)+
        line('M31 69L33 74M39 72L40 76',2.5)
      break
    }
    case 8:{
      // Project the actual key perimeter onto the tilted ceramic face.
      // Clip the lower floor and the bow's central post to the opening.
      const project=([x,y],depth)=>[50+65*x-34*y,42-28*x-52*y+depth]
      const contour=(points,depth=0)=>'M'+points.map(p=>project(p,depth).join(' ')).join('L')+'Z'
      const block=[[-.52,.32],[.52,.32],[.52,-.32],[-.52,-.32]]
      const post=Array.from({length:40},(_,i)=>{
        const a=i*Math.PI/20
        return [bow.x+bow.r*Math.cos(a),bow.r*Math.sin(a)]
      })
      const side=(a,b)=>'M'+[project(a,0),project(b,0),project(b,15),project(a,15)].map(p=>p.join(' ')).join('L')+'Z'
      const opening=contour(perimeter)
      art=shape(side(block[0],block[3]),terracotta,3)+
        shape(side(block[3],block[2]),clay,3)+
        shape(contour(block),sand,3)+
        '<defs><clipPath id="recess"><path d="'+opening+'"/></clipPath></defs>'+
        path(opening,dark)+
        '<g clip-path="url(#recess)">'+
          path(contour(perimeter,3.6),'#bc6335',.85)+
          path(contour(post,3.6),dark)+
          path(contour(post,1.8),dark)+
          path(contour(post),sand,1.1)+
        '</g>'+line(opening,1.7)
      break
    }
    default:throw Error('Unknown card '+i)
  }
  return `<svg viewBox="0 0 100 100" fill="none" stroke-linejoin="round" stroke-linecap="round">${art}</svg>`
}
