import {test} from 'node:test'
import assert from 'node:assert/strict'
import {pilot,run,step,frame,spine,fresh,hinges,warp} from './route.mjs'
function play(fn){
 const s=fresh(),events=[]
 while(!s.done&&s.t<80){fn(s,v=>events.push(v));run(s,step,0,v=>events.push(v))}
 return {s,events}
}
test('all six bends and four laser gaps and docking are reachable',()=>{
 const {s,events}=play(pilot)
 assert.equal(s.done,'won');assert.equal(s.stress,0);assert.ok(s.docked);assert.equal(s.clear,6);assert.ok(s.case)
 assert.equal(events.filter(x=>x==='dodge').length,4)
 assert.equal(events.filter(x=>x==='break').length,9)
})
test('the heist is repeatable and needs input',()=>{
 assert.deepEqual(play(pilot),play(pilot));assert.equal(play(()=>{}).s.done,'lost')
})
test('holding the same fold does not spend the next one',()=>{
 const s=fresh();for(let i=0;i<450;i++){warp(s);run(s,step,0)}
 assert.equal(s.hinge,1);assert.equal(s.clear,1);assert.equal(s.charged,false)
})
test('bends stay continuous and unit length on the walking surface',()=>{
 const b=spine(hinges.map(()=>1))
 for(let i=0;i<360;i+=.25){
  const a=frame(b,i),z=frame(b,i+.25)
  assert.ok(Math.abs(Math.hypot(z.z-a.z,z.y-a.y)-.25)<.00004)
  assert.ok(Math.abs(a.cs*a.cs+a.sn*a.sn-1)<.0001)
 }
 assert.ok(frame(b,47).sn>.99);assert.ok(frame(b,235).cs<-.99)
})
test('failing to answer the phone fails the heist',()=>{
 const {s}=play((state,emit)=>{if(state.d<166||state.d>181)pilot(state,emit)})
 assert.equal(s.done,'empty')
})

test('missing the receiving bay costs one strike, then returns to the route',()=>{
 const {s,events}=play((s,n)=>{pilot(s,n);if(s.case&&s.d<196)s.target=-4})
 assert.equal(s.stress,1);assert.equal(s.done,'won');assert.equal(s.docked,false)
 for(const event of ['phone','launch'])assert.equal(events.filter(e=>e===event).length,1)
})
test('the floor only detaches on a fresh action and can dock left',()=>{
 const s=fresh();s.d=174;s.x=3;warp(s);assert.equal(s.case,false)
 s.wait=2.6;warp(s);assert.equal(s.port,-2.85)
 const {launch}=s
 while(s.d===174){warp(s);run(s,step,-1)}
 assert.equal(s.launch,launch);assert.ok(s.docked)
})

test('the return flight replays the actual start and the same shattering window',()=>{
 const {s,events}=play((s,n)=>{pilot(s,n);if(s.t<2.1)s.target=-2.1})
 assert.equal(events.filter(x=>x==='echo').length,2)
 assert.ok(s.replay[153]<-2)
 assert.equal(s.done,'won')
 assert.equal(fresh().replay[153],0)
})

test('phone and bay are reachable on either side using only digital controls',()=>{
 for(const delay of [.62,1.97,2.7,4.42]){
   const s=fresh()
   while(!s.done&&s.t<70){
     let dir=0
     if(s.d===174){
       if(s.wait>delay&&!s.case)warp(s)
       if(s.case&&s.t-s.launch>5.8&&Math.abs(s.target-s.port)>.06)dir=Math.sign(s.port-s.target)
     }else pilot(s)
     run(s,step,dir)
   }
   assert.equal(s.done,'won');assert.equal(s.docked,true)
   assert.equal(s.stress,0);assert.equal(s.port,delay>2.35?-2.85:2.85)
 }
})
test('replay timestamps are finite and terminal states cannot be changed by further input',()=>{
 for(const fn of [pilot,()=>{}]){
  const {s}=play(fn)
  const copy=structuredClone(s)
  for(let i=0;i<10;i++){warp(s);run(s,step,1)}
  assert.deepEqual(s,copy)
  assert.ok(s.replay.every(x=>Number.isFinite(x)&&Math.abs(x)<4.2))
 }
})
