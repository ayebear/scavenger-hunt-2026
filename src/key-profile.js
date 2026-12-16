// Same perimeter for the cavity, casting, loose key and printed silhouette.
const neck=Math.asin(.045/.18)
export const perimeter=Array.from({length:41},(_,i)=>{
  const a=neck+(Math.PI-neck)*2*i/40
  return [-.25+.18*Math.cos(a),.18*Math.sin(a)]
})
perimeter.push([.15,-.045],[.15,-.14],[.235,-.14],[.235,-.045],
  [.34,-.045],[.34,-.19],[.43,-.19],[.43,.045])
export const bow={x:-.25,r:.1}
