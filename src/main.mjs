import {aboard,aligned,flight,dockTime} from './route.mjs'
import {step,fresh,run,warp,clamp,hinges,gates,length,pilot} from './route.mjs'
import {stage} from './render.mjs'
import {asset} from './asset.mjs'
const $=id=>document.getElementById(id)
const keys=new Set(),signal=new AbortController(),on=(el,k,f)=>el.addEventListener(k,f,{signal:signal.signal})
const city=$('city'),score=new Audio(asset('time.mp3'))
let game,mode='load',s=fresh(),auto=false,dt=0,prev=0,time=0,lag=0,lastHint='',pan=0,tilt=0,px=0,py=0,drag=null
let reduced=matchMedia('(prefers-reduced-motion: reduce)').matches,mute=false,ctx,noise,master,fxBus,steel
let scrub=null,showUntil=0,endingAt=0
const debug=location.search.includes('stats');$('perf').hidden=!debug
function modeSet(value){
 mode=value;document.body.dataset.state=value;endingAt=0;
 document.body.classList.remove('scrub');scrub=null;showUntil=0;keys.clear();drag=null
 $('dialog').hidden=['menu','load','game'].includes(value)
}
function audio(){
 if(!ctx){
  ctx=new AudioContext();master=ctx.createGain();master.gain.value=mute?0:.8;master.connect(ctx.destination)
  if(location.origin==='http://127.0.0.1:4389'){
    const out=ctx.createMediaStreamDestination();master.connect(out)
    window.dispatchEvent(new CustomEvent('f87Audio',{detail:out.stream.getAudioTracks()[0]}))
  }
  fetch(asset('rupture.mp3')).then(r=>r.arrayBuffer()).then(b=>ctx.decodeAudioData(b)).then(b=>{steel=b}).catch(()=>{})
  ctx.createMediaElementSource(score).connect(master)
  noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate)
  const samples=noise.getChannelData(0)
  for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
 }
 if(!fxBus){fxBus=ctx.createGain();fxBus.connect(master)}
 ctx.resume();score.volume=.84;score.play().catch(()=>{})
}
function silence(){
 score.pause()
 if(fxBus){fxBus.disconnect();fxBus=null}
}
function fx(k){
 if(!ctx||!fxBus)return
 const at=ctx.currentTime
 const tone=(f,end,a,len,delay=0)=>{
  const osc=ctx.createOscillator(),amp=ctx.createGain(),t=at+delay
  osc.frequency.setValueAtTime(f,t);osc.frequency.exponentialRampToValueAtTime(end,t+len)
  amp.gain.setValueAtTime(.001,t);amp.gain.exponentialRampToValueAtTime(a,t+.013);amp.gain.exponentialRampToValueAtTime(.0001,t+len)
  osc.connect(amp).connect(fxBus);osc.start(t);osc.stop(t+len+.01)
 }
 const hiss=(f,a,len)=>{
  const source=ctx.createBufferSource(),amp=ctx.createGain(),eq=ctx.createBiquadFilter()
  source.buffer=noise;eq.type='bandpass';eq.frequency.setValueAtTime(f,at);eq.frequency.exponentialRampToValueAtTime(f*.28,at+len)
  amp.gain.setValueAtTime(a,at);amp.gain.exponentialRampToValueAtTime(.0001,at+len)
  source.connect(eq).connect(amp).connect(fxBus);source.start(at);source.stop(at+len)
 }
 if(k==='bend'){tone(139,24,.44,1.8);hiss(270,.68,1.63)}
 if(k==='echo'||k==='break'){hiss(5400,.72,.89);tone(134,23,.39,.7);for(let i=0;i<14;i++)tone(2410+i*202,1450+i*55,.017,.17+.019*i,.034*i)}
 if(k==='hit'){tone(211,49,.35,.54);hiss(312,.49,.78)}
 if(k==='phone'){
   for(let i=0;i<6;i++){tone(798,772,.064,.21,i*.08);tone(1127,1085,.027,.19,i*.08)}
 }
 if(k==='launch'){
   if(steel){
     const src=ctx.createBufferSource(),gain=ctx.createGain()
     src.buffer=steel;gain.gain.value=.92
     src.connect(gain).connect(fxBus);src.start(at)
   }
   tone(182,24,.32,2.9);hiss(1450,.23,1.76);tone(72,34,.44,3.45,.35)
   for(let i=0;i<13;i++)tone(267+i*73,76+i*8,.054,.64,.091*i)
   hiss(400,.36,6.5)
 }
 if(k==='latch'){tone(820,1460,.085,.19);tone(126,33,.51,1.55);hiss(1920,.35,.63)}
 if(k==='dodge')hiss(710,.19,.45)
 if(k==='escape')tone(155,34,.3,1.9)
}
function title(){
 s=fresh();silence();auto=false;modeSet('menu');prev=0
}
function play(watch=false){
 silence();s=fresh();modeSet('game');score.currentTime=0;score.playbackRate=1;audio();auto=watch;document.body.classList.toggle('watching',watch)
 $('pause').textContent=auto?'×':'Ⅱ';$('pause').setAttribute('aria-label',auto?'End demo':'Pause')
 lag=prev=pan=tilt=px=py=0;document.activeElement?.blur()
 hud()
}
function notice(name){
 modeSet(name)
 const win=name==='won',lost=name==='lost'
 if(name==='paused'){score.pause();ctx?.suspend()}
 else if(!win)silence()
 const data={help:['01  /  The extraction','How to play','You run automatically. Press Space or tap when BEND appears. Move with A and D, the arrows, or a sideways drag to slip through the breaks in the red security grids. Answer the red phone with Space or a tap. Steer the detached floor into the lit bay until it turns green. Three strikes wake you.'],
 empty:['Missed call','Left behind','Press Space or tap when the red phone rings to release floor 87.'],
 paused:['Signal held','Paused','Space or tap to bend. Steer through the gaps in the red lasers with A and D, arrow keys or a drag.'],
 won:['Floor extracted','You’re awake.','Floor 87 is gone. The figure who crashed through the first window was you.'],
 lost:['The dream collapsed','You woke up.',s.case?'You stole a floor. The city closed before you could leave.':'Bend the floor before the edge. Steer toward the gap in each red grid.'] }[name]
 $('tag').textContent=(auto?'DEMO  /  ':'')+data[0]
 $('heading').textContent=data[1]
 $('explain').textContent=data[2]+(lost||win?'  '+s.clear+' of 6 folds · '+s.stress+(s.stress===1?' strike.':' strikes.'):'')
 $('again').textContent=name==='paused'?'Resume':name==='help'||auto?'Enter dream':'Try again'
}
function pause(){
 if(s.done==='won'&&mode==='game'){notice('won');return}
 if(mode==='paused'){modeSet('game');prev=0;audio()}
 else if(mode==='game'){if(auto)title();else notice('paused')}
}
function action(){if(mode==='game'&&!auto)warp(s,fx)}
function label(id,value){
 const el=$(id)
 if(el.textContent!==value)el.textContent=value
}
function hud(){
 document.body.classList.toggle('returning',s.d>=356)
  const h=hinges[s.hinge],g=gates[s.gate],toTurn=h?h.d-s.d:999,next=g?g.d-s.d:999
 const mobile=matchMedia('(pointer:coarse), (max-width:700px)').matches
 let prompt='',hint=''
 const onDeck=aboard(s),u=flight(s)
 if(onDeck){
   if(!s.case){
     prompt=s.wait>.45?'Answer the phone':'Incoming call'
     if(s.wait>.45)hint=mobile?'Tap now':'Space   /   Answer'
   }else if(s.locked)prompt=s.docked?'Docked':'Emergency docking'
   else if(u>5.5){
     prompt=aligned(s)?'Hold alignment':s.x<s.port?'Steer right   →':'←   Steer left'
     hint=mobile?'Line up with the bay':'A   /   D     ·     Line up with the bay'
   }
 }else if(toTurn<23&&!s.charged){
   prompt='Bend the floor';hint=mobile?'Tap  /  Bend':'Space   /   Bend'
 }else if(s.pulse>.4){prompt='';hint=''}
 else if(next<27){
   const diff=g.x-s.x
   prompt=Math.abs(diff)<1.78?'Hold course':diff<0?'←   Move left':'Move right   →'
   hint=mobile?'Find the gap':'A   /   D     ·     Find the gap'
 }else if(s.d>160&&s.d<174)prompt='Enter the vault'
 else if(s.d>338)prompt=s.d>352?'':'Through the glass'
 if(auto){hint='';prompt=''}
 label('bend',onDeck?'Answer':'Bend');$('bend').hidden=onDeck&&s.case
 if(s.hit>.65)prompt='Strike '+s.stress+' / 3'
 label('job',(auto?'Demo   /   ':'')+(onDeck?s.case?'Steal floor 87':'Floor 87':s.d>=356?'The first window':s.case?'Escape the dream':'Reach floor 87'))
 label('count',onDeck?(s.locked?'':(s.case?dockTime-u:4.6-s.wait).toFixed(1)+' S'):String(Math.round(Math.max(0,(s.case?length:174)-s.d))).padStart(3,'0')+' M')
 label('meter',s.clear+' / 6  FOLDS')
 label('action',prompt)
 if(hint!==lastHint){lastHint=hint;$('hint').replaceChildren();if(hint){const e=document.createElement('span');e.textContent=hint;$('hint').append(e)}}
 $('progress').style.width=100*s.d/length+'%'
 for(let j=0;j<3;j++)$('life').children[j].classList.toggle('gone',j<s.stress)
}
$('start').onclick=()=>play();$('demo').onclick=()=>play(true);$('guide').onclick=()=>notice('help')
$('brand').onclick=$('back').onclick=title;$('again').onclick=()=>mode==='paused'?pause():play()
$('pause').onclick=pause;$('bend').onclick=action
$('sound').onclick=()=>{mute=!mute;if(master)master.gain.setTargetAtTime(mute?0:.8,ctx.currentTime,.045);$('sound').setAttribute('aria-pressed',String(!mute));$('sound').lastElementChild.textContent=mute?'Off':'On'}
function motion(){$('comfort').lastElementChild.textContent=reduced?'Low':'Full';$('comfort').setAttribute('aria-pressed',String(reduced))}
$('comfort').onclick=()=>{reduced=!reduced;motion()};motion()
for(const [id,code] of [['left','ArrowLeft'],['right','ArrowRight']]){
 $(id).onpointerdown=e=>{$(id).setPointerCapture(e.pointerId);keys.add(code)}
 $(id).onlostpointercapture=()=>keys.delete(code)
}
on(window,'keydown',e=>{
 if(e.repeat)return
 if(e.code==='Escape'||e.code==='KeyP'){if(mode==='help')title();else pause();return}
 if(e.code==='KeyM')$('sound').click()
 if(e.code==='Space'&&mode==='game'){e.preventDefault();action()}
 if(mode==='menu'&&scrub==null&&e.code==='Enter'&&e.target===document.body)play()
 if(mode==='game'&&!auto)keys.add(e.code)
})
on(window,'blur',()=>{
 keys.clear();drag=null
 if(mode==='menu'){scrub=null;showUntil=0;document.body.classList.remove('scrub')}
})
on(window,'keyup',e=>keys.delete(e.code))
on(city,'pointerdown',e=>{
 if(mode==='menu'){
  city.setPointerCapture(e.pointerId);drag={menu:true,origin:e.clientX,start:scrub??(.82+.148*Math.sin((reduced?0:time)*.53))}
  scrub=drag.start;showUntil=Infinity;document.body.classList.add('scrub');last=0;return
 }
 if(mode!=='game'||auto)return;city.setPointerCapture(e.pointerId);drag={origin:e.clientX,x:s.target,moved:false}})
on(city,'pointermove',e=>{
 if(e.pointerType==='mouse'){px=clamp(e.clientX/innerWidth*2-1,-1,1);py=clamp(1-e.clientY/innerHeight*2,-1,1)}
 if(drag?.menu){
    scrub=clamp(drag.start+(e.clientX-drag.origin)/innerWidth*2.72,0,1.68)
    last=0;return
 }
 if(drag){
   const offset=e.clientX-drag.origin
   if(Math.abs(offset)>5)drag.moved=true
   if(drag.moved)s.target=clamp(drag.x+offset*13/innerWidth,-4,4)
 }
})
function endDrag(e){
 if(drag?.menu)showUntil=performance.now()+1550
 else if(e.type==='pointerup'&&drag&&!drag.moved)action()
 drag=null
}
on(city,'pointerup',endDrag)
on(city,'lostpointercapture',endDrag)
on(document,'visibilitychange',()=>{if(document.hidden&&mode==='game'){if(!auto)pause();else {score.pause();ctx?.suspend()}}else if(mode==='game')audio();prev=0})
on(window,'pagehide',e=>{if(!e.persisted){signal.abort();game?.destroy();score.pause();ctx?.close()}})
let last=0,sum=0,n=0
function loop(now){
 if(document.hidden||!game||!['menu','game'].includes(mode))return
 if(endingAt){if(now>=endingAt)notice('won');return}
 const menu=mode==='menu'
 if(menu&&now-last<(reduced?330:33))return
 last=now;dt=prev?Math.min(.1,(now-prev)*.001):0;prev=now
 time+=dt;pan+=(px-pan)*dt*4;tilt+=(py-tilt)*dt*4
 if(!menu){
  lag+=dt
  const dir=auto?0:Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'))
  while(lag>=step&&!s.done){
   if(auto)pilot(s,fx)
   run(s,step,dir,fx);lag-=step
  }
  hud()
  const musicTime=s.t-(s.wait+Math.min(flight(s),10.45))*.5
  const speed=aboard(s)?.5:1
  if(score.playbackRate!==speed)score.playbackRate=speed
  if(Math.abs(score.currentTime-musicTime)>.48&&score.readyState>2)score.currentTime=musicTime
 }
 if(menu){
  if(scrub!=null&&now>=showUntil){scrub=null;document.body.classList.remove('scrub')}
  $('degrees').textContent=Math.round(90*(scrub??(.82+.148*Math.sin((reduced?0:time)*.53))))+'°'
 }
 game.draw(s,{scrub,menu,clock:menu?reduced?0:time:s.t,quiet:reduced,px:pan,py:tilt,dt})
 if(s.done==='won')endingAt=now+920
 else if(s.done)notice(s.done)
 if(debug){sum+=dt;n++
  if(n>30){$('perf').textContent=Math.round(n/sum)+' fps · '+game.renderer.info.render.calls+' draws · '+Math.round(game.renderer.info.render.triangles/1e3)+'k triangles';sum=n=0}}
}
try{game=await stage(city);title();game.renderer.setAnimationLoop(loop)}catch(e){console.error(e);$('loading').querySelector('p').textContent='Unable to load. This game requires WebGL 2.'}
