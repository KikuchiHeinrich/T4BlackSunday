/* Offline animation rig for the original panicked artwork.
   Render 48 changing poses, then 12 rest frames, for each of three phrases. */
(function () {
  const WIDTH = 1672, HEIGHT = 941, FRAMES = 48, FPS = 24;
  const PHRASES = [0, 2500, 5000], CYCLE = 7500;
  const smooth = (a, b, value) => {
    const t = Math.max(0, Math.min(1, (value - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  function ellipse(x, y, cx, cy, rx, ry) {
    return 1 - smooth(.15, 1, Math.hypot((x-cx)/rx, (y-cy)/ry));
  }
  function poseForFrame(frame, phrase = 0) {
    const t = frame / (FRAMES - 1);
    const envelope = smooth(0,.12,t) * (1-smooth(.88,1,t));
    const fingers = Array(8).fill(0);
    // Alternating finger taps, eased from rest to lift and back to the keys.
    const fingersInOrder = [[0,5,1,4,2,6,1],[5,1,6,0,4,2,5],[1,4,0,6,2,5,1]][phrase];
    fingersInOrder.forEach((finger, index) => {
      const center = .10 + index * .13;
      const distance = Math.abs(t-center) / .11;
      if (distance < 1) fingers[finger] += (Math.cos(distance*Math.PI/2) ** 2) * (5 + index % 3) * envelope;
    });
    const wrist = [
      envelope * (8 + 25*Math.sin(t*Math.PI*3 + phrase*.14)**2),
      envelope * (7 + 23*Math.sin(t*Math.PI*3 + Math.PI*.5 + phrase*.14)**2)
    ];
    return { left: fingers.slice(0,4), right: fingers.slice(4), wrist };
  }
  const POSES = Array.from({length:3}, (_, phrase) => Array.from({length:FRAMES},(_,frame)=>poseForFrame(frame, phrase)));
  const REST = {left:[0,0,0,0],right:[0,0,0,0],wrist:[0,0]};
  function sample(milliseconds) {
    const time = milliseconds % CYCLE;
    for(let phrase=0;phrase<PHRASES.length;phrase++) {
      const age = time-PHRASES[phrase];
      if(age>=0 && age<2000) {
        const frame = Math.min(FRAMES-1, Math.floor(age*FPS/1000));
        return {pose:POSES[phrase][frame],frame,phrase,phase:'typing',key:`${phrase}:${frame}`};
      }
    }
    return {pose:REST,frame:-1,phrase:-1,phase:'thinking',key:'rest'};
  }
  const vertexSource = `
    attribute vec2 a_position;
    attribute vec4 a_left;
    attribute vec4 a_right;
    attribute vec2 a_wrist;
    uniform vec4 u_left;
    uniform vec4 u_right;
    uniform vec2 u_wrist;
    varying vec2 v_uv;
    void main(){
      v_uv=a_position;
      float dy=dot(a_left,u_left)+dot(a_right,u_right)+dot(a_wrist,u_wrist);
      float dx=(a_wrist.x*u_wrist.x-a_wrist.y*u_wrist.y)*.12;
      vec2 p=a_position+vec2(dx/1672.0,-dy/941.0);
      gl_Position=vec4(p.x*2.0-1.0,1.0-p.y*2.0,0.0,1.0);
    }`;
  const fragmentSource = `
    precision mediump float;
    varying vec2 v_uv;
    uniform sampler2D u_image;
    void main(){gl_FragColor=texture2D(u_image,v_uv);}`;
  class TypingAnimation {
    constructor(canvas, image, onUnavailable) {
      this.canvas=canvas;this.image=image;this.clock=0;this.lastTime=null;this.lastFrame=null;this.raf=null;this.onUnavailable=onUnavailable;
      this.gl=canvas.getContext('webgl',{alpha:false,antialias:false,premultipliedAlpha:false,preserveDrawingBuffer:true});
      if(!this.gl)throw new Error('WebGL is unavailable');
      this.init();this.draw(sample(0));
      this.contextLost=event=>{event.preventDefault();this.pause();this.onUnavailable();};
      canvas.addEventListener('webglcontextlost',this.contextLost);
    }
    init() {
      const gl=this.gl;
      this.canvas.width=WIDTH;this.canvas.height=HEIGHT;
      const compile=(type,source)=>{
        const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);
        if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw new Error('Typing shader failed');
        return shader;
      };
      const vertex=compile(gl.VERTEX_SHADER,vertexSource),fragment=compile(gl.FRAGMENT_SHADER,fragmentSource);
      const program=gl.createProgram();gl.attachShader(program,vertex);gl.attachShader(program,fragment);gl.linkProgram(program);
      if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error('Typing renderer failed');
      gl.deleteShader(vertex);gl.deleteShader(fragment);gl.useProgram(program);this.program=program;
      // Only hand and cuff vertices have nonzero weights. Face vertices are fixed.
      const cols=144,rows=84,positions=[],left=[],right=[],wrists=[],indices=[];
      for(let row=0;row<=rows;row++)for(let col=0;col<=cols;col++){
        const x=col/cols*WIDTH,y=row/rows*HEIGHT;positions.push(col/cols,row/rows);
        const leftLimit=1-smooth(794,836,y),rightLimit=1-smooth(815,855,y);
        [685,710,736,760].forEach(cx=>left.push(ellipse(x,y,cx,747,20,46)*leftLimit));
        [912,939,966,993].forEach(cx=>right.push(ellipse(x,y,cx,774,21,46)*rightLimit));
        wrists.push(ellipse(x,y,750,715,145,130)*leftLimit,ellipse(x,y,976,749,154,135)*rightLimit);
      }
      for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
        const a=row*(cols+1)+col,b=a+1,c=a+cols+1,d=c+1;indices.push(a,c,b,b,c,d);
      }
      const upload=(name,size,values)=>{
        const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(values),gl.STATIC_DRAW);
        const location=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(location);gl.vertexAttribPointer(location,size,gl.FLOAT,false,0,0);
      };
      upload('a_position',2,positions);upload('a_left',4,left);upload('a_right',4,right);upload('a_wrist',2,wrists);
      const indexBuffer=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indexBuffer);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW);this.indexCount=indices.length;
      const texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,this.image);
      this.uniforms=['u_left','u_right','u_wrist'].map(name=>gl.getUniformLocation(program,name));
      gl.uniform1i(gl.getUniformLocation(program,'u_image'),0);gl.viewport(0,0,WIDTH,HEIGHT);
    }
    draw(state) {
      const gl=this.gl;
      gl.uniform4fv(this.uniforms[0],state.pose.left);gl.uniform4fv(this.uniforms[1],state.pose.right);gl.uniform2fv(this.uniforms[2],state.pose.wrist);
      gl.drawElements(gl.TRIANGLES,this.indexCount,gl.UNSIGNED_SHORT,0);
      this.canvas.dataset.frame=String(state.frame);this.canvas.dataset.phase=state.phase;this.lastFrame=state.key;
    }
    tick(time) {
      if(this.lastTime!==null)this.clock+=Math.min(80,time-this.lastTime);
      this.lastTime=time;const state=sample(this.clock);
      if(state.key!==this.lastFrame)this.draw(state);
      this.raf=requestAnimationFrame(timestamp=>this.tick(timestamp));
    }
    play() {if(this.raf!==null)return;this.lastTime=null;this.raf=requestAnimationFrame(timestamp=>this.tick(timestamp));}
    pause() {if(this.raf!==null)cancelAnimationFrame(this.raf);this.raf=null;this.lastTime=null;}
    encourage() {
      // A gift can begin a gentle typing phrase during a rest; never speed up it.
      if(sample(this.clock).phase==='thinking'){this.clock=PHRASES[0];this.lastTime=null;}
    }
  }
  TypingAnimation.FRAMES=FRAMES;TypingAnimation.FPS=FPS;TypingAnimation.sample=sample;
  window.TypingAnimation=TypingAnimation;
})();
