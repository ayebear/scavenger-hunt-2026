// Enumerate only physical states. Visibility, journal and undo history are orthogonal.
function explore(F){
 const states=[],index=new Map(),edges=[],incoming=[],pairs=new Map(),used=new Set(),errors=[]
 let checks=0
 const check=(ok,msg)=>{if(!ok&&errors.length<20) errors.push(msg)}
 function add(s){
   const k=F.key(s)
   if(index.has(k)) return index.get(k)
   const i=states.length
   index.set(k,i);states.push(s);incoming.push([]);edges.push([])
   return i
 }
 add(F.start)
 for(const [i,s] of states.entries()){
   const {gold:g,coal:f,bay:b,chest:c}=s
   check((!s.writing||c===8&&b!==1)&&(g<6||s.broken)&&!(g===5&&s.broken),'Surface or mold at '+i)
   check(Object.entries(s).every(([k,v])=>F.labels[k][v]) &&
     (g>=3)===(f===3) && (g===8)===(c===9) && (!s.glow||f!==0) &&
     !(s.water&&(g===2||g===3)) && (g<4||s.clean) && (b!==1||[10,7,8].includes(c)), 'Ownership at '+i)
   check(F.key(JSON.parse(JSON.stringify(s)))===F.key(s),'Round trip '+i)
   const ids=F.targets,held=F.lender(s)
   if(held!==null){
     check((held===5&&f===1)||(held===6&&g===1)||(held===7&&g===3&&b!==2),'Lettering owner '+i)
     const back=F.contact(s,0,held)
     check(back.next&&F.key(back.next)===F.key({...s,writing:0}),'Ghost retrieval '+i)
   }
   const descriptions=ids.map(id=>F.name(s,id)+' · '+F.status(s,id))
   for(const a of ids) for(const z of ids){
     if(a>=z)continue
     checks++
     const before=F.key(s),r=F.contact(s,a,z)
     check(before===F.key(s)&&JSON.stringify(r)===JSON.stringify(F.contact(s,z,a)),'Contact conflict '+i)
     check(r.id?F.moves[r.id]&&r.next&&F.key(r.next)!==before:r.visual&&r.sound&&!r.next,'Incomplete reaction '+i)
     if(held!==null&&(a===0||a===held||z===held)&&!(a===0&&z===held))
       check(r.blocked&&!r.next,'Ghost bypass '+i)
     if(r.id){
       if(F.chestClue(r.next)!==F.chestClue(s))check(a===0,'Non-chest reveal at '+i)
       if(['charcoal','sprinkle','drip'].includes(r.id)){
         check(s.gold===r.next.gold&&s.coal===r.next.coal,'Clue consumed ore')
         check(F.chestClue(r.next)===({charcoal:6,sprinkle:7,drip:8})[r.id],'Wrong inscription')
       }
       const j=add(r.next), e={a,b:z,id:r.id,i,j}
       edges[i].push(e);incoming[j].push(e);used.add(r.id)
     }
     // Preserve states with identical labels but different context-sensitive outcomes.
     const p=a+'-'+z
     if(!pairs.has(p))pairs.set(p,new Map())
     const left=descriptions[a],right=descriptions[z]
     const sig=[left,right,r.id||r.visual].join('|')
     if(!pairs.get(p).has(sig)) pairs.get(p).set(sig,{i,a,b:z,left,right})
   }
 }
 check(pairs.size===36,'Marker pairs')
 for(const id in F.moves)check(used.has(id),'Unreachable '+id)
 // Reverse BFS from each goal proves reachability without relying on UI undo.
 function paths(goal,stopAt){
   const queue=[],route=new Map()
   states.forEach((s,i)=>{if(goal(s)){queue.push(i);route.set(i,null)}})
   for(const j of queue) {
     if(route.has(stopAt)) break
     for(const e of incoming[j])if(!route.has(e.i)){
       route.set(e.i,e);queue.push(e.i)
     }
   }
   return route
 }
 // Regression cases exercise alternative paths that the shortest solution skips.
 function scenario(steps){
   let s=F.start
   for(const [a,b,id] of steps){
     const r=F.contact(s,a,b)
     check(id===r.id,'Expected '+id+' for '+a+' / '+b)
     s=r.next||s
   }
   return s
 }
 const coal=[4,5,'crushCoal'],gold=[4,6,'crushGold']
 scenario([coal,[1,5,'light'],[1,5,'dim'],[1,5,'light'],[2,7,'fill'],[5,7,'pourQuench'],[4,5,'joinCoal']])
 scenario([[2,7,'fill'],[0,7,'pourGrow'],[2,7,'fill'],[7,8,'pourClean'],[2,8,'dust']])
 scenario([[4,8,'shatter'],[4,8,'repair']])
 const melt=[gold,coal,[3,5,'fuel'],[6,7,'load'],[3,7,'dock'],[1,3,'melt'],[3,7,'lift']]
 const cast=[...melt,[2,8,'rinse'],[7,8,'cast']]
 scenario([...cast,[4,8,'spill'],[4,8,'repair'],[2,8,'cool'],[4,8,'release']])
 const recovered=scenario([...cast,[2,8,'cool'],[4,8,'release'],[2,8,'shine'],
   [4,8,'replace'],[1,8,'reheat'],[7,8,'uncast'],[3,7,'dock'],[1,3,'unmelt'],
   [3,7,'lift'],[6,7,'unload'],[3,5,'unfuel'],[4,5,'joinCoal'],[4,6,'joinGold'],[2,3,'scrub'],[2,8,'dust']])
 check(F.key(recovered)===F.key(F.start),'Forge reversal')
 const win=paths(s=>s.chest===9),reset=paths(s=>F.key(s)===F.key(F.start))
 check(win.size===states.length,'Stranded states')
 check(reset.size===states.length,'Irreversible states')
 // Display actual shortest physical reversals, including any prerequisite actions.
 function reverse(i,j){
   const route=paths(s=>s===states[i],j), result=[]
   while(j!==i&&route.has(j)){
     const e=route.get(j)
     result.push(e); j=e.j
   }
   return result
 }
 function guide(i,mask,seen=0){
   for(let k=2;k<F.names.length;k++)if((seen>>k&1)&&!(mask>>k&1))return {found:k}
   if(mask===F.allMarkers)return win.get(i)
   const queue=[i],first=new Map([[i,null]])
   for(const j of queue){
     const found=F.clues(states[j],mask).find(k=>k<F.names.length&&!(mask>>k&1))
     if(found!==undefined)return first.get(j)||{found}
     for(const e of edges[j])if(!first.has(e.j)&&(mask>>e.a&1)&&(mask>>e.b&1)){
       queue.push(e.j);first.set(e.j,first.get(j)||e)
     }
   }
 }
 const reveals=[]
 let i=0,mask=3
 for(let n=0;n<100&&states[i].chest!==9;n++){
   const e=guide(i,mask)
   if(!e)break
   if(e.found!==undefined){
     check(F.chestClue(states[i])===e.found,'Clue outside chest')
     reveals.push(e.found)
     mask|=1<<e.found
   }
   else i=e.j
 }
 check(mask===F.allMarkers&&F.chestClue(states[i])===9&&reveals.join()==='2,4,3,5,6,7,8','Discovery route')
 return {states,index,edges,pairs,checks,errors,win,reset,guide,used,reverse}
}
