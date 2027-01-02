// All dimensions are metres. Each wing uses a local x axis along its facade
// and z pointing away from the centre spot.
export const turn=2*Math.PI/5, slope=Math.tan(turn/2)
export const wings=[
 ['Main atrium','Inbox','Reception'],
 ['Dressing room','Squad','Manage squad'],
 ['Performance lab','Shop','Training programmes'],
 ['Tactics suite','Tactics','Set tactics'],
 ['Trophy gallery','History','Records hall']
]
export function local(x,z,i){let a=turn*i;return [x*Math.cos(a)-z*Math.sin(a),x*Math.sin(a)+z*Math.cos(a)]}
export function gate(i,d=80){return [Math.sin(turn*i)*d,Math.cos(turn*i)*d]}
export function zone(x,z){
 let wing=0,depth=z,across=x
 for(let i=1;i<5;i++){let [u,v]=local(x,z,i);if(v>depth){wing=i;depth=v;across=u}}
 return {wing,depth,across:Math.abs(across)}
}
export function venueWalls(x,z,r=.32){
 const {depth:d,across:u,wing}=zone(x,z)
 if(d>149-r)return true
 if(d<64-r||d>90+r)return false
 // A continuous tunnel through each wing, broadening into a staffed lobby.
 if(u>3.8-r&&(d>89-r||d<73+r))return true
 if(u>14-r)return true
 if(u>10.6-r&&d>74-r&&d<88+r)return true
 if(wing===0&&u>5-r&&u<9+r&&d>79-r&&d<81+r)return true
 if(wing>0&&u>5-r&&u<9+r&&d>76-r&&d<86+r)return true
 return false
}
export function location(x,z){
 const {wing,depth,across}=zone(x,z)
 if(depth>90)return ['Founders plaza','Campus','Campus map']
 if(depth>=73&&across<14)return wings[wing]
 if(depth>=64)return ['Players’ tunnel','League','Match centre']
 if(Math.abs(x)<34&&Math.abs(z)<52.5)return ['First team pitch','shoot','Penalty practice']
 return ['Touchline','League','Match centre']
}
