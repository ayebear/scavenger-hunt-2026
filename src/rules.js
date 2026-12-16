// Each marker has one contact target. Lettering temporarily holds a material on the chest.
const Forge = (() => {
const names = ['Treasure chest','Lighter','Water fountain','Furnace','Pickaxe','Coal rock','Gold nugget','Crucible','Key mold']
const places = ['Front of gift box','Inside gift box','Middle floor bathroom','Wood stove','Garage tool bench',"Mark's room closet","Eric's room closet",'Kitchen bowls cabinet','Under the first QR code','The presents are upstairs in the present room!']
const source = ['Starting object','Starting tool','Stone shell','Bare wooden chest','Largest leaf on the chest','Polished lid','Black coal lettering on the lid','Gold powder lettering on the lid','Molten gold script on the lid','Inside the open lid']
const start = {chest:3,bay:0,soot:0,gold:0,coal:0,glow:0,water:0,clean:0,writing:0,broken:0}
const labels = {
 writing:['Silver','Coal powder','Gold powder','Gold script'],broken:['Intact','Crumbled'],
 chest:['Stone shell','1 layer','2 layers','3 layers','4 layers','5 layers','Full garden','Blackened metal','Shiny metal','Open','Bare wood'],
 bay:['Empty','Chest','Crucible'],soot:['Clean','Sooty'],
 gold:['Nugget','Gold powder','In crucible','Molten gold','Hot casting','Cooled casting','Dirty key','Shiny key','In lock'],
 coal:['Rock','Coal powder','Loaded','Spent'],glow:['Black','Glowing'],water:['Empty','Water'],clean:['Dirty','Clean']
}
const key = s => Object.keys(start).map(k=>s[k]).join('')
const targets=names.map((_,i)=>i)
const allMarkers=(1<<names.length)-1
const name=(s,i)=>i===8&&s.gold>=6?'Key':names[i]
// The inscription owns the material until the exact marker takes it back.
// Its phase stays unchanged so retrieval also restores the original heat.
const lender=s=>s.writing?s.writing+4:null
function status(s,i){
 const {chest:c,bay:b,soot:d,gold:g,coal:f,glow:l,water:w,clean:m}=s
 if(i===lender(s))return 'On chest · ghost'
 return [
 labels.chest[c]+(s.writing?' · '+labels.writing[s.writing]:'')+(b===1?' · ghost':''),
 'Infinite flame','Infinite water',
 [labels.soot[d],b===1?'Chest ('+labels.chest[c]+')':b===2?'Pot ('+(w?'Water':g===2?'Powder':g===3?'Molten':'Empty')+')':'Empty',f===2?(l?'Glowing coal':'Coal'):''].filter(Boolean).join(' · '),
 'Ready',
 f===0?'Intact':f===3?'Spent · ghost':(l?'Glowing ':'')+(f===2?'In furnace · ghost':'Coal powder'),
 g===0?'Intact':s.writing===3?'Smelted · ghost':labels.gold[g]+(g>1?' · ghost':''),
 (g===2?'Gold powder':g===3?'Molten gold':labels.water[w])+(b===2?' · ghost':''),
 g>=6?labels.gold[g]+(g===8?' · ghost':''):s.broken?(g===4?'Molten gold + shards':labels.clean[m]+' · crumbled'):g===4||g===5?labels.gold[g]:labels.clean[m]
 ][i]
}
// Only the chest can reveal a location. Powder and molten inscriptions require explicit retrieval.
const finishClue={0:2,6:4,8:5,9:9,10:3}
function chestClue(s){
 if(s.bay===1)return
 return s.writing?5+s.writing:finishClue[s.chest]
}
function clues(s){
 const clue=chestClue(s)
 return clue?[0,1,clue]:[0,1]
}
const moves = {}
const reversals=new Set(['petrify','pourPetrify','takeCoal','takeGold','takeMelt','repair','restore','remove','lift','joinGold','joinCoal','dim','dry','unfuel','unload','unmelt','uncast','reheat','replace','close','dust'])
// Each record describes one physical gesture and its feedback, including reversals.
function define(id,title,visual,sound,pulse,extra=false){
 moves[id]={id,title,visual,sound,pulse,extra,rewind:reversals.has(id)}
}
define('crack','Break the stone shell','Stone splits to expose engraved wood','Stone fracture',110)
define('charcoal','Write with coal powder','Black grains cling to the lid in rough letters','Chalk scratch',60)
define('sprinkle','Write with gold powder','Gold dust settles into textured letters','Granular shimmer',60)
define('drip','Write with molten gold','Liquid gold flows into mirror-bright script','Liquid bells',95)
define('takeCoal','Reclaim coal powder','Black letters crumble back onto the coal marker','Dry rustle',50)
define('takeGold','Reclaim gold powder','Golden grains stream back to the nugget marker','Reverse shimmer',50)
define('takeMelt','Reclaim molten gold','The shining letters flow back into the crucible','Liquid swirl',80)
define('petrify','Restore stone','Minerals grow over the planks','Reverse fracture',65,true)
define('shatter','Break empty mold','Ceramic crumbles into fragments','Ceramic crack',75)
define('spill','Break hot mold','Molten gold pools among the ceramic fragments','Sizzling crash',110)
define('repair','Rebuild mold','Fragments draw together and recapture any spilled gold','Reversed crack',80,true)
define('burn','Burn one layer','Leaves curl into embers','Crackling leaves',45)
define('grow','Grow one layer','Fresh vines spiral upward','Rising harp',55)
define('wash','Polish chest','Soot runs off in ribbons','Silver chord',75)
define('strip','Burn away wood','Shell peels off in a ring of fire','Deep roar',150)
define('restore','Restore wood','Char flies back into planks','Reversed roar',110)
define('insert','Load chest','Chest slides onto rails','Heavy slide',80)
define('remove','Retrieve chest','Chest springs onto its marker','Latch snap',65)
define('dock','Load crucible','Pot settles into the hearth','Pot clank',60)
define('lift','Retrieve crucible','Pot floats back to its marker','Bell lift',70)
define('scrub','Clean furnace','Soot spirals down the drain','Brush sweep',65,true)
define('crushCoal','Crush coal rock','The rock bursts into black powder','Stone crack',100)
define('crushGold','Crush gold nugget','The nugget scatters into golden dust','Metal crunch',100)
define('joinGold','Rebuild gold nugget','Grains fuse into a nugget','Metallic trill',85)
define('joinCoal','Rebuild coal rock','Grains spiral back into solid rock','Reverse crunch',85)
define('light','Ignite coal','Red fractures spread','Low fizz',45)
define('dim','Recall flame','Heat streams back to the lighter','Reverse fizz',35)
define('quench','Extinguish coal','A steam ring rolls outward','Steam hiss',40,true)
define('fuel','Load coal','Coal tumbles into the grate','Grate rattle',50)
define('unfuel','Reclaim coal','Coal returns to its ghost','Pebble roll',45)
define('fill','Fill with water','A blue meniscus rises','Bubble trill',35)
define('dry','Evaporate water','Steam curls into a cloud','Kettle whistle',40)
define('load','Add gold powder','Dust funnels into the bowl','Grain shower',50)
define('unload','Reclaim powder','Gold flies back to its ghost','Reverse shower',45)
define('melt','Smelt gold','Flames consume coal as gold liquefies','Forge crescendo',160)
define('unmelt','Reverse smelting','Gold crystallizes and coal reforms','Reverse crescendo',130,true)
define('rinse','Clean mold','Water traces the key recess','Ceramic ping',35,true)
define('cast','Pour molten gold','A golden stream fills the recess','Liquid chime',120)
define('uncast','Return gold to crucible','Liquid arcs back into the pot','Reverse pour',90,true)
define('cool','Cool casting','Steam reveals a solid silhouette','Sharp hiss',70)
define('reheat','Reverse cooling','Steam folds into red-hot metal','Reverse hiss',65,true)
define('release','Strike out key','Ceramic breaks and leaves the key on AR 8','Hammer ring',140)
define('replace','Return key to mold','Shards rebuild the mold around the key','Muffled knock',85,true)
define('shine','Polish key','Gold shines from tip to bow','Bright trill',60)
define('unlock','Open chest','The lid opens to reveal treasure and a golden inscription','Victory fanfare',200)
define('close','Reclaim key','Lid settles and key returns','Lock click',80)
for(const [id,base] of Object.entries({pourPetrify:'petrify',pourGrow:'grow',pourWash:'wash',pourClean:'rinse',pourQuench:'quench',pourScrub:'scrub',pourShine:'shine',pourCool:'cool'})){
 const a=moves[base]
 define(id,'Pour water · '+a.title,'Water arcs from the pot. '+a.visual,'Splash + '+a.sound,a.pulse,true)
}
define('dust','Reverse mold cleaning','Dust settles into the grooves','Reverse ping',30,true)
function contact(s,a,b){
 if(a>b) return contact(s,b,a)
 const {chest:c,bay:t,gold:g,coal:f,glow:l,water:w,clean:m,soot:d}=s
 const go=(id,patch)=>({id,next:{...s,...patch}})
 const fx=(visual,sound='Soft chime',blocked=false)=>({visual,sound,blocked})
 const stop=msg=>fx(msg,'Muted knock',true)
 if(a===b)return stop('Choose two different markers.')
 const has=i=>a===i||b===i
 const held=lender(s)
 if(held!==null&&(a===0||has(held))){
   if(a===0&&b===held)return go(['takeCoal','takeGold','takeMelt'][held-5],{writing:0})
   return stop('Touch the '+names[held].toLowerCase()+' ghost to the chest to reclaim the lettering first.')
 }
 if(a===0&&t===1&&b!==3)return stop('The chest ghost points to the furnace. Retrieve it first.')
 if(has(7)&&t===2&&a!==3)return stop('The crucible ghost points to the furnace. Retrieve it first.')
 if(has(5)&&f>1){
   if(a===3&&f===2)return go('unfuel',{coal:1})
   return stop(f===2?'The coal ghost points to the furnace.':'Ash flickers on the ghost. Reverse smelting to recover coal.')
 }
 if(has(6)&&g>1){
   if(b===7&&g===2)return go('unload',{gold:1})
   return stop(g===2?'The powder ghost points to the crucible.':g>=6?'The key shakes. A red × flashes over the gold ghost.':'The gold ghost flashes a red ×. Reverse the later transformations first.')
 }
 if(b===8&&g===8&&a!==0)return stop('The key ghost rattles. Touch the chest to retrieve it.')
 if(b===8&&s.broken&&g<6){
   if(a===4)return go('repair',{broken:0})
   return stop('Ceramic shards rattle. Strike again to rebuild the mold first.')
 }
 const water=(id,patch)=>has(7)?go('pour'+id[0].toUpperCase()+id.slice(1),{...patch,water:0}):go(id,patch)
 const washChest=()=>c===10?water('petrify',{chest:0}):c<6?water('grow',{chest:c+1}):c===7?water('wash',{chest:8}):
   fx(c===6?'Flowers release sparkling droplets.':c===8?'Droplets bead on polished silver.':'A tiny rainbow arches over the treasure.','Rain bells')
 if(b===8&&g>=6){
   switch(a){
   case 0: if(g===8) return go('close',{chest:8,gold:7})
   if(c<7||c===10) return stop('Reveal the metal lock first.')
   if(c===7) return stop('Soot blocks the keyhole. Wash the chest.')
   return g===6?stop('The dirty key jams. Rinse it first.'):go('unlock',{chest:9,gold:8,writing:0})
   case 1: return fx(g===6?'Soot smolders on the key.':'The teeth glow ruby red.','Sizzle')
   case 2: return g===6?water('shine',{gold:7}):fx('A prism flashes between the teeth.','Bell')
   case 3: return fx('The key turns like a miniature weather vane in the draft.','Whistle')
   case 4: return go('replace',{gold:5,broken:0})
   case 7: return w&&g===6?water('shine',{gold:7}):fx(w?'The key casts a rippling reflection.':'The key taps a tune on the rim.','Ding')
   }
 }
 switch(a+'-'+b){
 case '0-1': return c>0&&c<=6?go('burn',{chest:c-1}):!c?stop('Fire cannot break stone.'):fx(c===10?'Only the furnace burns the wood.':c===9?'Coins twinkle like embers.':'Metal glows orange and fades.','Sizzle')
 case '0-2': return washChest()
 case '0-3': if(t===1) return go('remove',{bay:0})
   if(t) return stop('The crucible occupies the hearth.')
   if(c===9) return stop('The open lid catches on the rim. Close the chest first.')
   if(!c)return stop('Break the stone shell with the pickaxe first.')
   if(c>0&&c<=6) return stop('Branches snag on the door. Burn off the vegetation.')
   return go('insert',{bay:1,writing:0})
 case '0-4': return !c?go('crack',{chest:10}):stop(c===10?'The wood needs furnace heat.':c<=6?'Clear the leaves first.':'The pick bounces off metal.')
 case '0-5': return !f?fx('The rock bumps the lid. Crush it into powder.','Thump'):c===8?go('charcoal',{writing:1}):fx('A charcoal doodle wipes itself away.','Scratch')
 case '0-6': return !g?fx('The nugget rolls off. Crush it into powder.','Clink'):c===8?go('sprinkle',{writing:2}):fx('Golden flecks trace the grain.','Glissando')
 case '0-7': return c===8&&g===3?go('drip',{writing:3}):w?washChest():fx(g===3?'A golden reflection ripples across the lid.':g===2?'Gold dust dances toward the lock.':'The pot echoes the chest like a drum.','Hollow beat')
 case '0-8': return fx(g===5?'The cast key tugs at its mold.':g===4?'The lock glows in reflected heat.':'A key-shaped shadow falls across the chest.','Tiny click')
 case '1-2': return fx('A cloud of steam forms a question mark.','Whistling puff')
 case '1-3': if(t===1) return c===10?go('strip',{chest:7,soot:1}):go('restore',{chest:10,soot:1})
   if(t===2&&g===3) return go('unmelt',{gold:2,coal:2,soot:1})
   if(t===2&&g===2) return f===2?go('melt',{gold:3,coal:3,soot:1}):stop('The gold stays powdery. Load coal into the grate.')
   if(t===2&&w) return go('dry',{water:0})
   if(f===2) return go(l?'dim':'light',{glow:1-l})
   return fx(t?'The empty pot sings in the heat.':d?'Soot swirls in the flue.':'A tiny flame dances in the vacant hearth.','Draft')
 case '1-4': return fx('Sparks race along the pick head.','Spark shower')
 case '1-5': return !f?fx('Red cracks flicker through the rock.','Low hum'):go(l?'dim':'light',{glow:1-l})
 case '1-6': return fx(g?'Powder glitters but needs furnace heat.':'The nugget reflects the flame.','Faint fizz')
 case '1-7': return w?go('dry',{water:0}):fx(g===2?'Powder glitters. Smelting needs the furnace.':g===3?'Molten gold bubbles.':'A blue flame circles the rim.','Tinkle')
 case '1-8': return g===5?go('reheat',{gold:4}):fx(g===4?'The casting bubbles.':m?'A flame follows the key outline.':'Dust dances over the recess.','Puff')
 case '2-3': return d?go('scrub',{soot:0}):fx(t?'Droplets hiss on the outer shell.':'Water whistles down the flue.','Drip')
 case '2-4': return fx('Water slides off the pick in two perfect arcs.','Plink')
 case '2-5': return l?water('quench',{glow:0}):fx('Black runoff traces a winding river.','Trickle')
 case '2-6': return g?fx('Grains clump into a nugget and fall apart.','Squish'):fx('Droplets roll over the nugget.','Drip')
 case '2-7': return w?fx('Water overflows in a little fountain.','Gurgle'):g===2?fx('Gold clumps and dries.','Squish'):g===3?fx('A magical steam shield protects the molten gold.','Hiss'):go('fill',{water:1})
 case '2-8': if(g===4) return go('cool',{gold:5})
   if(g===5||g>=6) return fx(g===5?'The cooled key rattles. Try the pickaxe.':'Water outlines the missing key.','Tap')
   return go(m?'dust':'rinse',{clean:1-m})
 case '3-4': return fx(d?'Soot shakes loose and settles again.':t?'The contents rattle in the hearth.':'The chimney rings like a bell.','Gong')
 case '3-5': return f?go('fuel',{coal:2}):stop('The rock jams in the grate. Crush it first.')
 case '3-6': return stop(g?'Gold blows back out of the grate. Put it in the crucible.':'Crush the nugget before loading the crucible.')
 case '3-7': if(t===2) return go('lift',{bay:0})
   if(w&&d) return water('scrub',{soot:0})
   return t?stop('The chest occupies the hearth.'):go('dock',{bay:2})
 case '3-8': return fx(g===4?'Heat ripples between casting and hearth.':'The mold tips against the narrow door.','Clack')
 case '4-5': return l?stop('Cool the glowing powder before rebuilding.'):go(f?'joinCoal':'crushCoal',{coal:1-f})
 case '4-6': return go(g?'joinGold':'crushGold',{gold:1-g})
 case '4-7': return fx(w?'A crown of droplets rises.':g===3?'Liquid gold splashes and recombines.':g===2?'Powder jumps in a little wave.':'The bowl resonates like a gong.','Pot ring')
 case '4-8': if(g===5)return go('release',{gold:6,broken:1})
   return go(g===4?'spill':'shatter',{broken:1})
 case '5-6': return fx(f&&g?'Black and gold grains swirl apart.':f||g?'Dust traces the stone and falls away.':'The two stones knock together.','Pebble clack')
 case '5-7': return !f?fx('The rock balances on the rim.','Knock'):w&&l?water('quench',{glow:0}):fx(w?'Black bubbles rise.':l?'The pot glows underneath.':'A charcoal ring fades.','Pop')
 case '5-8': return fx(l?'The key outline glows red.':'A charcoal rubbing lifts into the air.','Rustle')
 case '6-7': return !g?stop('The nugget is too large. Crush it first.'):w?stop('Evaporate the water before adding powder.'):go('load',{gold:2})
 case '6-8': return fx(g?'Loose powder slips out of the mold. Melt it first.':'The nugget rolls over the recess.','Rustle')
 case '7-8': if(w&&g===4) return water('cool',{gold:5})
   if(w&&!m) return water('clean',{clean:1})
   if(g===3) return m?go('cast',{gold:4}):stop('Gold curls back from the dirt. Wash the mold.')
   if(g===4) return go('uncast',{gold:3})
   if(g===5) return stop('The casting is solid. Reheat with the lighter or strike it out.')
   return fx(w?'Water traces a transparent key.':g===2?'Dry powder blows back into the pot.':'The hollow vessels harmonize.','Two notes')
 default: throw Error('Unspecified pair '+a+' / '+b)
 }
}
return {mark:i=>'AR '+i,names,places,source,start,labels,key,name,lender,allMarkers,targets,status,clues,chestClue,finishClue,moves,contact}
})()
globalThis.Forge = Forge
