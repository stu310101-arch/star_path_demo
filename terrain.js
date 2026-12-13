// Each key view is a real photograph and a logarithmic depth buffer.
// Draw a textured surface in world space and look through the interpolated lens.
// No clock or playback position. Calling draw twice with the same input gives the same view.
window.createTerrain=function(canvas,onFailure){
  const gl=canvas.getContext('webgl',{alpha:false,depth:true,antialias:false,preserveDrawingBuffer:true})
  const path=window.flightPath
  if (!gl||!path||!gl.getParameter(gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS)||!gl.getExtension('OES_standard_derivatives'))return null
  const vertex=`
    precision highp float;
    attribute vec2 point;
    uniform mat3 srcBasis, dstBasis;
    uniform vec3 delta;
    uniform float srcTan,dstTan,aspect;
    uniform sampler2D range;
    varying vec2 tex;
    void main(){
      tex=point;
      float z=.2*pow(800.,texture2D(range,point).r);
      vec2 ndc=vec2(point.x*2.-1.,1.-point.y*2.);
      vec3 dir=vec3(ndc*vec2(aspect,1.)*srcTan,-1.);
      vec3 view=(srcBasis*(dir*z)+delta)*dstBasis;
      // Extend the outermost pixels of each mesh, where a neighbour has more coverage.
      vec2 clip=view.xy/vec2(aspect*dstTan,dstTan);
      if(point.x<.00001)clip.x=min(clip.x,view.z);
      if(point.x>.99999)clip.x=max(clip.x,-view.z);
      if(point.y<.00001)clip.y=max(clip.y,-view.z);
      if(point.y>.99999)clip.y=min(clip.y,view.z);
      gl_Position=vec4(clip,-view.z-.04,-view.z);
    }`
  const fragment=`
    #extension GL_OES_standard_derivatives : enable
    precision highp float;
    varying vec2 tex;
    uniform sampler2D color;
    uniform float amount;
    uniform sampler2D reference;
    uniform vec2 resolution;
    void main(){
      vec3 rgb=texture2D(color,tex).rgb;
      // Disocclusion near a roof or tree creates an elongated triangle.
      // Estimate its usable coverage and take the other eye at that silhouette.
      vec2 dx=dFdx(tex*resolution),dy=dFdy(tex*resolution);
      float footprint=abs(dx.x*dy.y-dx.y*dy.x);
      float valid=smoothstep(.22,.72,footprint);
      if(amount<0.){gl_FragColor=vec4(rgb,valid);return;}
      if(amount>=1.){gl_FragColor=vec4(rgb,1.);return;}
      vec4 base=texture2D(reference,gl_FragCoord.xy/resolution);
      vec2 pair=vec2(1.-amount,amount)*(.001+vec2(base.a,valid));
      gl_FragColor=vec4(mix(base.rgb,rgb,pair.y/(pair.x+pair.y)),1.);
    }`
  const program=gl.createProgram()
  for(const [type,text] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
    const s=gl.createShader(type)
    gl.shaderSource(s,text); gl.compileShader(s)
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))return null
    gl.attachShader(program,s)
  }
  gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))return null
  gl.useProgram(program)
  const names=['srcBasis','dstBasis','delta','srcTan','dstTan','aspect','color','range','amount','reference','resolution']
  const u=Object.fromEntries(names.map(key=>[key,gl.getUniformLocation(program,key)]))
  const cols=innerWidth<800?144:244,rows=Math.round(cols/1.81)
  const points=[],cells=[]
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
    points.push(i/cols,j/rows)
    const a=j*(cols+1)+i,b=a+cols+1
    if(i<cols&&j<rows)cells.push(a,b,a+1,b,b+1,a+1)
  }
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(points),gl.STATIC_DRAW)
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer())
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(cells),gl.STATIC_DRAW)
  const attr=gl.getAttribLocation(program,'point')
  gl.enableVertexAttribArray(attr)
  gl.vertexAttribPointer(attr,2,gl.FLOAT,false,0,0)
  gl.uniform1i(u.color,0);gl.uniform1i(u.range,1)
  gl.uniform1f(u.aspect,1920/1061)
  gl.enable(gl.DEPTH_TEST)
  gl.depthFunc(gl.LEQUAL)
  gl.uniform1i(u.reference,2)
  const buffer=gl.createFramebuffer(),depth=gl.createRenderbuffer(),reference=gl.createTexture()
  const empty=gl.createTexture()
  gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,empty)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
  function initTarget(){
    const {width,height}=canvas
    gl.uniform2f(u.resolution,width,height)
    gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,reference)
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,width,height,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
    for(const key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,key,gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST)
    gl.bindFramebuffer(gl.FRAMEBUFFER,buffer)
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,reference,0)
    gl.bindRenderbuffer(gl.RENDERBUFFER,depth)
    gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,width,height)
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth)
    gl.bindFramebuffer(gl.FRAMEBUFFER,null)
  }
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE)
  gl.clearColor(.0,.05,.135,1.)
  const pictures={},loaded=new Set(),assets=new Map(),decoding=new Set()
  let target=0,previous=0,sign=1,scheduled=false,visible=false,dead=false
  const indices=path.indices
  function fail(){
    if(dead)return
    dead=true; canvas.hidden=true;onFailure()
  }
  function upload(img,unit){
    const texture=gl.createTexture()
    gl.activeTexture(gl.TEXTURE0+unit)
    gl.bindTexture(gl.TEXTURE_2D,texture)
    for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,axis,gl.CLAMP_TO_EDGE)
    for(const key of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,key,unit?gl.NEAREST:gl.LINEAR)
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img)
    return texture
  }
  function requestBundle(index){
    if(index<0||index>=indices.length)return
    const id=Math.floor(index/4)
    if(loaded.has(id))return
    loaded.add(id)
    const script=document.createElement('script')
    script.src='media/voyage/'+id+'.js'
    script.onload=()=>script.remove();script.onerror=fail
    document.head.append(script)
  }
  function prepare(index){
    const n=indices[index]
    if(n===undefined||assets.has(n)||dead||decoding.has(n))return
    if(!pictures[n]){requestBundle(index);return}
    decoding.add(n)
    const pair=pictures[n].map((src,i)=>{
      const img=new Image();img.decoding='async'
      img.src='data:image/'+(i?'png':'webp')+';base64,'+src
      return img
    })
    Promise.all(pair.map(img=>img.decode())).then(()=>{
      decoding.delete(n)
      if(dead||Math.abs(n-target)>44)return
      if(assets.size>=10){
        const far=[...assets.keys()].sort((a,b)=>Math.abs(b-target)-Math.abs(a-target))[0]
        assets.get(far).forEach(t=>gl.deleteTexture(t));assets.delete(far)
      }
      assets.set(n,pair.map(upload))
      schedule()
    }).catch(fail)
  }
  window.loadViews=data=>{Object.assign(pictures,data);schedule()}
  function schedule(){
    if(scheduled||dead)return
    scheduled=true;requestAnimationFrame(()=>{scheduled=false;render()})
  }
  function drawSurface(n,dst,weight){
    const src=path.poses[n]
    gl.clear(gl.DEPTH_BUFFER_BIT)
    gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,weight<0?empty:reference)
    const tex=assets.get(n)
    tex.forEach((value,j)=>{gl.activeTexture(gl.TEXTURE0+j);gl.bindTexture(gl.TEXTURE_2D,value)})
    gl.uniformMatrix3fv(u.srcBasis,false,src.slice(3,12))
    gl.uniformMatrix3fv(u.dstBasis,false,dst.slice(3,12))
    gl.uniform3f(u.delta,src[0]-dst[0],src[1]-dst[1],src[2]-dst[2])
    gl.uniform1f(u.dstTan,dst[12]);gl.uniform1f(u.srcTan,src[12])
    gl.uniform1f(u.amount,weight)
    gl.drawElements(gl.TRIANGLES,cells.length,gl.UNSIGNED_SHORT,0)
  }
  function render(){
    if(dead)return false
    const n=target
    let hi=indices.findIndex(value=>value>=n)
    if(hi<0)hi=indices.length-1
    const lo=Math.max(0,hi-1)
    prepare(hi);prepare(lo)
    if(n!==previous)sign=n>previous?1:-1
    if(!navigator.connection?.saveData&&n>0){
      requestBundle(hi+4*sign)
      requestBundle(hi+8*sign)
    }
    if(decoding.size<6){
      for(let i=1;i<=3;i++)prepare(sign===1?hi+i:lo-i)
      prepare(sign===1?lo-1:hi+1)
    }
    previous=n
    const a=indices[lo],b=indices[hi]
    const okA=assets.has(a),okB=assets.has(b)
    if(!okA&&!okB)return false
    const j=Math.floor(n),p=path.poses[j],q=path.poses[Math.min(j+1,path.poses.length-1)]
    const pose=p.map((v,i)=>v+(q[i]-v)*(n-j))
    const t=a===b?1:(n-a)/(b-a)
    gl.viewport(0,0,canvas.width,canvas.height)
    gl.clear(gl.COLOR_BUFFER_BIT)
    if(okA&&okB&&t>.001&&t<.999){
      gl.bindFramebuffer(gl.FRAMEBUFFER,buffer)
      drawSurface(a,pose,-1)
      gl.bindFramebuffer(gl.FRAMEBUFFER,null)
      drawSurface(b,pose,t*t*(3-2*t))
    }else drawSurface((t>.5&&okB)||!okA?b:a,pose,1)

    if(!visible){visible=true;canvas.classList.add('live')}
    return true
  }
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fail()})
  return {
    draw(value){target=value;return render()},
    ready(value){
      target=value
      const b=indices.findIndex(n=>n>=value),a=Math.max(0,b-1)
      prepare(a);prepare(b)
      return assets.has(indices[a])&&assets.has(indices[b])
    },
    warm(){prepare(0);prepare(1)},
    resize(){
      canvas.width=innerWidth<=744?960:1376;canvas.height=innerWidth<=744?530:760
      initTarget()
      if(visible)render()
    }
  }
}
