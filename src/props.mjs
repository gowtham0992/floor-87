import * as T from 'three'
import {frame,barriers,clamp,ease} from './route.mjs'
import {rand} from './suites.mjs'
const V=(...a)=>new T.Vector3(...a),pi=Math.PI
// Fracture panes have a fixed point of impact and individual triangular
// pieces. Their travel starts as the runner arrives, then follows gravity.
export function incident(scene,data){
 const r=rand(498),n=208,positions=new Float32Array(n*3*3),colors=new Float32Array(n*9)
 const g=new T.BufferGeometry()
 const rim=new Float32Array(n*9)
 for(let i=0;i<n*3;i++)rim[i*3+i%3]=1
 g.setAttribute('bary',new T.BufferAttribute(rim,3))
 const crack=new T.ShaderMaterial({
  uniforms:{alpha:{value:0},burst:{value:0}},vertexColors:true,side:T.DoubleSide,transparent:true,depthWrite:false,
  vertexShader:`attribute vec3 bary;varying vec3 edge,paint,p;
   void main(){edge=bary;paint=color;p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
  fragmentShader:`varying vec3 edge,paint,p;uniform float alpha,burst;
   void main(){
    vec3 normal=normalize(cross(dFdx(p),dFdy(p)));
    vec3 incident=normalize(p-cameraPosition);
    vec3 dir=reflect(incident,normal);
    float light=pow(max(0.,dot(dir,normalize(vec3(.52,.31,-1.)))),48.);
    vec3 border=smoothstep(vec3(0.),max(vec3(.0001),fwidth(edge)*.82),edge);
    float line=1.-min(min(border.x,border.y),border.z);
    float f=1.-abs(dot(normal,incident));
    vec3 col=paint*.42+vec3(.18,.22,.24)+line*.34+vec3(1.,.82,.56)*light;
    gl_FragColor=vec4(col,alpha*(.12+line*.84+f*.41+light*.55)*smoothstep(.27,.82,length(p-cameraPosition)));
   }`
 })
 const shards=new T.Mesh(g,crack)
 const pane=new T.Group();pane.add(shards);scene.add(pane)
 shards.frustumCulled=false
 const tris=[]
 for(let j=0;j<n;j++){
   const a=j%26*2*pi/26,b=a+pi/13
   const ring=Math.floor(j/52),inner=[0,.574,1.24,2.12,4.36][ring],outer=[.574,1.24,2.12,4.36][ring]
   const corner=(th,len)=>{const radius=len*(1+.19*Math.sin(9*th+len*5));return [Math.cos(th)*radius*1.49,Math.sin(th)*radius]}
   const pts=j%52<26?[corner(a,inner),corner(b,inner),corner(b,outer)]:[corner(a,inner),corner(a,outer),corner(b,outer)]
   const cc=new T.Color([0x9dc1cf,0xc2dde2,0x688698,0x405562,0xffdfb6][j%5])
   for(let v=0;v<3;v++)cc.toArray(colors,j*9+v*3)
   tris.push({pts,u:Math.cos(a)*(1.6+r()*6),v:Math.sin(a)*(1+r()*4),k:r()*14-7,w:1.7+r()*8})
 }
 g.setAttribute('position',new T.BufferAttribute(positions,3))
 g.setAttribute('color',new T.BufferAttribute(colors,3))
 return (s,t)=>{
  const d=s.d,path=data.image.data
  const at=barriers.find(z=>z>=d-11)
  pane.visible=!!at&&at-d<16
  if(pane.visible){
   const p=frame(path,at,1.7)
   const split=clamp((d-at+2.3)/7.9,0,1.45)
   pane.position.set(s.x*(1-ease(2,7,at-d)),p.y,p.z)
   pane.rotation.x=Math.atan2(p.sn,p.cs)
   crack.uniforms.alpha.value=(.12+.73*ease(.01,.29,split))*ease(16,8,at-d)
   tris.forEach(({pts,u,v,k,w},i)=>{
     for(let j=0;j<3;j++){
      const [x,y]=pts[j],q=9*i+j*3
      positions[q]=x+u*split+.61*split*Math.sin(w*x+split*6)
      positions[q+1]=y+v*split-3.9*split*split
      positions[q+2]=split*k+split*.67*Math.sin(w*split+x+y)
     }
   })
   g.attributes.position.needsUpdate=true
  }
 }
}
