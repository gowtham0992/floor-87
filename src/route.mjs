// Distances are metres along the neutral axis of the office floor.
export const hinges=[{d:23,a:1},{d:85,a:-1},{d:141,a:1},{d:210,a:1},{d:267,a:1},{d:324,a:1}]
export const gates=[{d:60,x:-2.7},{d:121,x:2.7},{d:247,x:-2.7},{d:303,x:2.7}]
export const barriers=[46,107,166,204,234,287,321,350]
export const length=372,step=1/120,arc=21
export const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v))
export const ease=(a,b,x)=>{let k=clamp((x-a)/(b-a));return k*k*(3-2*k)}
export const dockTime=9.25, flightTime=10.45, arrival=174, exit=196
export const aboard=s=>s.d>=arrival&&s.d<exit
export const flight=s=>s.case?s.t-s.launch:0
export const aligned=s=>Math.abs(s.x-s.port)<1.48
export function fresh(){
 return {replay:new Float32Array(252),t:0,d:0,v:0,x:0,target:0,y:0,z:0,lean:0,hit:0,glass:0,pulse:0,stress:0,done:'',gate:0,pane:0,
  hinge:0,charged:false,bend:hinges.map(()=>0),turns:hinges.map(()=>0),case:false,wait:0,launch:0,port:2.85,locked:false,docked:false,stamp:0,first:false,slips:0,clear:0}
}
export function warp(state,notify=()=>{}){
 const h=hinges[state.hinge]
 if(state.done)return
 if(aboard(state)){
   if(state.wait>.45&&!state.case){
    state.launch=state.t;state.case=true;state.pulse=1
    state.port=state.wait>2.35?-2.85:2.85
    notify('launch')
   }
   return
 }
 if(!h||h.d-state.d>23.01||state.done||state.charged)return
 state.charged=true;state.pulse=1;state.stamp=state.t
 notify('bend')
}
export function run(s,dt,dir,notify=()=>{}){
 if(s.done)return
 s.t+=dt

 if(s.t>=.965&&s.t-dt<.965||s.d<363.82&&s.d+8.1*dt>=363.82){notify('echo');s.glass=.61}
 const onboard=aboard(s),u=flight(s)
 if(!onboard){
   s.d=Math.min(s.d<arrival?arrival:Infinity,s.d+dt*(s.d<169?7.2:s.d<arrival?4.6:8.1))
   if(s.d===arrival)notify('phone')
 }else if(!s.case){
   s.wait+=dt
   if(s.wait>4.6){s.done='empty';notify('hit');return}
 }
 s.pulse=Math.max(0,s.pulse-dt*.73)
 s.hit=Math.max(0,s.hit-dt*1.3);s.glass=Math.max(0,s.glass-dt*1.6)
 if(onboard&&(!s.case||u<4.4||s.locked))s.target=s.locked?s.port:0
 else s.target=clamp(s.target+dir*dt*8.7,-4,4)
 s.v+=((s.target-s.x)*90-16*s.v)*dt
 s.x+=s.v*dt;s.lean+=(clamp(s.v/9,-1,1)-s.lean)*6*dt
 if(s.t<2.09)s.replay[Math.round(s.t/step)]=s.x
 const damage=()=>{s.stress++;s.hit=1;notify('hit');if(s.stress>=3)s.done='lost'}
 if(onboard){
   if(!s.locked&&u>=dockTime){
     s.locked=true;s.docked=aligned(s)
     if(!s.docked)damage()
     else notify('latch')
   }
   if(u>=flightTime){
     s.d=exit;s.x=s.target=s.v=s.lean=0;s.glass=1;notify('break')
   }
   return
 }
 for(let i=0;i<hinges.length;i++){
  if(s.turns[i])s.bend[i]=ease(s.turns[i],s.turns[i]+1.52,s.t)
 }
 const h=hinges[s.hinge]
 if(h){
   const left=h.d-s.d
   if(s.charged&&!s.turns[s.hinge])s.turns[s.hinge]=s.stamp||.001
   if(left<1.4){
    if(!s.charged){damage();s.slips++;s.turns[s.hinge]=s.t}
    else s.clear++
    s.hinge++;s.charged=false
   }
 }
 if(s.d>=barriers[s.pane]){
   s.glass=1;s.pane++;notify('break')
 }
 const g=gates[s.gate]
 if(g&&s.d>=g.d){
  s.gate++
  if(Math.abs(s.x-g.x)>1.88)damage();else notify('dodge')
 }

 if(!s.done&&s.d>=length){s.done='won';notify('escape')}
}
export function pilot(s,notify=()=>{}){
 const h=hinges[s.hinge],g=gates[s.gate]
 if(aboard(s)){
   if(s.wait>=1.85&&!s.case)warp(s,notify)
   if(flight(s)>5.65)s.target=s.port
   return
 }
 if(h&&h.d-s.d<18.4)warp(s,notify)
 if(g&&g.d-s.d<17)s.target=g.x
 else if(!g||g.d-s.d>22)s.target=0
}
// Build a table of parallel transported frames, sampled every 25 cm.
// The camera and every vertex on the route read this same deformed spine.
export function spine(bend){
 const data=new Float32Array(2048*4)
 let y=0,z=20,angle=0
 for(let i=0;i<2048;i++){
   const s=i*.25-20
   let a=0
   for(let j=0;j<6;j++)a+=hinges[j].a*bend[j]*clamp((s-hinges[j].d)/arc)
   angle=a*Math.PI/2
   data.set([y,z,Math.sin(angle),Math.cos(angle)],i*4)
   y+=Math.sin(angle)*.25;z-=Math.cos(angle)*.25
 }
 return data
}
export function frame(data,d,h=0){
 const n=(d+20)*4,j=Math.floor(n)*4,k=n-Math.floor(n)
 const read=i=>data[j+i]+(data[j+4+i]-data[j+i])*k
 const sn=read(2),cs=read(3)
 return {y:read(0)+h*cs,z:read(1)+h*sn,sn,cs}
}
