import {carPaint} from './materials.mjs'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {gates,barriers} from './route.mjs'
export const rand=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const V=(...p)=>new T.Vector3(...p)
const PI=Math.PI
const steel=0x555554,black=0x1a1d20,chrome=0x9d9890,ivory=0xe5dbcb,light=0xffe6c7,red=0xdf2114
function workshop(){
 const solid=[],clear=[]
 function add(g,x,y,z,c,m=0,rx=0,ry=0,rz=0){
   if(g.index)g=g.toNonIndexed()
   g.rotateX(rx);g.rotateY(ry);g.rotateZ(rz);g.translate(x,y,z)
   const n=g.attributes.position.count
   const tint=new T.Color(c).convertLinearToSRGB()
   const a=new Float32Array(n*4)
   for(let i=0;i<n;i++){tint.toArray(a,i*4);a[i*4+3]=m}
   g.setAttribute('paint',new T.BufferAttribute(a,4))
   if(!g.attributes.uv)g.setAttribute('uv',new T.BufferAttribute(new Float32Array(n*2),2))
   ;(m===8?clear:solid).push(g)
 }
 function box(x,y,z,w,h,d,c,m=0,rx=0,ry=0,rz=0){
  add(new T.BoxGeometry(w,h,d,1,1,Math.max(1,Math.ceil(d/.8))),x,y,z,c,m,rx,ry,rz)
 }
 function cyl(x,y,z,r,h,c,m=0,n=10,rt=r){
  add(new T.CylinderGeometry(rt,r,h,n),x,y,z,c,m)
 }
 function pipe(a,b,r,c,m=0){
  const p=V(...a),q=V(...b)
  const g=new T.CylinderGeometry(r,r,p.distanceTo(q),6)
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),q.clone().sub(p).normalize()))
  add(g,...p.lerp(q,.5).toArray(),c,m)
 }
 function finish(){
   const merge=lst=>{
     if(!lst.length)return null
     const g=mergeGeometries(lst)
     lst.forEach(p=>p.dispose());lst.length=0;return g
   }
   return [merge(solid),merge(clear)]
 }
 return {box,cyl,pipe,add,finish}
}
function lobby(type){
 const {box,cyl,pipe,add,finish}=workshop(),R=rand(7051+type),level=type%3
 const H=5.9
 // Black limestone, brass inlaid expansion joints and daylight ribs.
 box(-1,-.21,0,17,.42,8,0xf7f0e8,3)
 for(let side of [-1,1]){
   box(side*4.81,.004,0,.039,.009,8,0xcaa25b,7)
   box(side*4.86,.004,0,.012,.009,8,0xf5c96f,7)
 }
 for(let i=0;i<4;i++){
   const z=-3+i*2
   for(let sign of [-1,1]){
     const x=sign===1?7.43:-8.88
     box(x,2.91,z, .059,H, .095,black,7)
     for(let k of [.14,4.92,5.73])box(x,k,z,.12,.094,2.01,steel,7)
     box(x,2.5,z+.98,.018,4.87,1.949,0x77b2cc,8)
     box(x-sign*.03,.29,z,.13,.28,.2,chrome,7)
   }
 }
 for(let j=0;j<3;j++){
  box(-7.25+j*2.1,H,0,2.095,.22,8,0x887e70,5)
  box(-6.21+j*2.1,H-.085,0,.062,.076,8,light,1)
 }
 // Broken open sky over the right half, with cut roof beams.
 if(type===2){
   box(1.62,H,0,11.84,.22,8,0x817f7a,5)
   for(const x of [-3.05,2.67,6.76])box(x,H-.135,0,.075,.045,8,light,1)
   for(const z of [-3,-1,1,3])for(const x of [-1.2,1.3,4.8])cyl(x,H-.14,z,.066,.04,light,1)
 }else{
   if(type===1)box(1.65,H,1,11.85,.15,.18,black,7)
   box(-2.1,H,.01,.087,.068,8,light,1)
 }
 for(const sign of [-1,1]){
   if(sign===1&&type!==2)continue
   const x=sign===1?6.77:-5
   cyl(x,H/2,2,.303,H,black,7,20)
   for(const y of [.1,H-.14])cyl(x,y,2,.329,.18,chrome,7,20)
   cyl(x,.209,2,.327,.03,light,1,20)
 }
 // Clear centre aisle with furnished work bays on the outer edges.
 function chair(x,z,angle){
   const cs=Math.cos(angle),sn=Math.sin(angle)
   const point=(u,h,v)=>[x+u*cs+v*sn,h,z-u*sn+v*cs]
   function part(u,h,v,w,H,d,col,mat=0,rx=0){
    box(...point(u,h,v),w,H,d,col,mat,rx,angle)
   }
   cyl(x,.27,z,.049,.39,steel,7)
   part(0,.48,0,.59,.11,.527,black,10)
   part(0,.849,.279,.568,.739,.073,black,10,.134)
   for(let i=0;i<5;i++)part(0,.6+i*.132,.213+i*.017,.51,.105,.066,0x292929,10,.132)
   for(const side of [-1,1]){
    part(side*.284,.88,.29,.026,.78,.035,chrome,7,.128)
    part(side*.326,.697,.021,.049,.046,.465,steel,7)
    part(side*.326,.594,-.205,.035,.22,.043,steel,7)
    part(side*.326,.715,0,.061,.042,.36,black)
   }
   for(let j=0;j<5;j++){
    const a=angle+PI*.4*j,r=Math.sin(a)*.31,v=Math.cos(a)*.31
    pipe([x,.168,z],[x+r,.08,z+v],.019,steel,7)
    cyl(x+r,.043,z+v,.046,.08,black)
   }
 }
 function desk(x,z){
   box(x,.784,z,1.51,.105,3.91,0xc09979,4)
   box(x,.716,z,1.497,.044,3.88,black,7)
   for(const s of [-1,1]){
    box(x,.359,z+s*1.61,1.15,.71,.095,black,7)
    box(x,.035,z+s*1.61,1.29,.05,.323,steel,7)
   }
   for(let i=0;i<7;i++)box(x+R()*.78-.35,.846+i*.002,z+R()*2.83-1.51,.238,.005,.31,ivory,0,0,R()-.5)
   const lx=x+.17, lz=z+.97
   cyl(lx,.872,lz,.16,.055,chrome,7);cyl(lx,1.087,lz,.018,.439,chrome,7)
   cyl(lx,1.32,lz,.188,.145,steel,7,16,.08);cyl(lx,1.236,lz,.157,.023,light,1,16)
   for(const p of [-.12,.13]){cyl(x+p,.972,z-.98,.053,.285,0x9ea4a4,7);cyl(x+p,1.142,z-.98,.025,.075,black,7)}
   if(level===1){
    for(const zz of [z-1,z+.1]){
     box(x,1.29,zz,.047,.54,.875,black,7)
     box(x+.029,1.29,zz,.008,.493,.83,0x476c7e,1)
     cyl(x,.976,zz,.032,.32,steel,7)
     box(x,.86,zz,.24,.039,.48,steel,7)
     for(let j=0;j<4;j++)box(x+.036,1.137+j*.068,zz-.14,.006,.015,.319+R()*.13,0x98dcda,1)
    }
   }
   chair(x+1.142,z-.77,1.57+R()*.13)
   chair(x+1.22,z+.67,1.34)
   chair(x-1.1,z+.95,-1.6)
   chair(x-1.3,z-.4,-1.3)
 }
 desk(-6,-.813)
 if(type===2)desk(5.35,-1.06)
 else if(type===3)chair(5.2,.86,1.08)
 for(let i=0;i<2;i++){
  if(i===1&&type!==1)continue
  const x=i===0?-4.73:6.76,z=3.07
  cyl(x,.374,z,.318,.74,0x49443d,5,14,.435)
  cyl(x,.74,z,.46,.046,0xa69065,7,14)
  for(let j=0;j<27;j++){
    const a=R()*PI*2,h=.72+R()*1.88,r=.21+R()*.62
    const u=x+Math.sin(a)*r,v=z+Math.cos(a)*r
    pipe([x,.72,z],[u,h,v],.008,0x3e482d)
    add(new T.SphereGeometry(1,4,4).scale(.092,.39,.025),u,h+.15,v,0x405239,0,.8,a)
  }
 }
 for(let j=0;j<14;j++){
  const x=(R()>.5?1:-1)*(2.4+R()*3.8)
  box(x,.012+j*.0001,R()*7.4-3.7,.235,.005,.31,0xe5ddcc,0,0,R()*4.3)
 }
 return finish()
}
function exterior(i){
 const {box,cyl,pipe,add,finish}=workshop()
 // The fritted glass facade is the route. The building physically extends beneath it.
 box(0,-9.98,0,17.98,19.92,8,0xa8acb2,11+i%4)
 for(let j=-6;j<=6;j++){
  box(j*1.48,.002,0,.067,.057,8,0xa6a6a6,7)
  if(j%2===0)box(j*1.48,.035,0,.024,.018,8,black,7)
 }
 for(const z of [-3,-1,1,3]){
  box(0,.003,z,18,.048,.078,black,7)
  for(const side of [1,-1]){
   box(side*8.95,-7,z,.23,14,.31,0x24252a,7)
   box(side*5.8,.04,z,.078,.086,.62,0xf4a25c,1)
  }
 }
 for(const side of [1,-1]){
   box(side*8.84,.15,0,.31,.31,8,0x655f5b,7)
   if(i%2===0){
    box(side*6.7,.51,0,1.96,.94,3.5,0x807873,6)
    for(let j=0;j<9;j++)box(side*6.71,.17+j*.091,1.77,1.83,.035,.024,0x252826)
    for(let j=0;j<2;j++){
      cyl(side*6.72,.995,-.77+j*1.54,.72,.035,black,7,16)
      for(let m=0;m<6;m++)box(side*6.72,1.022,-.77+j*1.54,1.37,.019,.029,steel,7,0,m*.53)
    }
   }else{
    for(let j=0;j<3;j++){
     add(new T.CylinderGeometry(.105,.105,8,9),side*(6.5+.26*j),.33,0,chrome,7,PI*.5)
    }
    box(side*6.74,.15,0,1.18,.26,.2,black,7)
   }
 }
 return finish()
}
// Both carriageways follow the same changing tangent field as the runner.
function flyover(){
 const {box,cyl,finish}=workshop()
 box(0,-.46,0,19,.9,8,0x6a7277,3)
 for(const side of [-1,1]){
   box(side*4.45,.009,0,.11,.016,8,0xffb43b,1)
   box(side*8.55,.01,0,.1,.02,8,ivory,1)
   for(const x of [1.9,6.56])box(side*x,.014,0,.102,.026,2.8,0xe5e3da,1)
   for(const z of [-3,-1,1,3]){
     box(side*9,.47,z,.072,.96,.086,chrome,7)
     box(side*8.92,.9,z,.104,.081,.28,0xff8f27,1)
   }
   for(const y of [.36,.71,.94])box(side*9,y,0,.077,.086,8,steel,7)
   cyl(side*9.22,2.92,0,.064,6,steel,7)
   box(side*8.2,5.9,0,2.13,.11,.15,steel,7)
   box(side*7.7,5.83,0,1.19,.048,.172,light,1)
 }
 return finish()
}
function gate(){
 const {box,finish}=workshop()
 for(const side of [-1,1]){
  box(side*1.906,1.42,0,.106,2.86,.136,0x191c21,7)
  box(side*1.852,1.42,.071,.033,2.85,.025,0xffeacb,1)
  box(side*1.936,.11,.02,.21,.22,.34,0x35373a,7)
  for(let j=0;j<6;j++){
    box(side*1.901,.198+.41*j,.052,.124,.108,.106,0x89867a,7)
    box(side*1.91,.198+.41*j,.113,.068,.048,.022,red,2)
  }
  box(side*5.03,1.17,0,6.3,2.35,.005,0xff150a,8)
  for(let k=0;k<6;k++)box(side*5.03,.198+.41*k,0,6.31,.024,.027,red,2)
 }
 return finish()
}
function safeRoom(){
 const {box,pipe,cyl,add,finish}=workshop()
 box(0,-.21,0,18,.42,8,0xffeacd,3)
 box(0,6.62,0,18,.44,8,0x554439,5)
 for(let j=0;j<4;j++){
  const z=-3+2*j
  for(const k of [-1,1]){
   box(7*k,3.17,z,1,6.41,2,0x38302d,6)
   for(let i=0;i<12;i++){
    const y=.27+.51*i
    for(const l of [-1,1]){
      box(6.45*k,y,z+.5*l,.19,.48,.968,0x967252,6)
      box(6.33*k,y,z+.5*l,.052,.054,.27,chrome,7)
    }
   }
   box(5.84*k,3.2,z-.98,.36,6.4,.27,black,7)
   box(5.633*k,3.2,z-.989,.026,6.21,.051,red,2)
   box(k*3,.013,z,.062,.026,2,red,2)
   box(k*2.04,6.31,z,.065,.22,2,light,1)
  }
  add(new T.TorusGeometry(4.25,.065,5,46),0,2.17,z,0x855941,7)
 }
 return finish()
}
function vault(){
 const {box,pipe,cyl,add,finish}=workshop()
 for(let j=0;j<4;j++)add(new T.TorusGeometry(3.22+.185*j,j===0?.222:.119,7,54),0,2.17,j*.11,j===2?light:chrome,j===2?1:7)
 for(let i=0;i<32;i++){
   const a=i*Math.PI/16
   box(3.55*Math.cos(a),2.17+3.55*Math.sin(a),.52,.15,.57,.35,0x97755c,7,0,0,a+PI/2)
   box(3.58*Math.cos(a),2.17+3.58*Math.sin(a),.707,.064,.19,.025,i%4?black:red,i%4?7:2,0,0,a)
 }
 return finish()
}
function leaf(){
 const {box,add,finish}=workshop()
 box(1.65,2.04,0,3.25,6.43,.52,0x4a4342,6)
 for(let i=0;i<5;i++)box(.3+i*.58,2.04,.29,.099,6.4,.1,chrome,7)
 for(let j=0;j<6;j++)box(1.6,.4+j*.875,.38,3.2,.17,.16,0x727277,7)
 box(.077,2.04,.43,.035,5.41,.069,red,2)
 return finish()
}
export function levels(scene,mats,sedan,uniforms){
 const bank=[lobby(0),lobby(1),lobby(2),lobby(3),exterior(0),exterior(1),exterior(2),exterior(3),gate(),safeRoom(),flyover()]
 const group=new T.Group();scene.add(group)
 function piece(g,index,dist,x=0){
  if(!g)return
  const o=new T.Mesh(g,mats[index]);o.position.set(x,0,-dist);o.frustumCulled=false
  group.add(o);return o
 }
 for(let j=-1;j<=43;j++){
  const office=j<6||j>=13&&j<=19||j>=25&&j<=28||j>=36&&j<40
  const archive=j>=20&&j<25
  const geo=bank[j>=29&&j<36?10:archive?9:office?(j<=5?[1,3,0,0,3,0,1][j+1]:(j+4)%4):4+(j+4)%4]
  piece(geo[0],0,j*8+4);piece(geo[1],1,j*8+4)
  if(j>=36&&j<40){
    // A second set of offices lives on the ceiling, under opposing gravity.
    const upper=piece(bank[1][0],0,j*8+4)
    upper.position.y=6.38;upper.rotation.z=PI
  }
 }
 for(const g of gates){
  piece(bank[8][0],0,g.d,g.x);piece(bank[8][1],1,g.d,g.x)
 }
 piece(vault()[0],0,172)
 const take=leaf()[0]
 const doors=[1,-1].map(k=>{const o=piece(take,0,172);o.scale.x=k;return o})
 const model=sedan.geometry
 model.computeBoundingBox()
 const size=model.boundingBox.getSize(V())
 model.rotateY(size.x>size.z?PI*.5:PI)
 model.computeBoundingBox()
 const center=model.boundingBox.getCenter(V()),longest=model.boundingBox.getSize(V()).z
 model.translate(-center.x,-model.boundingBox.min.y,-center.z)
 model.scale(4.41/longest,4.41/longest,4.41/longest)
 const map=sedan.material.map
 map.colorSpace=T.NoColorSpace;map.anisotropy=4;map.needsUpdate=true
 const cars=[0xe7a02b,0x1c2735,0x949a96,0xd4d2c8,0x8a1912].map(c=>carPaint(uniforms,map,new T.Color(c).convertLinearToSRGB()))
 const traffic=[]
 for(let i=0;i<10;i++){
   const mesh=new T.Mesh(model,cars[(i*3)%5])
   mesh.frustumCulled=false;mesh.rotation.y=i%2?PI:0
   scene.add(mesh);traffic.push(mesh)
 }
 return s=>{
  for(let i=0;i<traffic.length;i++){
   const mesh=traffic[i],right=i%2
   const m=(i*6.41+s.t*(right?-14:11)+1200)%62
   const a=232+m
   mesh.visible=m<56&&a-s.d<61&&a-s.d>-5
   mesh.position.set((right?1:-1)*(i%4<2?5.62:7.56),0,-a)
   mesh.scale.setScalar(Math.max(.001,Math.min(.968,m*.35,(56-m)*.35)))
  }
  doors.forEach((leaf,i)=>{leaf.position.x=(i?-1:1)*Math.min(4.1,Math.max(0,(s.d-160)*.46))})
  for(const m of group.children){
   const rel=-m.position.z-s.d;m.visible=rel>-7&&rel<82
 }}
}
export function metropolis(scene,mat){
 const rng=rand(66378),geo=new T.BoxGeometry(1,1,1,1,18,1)
 const o=new T.InstancedMesh(geo,mat,390)
 let count=0
 const item=new T.Object3D()
 for(let j=0;j<251;j++){
   const side=j%2?1:-1
   const width=18+rng()*31,h=168+rng()*224,z=155-rng()*424
   const x=(side>0?45:33)+width*.54+(j<38?rng()*51:51+rng()*292)
   item.position.set(side*x,h*.5-225,z)
   item.scale.set(width,h,width*(.61+rng()*.53))
   item.updateMatrix();o.setMatrixAt(count,item.matrix)
   const tint=new T.Color(j>190?2:1,Math.floor(rng()*4),h/32)
   o.setColorAt(count,tint);count++
 }
 o.count=count;o.frustumCulled=false;scene.add(o)
}
