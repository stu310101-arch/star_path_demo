// The game supplies the world. This independent sky layer also works from file://.
(() => {
  const canvas = document.querySelector('#sky'), orbit = document.querySelector('.planet')
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const gl = canvas.getContext('webgl',{ antialias:false, alpha:false, depth:false, preserveDrawingBuffer:true })
  if (!gl) return
  const vertex = 'attribute vec2 corner; void main(){gl_Position=vec4(corner,0.,1.);}'
  const fragment = `
  precision highp float;
  uniform vec2 size, center;
  uniform float diameter;
  float hash(vec2 p){
    vec3 v=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
    v+=dot(v,v.yzx+33.33);
    return fract((v.x+v.y)*v.z);
  }
  float noise(vec2 p){
    vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
  }
  float cloud(vec2 p){
    float a=.53,v=0.;
    for(int n=0;n<7;n++){
      v+=a*noise(p);
      p=mat2(1.64,1.19,-1.19,1.64)*p+8.8; a*=.51;
    }
    return v;
  }
  vec3 dust(vec2 p,float space,float density,float s){
    vec2 g=floor(p/space);
    float val=hash(g+3.87);
    vec2 pos=(vec2(hash(g+2.12),hash(g+7.95))-.5)*.84;
    vec2 d=(fract(p/space)-.5-pos)*space;
    float r=length(d);
    float k=hash(g*.57+3.3);
    float brightness=(.18+.75*k)*step(1.-density,val);
    float star=1.-smoothstep(.01,.45+s*k,r);
    star+=.10*exp(-r*.48)*s;
    if (s>1.4) star+=.82*(exp(-abs(d.x)*3.-abs(d.y)*.19)+exp(-abs(d.y)*3.-abs(d.x)*.24));
    return brightness*star*mix(vec3(.46,.70,1.),vec3(1.,.84,.57),hash(g+7.));
  }
  float flare(vec2 p){
    vec2 d=abs(p);
    return .36*exp(-length(p)*.12)+1.1*exp(-sqrt(d.x*d.y)*.89-length(p)*.066);
  }
  void main(){
    vec2 px=gl_FragCoord.xy;
    vec2 uv=px/size;
    vec2 q=(px-center)/diameter;
    float r=length(q);
    float behind=smoothstep(.398,.476,r);
    vec2 p=(px-size*.5)/size.y;
    vec2 u=mat2(.918,-.397,.397,.918)*p;
    float neb=cloud(u*vec2(3.2,5.)+7.);
    float field=cloud(u*vec2(4.,8.)+12.*neb*.15);
    float band=exp(-4.6*abs(u.y-.04+neb*.34-.20));
    float halo=exp(-3.2*abs(r-.36));
    vec3 rgb=vec3(.015,.031,.082)+vec3(.025,.085,.165)*halo;
    rgb+=mix(vec3(.076,.15,.48),vec3(.055,.35,.49),smoothstep(-.25,.32,u.x+neb-.55))
       *pow(max(.0,field-.13),2.)*(.9+4.*band)*(.22+.95*halo);
    rgb+=vec3(.03,.068,.11)*pow(neb,2.)*band;
    rgb+=vec3(.10,.29,.36)*exp(-28.*abs(r-.397));
    rgb+=dust(px,13.,.21,.66)*(.56+band)+dust(px,43.,.44,1.15)+dust(px,156.,.54,1.94);
    rgb+=dust(px,5.,.14,.3)*band*neb*.96;
    rgb+=(hash(px)-.5)*.017;
    rgb*=behind;
    vec2 t=mat2(.947,-.321,.321,.947)*q;
    float a=atan(t.y/.19,t.x/.61);
    float w=length(t/vec2(.61,.19));
    float line=abs(w-1.)*diameter*.226;
    float ring=(1.-smoothstep(.04,1.3,line))*(.5+.25*sin(2.*a+.3));
    ring+=.12*exp(-line*.26);
    vec3 gold=vec3(1.,.754,.422);
    rgb+=gold*ring*mix(.29+.54*behind,behind,step(0.,t.y));
    float d=abs(length(t/vec2(.65,.219))-1.)*diameter*.24;
    rgb+=gold*(1.-smoothstep(.0,1.,d))*.58*step(.84,fract(a*39.))*behind;
    rgb+=gold*(flare((t-vec2(.574,.064))*diameter)+flare((t+vec2(.535,.091))*diameter));
    rgb+=vec3(.77,.90,1.)*flare((q-vec2(.365,.373))*diameter);
    gl_FragColor=vec4(rgb,1.);
  }`
  function build() {
    const program=gl.createProgram()
    for(const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
      const sh=gl.createShader(type)
      gl.shaderSource(sh,src); gl.compileShader(sh)
      if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS)) return
      gl.attachShader(program,sh)
    }
    gl.linkProgram(program)
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))return
    gl.useProgram(program)
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1, 3,-1, -1,3]),gl.STATIC_DRAW)
    const a=gl.getAttribLocation(program,'corner')
    gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0); gl.enableVertexAttribArray(a)
    const uniform=name=>gl.getUniformLocation(program,name)
    const size=uniform('size'),center=uniform('center'),diameter=uniform('diameter')
    return () => {
      const unit=Math.min(1.5,devicePixelRatio,2400/innerWidth)
      const box=orbit.getBoundingClientRect(),screen=canvas.parentElement.getBoundingClientRect()
      canvas.width=Math.floor(screen.width*unit); canvas.height=Math.floor(screen.height*unit)
      gl.viewport(0,0,canvas.width,canvas.height)
      gl.uniform2f(size,canvas.width,canvas.height)
      gl.uniform2f(center,(box.left+box.width/2)*unit,canvas.height-(box.top+box.height/2)*unit)
      gl.uniform1f(diameter,box.width*unit)
      gl.drawArrays(gl.TRIANGLES,0,3)
      canvas.parentElement.classList.add('ready')
    }
  }
  let draw=build(), wait
  if(!draw)return
  draw()
  window.addEventListener('resize',()=>{clearTimeout(wait);wait=setTimeout(()=>draw?.(),110)})
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();canvas.parentElement.classList.remove('ready')})
  canvas.addEventListener('webglcontextrestored',()=>{draw=build();draw?.()})
  // Translate the cached sky a few pixels without recompiling the star field.
  let x=0,y=0,tx=0,ty=0,id=0
  function follow(){
    x+=(tx-x)*.105; y+=(ty-y)*.105
    canvas.style.transform='translate3d('+x+'px,'+y+'px,0) scale(1.012)'
    id=Math.abs(tx-x)+Math.abs(ty-y)>.08?requestAnimationFrame(follow):0
  }
  window.addEventListener('pointermove',e=>{
    if (motion.matches || scrollY>0 || document.querySelector('dialog[open]'))return
    tx=(.5-e.clientX/innerWidth)*Math.min(10,innerWidth*.009)
    ty=(.5-e.clientY/innerHeight)*Math.min(8,innerHeight*.009)
    if(!id)id=requestAnimationFrame(follow)
  },{passive:true})
})()
