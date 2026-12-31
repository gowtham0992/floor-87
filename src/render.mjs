import {echo,crossing,fallPosition} from './echo.mjs'
import {heist} from './theft.mjs'
import {aboard} from './route.mjs'
import {incident} from './props.mjs'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {metropolis,levels,rand} from './suites.mjs'
import {setupMaterials,glassAndPaper,filmPass} from './materials.mjs'
import {spine,frame,clamp,ease,barriers} from './route.mjs'
import {asset} from './asset.mjs'
const V=(...a)=>new T.Vector3(...a)
export async function stage(canvas){
 const renderer=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'})
 renderer.autoClear=false;renderer.info.autoReset=false
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(69,1,.034,800),reflection=camera.clone()
 const tex=new T.TextureLoader()
 const [vista,skin,tiles,aerial,glove,occupied,agent,car]=await Promise.all([tex.loadAsync(asset('sky.jpg')),tex.loadAsync(asset('facade.jpg')),tex.loadAsync(asset('surface.jpg')),tex.loadAsync(asset('aerial.jpg')),new GLTFLoader().loadAsync(asset('hand.glb')),tex.loadAsync(asset('occupied.jpg')),new GLTFLoader().loadAsync(asset('agent.glb')),new GLTFLoader().loadAsync(asset('sedan.glb'))])
 tiles.anisotropy=4;skin.anisotropy=4
 const data=new T.DataTexture(new Float32Array(8192),2048,1,T.RGBAFormat,T.FloatType)
 data.needsUpdate=true
 const target=new T.WebGLRenderTarget(4,4,{samples:2,depthTexture:new T.DepthTexture(4,4)}),mirror=new T.WebGLRenderTarget(4,4)
 const sun=V(.51,.254,-1).normalize()
 const uni={aerial:{value:aerial},vista:{value:vista},skin:{value:skin},tiles:{value:tiles},sun:{value:sun},clock:{value:0},path:{value:data},power:{value:0},eye:{value:camera.position},dist:{value:0},mirror:{value:0},reflected:{value:null},refl:{value:new T.Matrix4()}}
 const mat=setupMaterials(uni),sky=new T.Mesh(new T.SphereGeometry(590,48,28),mat.sky)
 sky.renderOrder=-1000;sky.frustumCulled=false;scene.add(sky)
 const sedan=car.scene.children[0]
 const offices=levels(scene,mat.route,sedan,uni),bits=incident(scene,data)
 metropolis(scene,mat.skyline);glassAndPaper(scene,uni,rand(461))
 const actor=agent.scene.children[0]
 const updateEcho=echo(scene,actor)
 const armScene=new T.Scene(),armCamera=new T.PerspectiveCamera(55,1,.01,6)
 const hand=glove.scene.children[0]
 const original=hand.material
 hand.material=new T.MeshStandardMaterial({map:original.map,roughness:.67,metalness:.082})
 // The main scene encodes display-referred colour into the offscreen target.
 hand.material.onBeforeCompile=program=>{
   program.vertexShader=program.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n gl_Position.z=-.95*gl_Position.w+.004*gl_Position.z;')
   program.fragmentShader=program.fragmentShader.replace('#include <colorspace_fragment>','gl_FragColor.rgb=pow(clamp(gl_FragColor.rgb,0.,1.),vec3(.59));')
 }
 const hot=new T.DirectionalLight(0xffc28c,5.3);hot.position.set(2,3,-2)
 armScene.add(hand,hot,new T.HemisphereLight(0xddeaff,0x4d4652,3.75))
 occupied.anisotropy=4
 const theft=heist(uni,mat.sky,mat.skyline,occupied)
 const pass=filmPass(target.texture)
 let rate=1,avg=0,frames=0
 function resize(){
   const w=canvas.clientWidth,h=canvas.clientHeight
   const r=Math.min(1.65,devicePixelRatio,Math.sqrt((w<670?850000:1720000)/(w*h)))*rate
   renderer.setPixelRatio(r);renderer.setSize(w,h,false)
   target.setSize(canvas.width,canvas.height);mirror.setSize(canvas.width*.44|0,canvas.height*.44|0)
   camera.aspect=armCamera.aspect=w/h
   camera.updateProjectionMatrix();armCamera.updateProjectionMatrix()
   pass.uniforms.stepSize.value.set(1/canvas.width,1/canvas.height)
 }
 const ro=new ResizeObserver(resize);ro.observe(canvas);resize()
 const up=V(),focus=V(),gaze=V(),glare=V(),base=V(),shift=V()
 let lastBend=''
 function draw(s,{clock=s.t,menu=false,quiet=false,px=0,py=0,dt=0,scrub=null}={}){
   const t=clock,end=!menu&&s.d>=356,station=menu?12:end?11:s.d
   const section=!menu&&aboard(s)
   const bend=menu?[scrub??(.82+.148*Math.sin(clock*.53)),0,0,0,0,0]:end?[ease(.64,2.16,crossing(s.d)),0,0,0,0,0]:s.bend
   const key=bend.join(',')
   if(key!==lastBend){
    data.image.data.set(spine(bend));data.needsUpdate=true;lastBend=key
   }
   const f=frame(data.image.data,station)
   const p=frame(data.image.data,station,1.63)
   const next=frame(data.image.data,station+9,1.64)
   const crazy=quiet?0:1
   const bob=crazy*(menu?.024*Math.cos(t*1.6):.054*Math.sin(station*1.85))
   const x=s.x+(menu?2.61+px*.85:.09*Math.cos(station*.91)*crazy)
   camera.position.set(x,p.y+bob*f.cs,p.z+bob*f.sn)
   base.set(x,f.y,f.z)
   up.set(0,f.cs,f.sn)
   camera.up.copy(up)
   const leap=end?1:ease(343,359,station)
   const angle=menu?(scrub!=null?.025:-.325)+px*.135:s.lean*.086+px*.24+crazy*.25*Math.sin(s.d*.065)*Math.abs(f.sn)
   const pitch=menu?.082+py*.072:-.035+py*.127+.028*s.pulse
   focus.set(x+Math.tan(angle)*9,next.y,next.z).addScaledVector(up,pitch*9)
   if(!menu){
    const hold=(1-ease(20,27,station))*.76
    focus.lerp(V(x+Math.tan(angle)*9,p.y+.3,p.z-9),hold)
   }
   if(!menu){

    const shoulder=ease(21,31,station)*(1-ease(36,44,station))+ease(141,150,station)*(1-ease(156,162,station))
    focus.x+=shoulder*3.78*crazy
    camera.position.y+=leap*4.2
    focus.y-=leap*24
    focus.z+=leap*3
    focus.x+=leap*1.4
   }
   camera.fov=(camera.aspect<1?80:68)+(menu?1:crazy*(3.5*s.pulse+1.8*s.glass))
   if(!menu&&t<2.2){
     const glance=ease(.28,.99,t)*(1-ease(1.46,2.14,t))
     focus.lerp(fallPosition(t),glance*(quiet?.37:camera.aspect<1?.93:.76))
   }
   if(end){
    const at=crossing(s.d),u=clamp(at/1.98)
    camera.position.copy(fallPosition(at))
    const past=s.replay[Math.floor(at*120)]
    focus.set(past,1.52,-at*7.2)
    camera.position.x+=past*ease(1.13,1.94,at)
    camera.up.set(0,1,0)
    camera.fov-=17*u
   }
   updateEcho(s,menu,end)
   camera.updateProjectionMatrix();camera.lookAt(focus)
   camera.rotateZ(crazy*(leap*(end?.35-.35*ease(0,1.4,crossing(s.d)):.37)+(menu?.025*smooth(t):Math.sin(station*.91)*.009-.06*s.lean)+s.hit*.055*Math.sin(t*23)))
   camera.updateMatrixWorld()
   sky.position.copy(camera.position)
   uni.clock.value=t;uni.dist.value=station;uni.power.value=menu?(scrub!=null?clamp(scrub):.38+.26*Math.sin(t*.44)):clamp(s.pulse+ease(12,44,t)*.51)
   offices({...s,d:station});bits({...s,d:station},t)
   reflection.copy(camera);reflection.position.addScaledVector(up,-2*(end?camera.position.y:1.63+bob))
   gaze.copy(focus).addScaledVector(up,-2*shift.subVectors(focus,base).dot(up))
   reflection.up.copy(up).multiplyScalar(-1);reflection.lookAt(gaze);reflection.updateMatrixWorld()
   uni.refl.value.multiplyMatrices(reflection.projectionMatrix,reflection.matrixWorldInverse)
   renderer.info.reset()
   uni.reflected.value=null;uni.mirror.value=1
   let shot
   if(section){
     shot=theft.update(s,camera.aspect,quiet)
     renderer.setRenderTarget(target);renderer.clear();renderer.render(theft.scene,shot.cam)
   }else{
   renderer.setRenderTarget(mirror);renderer.clear();renderer.render(scene,reflection)
   uni.reflected.value=mirror.texture;uni.mirror.value=0
   renderer.setRenderTarget(target);renderer.clear();renderer.render(scene,camera)
   }
   const reach=end?.39-.46*ease(1.09,1.83,crossing(s.d)):section?shot.reach:menu?(scrub!=null?.25+scrub*.52:.34+.09*Math.sin(t*1.46)):-.75+1.76*s.pulse+.48*s.glass+.05*Math.sin(station*.93)+1.12*ease(169,174,s.d)*(1-ease(174,176,s.d))
   const width=Math.min(1,camera.aspect/.98)
   hand.scale.setScalar(.661*width)
   hand.position.set(-.309*width-.066+s.lean*.021,-.538+.255*reach+bob*.39+(end?.045:.21*leap),-.63-.056*reach)
   hand.rotation.set(.85-.19*reach,.49-.18*reach,-.22+.05*Math.sin(.87*station),'YXZ')
   if(!shot?.ext){renderer.render(armScene,armCamera)}
   pass.uniforms.depthMap.value=target.depthTexture
   pass.uniforms.nearPlane.value=shot?.cam.near??camera.near
   pass.uniforms.aperture.value=section?1-ease(.16,1.16,s.case?s.t-s.launch:0):0
   pass.uniforms.momentum.value=menu||quiet?0:section?.12:.59
   pass.uniforms.clock.value=t
   pass.uniforms.shock.value=crazy*(s.glass+.62*s.pulse)
   pass.uniforms.bloody.value=s.hit
   glare.copy(camera.position).addScaledVector(sun,300).project(camera)
   if(section||glare.z>1||glare.z<0)pass.uniforms.lens.value.set(-3,-3)
   else pass.uniforms.lens.value.set(.5*glare.x+.5,.5*glare.y+.5)
   renderer.setRenderTarget(null);renderer.clear();renderer.render(pass.group,pass.camera)
   if(!menu&&dt>0){
    avg+=dt;frames++
    if(frames===100){if(avg/frames>.03&&rate>.75){rate*=.83;resize()}avg=frames=0}
   }
 }
 function destroy(){
   ro.disconnect();renderer.setAnimationLoop(null)
   const all=new Set([target,mirror,occupied,tiles,aerial,data,vista,skin,original,actor.material,sedan.material,sedan.material.map])
   for(const g of [scene,theft.scene,armScene,pass.group])g.traverse(o=>{
    if(o.isSkinnedMesh)all.add(o.skeleton)
    if(o.isInstancedMesh)all.add(o)
    if(o.geometry)all.add(o.geometry)
    if(o.material){all.add(o.material);if(o.material.map)all.add(o.material.map)}
   })
   for(const o of all)o.dispose()
   renderer.dispose()
 }
 return {draw,renderer,destroy}
}
const smooth=x=>Math.sin(x*.61)
