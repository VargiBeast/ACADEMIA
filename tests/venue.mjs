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
