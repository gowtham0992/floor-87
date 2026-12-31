import {caller} from './caller.mjs'
// The first 2 s are recorded at simulation rate. The final flight sees the
// same run from the other side of the glass, including player steering.
import * as T from 'three'
import {ease,clamp,step} from './route.mjs'
import {rand} from './suites.mjs'
const V=(...p)=>new T.Vector3(...p)
export const crossing=d=>(d-356)/8.1
export function fallPosition(t){
 const f=clamp(t/1.99)
 return V(16.2-17.65*f+2.75*ease(1.1,1.99,t),2.73+1.55*f-2.88*f*f,-13.6-2.21*ease(1.11,1.96,t))
}
export function echo(scene,actor){
 const {body,pose,contact}=caller(scene,actor),random=rand(971)
 const shard=new T.BufferGeometry()
 shard.setAttribute('position',new T.Float32BufferAttribute([0,0,0,1,.17,.2,.25,1,0],3))
 const burst=new T.InstancedMesh(shard,new T.MeshBasicMaterial({color:0xc6efff,side:T.DoubleSide,transparent:true,opacity:.4}),235)
 scene.add(burst);burst.frustumCulled=false
 const chunks=Array.from({length:burst.count},()=>[random(),random(),random(),random()])
 const o=new T.Object3D()
 return (s,menu,end)=>{
   const t=end?crossing(s.d):s.t
   body.visible=!menu&&(end||t<2.7)
   burst.visible=body.visible&&t>.965
   contact.visible=false
   if(!body.visible)return
   const fall=fallPosition(t)
   if(end){
     const x=s.replay[Math.min(s.replay.length-1,Math.floor(t/step))]
     body.position.set(x,.046*Math.abs(Math.cos(t*11)),-7.2*t)
   }else{
     body.position.copy(fall).y-=1.41
     body.position.x-=Math.max(0,t-1.99)*8.7
     body.position.z+=Math.max(0,t-1.99)*3.8
   }
   pose(t,end)
   if(!burst.visible)return
   const age=t-.965
   chunks.forEach(([a,b,c,d],i)=>{
     o.position.set(7.43-(.4+a*9)*age,2.75+(b-.5)*2.8+age*(c*4-2)-4.9*age*age,-13.6+(d-.5)*(2+age*6))
     o.rotation.set(d*6+age*10,c*9+age*14,a*5)
     o.scale.setScalar((.027+b*.146)*(1-ease(.53,.99,age)))
     o.updateMatrix();burst.setMatrixAt(i,o.matrix)
   })
   burst.instanceMatrix.needsUpdate=true
 }
}
