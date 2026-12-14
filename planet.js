import * as THREE from 'three';

// A fragment ray through a unit sphere gives the horizon without tessellation.
// Keep the direct, reflected and scattered light separate until the last step.
const vertex = /* glsl */`
varying vec2 pixel;
uniform vec2 aspect;
void main(){
  pixel = position.xy * aspect / .79;
  gl_Position = vec4(position.xy,0.,1.);
}`;
const fragment = /* glsl */`
uniform sampler2D land, night, clouds;
uniform mat3 toLocal;
uniform vec3 sun;
uniform float drift;
varying vec2 pixel;
const float TAU = 6.28318530718;
float sq(float a){return a*a;}
vec2 latLng(vec3 n){
  return vec2(.5+atan(-n.z,n.x)/TAU,.5+asin(clamp(n.y,-1.,1.))*2./TAU);
}
void main(){
  vec2 p=pixel;
  float radius=length(p);
  float edge=radius-1.;
  float pixelWidth=fwidth(radius);
  if(edge>.256)discard;

  vec3 n=normalize(vec3(p,sqrt(max(0.,1.-dot(p,p)))));
  float facing=dot(sun,n);
  float light=smoothstep(-.28,.39,facing);
  float scatter=smoothstep(-.7,.95,facing);
  float rim=1.-n.z;
  vec3 color=vec3(0.);
  if(edge<pixelWidth){
    vec3 ground=toLocal*n;
    vec2 uv=latLng(ground);

    // Derivatives wrap across the date line. This avoids a blurry strip
    // when the Pacific turns towards the camera.
    vec2 dx=dFdx(uv),dy=dFdy(uv);
    dx.x-=round(dx.x);dy.x-=round(dy.x);
    vec3 day=textureGrad(land,uv,dx,dy).rgb;
    float ocean=smoothstep(.016,.119,day.b-max(day.r,day.g));
    float brightness=dot(day,vec3(.26,.66,.08));
    float highland=clamp((brightness-.082)*1.68,.0,1.);
    vec3 water=mix(vec3(.009,.118,.212),vec3(.028,.571,.673),clamp(day.b*1.75-.08,0.,1.));
    vec3 continent=mix(vec3(.049,.165,.178),vec3(.644,.64,.509),highland);
    continent+=vec3(.3,.3,.26)*(day-vec3(brightness));
    continent=mix(continent,vec3(.853,.93,.963),smoothstep(.52,.91,brightness));
    vec3 surface=mix(continent,water,ocean);
    float spec=pow(max(0.,dot(n,normalize(sun+vec3(0.,0.,1.)))),46.);
    vec3 reflected=vec3(.45,.7,.76)*spec*ocean*.66;
    color=(surface*(.31+.92*max(0.,facing))+reflected)*light;
    color+=vec3(.014,.046,.098)+vec3(.016,.095,.155)*brightness*(1.-ocean);
    color+=vec3(.0,.022,.035)*ocean*(1.-light);

    // The slightly higher weather shell drifts with a latitude-dependent wind.
    vec3 shell=normalize(vec3(p,sqrt(max(0.,1.009-dot(p,p)))));
    vec2 weather=latLng(toLocal*shell);
    weather.x+=drift+.005*sin(14.*ground.y+drift*30.);
    float vapor=textureGrad(clouds,weather,dx,dy).r;
    float shadow=textureGrad(clouds,weather+vec2(-.002,-.001),dx,dy).r;
    float fog=smoothstep(.072,.88,vapor);
    color*=1.-shadow*light*.37;
    vec3 billow=mix(vec3(.118,.204,.309),vec3(.855,.949,.982),light*(.57+.45*max(0.,facing)));
    color=mix(color,billow,fog*(.41+.46*light));

    // VIIRS lights include an underlay. Extract warm emission and draw a
    // second, wider and dimmer exposure for the halo around bright cities.
    vec3 source=textureGrad(night,uv,dx,dy).rgb;
    vec3 blur=textureGrad(night,uv,dx*3.8,dy*3.8).rgb;
    float lights=max(0.,source.r-source.b*.48-.026);
    float haze=max(0.,blur.r-blur.b*.54-.033);
    vec3 emission=vec3(1.,.539,.186)*pow(lights,.75)*2.45+vec3(.73,.294,.078)*haze;
    emission+=vec3(.41,.52,.39)*smoothstep(.33,.75,lights);
    color+=emission*(1.-.985*smoothstep(-.34,.27,facing))*(1.-fog*.48);

    // A short, warm band curls around the terminator.
    color+=vec3(.13,.065,.012)*exp(-sq((facing-.018)/.107))*highland;
    color+=vec3(.041,.24,.434)*rim*rim*(.54+scatter);
    color+=vec3(.45,.813,.96)*pow(rim,6.)*(.23+.76*scatter);
    color+=vec3(.4,.61,.73)*pow(rim,20.)*(.26+.84*scatter);
  }
  float atm=max(0.,edge);
  vec3 shine=mix(vec3(.084,.38,.82),vec3(.61,.97,1.),scatter);
  float opacity=(.23+.76*scatter)*(.70*exp(-145.*atm)+.23*exp(-41.*atm)+.15*exp(-11.*atm));
  opacity*=1.-smoothstep(.177,.256,atm);
  vec3 outer=mix(shine,vec3(.04,.45,1.),smoothstep(.0,.04,atm));
  float inside=1.-smoothstep(-pixelWidth*.55,pixelWidth*.55,edge);
  float a=mix(opacity,1.,inside);
  gl_FragColor=vec4(mix(outer,color,inside),a);
}`;

// Physical orbits, with parts on the far side occluded by the planet.
const pathVertex=/* glsl */`
  varying vec3 world;
  varying float phase;
  attribute float progress;
  void main(){
    world=(modelMatrix*vec4(position,1.)).xyz;
    phase=progress;
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
  }`;
const pathFragment=/* glsl */`
  varying vec3 world;
  varying float phase;
  uniform float strength, leader;
  void main(){
    if(world.z<0. && dot(world.xy,world.xy)<1.)discard;
    float d=fract(leader-phase);
    float trail=exp(-d*16.);
    float pass=smoothstep(-.56,.8,world.z);
    gl_FragColor=vec4(mix(vec3(.57,.86,1.),vec3(.89,.985,1.),trail),
      strength*mix(.28,.75,pass)+.6*trail);
  }`;
const dotVertex=/* glsl */`
  varying vec2 v;
  void main(){
    v=uv*2.-1.;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`;
const dotFragment=/* glsl */`
  varying vec2 v;
  uniform vec3 tint;
  void main(){
    float d=length(v);
    float energy=1.-smoothstep(.104,.17,d);
    float glow=exp(-d*4.9);
    gl_FragColor=vec4(mix(tint,vec3(1.),energy),min(1.,energy+glow*1.3)*(1.-smoothstep(.65,1.,d)));
  }`;

const TAU=Math.PI*2;
function flight(scene,radius,inclination,twist,hue,strength){
  const points=[],phase=[],count=384;
  for(let i=0;i<=count;i++){
    const a=TAU*i/count;
    points.push(new THREE.Vector3(Math.cos(a)*radius,Math.sin(a)*radius,0));
    phase.push(i/count);
  }
  const geometry=new THREE.BufferGeometry().setFromPoints(points);
  geometry.setAttribute('progress',new THREE.Float32BufferAttribute(phase,1));
  const uniforms={strength:{value:strength},leader:{value:0}};
  const track=new THREE.Line(geometry,new THREE.ShaderMaterial({
    uniforms,vertexShader:pathVertex,fragmentShader:pathFragment,transparent:true,depthTest:false,depthWrite:false
  }));
  const satellite=new THREE.Mesh(new THREE.PlaneGeometry(.142,.142),new THREE.ShaderMaterial({
    uniforms:{tint:{value:new THREE.Vector3(...hue)}},vertexShader:dotVertex,fragmentShader:dotFragment,
    transparent:true,depthWrite:false,depthTest:false,blending:THREE.AdditiveBlending
  }));
  satellite.renderOrder=4;
  scene.add(track,satellite);
  return (phase,x,y)=>{
    uniforms.leader.value=phase;
    track.rotation.set(inclination+x*.085,0,twist+y*.072,'ZXY');
    satellite.position.set(Math.cos(TAU*phase)*radius,Math.sin(TAU*phase)*radius,0).applyQuaternion(track.quaternion);
    const {x:a,y:b,z}=satellite.position;
    satellite.visible=z>0||a*a+b*b>1.004;
    satellite.scale.setScalar(.94+.116*Math.cos(phase*55.));
  };
}

export function mountEarth(canvas){
  // Keep the artwork visible during the first texture decode, and on devices
  // where WebGL has been disabled or the graphics context was lost.
  const poster=()=>{canvas.style.background='url("art/earth.webp") center / contain no-repeat'};
  poster();
  const none=()=>{};
  const backup={update:none,resize:none,dispose:none};
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true});
  if(!gl)return backup;
  let renderer;
  try{renderer=new THREE.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true})}catch{return backup}
  const camera=new THREE.OrthographicCamera(-1,1,1,-1,.1,8);
  camera.position.z=4;
  const scene=new THREE.Scene();
  const uniforms={
    aspect:{value:new THREE.Vector2(1,1)},toLocal:{value:new THREE.Matrix3()},
    sun:{value:new THREE.Vector3(-.79,.6,-.24).normalize()},drift:{value:0},
    land:{value:null},night:{value:null},clouds:{value:null}
  };
  const surface=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({
    uniforms,transparent:true,depthTest:false,depthWrite:false,vertexShader:vertex,fragmentShader:fragment
  }));
  surface.renderOrder=-1;
  scene.add(surface);
  const tracks=[
    flight(scene,1.208,1.322,.387,[.35,.78,1.],.69),
    flight(scene,1.163,1.236,-.808,[1.,.74,.38],.53),
    flight(scene,1.097,1.057,1.186,[.39,.82,1.],.31)
  ];
  const euler=new THREE.Euler(),rotation=new THREE.Matrix4();
  let complete=false,lost=false,dead=false,disconnected=false,last=[0,0,0,0,0],rendered=false;
  renderer.debug.onShaderError=()=>{disconnected=true;poster()};
  function resize(){
    if(dead)return;
    const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight);
    const d=Math.min(devicePixelRatio||1,2,(innerWidth<780?1024:1550)/Math.max(w,h));
    rendered=false;
    renderer.setSize(Math.round(w*d),Math.round(h*d),false);
    uniforms.aspect.value.set(w/Math.min(w,h),h/Math.min(w,h));
    camera.right=uniforms.aspect.value.x/.79;camera.top=uniforms.aspect.value.y/.79;
    camera.left=-camera.right;camera.bottom=-camera.top;camera.updateProjectionMatrix();
  }
  function update(t=0,scroll=0,x=0,y=0,angle=0){
    // An unchanged frame (e.g. a quiet, reduced-motion page) needs no GPU work.
    if(rendered&&t===last[0]&&scroll===last[1]&&x===last[2]&&y===last[3]&&angle===last[4])return;
    last=[t,scroll,x,y,angle];
    if(!complete||lost||dead||disconnected)return;
    const wind=t*.013;
    euler.set(.466+.06*y,-2.506+wind+angle+scroll*1.67+.068*x,-.17-.064*scroll,'ZXY');
    rotation.makeRotationFromEuler(euler);
    uniforms.toLocal.value.setFromMatrix4(rotation).transpose();
    uniforms.sun.value.set(-.85+.06*x,.546+.063*y,-.211+.08*scroll).normalize();
    uniforms.drift.value=(t*.00052)%1;
    tracks[0](.307+t*.029+scroll*.31,x,y);
    tracks[1](.058+t*.019+scroll*.147,-y,x);
    tracks[2](.568+t*.026+scroll*.244,x,-y);
    renderer.render(scene,camera);rendered=true;
  }
  const lostContext=()=>{lost=true;poster()};
  const restored=()=>{lost=false;resize();update(...last);if(complete&&!disconnected)canvas.style.background='none'};
  canvas.addEventListener('webglcontextlost',lostContext);
  canvas.addEventListener('webglcontextrestored',restored);
  const textureLoader=new THREE.TextureLoader();
  async function raster(name,filename){
    const tex=await textureLoader.loadAsync('art/'+filename);
    if(dead){tex.dispose();return}
    const width=Math.min(renderer.capabilities.maxTextureSize,innerWidth<780?2816:4096);
    if(tex.image.width>width){
      const reduced=document.createElement('canvas');reduced.width=width;reduced.height=width/2;
      reduced.getContext('2d',{alpha:false}).drawImage(tex.image,0,0,width,width/2);
      tex.image=reduced;
    }
    tex.wrapS=THREE.RepeatWrapping;
    tex.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
    uniforms[name].value=tex;
    renderer.initTexture(tex);
  }
  resize();
  Promise.all([raster('land','day.jpg'),raster('clouds','clouds.jpg'),raster('night','night.jpg')]).then(()=>{
    if(dead)return;
    complete=true;update(...last);
    if(!lost&&!disconnected)canvas.style.background='none';
  }).catch(()=>{disconnected=true;poster()});
  function dispose(){
    dead=true;
    canvas.removeEventListener('webglcontextlost',lostContext);
    canvas.removeEventListener('webglcontextrestored',restored);
    scene.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});
    for(const name of ['land','night','clouds'])uniforms[name].value?.dispose();
    renderer.dispose();
  }
  return {resize,update,dispose};
}
