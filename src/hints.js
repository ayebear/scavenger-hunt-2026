// Breadth-first search only through cards whose locations the player knows.
// Stop at the next undiscovered inscription, then at the open chest.
export function hint(state,seen){
  if(state.chest===9)return Forge.places[9]
  const cards=[0,1,...seen.filter(id=>id<9)]
  const visited=new Set([Forge.key(state)])
  const queue=[{s:state}]
  for(const {s,first} of queue){
    for(const a of cards)for(const b of cards){
      if(a>=b)continue
      const {next}=Forge.contact(s,a,b)
      if(!next)continue
      const key=Forge.key(next)
      if(visited.has(key))continue
      visited.add(key)
      const clue=Forge.chestClue(next)
      const pair=first||[a,b]
      if(clue&&(!seen.includes(clue)||clue===9)){
        return 'Try '+pair.map(i=>Forge.name(state,i)+' (AR '+i+')').join(' + ')+'.'
      }
      queue.push({s:next,first:pair})
    }
  }
  return 'Look for a ghost and return it to the object holding its material.'
}
