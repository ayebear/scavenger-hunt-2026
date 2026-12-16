const F=Forge,G=explore(F), $=id=>document.getElementById(id)
const views=['Simulator','State graphs','Interactions','Field guide','Feedback','Checks']
const storeKey='keyforge.design.4',fresh=()=>({i:0,mask:3,seen:3,log:[]})
let run=fresh(),past=[],future=[],sandbox=false,view=views[0],picked=[],pair='0-1',left='',right='',axis='chest',node=null,other=fresh(),otherPast=[],otherFuture=[]
const state=()=>G.states[run.i], mask=()=>sandbox?F.allMarkers:run.mask
const bit=i=>1<<i, available=i=>!!(mask()&bit(i))
const fmt=n=>n.toLocaleString('en-US')
const btn=(act,label,cls='')=>'<button class="'+cls+'" data-do="'+act+'">'+label+'</button>'
const badge=(text,cls='')=>'<span class="tag '+cls+'">'+text+'</span>'
const mark=F.mark
const title=(i,s=state())=>F.name(s,i)+' · '+F.status(s,i)
const actName=e=>[e.a,e.b].map(i=>F.name(G.states[e.i]||state(),i)).join(' + ')
const options=(list,val)=>list.map(([k,v])=>'<option value="'+k+'" '+(k==val?'selected':'')+'>'+v+'</option>').join('')
function switchMode(next){
 if(next===sandbox)return
 ;[run,other]=[other,run]
 ;[past,otherPast]=[otherPast,past]
 ;[future,otherFuture]=[otherFuture,future]
 sandbox=next;picked=[];save()
}
function pack(r){return {...r,i:F.key(G.states[r.i])}}
function unpack(r,legacy,previous){
 // Preserve the original eight fields and retire clues formerly granted off the chest.
 if(typeof r?.i==='string'&&r.i.length===8&&Number.isInteger(r.seen)){
   r={...r,i:r.i+'0'+(Number(r.i[3])>=6?'1':'0'),seen:r.seen&~(32|64|128)}
 }
 if(legacy&&typeof r?.i==='string'&&r.i.length===10){
   // Split the old ore card into both markers. The previous lettering had
   // already returned its material, so no material should be seized on load.
   const mask=(r.mask&31)|(r.mask&32?96:0)|((r.mask&192)<<1)
   const seen=(r.seen&31)|((r.seen&448)<<1)
   r={...r,mask,seen,i:r.i.slice(0,8)+(r.i[8]==='1'?'1':'0')+r.i[9]}
 }
 if(previous&&typeof r?.i==='string'&&r.i.length===10){
   const chest=r.i[0]==='0'?'10':r.i[0]
   r={...r,i:chest+r.i.slice(1,8)+Math.max(0,Number(r.i[8])-1)+r.i[9]}
 }
 if(!r||!G.index.has(r.i)||!Number.isInteger(r.mask)||!Number.isInteger(r.seen)||
    !Array.isArray(r.log)||!r.log.every(x=>typeof x==='string'&&!/[<>]/.test(x)))return fresh()
 return {...r,i:G.index.get(r.i)}
}
function save(){
 try{localStorage.setItem(storeKey,JSON.stringify({run:pack(run),other:pack(other),sandbox}));$('save').textContent='Saved on this device'}
 catch{$('save').textContent='Session only'}
}
try{
 const current=localStorage.getItem(storeKey)
 const previous=localStorage.getItem('keyforge.design.3')
 const data=JSON.parse(current||previous||localStorage.getItem('keyforge.design.2'))
 if(data){
   const restore=r=>unpack(r,!current&&!previous,!current)
   run=restore(data.run);other=restore(data.other);sandbox=!!data.sandbox
 }
}catch{}
function update(next,msg){
 past.push(run);future=[]
 run={...run,...next,log:[msg,...run.log].slice(0,60)}
 for(const k of F.clues(state()))run.seen|=bit(k)
 picked=[];save()
}
function discover(k){update({mask:run.mask|bit(k)},'Found '+F.names[k])}
function animateContact(a,b,r){
 const targets=[a,b].map(k=>document.querySelector('[data-marker="'+k+'"]')).filter(Boolean)
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return
 for(const el of targets){
   const color=r.id?'#ecc77b':'#ff414a'
   el.animate([{transform:'none'},{transform:r.id?'translateY(-5px)':'rotate(-3deg)',boxShadow:'inset 0 0 35px '+color+'60',borderColor:color},{transform:r.id?'none':'rotate(3deg)'},{transform:'none'}],{duration:560})
 }
}
// Keep the standalone file:// simulator usable without module loading.
const audio=location.protocol==='file:'?null:import('./sound.js')
async function listen(id){
 if(!audio)return
 const bank=await audio
 await bank.enableAudio()
 bank.play(id)
}
function perform(a,b){
 const r=F.contact(state(),a,b)
 listen(r.id||'collision')
 const msg=actName({a,b})+' — '+(r.id?F.moves[r.id].title:r.visual)
 update(r.next?{i:G.index.get(F.key(r.next))}:{},msg)
 requestAnimationFrame(()=>animateContact(a,b,r))
}
function reversal(i,r){
 if(!r.next)return ''
 const steps=G.reverse(i,G.index.get(F.key(r.next)))
 return '<details><summary>Reverse with markers ('+steps.length+')</summary><ol>'+steps.map(e=>'<li>'+actName(e)+' · '+F.moves[e.id].title+'</li>').join('')+'</ol></details>'
}
function describe(r){
 const m=F.moves[r.id]
 if(!m)return badge(r.blocked?'Blocked':'No effect','red')+'<p>'+r.visual+'</p><small>♪ Collision · No vibration</small>'
 return badge(m.rewind?'◀◀ Rewind':'Action','green')+'<h3>'+m.title+'</h3><p>'+m.visual+'</p><small>♪ '+m.sound+' · '+m.pulse+' ms</small>'
}
function show(html){$('inside').innerHTML=html;$('details').showModal()}
function card(i){
 const s=state(),locked=!available(i)
 const on=picked.includes(i),clue=i===0&&F.chestClue(s)
 const inscription=clue?'<em class="inscription clue'+clue+'">'+F.places[clue]+'</em>':''
 const name=F.name(s,i)
 const status=locked?(run.seen&bit(i)?'Clue found':'Mark found'):F.status(s,i)
 return '<button class="card '+(on?'selected ':'')+(locked?'locked':'')+'" data-marker="'+i+'" data-do="'+(locked?'find'+i:'pick'+i)+'" aria-pressed="'+on+'"><small>'+mark(i)+'</small><b class="corner">'+(on?'✓':locked?'+':'')+'</b>'+
   markerArt(s,i)+'<strong>'+name+'</strong><span class="'+(status.includes('ghost')?'ghost':'')+'">'+status+'</span>'+inscription+'</button>'
}
function simulator(){
 const s=state(),hint=G.guide(run.i,mask(),run.seen),r=picked.length===2?F.contact(s,...picked):null
 const known=F.names.filter((_,i)=>available(i)).length
 const seen=F.places.map((v,i)=>run.seen&bit(i)&&i>1?'<li><small>'+F.source[i]+'</small>'+v+'</li>':'').join('')
 const held=F.lender(s)
 const reclaim=held===null?'':'<div class="reclaim">Touch the <strong>'+F.names[held].toLowerCase()+' ghost</strong> to the chest to reclaim '+['coal powder','gold powder','molten gold'][held-5]+'.</div>'
 const guide=s.chest===9?'<h3>'+F.places[9]+'</h3>':hint?hint.found!==undefined?
 '<p>'+F.places[hint.found]+'</p>'+btn('find'+hint.found,'Collect '+F.names[hint.found]+' →','gold'):
 '<p>'+actName(hint)+'</p>'+btn('hint',F.moves[hint.id].title+' →','gold'):'<p>Collect another marker to continue.</p>'
 const choices=[0,1].map(k=>picked[k]!=null?btn('pick'+picked[k],markerArt(s,picked[k])+F.name(s,picked[k]),'slot full'):'<div class="slot">Object '+(k+1)+'</div>')
 return '<div class="workspace"><section><div class="row"><h2>Marker table</h2>'+badge(known+' / 9 found','green')+'</div><p>Every clue appears on the chest. Choose two objects to preview a contact.</p>'+
 '<div class="cards">'+F.targets.map(card).join('')+ '</div>'+reclaim+
 '<div class="row tools">'+btn('undo','↶ Undo',past.length?'':'off')+btn('redo','↷ Redo',future.length?'':'off')+btn('reset','↺ Reset')+btn('history','History ('+run.log.length+')')+'</div>'+
 (run.log.length?'<div class="last" role="status">'+run.log[0]+'</div>':'')+'</section>'+
 '<aside><section><div class="row"><h2>Contact</h2>'+btn('clear','Clear','bare')+'</div><div class="slots">'+choices.join('<b>+</b>')+'</div>'+
 (r?describe(r)+reversal(run.i,r)+btn('apply',r.id?'Perform action':'Try contact','gold wide'):'<p>Select '+(picked.length?'one more object.':'a pair to see what happens.')+'</p>')+'</section>'+
 '<section class="guide"><div class="eyebrow">✧ &nbsp; '+(s.chest===9?'TREASURE FOUND':'GUIDED SOLUTION')+'</div>'+guide+'</section>'+
 '<section><h2>Clue journal</h2>'+(seen?'<ol>'+seen+'</ol>':'<p>Watch the chest for your first clue.</p>')+'</section></aside></div>'
}
function matrix(){
 const names=['Chest','Fire','Water','Forge','Pick','Coal','Gold','Pot','Mold']
 const [a,b]=pair.split('-').map(Number),rows=[...G.pairs.get(pair).values()]
 const list=k=>[...new Set(rows.map(r=>r[k]))].sort()
 const matches=rows.filter(r=>(!left||r.left===left)&&(!right||r.right===right))
 return '<section><div class="row"><h2>Interaction matrix</h2>'+badge('36 pairs','green')+'</div><p>Select a marker pair. Each cell counts distinct combinations of visible states and outcomes, including ghosts.</p>'+
 '<div class="matrix"><span></span>'+names.map((n,i)=>'<span>'+icon(i)+n+'</span>').join('')+names.map((n,i)=>'<span>'+n+'</span>'+names.map((_,j)=>{
 const k=[i,j].sort().join('-')
 return i===j?'<span>—</span>':btn('pair'+k,G.pairs.get(k).size,k===pair?'selected':'')
 }).join('')).join('')+'</div></section><section id="results"><h2>'+F.names[a]+' × '+F.names[b]+'</h2><div class="filters">'+['left','right'].map((k,i)=>'<label>'+F.names[i?b:a]+'<select id="'+k+'">'+options([['','All states'],...list(k).map(v=>[v,v])],i?right:left)+'</select></label>').join('')+'</div>'+
 '<p>'+matches.length+' outcomes · '+(matches.length?'Open an example to inspect its full context.':'These states cannot coexist.')+'</p><div class="tiles">'+matches.map(r=>'<article><strong>'+r.left+' + '+r.right+'</strong>'+describe(F.contact(G.states[r.i],r.a,r.b))+btn('inspect'+r.i,'State #'+r.i+' →')+'</article>').join('')+'</div></section>'
}
const axes={chest:'Chest finish',writing:'Chest inscriptions',broken:'Ceramic mold',bay:'Furnace contents',soot:'Furnace finish',gold:'Gold & key',coal:'Coal location',glow:'Coal heat',water:'Crucible water',clean:'Mold finish'}
function graph(){
 const labels=F.labels[axis],current=state()[axis]
 if(node===null) node=current
 const transitions=new Map()
 for(const row of G.edges)for(const e of row){
   const from=G.states[e.i][axis],to=G.states[e.j][axis]
   if(from!==to)transitions.set([from,to,e.id].join(),{from,to,e})
 }
 const all=[...transitions.values()]
 const width=labels.length*154
 const paths=[...new Set(all.map(x=>x.from+','+x.to))].map(key=>{
   const [a,b]=key.split(',').map(Number),forward=a<b,y=forward?74:94
   const x=a*154+77,z=b*154+77
   return '<path marker-end="url(#arrow)" d="'+(Math.abs(a-b)===1?'M'+(x+(forward?61:-61))+' '+y+' H'+(z+(forward?-65:65)):'M'+x+' 50 Q'+((x+z)/2)+' -30 '+z+' 47')+'"/>'
 }).join('')
 return '<section><div class="row"><h2>State graphs</h2><select id="axis">'+options(Object.entries(axes),axis)+'</select></div><p>Hover or select a node to explore its transitions. The dot marks your current state. Scroll sideways for longer paths.</p>'+
 '<div class="scroll"><div class="diagram" style="width:'+width+'px"><svg width="'+width+'" height="150"><defs><marker id="arrow" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0 0L6 3L0 6Z" fill="#ddb469"/></marker></defs><g stroke="#ddb469" stroke-width="1.6" fill="none">'+paths+'</g></svg>'+
 labels.map((v,i)=>'<button data-node="'+i+'" class="'+(node===i?'selected':'')+'" style="left:'+(i*154+17)+'px">'+(current===i?'● ':'')+v+'</button>').join('')+'</div></div><div id="edges"></div></section>'
}
function showNode(n){
 node=n
 document.querySelectorAll('[data-node]').forEach(b=>b.classList.toggle('selected',+b.dataset.node===n))
 const unique=new Map()
 for(const row of G.edges) for(const e of row){
   const a=G.states[e.i][axis],b=G.states[e.j][axis]
   if(a===b||a!==n&&b!==n)continue
   const k=[a,b,e.id,e.a,e.b].join()
   if(!unique.has(k)||e.i===run.i) unique.set(k,e)
 }
 const note=axis==='chest'?F.finishClue[n]:axis==='writing'&&n?5+n:null
 $('edges').innerHTML='<h2>'+F.labels[axis][n]+'</h2>'+(note?'<p>Clue · '+F.source[note]+' → '+F.places[note]+'</p>':'')+
 '<div class="tiles">'+[...unique.values()].sort((a,b)=>Number(G.states[b.i][axis]===n)-Number(G.states[a.i][axis]===n)).map(e=>{
 const a=G.states[e.i][axis],b=G.states[e.j][axis]
 return '<article>'+badge(a===n?'To '+F.labels[axis][b]:'From '+F.labels[axis][a],a===n?'green':'')+(F.moves[e.id].extra?' '+badge('Proposed'):'')+'<p>'+actName(e)+'</p><strong>'+F.moves[e.id].title+'</strong><p>'+requirements[e.id]+'</p><small>'+F.moves[e.id].visual+' · '+F.moves[e.id].sound+' · '+F.moves[e.id].pulse+' ms</small>'+reversal(e.i,{next:G.states[e.j]})+btn('inspect'+e.i,e.i===run.i?'Current state':'Example #'+e.i)+'</article>'
 }).join('')+'</div>'
}
const requirements={
 crack:'Strike the exposed stone shell with the pickaxe.',charcoal:'Touch coal powder to the polished chest.',takeCoal:'Return the coal ghost to the chest.',takeGold:'Return the nugget ghost to the chest.',takeMelt:'Return the crucible ghost to the chest.',sprinkle:'Touch loose gold powder to the polished chest.',drip:'Touch a retrieved crucible of molten gold to the polished chest.',petrify:'Water restores the stone shell around bare wood.',
 shatter:'Strike an intact empty mold.',spill:'Strike the mold before the casting cools.',repair:'Strike the broken ceramic before casting or cooling.',
 burn:'Stone with at least one layer.',grow:'Stone below six layers.',wash:'Blackened chest outside the furnace.',strip:'Bare wood in the furnace. No coal required.',restore:'Closed metal chest inside the furnace.',insert:'Empty hearth and bare wood or closed metal.',remove:'Chest ghost meets the occupied furnace.',dock:'Empty hearth. A full pot of water cleans soot first.',lift:'Crucible ghost meets its furnace.',scrub:'Soot on the furnace exterior.',
 crushCoal:'Intact coal rock.',crushGold:'Intact gold nugget.',joinCoal:'Unlit powder on AR 5.',joinGold:'Loose powder on AR 6.',light:'Loose black coal or loaded coal without a heatable object.',dim:'Glowing coal without a heating action.',quench:'Loose glowing coal.',fuel:'Coal powder, black or glowing.',unfuel:'Loaded coal ghost meets furnace.',fill:'Empty pot outside the furnace.',dry:'Water in the pot. Use the furnace when docked.',load:'Loose gold and empty pot in hand.',unload:'Gold ghost meets powder in a retrieved pot.',melt:'Powder in docked crucible and coal loaded.',unmelt:'Docked crucible holding molten gold.',rinse:'Dirty empty mold.',dust:'Clean mold before casting.',cast:'Molten gold in hand and clean mold.',uncast:'Hot casting and empty pot in hand.',cool:'Hot casting.',reheat:'Cooled casting still in mold.',release:'Cooled casting in mold.',replace:'Released key outside the lock. Strike the key and shards on AR 8 again.',shine:'Dirty released key.',unlock:'Shiny key and shiny chest outside furnace.',close:'Inserted key ghost meets open chest.'
}
for(const [id,m] of Object.entries(F.moves))if(id.startsWith('pour'))requirements[id]='Water in hand. '+requirements[id==='pourClean'?'rinse':id[4].toLowerCase()+id.slice(5)]
const roles=['Burn or grow vegetation. Break stone, strip wood in the furnace, wash, then unlock.','Burn leaves, ignite coal, heat the furnace or steam water away.','Grow, rinse, fill, cool or quench.','One hearth for a chest or pot, plus a separate coal grate.','Break the exposed stone shell. Crush either mineral or strike the cooled mold.','Crush into coal powder. Write in black on the chest, reclaim, then fuel the furnace.','Crush into gold powder. Write in gold on the chest, reclaim, then load the crucible.','Drip molten gold onto the polished chest before casting.','Clean, cast, cool and strike. This marker now carries the key.']
const idle=['Leaves cover the engraving','Pilot flame flickers','Water arcs into the basin','Glowing coal feeds the flames','Edge catches light','Black facets glint','Gold facets shimmer','Rim gleams','Dirt covers the recess']
function field(){
 return '<section><h2>Nine physical markers</h2><p>Each marker controls a virtual object. A ghost shows where a transferred object belongs. Touch its container to retrieve it. Only separate markers can make contact.</p><div class="tiles">'+roles.map((text,i)=>'<article>'+icon(i)+badge(mark(i))+'<h3>'+F.names[i]+'</h3><strong>'+F.places[i]+'</strong><p>'+text+'</p><small>Idle · '+idle[i]+'</small></article>').join('')+'</div></section>'+
 '<section><h2>Clue route</h2><p>All eight clues appear on the chest. Coal powder, gold powder and molten gold stay on the lid until the same marker touches the chest again. Use the crucible ghost to retrieve molten gold. Water restores the shell on bare wood. The journal retains previous clues.</p>'+[2,4,3,5,6,7,8,9].map(i=>'<p>'+F.source[i]+' → <strong>'+F.places[i]+'</strong> '+'</p>').join('')+
 '</section><section><h2>Design additions</h2><p>The lighter can strip bare wood inside the furnace without coal. Soot is cosmetic and never blocks a second firing. The mold starts dirty. A second rinse before casting reverses cleaning. Spent coal remembers its heat for reverse smelting.</p><p>Water in the pot can substitute for the fountain on several objects. Fire reverses cooling. The ceramic mold crumbles when struck. Strike the shards again to restore it, including any spilled gold or released key. Washing the key or chest can be undone by reversing extraction or stripping and repeating it.</p><p>A red rim and a collision sound indicate that contact had no effect. Reversals show a double left arrow.</p></section>'
}
function feedback(){
 const preview=(id,label)=>audio?btn('play-'+id,'▶ '+label):''
 return '<section><h2>Feedback catalog</h2><p>Idle objects are silent. A collision with no effect turns the rim red and gives a short knock without vibration. Separate the objects to try again.</p>'+
   (audio?preview('collision','No effect')+preview('appear','Appear')+preview('fold','Fold'):'<p>Open design.html through the development server for audio previews.</p>')+
   '<div class="tiles">'+Object.values(F.moves).map(m=>'<article>'+describe(m)+'<p>'+requirements[m.id]+'</p>'+preview(m.id,'Listen')+'</article>').join('')+'</div></section>'
}
function inspect(i){
 const s=G.states[i]
 const raw=Object.keys(axes).map(k=>axes[k]+' · '+F.labels[k][s[k]]).join('<br>')
 show('<h2>State #'+i+'</h2>'+F.targets.map(k=>'<p>'+title(k,s)+'</p>').join('')+'<details><summary>Underlying properties</summary>'+raw+'</details><h3>Available actions</h3>'+G.edges[i].map(e=>'<p>'+actName(e)+' → '+F.moves[e.id].title+'</p>').join('')+btn('jump'+i,'Load in sandbox','gold'))
}
function checks(){
 return '<section><h2>Reachability audit</h2><p>Computed in this browser from all reachable physical states. Journal entries, presentation and marker discovery are excluded from the state count.</p><div class="tiles">'+[[G.states.length,'Reachable states'],[G.checks,'Contacts checked both ways'],[G.pairs.size,'Marker pairs'],[G.edges.flat().length,'State-changing contacts'],[[...G.pairs.values()].reduce((n,m)=>n+m.size,0),'Distinct matrix entries'],[G.used.size,'Action types exercised'],[G.win.size,'Can reach victory'],[G.reset.size,'Can return to start']].map(([v,k])=>'<article><h2>'+fmt(v)+'</h2>'+k+'</article>').join('')+'</div><p>'+ (G.errors.length?G.errors.join(' · '):'Passed · Ownership, containment, deterministic contacts, save round trips, discovery route and recovery without Undo.')+'</p><h3>Inspect a state</h3><p>Current state #'+run.i+' · Enter 0–'+(G.states.length-1)+'</p><input id="num" type="number" min="0" max="'+(G.states.length-1)+'" value="'+run.i+'"> '+btn('check','Inspect')+'</section>'
}
function render(){
 $('health').textContent=G.errors.length?'⚠ Check rules':'✓  '+fmt(G.states.length)+' states verified'
 document.querySelector('nav').innerHTML=views.map(v=>'<button data-view="'+v+'" class="'+(view===v?'active':'')+'">'+v+'</button>').join('')
 $('mode').innerHTML=view===views[0]?btn('discovery','Discovery',sandbox?'':'active')+btn('sandbox','Sandbox',sandbox?'active':''):''
 $('app').innerHTML=[simulator,graph,matrix,field,feedback,checks][views.indexOf(view)]()
 if(view===views[1])showNode(node)
}
document.addEventListener('click',event=>{
 const el=event.target.closest('button')
 if(!el)return
 if(el.dataset.view){view=el.dataset.view;node=null;render();return}
 const cmd=el.dataset.do
 if(!cmd)return
 const n=Number(cmd.match(/\d+$/)?.[0])
 if(cmd.startsWith('play-'))return listen(cmd.slice(5))
 if(cmd.startsWith('inspect'))return inspect(n)
 if(cmd.startsWith('jump')){
   $('details').close();switchMode(true);view=views[0];update({i:n,mask:F.allMarkers},'Loaded state #'+n)
 }else if(cmd.startsWith('pair')){
   pair=cmd.slice(4);left=right='';render();$('results').scrollIntoView({block:'start'});return
 }else if(cmd.startsWith('find'))discover(n)
 else if(cmd.startsWith('pick')){
   $('details').close()
   picked=picked.includes(n)?picked.filter(i=>i!==n):[...picked,n].slice(-2)
 }else switch(cmd){
 case 'clear':picked=[];break
 case 'apply':perform(...picked);break
 case 'hint':{const e=G.guide(run.i,mask(),run.seen);perform(e.a,e.b);break}
 case 'undo':case 'redo':{
   const [from,to]=cmd==='undo'?[past,future]:[future,past]
   if(!from.length)return
   to.push(run);run=from.pop();picked=[];save();break
 }
 case 'reset':
   if(!confirm('Reset this mode and clear its history?'))return
   run=fresh();past=[];future=[];picked=[];save();break
 case 'history':return show('<h2>Recent contacts</h2>'+(run.log.map(v=>'<p>'+v+'</p>').join('')||'<p>No contacts yet.</p>'))
 case 'discovery':case 'sandbox':switchMode(cmd==='sandbox');break
 case 'check':if(G.states[$('num').value])inspect(Number($('num').value));return
 }
 render()
})
document.addEventListener('change',e=>{
 const {id,value}=e.target
 if(id==='axis'){axis=value;node=null}
 else if(id==='left')left=value
 else if(id==='right')right=value
 else return
 render()
})
for(const event of ['mouseover','focusin','click'])document.addEventListener(event,e=>{
 const value=e.target.dataset.node
 if(value!==undefined&&+value!==node)showNode(+value)
})
save();render()
