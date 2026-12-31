import * as T from 'three'
import {ease,clamp} from './route.mjs'
// Rain catches the backlight outside the moving office. Each droplet is a
// short line along the velocity of water relative to the stolen floor.
export function squall(scene,r){
 const count=1370,g=new T.BufferGeometry(),a=new Float32Array(count*6),id=new Float32Array(count*2)
 for(let i=0;i<count;i++){
   const v=[r(),r(),r()]
   a.set(v,6*i);a.set(v,6*i+3);id[i*2+1]=1
 }
 g.setAttribute('position',new T.BufferAttribute(a,3));g.setAttribute('tail',new T.BufferAttribute(id,1))
 const uniforms={tick:{value:0},amount:{value:0},delta:{value:0}}
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms,
  vertexShader:`
    uniform float tick,amount,delta;
    varying float shine;
    attribute float tail;
    void main(){
      vec3 p=vec3(position.x*56.-28.,fract(position.y-tick*(.29+position.x*.14))*22.-10.,-position.z*31.-9.1);
      p.x+=sin(8.*position.z+tick)*.63;
      p+=tail*vec3(.037,-.195,delta)*(.58+.82*position.y);
      vec4 world=modelMatrix*vec4(p,1.);
      float flicker=.68+.32*sin(position.y*47.+tick*4.);
      shine=amount*(1.-.84*tail)*flicker*(.25+.72*position.z);
      gl_Position=projectionMatrix*viewMatrix*world;
    }`,
  fragmentShader:`varying float shine;
    void main(){gl_FragColor=vec4(.81,.88,.94,.29*shine);}`
 })
 const lines=new T.LineSegments(g,m);lines.frustumCulled=false;scene.add(lines)
 return (s,u,quiet)=>{
   uniforms.tick.value=s.t
   uniforms.amount.value=(quiet?.42:1)*(.5+.48*ease(.07,1.76,u))
   uniforms.delta.value=.054+.31*Math.sin(Math.PI*clamp(u/10.45))
 }
}
