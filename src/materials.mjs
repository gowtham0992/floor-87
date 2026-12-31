import * as T from 'three'
const sdf=`
uniform sampler2D path;
uniform float dist,clock,power,mirror;
vec4 track(float station){
 float i=clamp(4.*(20.+station),0.,2046.);
 vec4 a=texelFetch(path,ivec2(int(i),0),0),b=texelFetch(path,ivec2(int(i)+1,0),0);
 return mix(a,b,fract(i));
}
vec3 bent(vec3 v){
 vec4 a=track(-v.z);
 return vec3(v.x,a.x+a.w*v.y,a.y+a.z*v.y);
}
vec3 direction(vec3 n,vec4 a){return vec3(n.x,n.y*a.w-n.z*a.z,n.y*a.z+n.z*a.w);}
`
const look=`
uniform sampler2D vista,skin,tiles,aerial;
uniform float clock,power,dist,mirror;
uniform vec3 sun;
float hash(vec2 p){return fract(sin(dot(p,vec2(25.17,91.41)))*45729.5);}
vec3 sky(vec3 q){
  vec3 d=normalize(q);
  float px=.5+atan(d.x,abs(d.z)+.0001)*.49;
  float py=.5+asin(d.y)*.617;
  vec3 col=texture2D(vista,vec2(clamp(px,0.,1.),clamp(py,.001,.999))).rgb;
  vec2 topUV=vec2(.5,.5)+vec2(d.x,d.z*sign(d.y))*.485;
  vec3 echo=texture2D(aerial,topUV).rgb;
  col=mix(col,echo,smoothstep(.31,.775,abs(d.y)));
  float s=max(dot(d,sun),0.);
  return col+vec3(1.,.556,.164)*(.063*pow(s,9.)+.14*pow(s,63.)+.57*pow(s,320.));
}
vec3 faced(int tile,vec2 pos){
 vec2 cell=vec2(float(tile%2),tile<2?1.:0.);
 return texture2D(skin,(cell+.019+fract(pos)*.962)*.5).rgb;
}
`
export function setupMaterials(uniforms){
 const vert=sdf+`
  attribute vec4 paint;
  varying vec4 mark;varying vec3 vP,N,orig,rawN;varying vec2 uv0;
  varying vec4 q;
  uniform mat4 refl;
  void main(){
    vec3 p=(modelMatrix*vec4(position,1.)).xyz;
    orig=p;mark=paint;rawN=normal;uv0=uv;
    vec4 a=track(-p.z);
    N=direction(normalize(mat3(modelMatrix)*normal),a);
    vP=bent(p);
    q=refl*vec4(vP,1.);
    gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);
  }`
 const frag=look+`
 varying vec4 mark,q;varying vec3 vP,N,orig,rawN;varying vec2 uv0;
 uniform sampler2D reflected;
 void main(){
  float x=orig.x,y=orig.y,s=-orig.z;
  if(mirror>.5 && y<.12)discard;
  float d=length(vP-cameraPosition);
  vec3 V=normalize(cameraPosition-vP);
  vec3 n=normalize(N);if(dot(n,V)<0.)n=-n;
  int kind=int(mark.w+.1);
  vec3 albedo=mark.rgb;
  float light=max(dot(n,sun),0.);
  vec3 ref=reflect(-V,n);
  float fres=pow(1.-max(0.,dot(V,n)),3.);
  float bar=smoothstep(.01,.08,abs(fract((s+x*.456-y*.3)*.5)-.5));
  float shaft=(1.-smoothstep(-2.2,1.6,-x+3.65*sin(.375*s+x*.14)));
  float pattern=mix(1.,mix(.08,1.,bar),smoothstep(-4.,4.,x));
  float ao=1.-.39*smoothstep(3.,5.3,abs(x))*(1.-smoothstep(.02,1.,y));
  float warm=.33+.67*pow(max(0.,sin(.7854*s+.52)),4.);
  vec3 illum=vec3(.39,.46,.54)*(.86+.27*n.y)+
   vec3(.43,.31,.18)*(warm*.62+.16)*(1.-shaft)+vec3(1.07,.78,.42)*light*pattern*(.18+.82*shaft);
  vec3 c=albedo*illum*ao;
  float alpha=1.;
  if(kind==1)c=albedo*1.52;
  if(kind==2)c=vec3(1.28,.13,.042);
  if(kind>=3&&kind<=6){
    int idx=kind-3;
    vec2 st=kind==3?vec2(x*.222,s*.221):uv0*.996;
    if(kind==5)st=vec2(x*.187,s*.154);
    vec2 cell=vec2(float(idx%2),idx<2?1.:0.);
    vec3 surface=texture2D(tiles,(cell+.01+fract(st)*.98)*.5).rgb;
    c*=surface*1.41;
    if(kind==3&&rawN.y>.8&&y<.1){
      float variation=surface.r;
      // Low grazing light catches the window frames. Keep the sun behind the lintel.
      float window=(1.-smoothstep(3.8,5.65,(7.43-x)*.51))*smoothstep(-.25,2.,x+3.);
      float shadow=(.48+.52*window)*(.58+.42*pattern);
      float strip=exp(-pow(abs(abs(x)-3.27)*2.5,2.));
      vec2 coord=q.xy/q.w*.5+.5;
      vec3 glint=sky(ref);
      if(mirror<.5&&q.w>0.&&min(coord.x,coord.y)>.005&&max(coord.x,coord.y)<.995){
        vec2 du=(surface.rg-.34)*.008;
        glint=texture2D(reflected,coord+du).rgb;
      }
      c=mix(c,glint,clamp(.25+fres*.55+(variation-.28)*.86,.18,.69));
      c+=vec3(1.,.69,.38)*(.11*strip+.28*shaft*pattern)*variation;
      c+=vec3(.65,.42,.21)*pow(max(dot(ref,sun),0.),73.)*shadow;
      c*=.81+.19*shadow;
      if(s>232.&&s<288.){
        // Wet asphalt. Tyre tracks break the otherwise continuous reflection.
        float grain=hash(floor(vec2(x,s)*203.));
        float worn=smoothstep(.16,.38,abs(abs(mod(abs(x)-4.48,2.09)-1.045)-.61));
        c=mix(vec3(.082,.092,.1),c,.69-.16*worn);
        c+=.027*(grain-.5)+.031*variation;
        if(abs(x)>3.6){
          for(int i=0;i<10;i++){
            float side=mod(float(i),2.)*2.-1.;
            float m=mod(float(i)*6.41+clock*(side>.0?-14.:11.)+1200.,62.);
            if(m>56.)continue;
            float dx=x-side*(i%4<2?5.62:7.56),dz=(232.+m-s)*side;
            float shadow=1.-smoothstep(.72,1.26,max(abs(dx)*.97,abs(dz)*.4));
            c*=1.-shadow*.74;
            float travel=smoothstep(1.72,2.5,dz)*(1.-smoothstep(2.,10.,dz));
            c+=vec3(1.,.85,.64)*.39*travel*exp(-pow(abs(abs(dx)-.54)/(abs(dz)*.106+.05),2.));
            c+=vec3(.48,.024,.006)*exp(-abs(dz+2.32)*1.52)*exp(-abs(abs(dx)-.62)*4.);
          }
        }
      }else c*=1.-.52*smoothstep(3.41,5.18,abs(x));
    }
  }
  if(kind==7||kind==10)c+=sky(ref)*((kind==7?.17:.055)+fres*.32)+vec3(1.,.8,.5)*pow(max(0.,dot(ref,sun)),65.)*.77;
  if(kind==8){
    if(albedo.r>albedo.b){c=vec3(1.,.037,.018);alpha=.072;}
    else{c=sky(ref)*.85+vec3(.06,.149,.218);alpha=.074+.25*fres;}
  }
  if(kind>=11){
    vec2 p=abs(rawN.y)>.65?vec2(x/15.,s/15.):vec2(y/19.,s/19.);
    vec3 panes=faced(kind-11,p);
    c=panes*.68+sky(ref)*(.23+fres*.38);
    if(rawN.y>.5)c+=vec3(1.,.64,.37)*pow(max(0.,dot(ref,sun)),32.)*.73;
  }
  // Security light spills onto nearby wet surfaces.
  float gateD=min(min(abs(s-60.),abs(s-121.)),min(abs(s-247.),abs(s-303.)));
  float line=s<99.||s>170.&&s<279.?-2.7:2.7;
  if(y<.1)c+=vec3(.46,.029,.009)*exp(-gateD*1.08)*smoothstep(1.19,2.42,abs(x-line));
  if(s>232.&&s<288.&&abs(x)>4.56&&(kind==2||kind==8&&albedo.r>albedo.b))discard;
  float sunlit=pow(max(0.,dot(-V,sun)),4.);
  c=mix(c,vec3(.52,.58,.6)+vec3(.43,.19,.02)*sunlit,1.-exp(-d*.0057));
  c+=vec3(.68,.37,.085)*sunlit*.102*pattern;
  gl_FragColor=vec4(c,alpha);
 }`
 const route=[false,true].map(clear=>new T.ShaderMaterial({uniforms,vertexShader:vert,fragmentShader:frag,transparent:clear,depthWrite:!clear,side:T.DoubleSide}))
 const skyline=new T.ShaderMaterial({uniforms,side:T.DoubleSide,vertexShader:`
  varying vec3 p,n,tint;
  varying vec2 st;
  uniform float clock,dist,power;
  uniform vec3 eye;
  void main(){
    vec3 local=(instanceMatrix*vec4(position,1.)).xyz;
    float f=position.y+.5,id=float(gl_InstanceID);
    float rad=length(local.xz-eye.xz);
    float pull=smoothstep(.1,1.,f)*power*min(1.,rad/60.);
    float signX=sign(local.x);
    float lean=min(.89,abs(local.x)*.002)*(.67+.28*sin(id));
    if(instanceColor.x>1.5){
      local.y=322.-local.y;
      local.z*=.81;
      local.x-=signX*pull*min(.21*abs(local.x),42.);
    }
    float stretch=signX*max(0.,abs(local.x)-21.);
    local.x-=stretch*pull*min(.76,.2+lean);
    float wave=sin(.015*local.z+.67*clock)*.18+.7;
    local.x+=signX*pull*wave*sin(f*3.14159)*min(42.,abs(local.x)*.53);
    local.y+=pull*25.*sin(id*.76+clock*.7);
    local.z-=sin(id)*pull*26.;
    tint=instanceColor;
    st=uv*vec2(1.,instanceColor.b);
    p=local;n=normal;
    gl_Position=projectionMatrix*viewMatrix*vec4(local,1.);
  }`,
  fragmentShader:look+`
   varying vec3 p,n,tint;varying vec2 st;
   void main(){
     vec3 v=normalize(p-cameraPosition);
     vec3 nor=normalize(n);vec3 ray=reflect(v,nor);
     float d=length(p-cameraPosition);
     vec3 c=faced(int(tint.g+.1),st)*vec3(.84,.88,.97);
     float h=clamp((p.y+252.)/230.,.07,1.);
     if(abs(nor.y)>.5){
       vec2 grid=fract(p.xz*.36);
       float joint=max(step(.97,grid.x),step(.97,grid.y));
       vec2 w=abs(fract(p.xz*.091)-.5);
       float vent=1.-step(.19,max(w.x,w.y));
       c=vec3(.16,.19,.21)+hash(floor(p.xz*.36))*.039-.043*joint+.067*vent;
       c+=.082*step(.55,fract(p.z*3.))*vent;
     }
     c*=.45+.48*h+.34*max(dot(nor,sun),0.);
     c+=sky(ray)*(.1+.25*pow(1.-abs(dot(nor,v)),4.));
     float q=pow(max(0.,dot(v,sun)),5.);
     c=mix(c,vec3(.29,.37,.41)+vec3(.44,.189,.05)*q,1.-exp(-d*.00269));
     c+=vec3(1.,.56,.16)*.107*q;
     gl_FragColor=vec4(c,1.);
   }`})
 const sky=new T.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,vertexShader:`
 varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:look+`varying vec3 d;void main(){gl_FragColor=vec4(sky(d),1.);}`,side:T.BackSide})
 return {route,skyline,sky}
}
export function glassAndPaper(scene,uniforms,rnd){
 const n=633,g=new T.BufferGeometry()
 const a=new Float32Array(n*3),v=new Float32Array(n*3)
 for(let i=0;i<a.length;i++){a[i]=rnd();v[i]=rnd()}
 const shards=new T.InstancedBufferGeometry()
 const base=new T.PlaneGeometry(1,1,2,2)
 shards.index=base.index;shards.setAttribute('position',base.attributes.position)
 shards.setAttribute('uv',base.attributes.uv)
 shards.setAttribute('params',new T.InstancedBufferAttribute(a,3))
 shards.setAttribute('phase',new T.InstancedBufferAttribute(v,3))
 shards.instanceCount=n
 const mat=new T.ShaderMaterial({side:T.DoubleSide,uniforms,transparent:true,depthWrite:false,
 vertexShader:sdf+`attribute vec3 params,phase;varying vec3 tint;varying vec2 st;varying float paper;
   void main(){
    float s=mod(params.x*64.-dist+80.,64.)-16.;
    float station=dist+s;
    float t=clock*(.71+phase.x)+phase.y*42.;
    paper=step(.86,phase.z);
    vec3 local=position;
    float gust=clamp(power*1.05+smoothstep(20.,50.,dist)*.16,0.,1.);
    float size=mix(.004+params.y*.048,.215,paper)*(.46+.54*gust)*smoothstep(.55,3.,s);
    local.xy*=vec2(size*.78,size);
    local.z=paper*size*.23*sin(uv.y*4.+t*2.);
    if(paper<.5)local.x*=.29+uv.y;
    local.xz=mat2(cos(t),sin(t),-sin(t),cos(t))*local.xz;
    local.yz=mat2(cos(t*1.71),sin(t*1.71),-sin(t*1.71),cos(t*1.71))*local.yz;
    vec3 p=vec3(15.*(params.y-.5)+.77*sin(t),.28+params.z*5.26+.37*cos(t)+gust*(params.x-.5)*1.8,-station);
    tint=mix(vec3(.32,.47,.61),vec3(1.56,1.27,.83),pow(abs(sin(t*2.5+phase.y)),8.));
    st=uv;
    gl_Position=projectionMatrix*viewMatrix*vec4(bent(local+p),1.);
   }`,
 fragmentShader:`varying vec3 tint;varying vec2 st;varying float paper;
 void main(){
  float printline=step(.86,fract(st.y*23.))*step(.16,st.x)*step(st.x,.79)*step(.19,st.y)*step(st.y,.77);
  gl_FragColor=paper>.5?vec4(vec3(.86,.815,.748)*(1.-.51*printline),.94):vec4(tint,.83);
 }`})
 const mesh=new T.Mesh(shards,mat);mesh.frustumCulled=false;scene.add(mesh)
}
export function filmPass(map){
 const group=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const uniforms={nearPlane:{value:.034},momentum:{value:0},aperture:{value:0},depthMap:{value:null},shot:{value:map},clock:{value:0},shock:{value:0},bloody:{value:0},stepSize:{value:new T.Vector2()},lens:{value:new T.Vector2()}}
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,
 vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:`varying vec2 v;uniform sampler2D shot,depthMap;
 uniform float aperture,nearPlane,momentum;uniform vec2 stepSize,lens;uniform float clock,shock,bloody;
 float hash(vec2 p){return fract(sin(dot(p,vec2(37.41,89.1)))*42174.119);}
 void main(){
  vec2 axis=v-.5;float r=dot(axis,axis);
  vec2 p=v+axis*(r-.5)*.054;
  float noise=hash(floor(v/stepSize)+fract(clock)*16.);
  float depth=texture2D(depthMap,p).r;
  float eye=nearPlane/max(1.-depth,.00004);
  float coc=aperture*smoothstep(1.05,3.1,eye);
  vec3 c=texture2D(shot,p).rgb;
  // Camera lens. Short directional streaks during impacts, long focus in flight.
  vec3 glow=vec3(0.),blur=vec3(0.);
  float occ=0.;
  for(int i=0;i<10;i++){
    float a=float(i)*2.39996+noise*.57;
    vec2 offset=vec2(cos(a),sin(a))*sqrt(.06+float(i)*.102);
    vec2 delta=offset*stepSize*(12.+11.*shock);
    vec3 l=texture2D(shot,p+delta).rgb;
    glow+=max(vec3(0.),l-.66)*.076;
    if(coc>.01)blur+=texture2D(shot,p+offset*stepSize*(coc*9.)).rgb;
    // Suppress the depth discontinuity between buildings and the sky.
    if(i<5){
      float z=nearPlane/max(1.-texture2D(depthMap,p+delta*.68).r,.00004);
      float h=(eye-z)/max(eye,.1);
      occ+=smoothstep(.022,.13,h)*(1.-smoothstep(.17,.49,h));
    }
  }
  c=mix(c,blur*.1,clamp(coc*1.35,0.,1.));
  c*=1.-occ*.057;
  vec2 trail=axis*(.002+.038*momentum+.048*shock)*r;
  c=c*.65+.18*texture2D(shot,p+trail).rgb+.17*texture2D(shot,p-trail).rgb;
  c+=glow*vec3(1.06,.92,.81);
  vec2 dd=v-lens;
  // A lens streak only exists while sunlight actually reaches the lens.
  float heat=smoothstep(.55,.98,texture2D(shot,lens).r)*step(0.,lens.x)*step(lens.x,1.)*step(0.,lens.y)*step(lens.y,1.);
  c+=heat*vec3(.125,.075,.029)*exp(-length(dd)*6.4);
  c+=heat*vec3(.33,.18,.09)*exp(-abs(dd.y)*324.)*exp(-abs(dd.x)*5.);
  float lum=dot(c,vec3(.25,.63,.12));
  c=mix(vec3(lum),c,.91);
  c=(c-.32)*1.11+.32;
  c+=vec3(.014,.036,.052)*(1.-smoothstep(.12,.63,lum));
  c*=vec3(1.01,.997,.978);
  c-=max(c-.79,0.)*.28;
  c*=1.-r*.56;c+=vec3(.64,.025,.006)*r*bloody;
  c+=(noise-.5)*.018;
  gl_FragColor=vec4(c,1.);
 }`}))
 quad.frustumCulled=false;group.add(quad)
 return {uniforms,group,camera}
}

// Sample one transported frame per axle, so a vehicle stays rigid as it
// crests a bend. The bodywork picks up the same sky and sun as the street.
export function carPaint(uni,map,paint){
 return new T.ShaderMaterial({
  uniforms:{...uni,finish:{value:map},tone:{value:paint}},
  vertexShader:sdf+`
    varying vec3 n,w,local;varying vec2 st;
    void main(){
      vec3 center=modelMatrix[3].xyz;
      vec3 delta=mat3(modelMatrix)*position;

      vec3 a=bent(center+vec3(0.,0.,1.29)),b=bent(center-vec3(0.,0.,1.29));
      vec3 tangent=normalize(a-b),normalY=normalize(cross(tangent,vec3(1.,0.,0.)));
      mat3 basis=mat3(vec3(1.,0.,0.),normalY,tangent);
      vec3 at=mix(a,b,.5);
      w=at+basis*delta;
      n=normalize(basis*mat3(modelMatrix)*normal);st=uv;local=position;
      gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
    }`,
  fragmentShader:look+`
    varying vec3 n,w,local;varying vec2 st;
    uniform sampler2D finish;uniform vec3 tone;
    void main(){
      vec3 src=texture2D(finish,st).rgb;
      float body=smoothstep(.062,.245,src.r-max(src.g,src.b));
      vec3 base=mix(src,tone*src.r*1.2+vec3(src.g*.29),body);
      vec3 N=normalize(n),V=normalize(cameraPosition-w),r=reflect(-V,N);
      float fresnel=pow(1.-clamp(dot(V,N),0.,1.),3.);
      vec3 c=base*(vec3(.48,.53,.59)+vec3(.53,.4,.27)*max(dot(N,sun),0.));
      c+=sky(r)*(.16+.55*fresnel)*smoothstep(.18,.58,local.y);
      c+=vec3(1.,.71,.34)*pow(max(0.,dot(r,sun)),51.);
      float edge=abs(local.x);
      float front=smoothstep(1.72,1.96,-local.z)*smoothstep(.32,.5,edge)*(1.-smoothstep(.84,.95,edge));
      float back=smoothstep(1.8,2.09,local.z)*smoothstep(.22,.46,edge);
      c+=vec3(1.45,1.33,1.09)*front*exp(-pow(abs(local.y-.65+.04*edge)*16.,2.));
      c+=vec3(1.62,.06,.015)*back*exp(-pow(abs(local.y-.848)*17.,2.));
      c=mix(c,vec3(.54,.61,.65),1.-exp(-length(cameraPosition-w)*.004));
      gl_FragColor=vec4(c,1.);
    }`
 })
}
