import test from 'node:test'
import assert from 'node:assert/strict'
import {gate,venueWalls,location,wings} from '../core/venue.js'
test('five continuous ground-level routes from plaza to centre',()=>{
 for(let i=0;i<5;i++){
  for(let r=115;r>=0;r-=.25)assert(!venueWalls(...gate(i,r)))
  assert.equal(location(...gate(i,81))[0],wings[i][0])
 }
 assert(venueWalls(8,90));assert(venueWalls(-7,80))
 assert(!venueWalls(4,80));assert.equal(location(0,0)[1],'shoot')
})
test('105 by 68 pitch and run-off are clear of architecture',()=>{
 for(let x=-35;x<=35;x++)for(let z=-54;z<=54;z++)assert(!venueWalls(x,z))
})
import {suiteWall,buyHome,houseWalls,entries} from '../core/venue.js'
import {piece} from '../core/land.js'
import {site,stats} from '../core/game.js'
test('sky terrace is reachable and purchase pays only once',()=>{
 const s=site(7)
 assert(!buyHome(s))
 s.cash=251000
 let before=stats(s).revenue
 assert(buyHome(s));assert.equal(s.cash,1000);assert(!buyHome(s))
 assert.equal(stats(s).revenue,before+2000)
 for(let z=83;z>65;z-=.05)assert(!suiteWall(0,z))
 assert(suiteWall(0,64));assert(suiteWall(-10,71))
})
test('the door stays open through all four building rotations',()=>{
 for(let k of Object.keys(entries))for(let r=0;r<4;r++){
 let p=piece(k,0,0,r),walls=houseWalls(p)
 for(let d=0;d<=12;d+=.15){
 let x=d*Math.sin(Math.PI*r/2),z=d*Math.cos(Math.PI*r/2)
 assert(!walls.some(([l,t,u,v])=>x>l-.4&&x<u+.4&&z>t-.4&&z<v+.4))
 }}
})
