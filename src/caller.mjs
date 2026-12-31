// Skin the measured Blender export in its neutral pose. Native units are
// fractions of total height. Forward is -Z in the game.
import * as T from 'three'
import {ease,clamp} from './route.mjs'
export function caller(scene,source){
 const geometry=source.geometry
 geometry.rotateY(Math.PI)
 const bones=[]
 function joint(parent,x,y,z){
   const b=new T.Bone()
   b.position.set(x,y,z)
   if(parent){b.position.sub(parent.userData.rest);parent.add(b)}
   b.userData.rest=new T.Vector3(x,y,z)
   b.userData.id=bones.length;bones.push(b)
   return b
 }
 const pelvis=joint(null,0,.529,.004)
 const spine=joint(pelvis,0,.584,0)
 const chest=joint(spine,0,.731,.009)
 const head=joint(chest,0,.863,.01)
 const sides=[-1,1].map(k=>{
   const upper=joint(chest,.105*k,.802,.013)
   const fore=joint(upper,.17*k,.674,.011)
   const palm=joint(fore,.205*k,.538,-.015)
   const thigh=joint(pelvis,.053*k,.512,.012)
   const calf=joint(thigh,.086*k,.278,.021)
   const shoe=joint(calf,.099*k,.068,.046)
   return {k,upper,fore,palm,thigh,calf,shoe}
 })
 const p=geometry.attributes.position,ids=new Uint16Array(p.count*4),weights=new Float32Array(p.count*4)
 for(let i=0;i<p.count;i++){
   const x=Math.abs(p.getX(i)),y=p.getY(i),leg=sides[Number(p.getX(i)>0)]
   const pair=(parent,child,f)=>{
     ids[i*4]=parent.userData.id;ids[i*4+1]=child.userData.id
     weights[i*4]=1-f;weights[i*4+1]=f
   }
   const seam=clamp(.105+(.763-y)*.39,.088,.137)
   if(y>.418&&y<.878&&x>seam-.006){
     if(y>.739)pair(chest,leg.upper,ease(seam-.006,seam+.029,x)*(1-ease(.81,.866,y)))
     else if(y>.588)pair(leg.fore,leg.upper,ease(.628,.708,y))
     else pair(leg.palm,leg.fore,ease(.506,.56,y))
   }else if(y>.812)pair(chest,head,ease(.835,.897,y))
   else if(y>.66)pair(spine,chest,ease(.667,.792,y))
   else if(y>.545)pair(pelvis,spine,ease(.55,.663,y))
   else if(y>.387)pair(leg.thigh,pelvis,Math.max(ease(.441,.541,y),(1-ease(.006,.042,x))*ease(.393,.47,y)))
   else if(y>.165)pair(leg.calf,leg.thigh,ease(.225,.328,y))
   else pair(leg.shoe,leg.calf,ease(.04,.117,y))
 }
 geometry.setAttribute('skinIndex',new T.Uint16BufferAttribute(ids,4))
 geometry.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
 const suit=new T.MeshStandardMaterial({map:source.material.map,roughness:.71,metalness:.055})
 suit.map.anisotropy=4
 suit.onBeforeCompile=shader=>{
   shader.vertexShader='varying float restY;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nrestY=position.y;')
   shader.fragmentShader='varying float restY;\n'+shader.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor=mix(.65,.28,smoothstep(.87,.91,restY));')
   shader.fragmentShader=shader.fragmentShader.replace('#include <colorspace_fragment>',`
    float rim=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
    vec3 finish=gl_FragColor.rgb+.081*rim*vec3(.87,.79,.64);
    gl_FragColor.rgb=pow(finish/(.77+.41*finish),vec3(.46));
   `)
 }
 const mesh=new T.SkinnedMesh(geometry,suit)
 mesh.frustumCulled=false
 mesh.add(pelvis);mesh.bind(new T.Skeleton(bones));mesh.scale.setScalar(1.87)
 const body=new T.Group();body.add(mesh);scene.add(body)
 const sky=new T.HemisphereLight(0xe7f2ff,0xb09786,1.55)
 const sun=new T.DirectionalLight(0xffca94,4.4);sun.position.set(6,4,-4)
 const back=new T.DirectionalLight(0xb4dfff,3.7);back.position.set(-2,2,4)
 scene.add(sky,sun,back)
 const contact=new T.Mesh(new T.PlaneGeometry(2.2,1.52),new T.ShaderMaterial({transparent:true,depthWrite:false,
 uniforms:{alpha:{value:1}},vertexShader:'varying vec2 st;void main(){st=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'varying vec2 st;uniform float alpha;void main(){gl_FragColor=vec4(.012,.019,.024,alpha*exp(-dot(st,st)*19.));}'}))
 contact.rotation.x=-Math.PI/2;scene.add(contact)
 function pose(t,run,x){
   const a=t*11.7,b=Math.sin(a),touch=ease(1.13,1.96,t)
   const turn=ease(.83,1.83,t)
   body.rotation.y=run?-.27*turn:1.52+.56*turn
   pelvis.rotation.y=run?b*.135:.17
   spine.rotation.set(run?-.17:-.74+.43*touch,run?-.19*b:.12,.02)
   chest.rotation.set(run?-.1:-.19,run?-.26*b-.23*turn:-.05,run?.035*b:-.31)
   head.rotation.set(run?.178:.69-.32*touch,run?.08*b-.58*turn:.12+.29*turn,0)
   for(const {k,upper,fore,palm,thigh,calf,shoe} of sides){
     const q=k*b,lift=(1+k*Math.cos(a))*.5
     upper.rotation.set(run?-.83*q-.22:1.55+.59*k-.21*touch,run?k*.12:k*.19,k*(run?-.21:.24),'YXZ')
     fore.rotation.set(run?1.41-.27*q:.52+k*.26,-.24*k,-.16*k)
     palm.rotation.set(run?.24:-.27,0,.09*k)
     thigh.rotation.set(run?.35+.79*q:-.21+.96*k+touch*.79,0,k*(run?-.092:.116),'YXZ')
     calf.rotation.x=run?-.22-1.55*lift*lift:-.97-k*.46-touch*.23
     shoe.rotation.x=run?-.35*lift:-.48+touch*.28
   }
   if(run)body.position.y=.022+.063*b*b
   contact.position.set(body.position.x-.23,.019,body.position.z+.12)
   contact.material.uniforms.alpha.value=(run?.57:.48*touch)
   contact.visible=true
 }
 return {body,pose,contact}
}
