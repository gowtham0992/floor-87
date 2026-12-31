import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {squall} from './weather.mjs'
import {caller} from './caller.mjs'
import {heist} from './theft.mjs'
import {setupMaterials} from './materials.mjs'
import {fresh} from './route.mjs'
import {rand} from './suites.mjs'
import {readFile} from 'node:fs/promises'

test('rain initializes and stays finite at both ends of the flight',()=>{
 const scene=new T.Scene(),tick=squall(scene,rand(7))
 for(const time of [0,.001,4,10.45]){
   tick({t:time},time,false)
   const uniforms=scene.children[0].material.uniforms
   assert.ok(Object.values(uniforms).every(u=>Number.isFinite(u.value)))
 }
})
test('each vertex on the real runner has unit weight and a valid joint',async()=>{
 const file=await readFile(new URL('../public/agent.glb',import.meta.url))
 const json=JSON.parse(file.subarray(20,20+file.readUInt32LE(12)).toString())
 const prim=json.meshes[0].primitives[0]
 const v=json.accessors[prim.attributes.POSITION],view=json.bufferViews[v.bufferView]
 const start=28+file.readUInt32LE(12)+(view.byteOffset||0)+(v.byteOffset||0)
 const buf=new Float32Array(file.buffer,file.byteOffset+start,v.count*3)
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.BufferAttribute(buf,3))
 const actor=caller(new T.Scene(),{geometry:geo,material:{map:new T.Texture()}})
 const skin=actor.body.children[0],idx=geo.attributes.skinIndex.array,w=geo.attributes.skinWeight.array
 for(let i=0;i<idx.length;i+=4){
    assert.ok(idx[i]<skin.skeleton.bones.length&&idx[i+1]<skin.skeleton.bones.length)
    assert.ok(Math.abs(w[i]+w[i+1]-1)<.00001)
 }
 for(const t of [.1,.85,1.55,1.97])for(const run of [false,true]){
   actor.pose(t,run);actor.body.updateMatrixWorld(true);skin.computeBoundingBox()
   assert.ok(Number.isFinite(skin.boundingBox.max.y))
   assert.ok(skin.boundingBox.min.y>-.21)
 }
})
test('theft scene initializes and frames both landscape and portrait',()=>{
 const canvas={getContext:()=>({fillText(){}})}
 globalThis.document={createElement:()=>canvas}
 try{
   const material=setupMaterials({})
   const bank=heist({clock:{value:0},power:{value:0}},material.sky,material.skyline,new T.Texture())
   const s=fresh();s.case=true
   for(const u of [0,.9,1.55,4,5.7,8,10.4])for(const aspect of [.46,1.78]){
     s.t=u
     const {cam,ext}=bank.update(s,aspect,aspect<1)
     assert.equal(ext,u>=1.54&&u<5.68)
     assert.ok(cam.matrixWorld.elements.every(Number.isFinite))
   }
 }finally{delete globalThis.document}
})
