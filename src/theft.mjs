import {squall} from './weather.mjs'
// Floor 87 is a real moving room. Coordinates in metres. The two banks of
// occupied floors bend independently and part around the player's landing slot.
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {rand} from './suites.mjs'
import {flight,aligned,ease,clamp} from './route.mjs'
const V=(...a)=>new T.Vector3(...a), PI=Math.PI
const point=(group,g,m,x,y,z)=>{
 const item=new T.Mesh(g,m);group.add(item);item.position.set(x,y,z);return item
}
const roomVert=`
 varying vec3 world;
 varying vec2 st;
 varying float bay,face,seed,level;
 uniform float fold,part,port;
 void main(){
   st=uv;
   vec3 p=(instanceMatrix*vec4(position,1.)).xyz;
   face=normal.z+2.*abs(normal.y);
   seed=instanceColor.x;bay=instanceColor.y;level=instanceColor.z;
   if(bay>.5){
    float r=p.x/67.;
    float a=level*0.072;
    // Changes propagate up from the spandrel of the destination.
    float w=fold*(.82+.18*cos(a));
    float arch=w*(23.*r*r+min(34.,.018*p.y*p.y));
    float gap=part*sign(level);
    p.y+=gap*(3.+abs(r)*8.)+w*13.*r*r*sin(a+2.);
    p.x+=w*28.*sin(a);
    p.z+=arch+gap*3.*r;
    if(abs(level)<.5)p.z-=part*8.;
   }
   world=(modelMatrix*vec4(p,1.)).xyz;
   gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
 }`
const roomFrag=`
 uniform sampler2D occupied,vista;
 uniform float fold,part,port,locked,flight;
 varying vec3 world;
 varying vec2 st;
 varying float seed,bay,face,level;
 void main(){
   vec3 dir=normalize(world-cameraPosition);
   vec3 n=normalize(cross(dFdx(world),dFdy(world)));
   vec3 ray=reflect(dir,n);
   vec2 q=vec2(.5+atan(ray.x,abs(ray.z)+.01)*.52,.50+ray.y*.68);
   vec3 sky=texture2D(vista,clamp(q,.01,.99)).rgb;
   float pane=fract(st.x*11.);
   float bar=1.-smoothstep(.012,.028,min(pane,1.-pane));
   float border=smoothstep(.43,.47,abs(st.y-.5));
   float band=step(.48,abs(st.y-.5));
   float row=floor(seed*4.);
   float paneDepth=clamp(dot(n,-dir),.35,1.);
   vec2 parallax=vec2(dot(dir,normalize(vec3(n.z+.0001,0.,-n.x))),dir.y)*.026/paneDepth;
   vec2 viewUV=clamp(st+parallax,.005,.995);
   vec2 tc=vec2(mod(seed*33.,1.)>.5?viewUV.x:1.-viewUV.x,(row+viewUV.y)*.25);
   vec3 light=texture2D(occupied,tc).rgb;
   float b=fract(seed*19.+floor(st.x*4.)*.137);
   float facing=pow(1.-abs(dot(dir,n)),2.);
   float moving=step(.0,-bay-.5);
   float inside=moving>.5?1.34:.15+.75*smoothstep(.25,.46,b);
   float variation=fract(sin(dot(vec2(floor(st.x*11.),seed),vec2(89.8,18.4)))*193.432);
   float sunlight=smoothstep(.75,.98,sky.r);
   vec3 c=light*inside*(.72+.36*variation)+sky*(.21+.36*facing-.11*moving);
   c+=vec3(.36,.22,.08)*sunlight*variation;
   float outage=smoothstep(.7,1.25,flight-abs(level)*.062-seed*.55);
   if(bay==0.)c*=1.-.53*outage;
   if(moving>.5)c+=vec3(.12,.07,.03)*light.r*(.45+.55*smoothstep(2.1,3.4,flight));
   c=mix(c,vec3(.07,.09,.11)+sky*.16,max(bar,border));
   c+=vec3(.119,.12,.124)*band;
   if(face>1.5){
    vec2 g=abs(fract(st*vec2(12.,7.))-.5);
    c=vec3(.092,.114,.127)+sky*.18-.051*step(.478,max(g.x,g.y));
   }
   if(bay>.5&&abs(level)<.5&&face>.9&&face<1.1){
     float u=abs(world.x-port);
     float guide=1.-smoothstep(.04,.23,min(abs(u-5.),abs(abs(world.y-2.)-1.81)));
     vec3 lamp=mix(vec3(1.5,.29,.045),vec3(.34,1.12,.88),locked);
     float pct=smoothstep(.05,.35,part);
     c=mix(c,c*.47,pct*(1.-step(u,4.98)));
     c+=lamp*(max(.0,1.-abs(u-5.)*.48)*.12+guide*.86+.025)*step(u,5.24)*pct;
     c+=lamp*step(u,4.98)*.034*pct;
   }
   float d=length(world-cameraPosition);
   vec3 sunbeam=vec3(.98,.55,.23)*pow(max(0.,dot(dir,normalize(vec3(-1.,.16,.23)))),18.);
   c+=sunbeam*.34*smoothstep(12.,115.,d);
   gl_FragColor=vec4(mix(c,vec3(.44,.525,.60),1.-exp(-.00267*d)),1.);
 }`
function blocks(parent,material,items){
 const mesh=new T.InstancedMesh(new T.BoxGeometry(1,1,1,22,1,1),material,items.length)
 const o=new T.Object3D()
 items.forEach(([x,y,z,w,h,d,seed,bay,lev,angle=0],i)=>{
   o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.y=angle;o.updateMatrix()
   mesh.setMatrixAt(i,o.matrix);mesh.setColorAt(i,new T.Color(seed,bay,lev))
 })
 mesh.frustumCulled=false;parent.add(mesh)
 return mesh
}
function batch(parent,geo,mat,parts){
 const mesh=new T.InstancedMesh(geo,mat,parts.length),obj=new T.Object3D()
 parts.forEach(([x,y,z,w,h,d,rx=0,ry=0,rz=0],i)=>{
  obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.set(rx,ry,rz);obj.updateMatrix()
  mesh.setMatrixAt(i,obj.matrix)
 })
 parent.add(mesh);return mesh
}
function spray(scene,r){
 const count=570,g=new T.PlaneGeometry(1,1,2,1),t={value:0}
 const m=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{t},vertexShader:`
 uniform float t;attribute vec4 spec;varying vec2 st;varying float shade,paper;
 void main(){
  float age=mod(max(0.,t-spec.z*1.5),3.8);
  float u=spec.x*6.+t*spec.y*5.;
  paper=step(.76,spec.w);
  vec3 p=position*mix(vec3(.045,.15,1.),vec3(.26,.32,1.),paper)*smoothstep(0.,.12,age)*(1.-smoothstep(3.,3.8,age));
  p.z+=.074*paper*sin(uv.x*3.+t*7.);
  p.xy=mat2(cos(u),sin(u),-sin(u),cos(u))*p.xy;
  p.yz=mat2(cos(u*1.7),sin(u*1.7),-sin(u*1.7),cos(u*1.7))*p.yz;
  p+=vec3((spec.x-.5)*32.+age*age*3.,spec.y*3.9+age*(spec.z*7.-1.)-age*age*1.4,-8.1+age*(spec.w-.5)*9.+age*age*1.6);
  shade=.4+.53*abs(cos(u));st=uv;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }`,fragmentShader:`varying vec2 st;varying float shade,paper;
 void main(){gl_FragColor=vec4(mix(vec3(.74,.87,1.),vec3(1.,.93,.81)*(1.-.31*step(.8,fract(st.y*13.))),paper)*shade,.84);}`,transparent:true,depthWrite:false})
 const mesh=new T.InstancedMesh(g,m,count)
 g.setAttribute('spec',new T.InstancedBufferAttribute(Float32Array.from({length:count*4},()=>r()),4))
 mesh.frustumCulled=false;scene.add(mesh)
 return u=>{t.value=u;mesh.visible=u>0}
}

function boardroom(room,office,r,uni){
 const red=new T.MeshPhongMaterial({color:0xb32117,specular:0xa79188,shininess:85})
 const chrome=new T.MeshPhongMaterial({color:0x8b939a,specular:0xffffff,shininess:80})
 const dark=new T.MeshPhongMaterial({color:0x35383c,specular:0x444444,shininess:24})
 const box=new T.BoxGeometry()
 const table=new T.ShaderMaterial({uniforms:uni,vertexShader:`
 varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
 fragmentShader:`
 uniform sampler2D tiles,vista,occupied;uniform float clock;
 varying vec3 p;
 void main(){
   vec2 uv=p.xz-cameraPosition.xz;
   vec3 grain=texture2D(tiles,vec2(.76,.76)+.229*vec2(sin(p.x*.91),sin(uv.y*3.2))).rgb;
   vec3 ray=reflect(normalize(p-cameraPosition),vec3(0.,1.,0.));
   vec2 q=vec2(.5+.49*atan(ray.x,-ray.z),.25+ray.y*.62);
   vec3 shine=texture2D(occupied,q+grain.rg*.025,2.).rgb;
   float shadow=smoothstep(.09,.25,length(vec2(p.x+.31,uv.y+.54)));
   float foot=length(vec2(p.x-.008,uv.y+.53));
   shadow*=.55+.45*smoothstep(.035,.1,foot);
   vec3 c=grain*vec3(.54,.43,.36)+shine*.24+vec3(1.,.72,.42)*.14*pow(max(0.,ray.z*-.88+ray.y*.39+ray.x*.26),48.);
   gl_FragColor=vec4(c*(.4+.6*shadow),1.);
 }`})
 point(room,new RoundedBoxGeometry(5,.09,1.32,2,.013),table,0,.76,-6.56)
 const tel=new T.Group();room.add(tel);tel.position.set(-.31,.808,-6.53);tel.rotation.y=.29
 let mount=tel
 const rounded=(x,y,z,w,h,d,radius,m=red)=>point(mount,new RoundedBoxGeometry(w,h,d,3,radius),m,x,y,z)
 rounded(0,.043,0,.246,.081,.199,.022)
 rounded(0,.09,-.019,.213,.067,.145,.014).rotation.x=.34
 rounded(0,.041,.092,.179,.011,.019,.004,dark)
 rounded(0,.105,.029,.095,.018,.115,.008,dark).rotation.x=.34
 for(let i=0;i<12;i++)rounded((i%3-1)*.027,.127-.009*(i/3|0),-.012+.025*(i/3|0),.021,.014,.018,.003,chrome).rotation.x=.34
 const receiver=new T.Group()
 tel.add(receiver);mount=receiver
 rounded(0,.163,-.07,.284,.052,.067,.021)
 for(const x of [-.11,.11]){
   rounded(x,.146,-.07,.086,.078,.105,.035)
   rounded(x,.119,-.07,.08,.016,.092,.008,dark)
 }
 const marks=document.createElement('canvas');marks.width=192;marks.height=256
 const ink=marks.getContext('2d');ink.fillStyle='white';ink.font='bold 34px Arial';ink.textAlign='center'
 for(let i=0;i<12;i++)ink.fillText('123456789*0#'[i],32+i%3*64,44+Math.floor(i/3)*64)
 const print=new T.CanvasTexture(marks);print.anisotropy=4
 point(tel,new T.PlaneGeometry(.081,.108),new T.MeshBasicMaterial({map:print,transparent:true}),0,.123,.026).rotation.x=-1.23
 const cable=[]
 for(let i=0;i<220;i++){
  const a=i*.92,t=i/219
  cable.push(V(-.132-.57*t,.141*Math.pow(1-t,8)+.012+.01*Math.sin(a),-.07+.12*Math.sin(t*4)+.009*Math.cos(a)))
 }
 point(receiver,new T.TubeGeometry(new T.CatmullRomCurve3(cable),240,.003,5),red,0,0,0)
 const tumbler=new T.Group();room.add(tumbler);tumbler.position.set(.008,.806,-6.53)
 const liquid=new T.ShaderMaterial({uniforms:uni,transparent:true,depthWrite:false,side:T.DoubleSide,
 vertexShader:`varying vec3 n,w;void main(){vec3 local=position,N=normal;
   #ifdef USE_INSTANCING
    local=(instanceMatrix*vec4(position,1.)).xyz;
    N=mat3(instanceMatrix)*normal;
   #endif
   w=(modelMatrix*vec4(local,1.)).xyz;n=mat3(modelMatrix)*N;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
 fragmentShader:`uniform sampler2D occupied,vista;varying vec3 n,w;
 void main(){
  vec3 v=normalize(w-cameraPosition),N=normalize(n);
  vec3 ray=reflect(v,N);
  vec2 st=vec2(.5+atan(ray.x,ray.z)*.158,.5+.47*ray.y);
  vec3 c=texture2D(vista,st).rgb+texture2D(occupied,st).rgb*.52;
  float f=pow(1.-abs(dot(v,N)),2.);
  float stripe=pow(1.-abs(ray.y-.13)*.82,38.);
  float spec=pow(max(0.,dot(ray,normalize(vec3(.62,.22,-.7)))),70.);
  gl_FragColor=vec4(c*vec3(.78,.9,.98)+.31*f+stripe*.55+spec*vec3(1.,.82,.62),.16+.72*f+.18*c.r+spec+.27*stripe);
 }`})
 point(tumbler,new T.CylinderGeometry(.058,.051,.182,64,1,true),liquid,0,.091,0)
 for(const [y,rad,tube] of [[.18,.058,.0025],[.009,.051,.008],[.021,.05,.002]])point(tumbler,new T.TorusGeometry(rad,tube,8,56),liquid,0,y,0).rotation.x=PI/2
 // Deform the free surface inside the glass. The contact line follows the
 // tumbler and a separate stream detaches from the high side of its rim.
 const wg=new T.CylinderGeometry(.052,.047,1,52,8)
 const water=point(tumbler,wg,liquid,0,0,0)
 const verts=wg.attributes.position,initial=verts.array.slice()
 const curve=new T.CatmullRomCurve3(Array.from({length:22},(_,i)=>V(i*.026,0,0)))
 const hose=new T.TubeGeometry(curve,48,.011,10,false)
 const foam=new T.ShaderMaterial({vertexShader:liquid.vertexShader,fragmentShader:liquid.fragmentShader,uniforms:uni,transparent:true,depthWrite:false,side:T.DoubleSide})
 foam.fragmentShader=liquid.fragmentShader.replace('.16+.72*f','.36+.74*f').replace('+.31*f','+.54*f')
 const jet=point(tumbler,hose,foam,0,0,0)
 jet.frustumCulled=false
 const drops=new T.InstancedMesh(new T.SphereGeometry(1,9,6),liquid,68)
 drops.frustumCulled=false;tumbler.add(drops)
 const stream=Array.from({length:drops.count},()=>[r(),r(),r(),r()]),obj=new T.Object3D()
 function flow(s,u){
   const time=s.wait+u,tip=ease(.1,.94,time),pour=ease(.79,1.27,time)*(1-ease(.24,1.2,u))
   tumbler.position.x=.008+1.9*ease(.25,2.6,u)
   tumbler.rotation.z=-ease(.03,1.55,u)*1.55
   tumbler.position.y=.807-.052*Math.sin(tumbler.rotation.z)
   for(let i=0;i<verts.count;i++){
     const x=initial[3*i],v=initial[3*i+1]+.5,z=initial[3*i+2]
     const h=.115+tip*x*1.28+.0018*Math.sin(z*88+time*12)
     verts.setY(i,.019+v*(h-.019)*(1-.93*ease(.21,1.16,u)))
   }
   verts.needsUpdate=true;wg.computeVertexNormals()
   drops.visible=jet.visible=pour>.004
   if(!jet.visible)return
   const rad=.009*pour
   for(let j=0;j<=48;j++){
     const a=j/48,b=a*pour
     const y=.176+.045*(1-Math.exp(-10*b))-.097*b*b
     const h=rad*(1.37-.91*a+.13*Math.cos(46*a-19*time))
     for(let k=0;k<=10;k++){
       const th=k*PI/5
       hose.attributes.position.setXYZ(j*11+k,.044+b*.472,y+h*Math.sin(th),.006*Math.sin(14*b-9*time)*b+h*Math.cos(th))
     }
   }
   hose.attributes.position.needsUpdate=true;hose.computeVertexNormals()
   stream.forEach(([a,b,c,d],i)=>{
     const f=(a+time*.96)%1,t=f*pour,sz=(.0007+c*.0027)*pour
     obj.position.set(.055+.61*t,.182+.045*(1-Math.exp(-10*t))-.106*t*t+(c-.42)*t*.19,(b-.5)*.13*t)
     obj.scale.set(sz*(1+1.8*f),sz,sz);obj.rotation.z=.57-1.1*f;obj.updateMatrix();drops.setMatrixAt(i,obj.matrix)
   })
   drops.instanceMatrix.needsUpdate=true
 }
 const chair=new T.Group();room.add(chair)
 const legs=[],seat=[[0,.48,0,.62,.105,.56],[0,.87,.27,.59,.73,.082,.12]]
 for(let i=0;i<5;i++){
  const a=i*1.257;legs.push([.17*Math.sin(a),.108,.17*Math.cos(a),.037,.036,.365,.28,a])
 }
 legs.push([0,.299,0,.07,.38,.07])
 for(const k of [-1,1])legs.push([.319*k,.685,0,.04,.05,.46],[.319*k,.57,-.19,.04,.25,.035])
 batch(chair,box,chrome,legs);batch(chair,new RoundedBoxGeometry(1,1,1,2,.1),dark,seat)
 const debris=spray(room,r)
 return (s,u)=>{

  tel.position.x=-.31+.002*Math.sin(s.t*113)*(s.case?0:1)+ease(.13,2.6,u)*.77
  const pick=ease(.0,.39,u)*(1-ease(.84,1.7,u))
  receiver.position.set(.043*pick,.17*pick,.128*pick)
  receiver.rotation.set(-.48*pick,-.28*pick,.11*pick)
  flow(s,u)
  chair.position.set(-2.9+1.38*u,Math.min(7,.35*u+.15*u*u),-7.67-.47*u)
  chair.rotation.set(u*.49,u*.85,-u*.43)
  debris(u)
 }
}

// Steel tendons and mineral fragments are released progressively along the cut.
function rupture(scene,room,r){
 const t={value:0}
 const g=new T.TetrahedronGeometry(1)
 const fragments=new T.InstancedMesh(g,new T.ShaderMaterial({uniforms:{time:t},
 vertexShader:`
 attribute vec4 impulse; varying vec3 shade;uniform float time;
 void main(){
   vec4 p=impulse;
   float age=max(0.,time-.38-1.85*p.x-.42*p.y);
   float activeAge=smoothstep(.01,.14,age)*(1.-smoothstep(2.4,4.,age));
   vec3 origin=vec3((p.x-.5)*44.,mix(-.3,4.65,step(.5,p.y)),(p.z-.5)*19.);
   vec3 velocity=vec3(7.*(p.y-.5),p.w*5.,-p.z*10.-1.);
   vec3 at=origin+age*velocity-vec3(0.,4.9*age*age,0.);
   float ang=age*(12.+7.*p.w);
   vec3 v=position;
   v.yz=mat2(cos(ang),sin(ang),-sin(ang),cos(ang))*v.yz;
   float flash=step(.86,p.w)*exp(-age*3.);
   shade=mix(vec3(.25,.3,.32)+.5*pow(abs(sin(ang)),8.),vec3(3.,1.5,.43),flash);
   gl_Position=projectionMatrix*viewMatrix*vec4(at+activeAge*v*vec3(.06,.17,.088)*(.3+p.w),1.);
 }`,fragmentShader:`varying vec3 shade;void main(){gl_FragColor=vec4(shade,1.);}`}),1700)
 g.setAttribute('impulse',new T.InstancedBufferAttribute(Float32Array.from({length:6800},()=>r()),4))
 fragments.frustumCulled=false;scene.add(fragments)
 const haze=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({uniforms:{time:t},
 transparent:true,depthWrite:false,vertexShader:`
 attribute vec4 puff;uniform float time;varying vec2 st;varying float alpha;
 void main(){
  float life=max(0.,time-.38-1.84*puff.x-.53*puff.y);
  vec3 p=vec3((puff.x-.5)*44.,puff.z*4.,(puff.y-.5)*18.);
  p+=vec3((puff.w-.37)*3.,puff.w*2.-1.4,-puff.z*4.)*life;
  vec4 view=viewMatrix*vec4(p,1.);
  view.xy+=position.xy*(1.+life*3.1);
  alpha=.12*smoothstep(0.,.29,life)*(1.-smoothstep(.69,3.25,life));
  st=uv-.5;gl_Position=projectionMatrix*view;
 }`, fragmentShader:`varying vec2 st;varying float alpha;
 void main(){gl_FragColor=vec4(.84,.77,.67,alpha*exp(-17.*dot(st,st)));}`}),310)
 haze.geometry.setAttribute('puff',new T.InstancedBufferAttribute(Float32Array.from({length:1240},()=>r()),4))
 haze.frustumCulled=false;scene.add(haze)
 return u=>{t.value=u;fragments.visible=haze.visible=u>.4&&u<6.1}
}
export function heist(shared,skyMaterial,cityMaterial,occupied){
 const scene=new T.Scene(),room=new T.Group(),r=rand(8778)
 const aspectSky=new T.ShaderMaterial({uniforms:shared,side:T.BackSide,depthWrite:false,vertexShader:skyMaterial.vertexShader,fragmentShader:`
 varying vec3 d;
 uniform sampler2D vista,aerial;
 void main(){
   vec3 ray=normalize(d);
   vec2 st=vec2(.55+.46*ray.z,.5+.68*ray.y);
   vec3 city=texture2D(vista,clamp(st,.002,.998)).rgb;
   vec3 ground=texture2D(aerial,.5+ray.xz*.44).rgb;
   gl_FragColor=vec4(mix(city,ground,smoothstep(.28,.78,-ray.y)),1.);
 }`})
 const sky=point(scene,new T.SphereGeometry(580,40,20),aspectSky,0,0,0)
 sky.frustumCulled=false;sky.renderOrder=-300
 scene.add(room,new T.HemisphereLight(0xffefdc,0x847571,1.28))
 const key=new T.DirectionalLight(0xffe0ba,2.45);key.position.set(4,5,-3);scene.add(key)
 const bounce=new T.DirectionalLight(0xb7dfff,1.2);bounce.position.set(-4,2,3);scene.add(bounce)
 const uni={...shared,occupied:{value:occupied},flight:{value:0},port:{value:0},part:{value:0},fold:{value:0},locked:{value:0}}
 const glass=new T.ShaderMaterial({uniforms:uni,vertexShader:roomVert,fragmentShader:roomFrag,side:T.DoubleSide})
 const bank=[],deck=[],ribs=[],roof=[]
 for(let j=-29;j<28;j++){
   for(let i=-3;i<=3;i++)bank.push([i*22,2+j*4.55,-120,22,4.55,32,r(),1,j])
   if(j)for(let i of [-1,1])bank.push([i*11,2+j*4.55,0,22,4.55,19,r(),0,j])
 }
 blocks(scene,glass,bank)
 for(const side of [-1,1]){
  deck.push([side*14,2,-8.7,16,4.32,.46,r(),-1,0],[side*21.79,2,0,18.7,4.32,.43,r(),-1,0,side*PI/2],[side*11,2,8.9,22,4.32,.47,r(),-1,0])
  for(let i=-11;i<12;i++)if(Math.abs(i)>2)ribs.push([i*1.91,2,side*9.03,.082,4.43,.12])
 }
 blocks(room,glass,deck)
 const steel=new T.MeshPhongMaterial({color:0x9ba3a8,shininess:60})
 const shadow=new T.MeshPhongMaterial({color:0x696a64})
 ribs.push([0,-.28,0,44.1,.54,18.6],[0,4.2,0,44.1,.33,18.6])
 for(let i=0;i<48;i++){
  const x=r()*42-21,z=r()*17-8
  roof.push([x,4.35,z,r()*1.5+.36,.08+r()*.22,r()*1.4+.6],[x,-.52,z,.13,.19,3+r()*5])
 }
 const runway=[],lamps=[]
 for(let i=-10;i<=10;i++){
   roof.push([i*2,4.397,0,.053,.102,18.7])
   for(const side of [-1,1]){
     runway.push([i*2,4.413,side*9.2,1.964,.098,.18])
     if(i%3===0)lamps.push([i*2,4.49,side*9.2,.15,.11,.11])
   }
 }
 for(let i=-4;i<=4;i++){
   runway.push([0,4.39,i*2,44,.06,.077])
   lamps.push([22.02,3.95,i*2,.052,.065,1.89],[22.02,-.11,i*2,.056,.05,1.9])
 }
 for(let i=0;i<9;i++){
   lamps.push([(i-4)*1.35,4,-6.5,.06,.037,5])
 }
 batch(room,new T.BoxGeometry(),new T.MeshBasicMaterial({color:0xffcf8a}),lamps)
 batch(room,new T.BoxGeometry(),new T.MeshBasicMaterial({color:0x575753}),runway)
 batch(room,new T.BoxGeometry(),steel,ribs)
 batch(room,new T.BoxGeometry(),shadow,roof)
 const cords=[]
 for(let i=0;i<54;i++){
   const x=r()*43-21,z=r()*18-9,h=r()*5+.45
   for(let j=0;j<6;j++){
    const y=(j+.5)*h/6
    cords.push([x+.147*y*y,-.46-y,z,.029,h/5,.031,0,0,.235*y])
   }
 }
 batch(room,new T.BoxGeometry(),shadow,cords)
 const city=new T.InstancedMesh(new T.BoxGeometry(1,1,1),cityMaterial,130),o=new T.Object3D()
 for(let i=0;i<130;i++){
   const h=112+r()*211,w=15+r()*32
   o.scale.set(w,h,w);o.position.set((i%2?1:-1)*(107+r()*245),h*.5-240,-216+r()*419)
   o.updateMatrix();city.setMatrixAt(i,o.matrix);city.setColorAt(i,new T.Color(1,i%4,h/34))
 }
 scene.add(city)
 const rain=squall(room,rand(333))
 const board=boardroom(room,glass,r,uni),tear=rupture(scene,room,r)
 const cam=new T.PerspectiveCamera(55,1,.019,760)
 function update(s,aspect,quiet){
   const u=flight(s),move=ease(.2,10.52,u),ext=u>=1.54&&u<5.68
   const lat=3*s.x*ease(4.5,5.74,u)
   const z=-95*move
   room.position.set(lat,0,z)
   uni.flight.value=u;uni.port.value=s.port*3;uni.locked.value=Number(aligned(s))
   uni.part.value=ease(5.8,8,u);uni.fold.value=ease(2.7,7.8,u)*(1-.89*ease(8.1,10.39,u))
   shared.clock.value=s.t;shared.power.value=0
   board(s,u);tear(u);rain(s,u,quiet)
   const portrait=aspect<1
   cam.aspect=aspect
   if(ext){
     const k=(u-1.54)/4.14
     const off=portrait?1.22:1
     cam.position.set((52+11*k)*off,5+12*k*k,z+(-35+33*k)*off)
     cam.lookAt(0,1.5-3*k,z*.88)
     cam.fov=portrait?76:36+5*k
   }else{
     const withdraw=ease(.01,1.52,u),end=ease(8.84,10.55,u)
     const rise=ease(5.65,8.5,u)
     const eye=(u>5.6?1:withdraw)
     const tx=lat+.07+.31*eye-(portrait?.107:0)*(1-eye)
     cam.position.set(tx,1.047+.47*eye+rise*.33,z-6+1.67*eye+(portrait?.44:0)*(1-eye)-end*4.9)
     cam.lookAt(tx-.12+.09*eye-(quiet||portrait?0:3.76)*ease(5.5,6.05,u)*(1-ease(6.08,7.7,u)), .92+.87*eye+rise*.35, z-6.52-16*eye)
     cam.fov=(portrait?68:43)+eye*(portrait?15:22)+end*7
     if(!quiet)cam.rotateZ(.025*s.lean+.018*Math.sin(u*31)*ease(1.2,0,u)*Number(s.case)+.041*Math.sin(move*6.28))
   }
   cam.updateProjectionMatrix();cam.updateMatrixWorld();sky.position.copy(cam.position)
   return {cam,ext,reach:ext?-1:.11+.69*ease(.1,.42,u)*(1-ease(.42,1.4,u))+.58*ease(7,10,u)}
 }
 return {scene,update}
}
