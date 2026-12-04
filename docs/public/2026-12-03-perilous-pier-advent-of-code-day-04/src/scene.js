/* MX-04. Millimetre-inspired local dimensions, Y up, paper exit to the rear. */
class PrinterScene {
  constructor(canvas) {
    this.canvas = canvas;
    this.zoom = 1;
    this.yaw = 0.53;
    this.pitch = 0.43;
    this.separation = 0;
    this.explodeTarget = 0;
    this.spinning = false;
    this.state = { progress: 0, printing: false, rows: [], completed: 0, total: 0 };
    this.batches = new Map();
    this.textureSources = new Map();
    this.textureIds = new Map();
    this.pointers = new Map();
    this.request = 0;
    this.lastFrame = 0;
    this.sheetSignature = '';
    this.headX = -0.30;
    this.motionPreference = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    this.reducedMotion = this.motionPreference?.matches || false;
    this.motionPreference?.addEventListener?.('change', e => {
      this.reducedMotion=e.matches; this.paintSheet(true); this.invalidate();
    });
    this.gl = canvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: false });
    if (this.gl) this.initializeGL();
    else this.soft = canvas.getContext('2d');
    this.makeSurfaces();
    this.build();
    this.bind();
    this.invalidate();
  }

  initializeGL() {
    const gl = this.gl;
    const vertex = `
      attribute vec3 position, normal, tint;
      attribute vec2 uv;
      uniform mat4 camera;
      uniform vec3 offset;
      varying vec3 n, color, point;
      varying vec2 map;
      void main(){
        point = position + offset;
        gl_Position = camera * vec4(point, 1.);
        n=normal; color=tint; map=uv;
      }`;
    const fragment = `
      precision mediump float;
      varying vec3 n, color, point;
      varying vec2 map;
      uniform sampler2D image, grain;
      uniform float mode, opacity, finish;
      uniform vec3 eye;
      void main() {
        vec4 ink = texture2D(image, map);
        if(mode > 2.5){ gl_FragColor = vec4(0.09,0.105,0.108,ink.a * opacity); return; }
        if(mode > .5 && ink.a < .075) discard;
        vec3 unit = normalize(n), light = normalize(vec3(-.68,1.,.65));
        vec3 view = normalize(eye-point);
        vec3 spec = normalize(light+view);
        float facing = max(dot(unit,light),0.);
        float sky = .66 + .17*unit.y + .14*facing + .09*max(unit.z,0.);
        float gloss = pow(max(dot(unit,spec),0.),mix(16.,44.,finish))*(.048+.29*finish);
        vec3 rgb = color * sky;
        if(mode < .5){
          vec3 axis = abs(unit);
          vec2 tile = axis.y >= axis.x && axis.y >= axis.z ? point.xz : (axis.x > axis.z ? point.zy : point.xy);
          rgb *= .975 + .052 * texture2D(grain,tile*1.8).r;
        } else {
          rgb *= ink.rgb;
        }
        float ridge = pow(1.-max(dot(unit,view),0.),3.)*.052;
        gl_FragColor = vec4(rgb+vec3(gloss+ridge), opacity*(mode>.5?ink.a:1.));
      }`;
    const compile = (kind, src) => {
      const shader = gl.createShader(kind);
      gl.shaderSource(shader, src); gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
      return shader;
    };
    this.program = gl.createProgram();
    const program = this.program;
    gl.attachShader(program, compile(gl.VERTEX_SHADER, vertex));
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, fragment));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    this.attributes = ['position','normal','tint','uv'].map(key => gl.getAttribLocation(program,key));
    this.uniforms = Object.fromEntries(['camera','offset','mode','opacity','finish','eye','image','grain'].map(key => [key,gl.getUniformLocation(program,key)]));
    gl.uniform1i(this.uniforms.image, 0);
    gl.uniform1i(this.uniforms.grain, 1);
    this.textureIds.clear();
    gl.clearColor(0,0,0,0); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
    gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  }

  static rgb(hex) {
    const color = parseInt(hex.replace('#',''),16);
    return [(color >> 16 & 255)/255, (color >> 8 & 255)/255, (color & 255)/255];
  }
  static normalize(v) { const len = Math.hypot(...v)||1; return v.map(x => x/len); }
  static cross(a,b) { return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]; }

  drawTexture(name, width, height, callback) {
    let surface = this.textureSources.get(name);
    if (!surface) { surface = document.createElement('canvas'); surface.width=width; surface.height=height; }
    const pen=surface.getContext('2d', {willReadFrequently: !this.gl});
    pen.clearRect(0,0,width,height);
    callback(pen,width,height);
    this.textureSources.set(name,surface);
    this.uploadTexture(name);
  }

  uploadTexture(name) {
    const gl=this.gl;
    if (!gl) {
      this.pixelCache?.delete(name);
      if(name==='paper')this.softPaper=null;else this.softBase=null;
      return;
    }
    let id=this.textureIds.get(name);
    if (!id) {id=gl.createTexture(); this.textureIds.set(name,id);}
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D,id);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,this.textureSources.get(name));
    const repeat = name === 'grain';
    for (const key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D,key,repeat?gl.REPEAT:gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.generateMipmap(gl.TEXTURE_2D);
  }

  makeSurfaces() {
    this.drawTexture('white',2,2,c=>{c.fillStyle='#fff';c.fillRect(0,0,2,2)});
    this.drawTexture('grain',128,128,c=>{c.fillStyle='#888';c.fillRect(0,0,128,128)});
    const grain = new Image();
    grain.onload = () => {this.drawTexture('grain',128,128,c=>c.drawImage(grain,0,0,128,128));this.invalidate();};
    grain.src = '/*PRINTER_GRAIN*/';
    this.drawTexture('shadow',256,256,(c,w,h)=>{
      const im=c.createImageData(w,h);
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        const ax=Math.max(0, Math.abs(x/255-.5)*2-.53);
        const az=Math.max(0, Math.abs(y/255-.5)*2-.40);
        const d=ax*ax*13+az*az*7;
        im.data[(y*w+x)*4+3]=Math.round(255*(.38*Math.exp(-d*4.8)+.17*Math.exp(-d*1.6)));
      }
      c.putImageData(im,0,0);
    });
    this.drawTexture('plate',1024,128,c=>{
      c.fillStyle='#363d3c';c.fillRect(0,0,1024,128);
      c.fillStyle='#d8d4b9';c.font='bold 69px Arial';c.fillText('PIER',33,89);
      c.fillStyle='#dadccf';c.font='bold 48px monospace';c.fillText('MX-04',220,82);
      c.fillStyle='#cbccc2';c.font='21px monospace';c.fillText('MATRIX PRINTER',521,78);
      const colors=['#dc4d3a','#e87e30','#e8bb41','#75955c','#598eac','#9b75a3'];
      colors.forEach((color,i)=>{c.fillStyle=color;c.fillRect(842+i*20,28,15,72)});
    });
    this.drawTexture('controls',256,512,c=>{
      c.fillStyle='#525957';c.fillRect(0,0,256,512);
      c.strokeStyle='#89918d';c.lineWidth=3;c.strokeRect(8,8,240,496);
      c.fillStyle='#eef0db';c.font='bold 31px monospace';c.fillText('MX-04',21,52);
      c.fillStyle='#9da69d';c.fillRect(20,72,214,3);
      c.font='21px monospace';c.fillStyle='#e4e7d9';c.fillText('ONLINE',24,117);
      c.fillText('PAPER FEED',23,241);c.fillText('LINE FEED',23,384);
    });
    this.drawTexture('serial',512,128,c=>{
      c.fillStyle='#bcc1ae';c.fillRect(0,0,512,128); c.fillStyle='#393e39';
      c.font='bold 26px monospace';c.fillText('NORTH POLE PORT',13,35);c.font='17px monospace';c.fillText('DOT MATRIX / STD. 04',13,62);
      for(let x=13,i=0;x<485;i++){const w=[2,5,3,2,6,2,3][i%7];c.fillRect(x,77,w,34);x+=w+(i%3+1)*2;}
    });
    this.drawTexture('grille',512,128,c=>{
      c.fillStyle='#d7d6c5';c.fillRect(0,0,512,128);
      for(let i=0;i<36;i++){const x=8+i*14;c.fillStyle='#f6f3df';c.fillRect(x-1,6,7,110);c.fillStyle='#5b5d53';c.fillRect(x,9,5,101);c.fillStyle='#828477';c.fillRect(x+1,13,2,95);}
    });
    this.paintSheet(true);
  }

  paintSheet(force=false) {
    const {rows,completed,progress,printing,total}=this.state;
    const hasJob=rows && rows.length>0;
    const finished = hasJob && completed>=rows.length;
    const fraction=hasJob && printing && this.reducedMotion ? 0 : hasJob && printing ? Math.max(0,Math.min(1, progress*rows.length-completed)) : 1;
    const offset=Math.round(fraction*14);
    const signature=[hasJob,completed,offset,finished,total,rows?.length].join('/');
    if (!force && signature===this.sheetSignature) return;
    this.sheetSignature=signature;
    const width=1024,height=512;
    this.drawTexture('paper',width,height,c=>{
      const colors={r:'#cb5143',o:'#df8636',y:'#cbaa40',g:'#669572',b:'#57899e',v:'#9a7399'};
      c.fillStyle='#f8f6e8';c.fillRect(0,0,width,height);
      c.fillStyle='#e8e6d9';c.fillRect(0,0,41,height);c.fillRect(width-41,0,41,height);
      c.setLineDash([4,5]);c.strokeStyle='#aaa999';c.lineWidth=1.5;
      for(const x of [43,width-43]){c.beginPath();c.moveTo(x,0);c.lineTo(x,height);c.stroke();}
      c.setLineDash([]);
      c.fillStyle='#515b55';c.font='bold 31px monospace';c.fillText('NORTH POLE PORT',78,54);
      c.fillStyle='#626c62';c.font='18px monospace';c.fillText('MX-04  /  BARCODE MANIFEST',78,82);
      c.fillStyle='#697367';c.textAlign='right';c.font='20px monospace';c.fillText(finished?'JOB COMPLETE':hasJob?'PRINT RECORD':'TEST PATTERN',width-78,56);c.textAlign='left';
      c.strokeStyle='#9da596';c.beginPath();c.moveTo(77,105);c.lineTo(width-78,105);c.stroke();
      const samples=['roygbvroygbvroygbvroygbv','rgbrgbrgbr','vrv','ovyvoovy','bvbgbvbg'];
      const latest=hasJob ? Math.min(rows.length-1,completed) : samples.length-1;
      const lineCapacity=finished?3:5;
      const start=Math.max(0,latest-lineCapacity+1);
      for(let j=0;j<lineCapacity;j++){
        const idx=start+j, y=(finished?270:126)+j*72-(hasJob && completed>4 && !finished?offset:0);
        if(hasJob && idx>latest) break;
        const row=hasJob?rows[idx]:null, seq=row?.pattern || samples[j];
        const len=row?row.source.length:seq.length;
        c.fillStyle='#656f64';c.font='20px monospace';c.fillText(String(idx+1).padStart(3,'0'),78,y+27);
        const maxBars=115, count=Math.min(maxBars,len), space=width-225;
        const printed=hasJob && printing && idx===completed?fraction:1;
        const visible=Math.floor(count*printed);
        for(let k=0;k<visible;k++){
          const sourceIndex=Math.floor(k*len/count);
          c.fillStyle=colors[seq[sourceIndex%seq.length]]||colors.r;
          c.fillRect(144+space*k/count,y,Math.max(1,space/count-2.2),36);
        }
        c.fillStyle='#a2ab9b';c.fillRect(77,y+51,width-155,1);
      }
      if(finished){
        c.fillStyle='#525c51';c.fillRect(77,247,width-155,3);
        c.font='bold 29px monospace';c.fillStyle='#454e43';
        c.fillText('MINIMUM INSTRUCTIONS',78,146);
        c.font='bold 69px monospace';c.fillStyle='#25382e';
        const digits=String(total);
        c.fillText('TOTAL: '+digits,77,220,width-155);
      }
      c.globalCompositeOperation='destination-out';
      for(let y=17;y<height;y+=38)for(const x of [19,width-19]){c.beginPath();c.arc(x,y,6.2,0,Math.PI*2);c.fill();}
      c.globalCompositeOperation='source-over';
    });
  }

  batch(part, surface='white', finish=0, alpha=1) {
    const key=[part,surface,finish,alpha].join('/');
    if(!this.batches.has(key))this.batches.set(key,{part,surface,finish,alpha,data:[]});
    return this.batches.get(key);
  }

  quad(batch, xyz, normals, color, uv=[[0,0],[1,0],[1,1],[0,1]]) {
    const rgb=typeof color==='string'?PrinterScene.rgb(color):color;
    for(const i of [0,1,2,0,2,3]) batch.data.push(...xyz[i],...(Array.isArray(normals[0])?normals[i]:normals),...rgb,...uv[i]);
  }

  box(part,x,y,z,w,h,d,color,r=0,finish=0) {
    const half=[w/2,h/2,d/2],ctr=[x,y,z],batch=this.batch(part,'white',finish);
    r=Math.max(0,Math.min(r,...half));
    for(let axis=0;axis<3;axis++)for(const sign of [-1,1]){
      const u=(axis+1)%3,v=(axis+2)%3;
      const stops=a=>r>0?[-half[a],-half[a]+r*.32,-half[a]+r,half[a]-r,half[a]-r*.32,half[a]].filter((n,i,s)=>i===0||n>s[i-1]+.00001):[-half[a],half[a]];
      const us=stops(u),vs=stops(v);
      const point=(au,av)=>{
        const p=[0,0,0], n=[0,0,0];p[axis]=half[axis]*sign;p[u]=au;p[v]=av;
        if(!r){n[axis]=sign;return [p.map((a,i)=>a+ctr[i]),n];}
        const inner=p.map((a,i)=>Math.max(-half[i]+r,Math.min(half[i]-r,a)));
        const norm=PrinterScene.normalize(p.map((a,i)=>a-inner[i]));
        return [p.map((_,i)=>ctr[i]+inner[i]+r*norm[i]),norm];
      };
      for(let i=0;i<us.length-1;i++)for(let j=0;j<vs.length-1;j++){
        const points=[point(us[i],vs[j]),point(us[i+1],vs[j]),point(us[i+1],vs[j+1]),point(us[i],vs[j+1])];
        this.quad(batch,points.map(p=>p[0]),points.map(p=>p[1]),color);
      }
    }
  }

  cylinder(part,x,y,z,length,radius,axis,color,finish=0,segments=24) {
    const along='xyz'.indexOf(axis),u=(along+1)%3,v=(along+2)%3,center=[x,y,z];
    const batch=this.batch(part,'white',finish);
    const point=(side,theta,r=radius)=>{
      const p=[...center];p[along]+=side*length*.5;p[u]+=Math.cos(theta)*r;p[v]+=Math.sin(theta)*r;return p;
    };
    const norm=t=>{const n=[0,0,0];n[u]=Math.cos(t);n[v]=Math.sin(t);return n;};
    for(let i=0;i<segments;i++){
      const a=2*Math.PI*i/segments,b=2*Math.PI*(i+1)/segments;
      this.quad(batch,[point(-1,a),point(1,a),point(1,b),point(-1,b)],[norm(a),norm(a),norm(b),norm(b)],color);
      for(const sign of [-1,1]){
        const n=[0,0,0];n[along]=sign;
        this.quad(batch,[point(sign,a,0),point(sign,a),point(sign,b),point(sign,b,0)],n,color);
      }
    }
  }
  decal(part,surface,points,norm,color='#ffffff',finish=0) {this.quad(this.batch(part,surface,finish),points,norm,color);}
  topDecal(part,surface,x,y,z,w,d) {this.decal(part,surface,[[x-w/2,y,z-d/2],[x+w/2,y,z-d/2],[x+w/2,y,z+d/2],[x-w/2,y,z+d/2]],[0,1,0]);}

  build() {
    const b=(...args)=>this.box(...args),c=(...args)=>this.cylinder(...args);
    const shell='#e3e0ce',trim='#e9e5d5',base='#cacbbc',dark='#353b3c',metal='#b7c0bc';
    this.topDecal('shadow','shadow',.03,.002,-.01,9.25,5.95);
    for(const x of [-2.43,2.43])for(const z of [-1.06,1.06]) b('base',x,.095,z,.62,.18,.50,'#333734',.04);
    b('base',0,.268,0,5.98,.29,2.94,'#72766c',.085);
    b('base',0,.397,0,6.05,.225,3.00,base,.065);
    b('base',0,.516,0,6.13,.054,3.08,'#676e67',.014);
    // A single molded enclosure tapers into the dark lower case.
    const profile=[
      [.525,1.508],[.555,1.555],[.888,1.627],[.956,1.621],[1.020,1.567],
      [1.058,1.501],[1.058,-1.476],[1.025,-1.547],[.964,-1.592],[.602,-1.546],[.525,-1.484]
    ];
    const housing=this.batch('base');
    for(let i=0;i<profile.length;i++){
      const a=profile[i],d=profile[(i+1)%profile.length];
      const normal=PrinterScene.normalize([0,a[1]-d[1],d[0]-a[0]]);
      this.quad(housing,[[-3.07,a[0],a[1]],[3.07,a[0],a[1]],[3.07,d[0],d[1]],[-3.07,d[0],d[1]]],normal,shell);
      for(const side of [-1,1]){
        const end=(pt)=>[side*3.142,.789+(pt[0]-.789)*.87,pt[1]*.965];
        const ea=end(a),ed=end(d);
        this.quad(housing,[[side*3.07,a[0],a[1]],ea,ed,[side*3.07,d[0],d[1]]],PrinterScene.normalize([side*.65,normal[1],normal[2]]),shell);
        this.quad(housing,[[side*3.142,.789,0],ea,ed,[side*3.142,.789,0]],[side,0,0],shell);
      }
    }
    b('deck',-.17,1.084,-.15,5.12,.110,2.28,'#a8ac9f',.05);
    b('deck',-.17,1.122,-.14,5.02,.10,2.12,'#414744',.048);
    b('deck',-.17,1.164,-.15,4.86,.064,1.93,'#2b302e',.03);
    // Flanking cheek pieces and the raised equipment strip at the right.
    b('deck',-2.81,1.174,-.03,.53,.265,2.96,trim,.062);
    b('deck',2.59,1.181,-.04,.94,.274,3.00,shell,.068);
    b('deck',-.25,1.194,1.18,4.78,.185,.58,trim,.048);
    b('deck',-.25,1.187,-1.24,4.77,.215,.51,trim,.053);
    b('deck',-.19,1.269,-1.37,4.69,.088,.18,'#babdaf',.03);
    this.decal('base','plate',[[-2.79,.890,1.629],[-.92,.890,1.629],[-.92,.663,1.581],[-2.79,.663,1.581]],[0,-.206,.979]);
    // The operating strip and its key wells are printed and molded separately.
    this.topDecal('deck','controls',2.60,1.3205,.30,.67,1.85);
    const key=(z,color)=>{
      b('deck',2.6,1.33,z,.53,.065,.235,'#29312f',.018);
      b('deck',2.6,1.38,z,.445,.107,.176,color,.03);
      b('deck',2.6,1.432,z+.045,.308,.008,.015,'#f3e7c8');
    };
    key(.48,'#d98447');key(.99,'#b9beb0');
    b('deck',2.74,1.346,-.078,.11,.043,.057,'#9bbb72',.015);
    b('deck',2.49,1.344,-.078,.11,.04,.054,'#768779',.014);
    this.topDecal('deck','grille',2.60,1.3202,-1.06,.59,.48);
    this.topDecal('deck','grille',-2.80,1.308,-.50,.30,1.40);
    // Front and side vents inset into the underside.
    for(let i=0;i<33;i++) b('base',.55+i*.066,.688,1.592,.027,.069,.015,'#60665c');
    for(let i=0;i<17;i++){
      const z=-1.22+i*.103;
      b('base',3.144,.819,z,.013,.117,.044,'#6f756a');
      b('base',3.149,.818,z-.018,.009,.108,.007,'#a4a99c');
    }
    this.decal('base','serial',[[3.147,.922,.68],[3.147,.922,1.34],[3.147,.709,1.34],[3.147,.709,.68]],[1,0,0]);
    for(const x of [-2.85,2.87]){
      c('deck',x,1.311,1.251,.018,.044,'y','#9ea196',.30,12);
      b('deck',x,1.321,1.251,.048,.003,.012,'#5f665c');
    }
    // Rear tractor towers, shaft, platen and ribbon path.
    c('mechanism',-.16,1.37,-.55,4.83,.220,'x','#3d4340',.12,32);
    c('mechanism',-.16,1.39,.32,4.85,.066,'x',metal,.85,18);
    c('mechanism',-.16,1.253,.43,4.69,.039,'x','#959e9a',.65,14);
    for (const x of [-2.29,1.95]){
      b('mechanism',x,1.35,-.52,.30,.35,.71,'#545d56',.035);
      b('mechanism',x,1.54,-.56,.265,.111,.58,'#7b8479',.025);
      for(let i=0;i<6;i++) b('mechanism',x,1.600,-.77+i*.085,.216,.025,.025,'#424b43');
      b('mechanism',x,1.51,.29,.20,.20,.21,'#7e867d',.018);
      c('mechanism',x,1.415,.31,.255,.099,'x','#a6a68b',.45,18);
    }
    c('mechanism',2.83,1.056,-.542,.72,.105,'x','#858b82',.51);
    c('mechanism',3.18,1.056,-.542,.21,.244,'x','#424a44',.14,36);
    c('mechanism',3.293,1.056,-.542,.036,.210,'x','#697267',.2,36);
    c('mechanism',3.315,1.056,-.542,.016,.112,'x','#9a9e8e',.2,30);
    for(let i=0;i<32;i++){
      const a=i*Math.PI/16;
      b('mechanism',3.18,1.056+.238*Math.cos(a),-.542+.238*Math.sin(a),.165,.022,.027,'#72786d');
    }
    // The actual moving carriage is a separate rigid assembly.
    b('head',0,1.402,.14,.69,.29,.55,'#4f5752',.035);
    b('head',0,1.569,.014,.47,.18,.37,'#a5aea7',.023,.4);
    for(let i=0;i<7;i++) b('head',-.204+i*.068,1.666,.015,.029,.045,.34,'#737e78',.005,.4);
    b('head',0,1.48,-.232,.190,.149,.191,'#b9bcb2',.017,.5);
    b('head',-.267,1.56,.245,.16,.083,.151,'#d1b66a',.017,.37);
    for(const x of [-1.65,1.32]){
      b('mechanism',x,1.327,.701,.57,.20,.335,'#323a35',.046);
      c('mechanism',x,1.436,.697,.027,.106,'y','#647065',.15,18);
    }
    b('mechanism',-.17,1.467,-.30,3.90,.078,.024,'#353838');
    // The smoked acrylic lid floats above the rail. The core stays visible.
    const front=.925, back=-.083;
    this.quad(this.batch('glass','white',.52,.28),[[-2.52,1.765,back],[2.11,1.765,back],[2.11,1.294,front],[-2.52,1.294,front]],[0,.907,.423],'#384c47');
    b('cover',-.205,1.308,.903,4.63,.082,.082,'#666f66',.021);
    for(const x of [-2.50,2.09]){
      const side=this.batch('cover');
      const pts=[[x-.037,1.772,back],[x+.037,1.772,back],[x+.037,1.317,front],[x-.037,1.317,front]];
      this.quad(side,pts,[0,.907,.423],'#89918a');
      this.quad(side,[[x+.037,1.772,back],[x+.037,1.317,front],[x+.037,1.24,front],[x+.037,1.63,back]],[1,0,0],'#647069');
      this.quad(side,[[x-.037,1.772,back],[x-.037,1.317,front],[x-.037,1.24,front],[x-.037,1.63,back]],[-1,0,0],'#647069');
    }
    b('cover',-.205,1.764,-.079,4.61,.041,.039,'#9fa99e',.011,.42);
    // Paper is a continuous 3D strip wrapped over the rear platen.
    const cx=-.165, width=3.97, stripes=22;
    const crossSection=t=>[
      1.36 + 1.92*t + .065*Math.sin(t*Math.PI),
      -.40 - .32*(1-Math.exp(-t*9)) - .51*t*t
    ];
    for(let i=0;i<stripes;i++){
      const t=i/stripes,u=(i+1)/stripes,[y,z]=crossSection(t),[y2,z2]=crossSection(u);
      const norm=PrinterScene.normalize([0,z-z2,y2-y]);
      const wave=(s,t)=>s*.027*Math.sin(t*Math.PI*2.2)+.018*t*s;
      const pts=[[cx-width/2,y+wave(-1,t),z],[cx+width/2,y+wave(1,t),z],[cx+width/2,y2+wave(1,u),z2],[cx-width/2,y2+wave(-1,u),z2]];
      this.quad(this.batch('paper','paper'),pts,norm,'#ffffff',[[0,1-t],[1,1-t],[1,1-u],[0,1-u]]);
    }
    if(this.gl) this.finalizeGeometry();
  }

  finalizeGeometry() {
    const gl=this.gl;
    for(const batch of this.batches.values()){
      batch.data=new Float32Array(batch.data);
      batch.buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,batch.buffer);gl.bufferData(gl.ARRAY_BUFFER,batch.data,gl.STATIC_DRAW);
    }
  }

  bind() {
    const c=this.canvas;
    if(!c.hasAttribute('tabindex'))c.tabIndex=0;
    c.style.touchAction='none';
    const distance=()=>{const [a,b]=this.pointers.values();return Math.hypot(a.x-b.x,a.y-b.y);};
    c.addEventListener('pointerdown',e=>{
      this.pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
      c.setPointerCapture(e.pointerId);
      if(this.pointers.size===2)this.pinch=distance();
      c.style.cursor='grabbing';
    });
    c.addEventListener('pointermove',e=>{
      const old=this.pointers.get(e.pointerId);
      if(!old)return;
      this.pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
      if(this.pointers.size===2){const d=distance();if(d>0 && this.pinch>0)this.zoomBy(d/this.pinch);this.pinch=d;return;}
      this.yaw-=(e.clientX-old.x)*.009;
      this.pitch=Math.min(1.25,Math.max(.065,this.pitch+(e.clientY-old.y)*.007));
      this.invalidate();
    });
    const release=e=>{this.pointers.delete(e.pointerId);if(!this.pointers.size)c.style.cursor='grab';};
    for(const event of ['pointerup','pointercancel','lostpointercapture'])c.addEventListener(event,release);
    c.style.cursor='grab';
    c.addEventListener('wheel',e=>{e.preventDefault();this.zoomBy(Math.exp(-Math.max(-180,Math.min(180,e.deltaY))*.0018));},{passive:false});
    c.addEventListener('keydown',e=>{
      if(e.key==='ArrowLeft')this.yaw-=.10;
      else if(e.key==='ArrowRight')this.yaw+=.10;
      else if(e.key==='ArrowUp')this.pitch=Math.min(1.25,this.pitch+.075);
      else if(e.key==='ArrowDown')this.pitch=Math.max(.065,this.pitch-.075);
      else if(e.key==='+'||e.key==='=')this.zoomBy(1.1);
      else if(e.key==='-')this.zoomBy(1/1.1);
      else if(e.key==='Home')this.reset();
      else return;
      e.preventDefault();this.invalidate();
    });
    this.resizeObserver=new ResizeObserver(()=>this.invalidate());
    this.resizeObserver.observe(c);
    c.addEventListener('webglcontextlost',e=>{e.preventDefault();this.glLost=true;});
    c.addEventListener('webglcontextrestored',()=>{
      this.glLost=false;this.initializeGL();for(const name of this.textureSources.keys())this.uploadTexture(name);
      this.finalizeGeometry();this.invalidate();
    });
  }

  update(next={}) {
    const previousRows=this.state.rows;
    Object.assign(this.state,next);
    this.paintSheet(this.state.rows!==previousRows);
    this.invalidate();
  }
  zoomBy(factor) {if(Number.isFinite(factor)&&factor>0)this.zoom=Math.min(2.75,Math.max(.55,this.zoom*factor));this.invalidate();}
  reset() {this.zoom=1;this.yaw=.53;this.pitch=.43;this.spinning=false;this.explodeTarget=0;this.invalidate();}
  setSpin(on) {this.spinning=!!on;this.invalidate();}
  setExploded(on) {this.explodeTarget=on?1:0;this.invalidate();}
  invalidate() {if(!this.request)this.request=requestAnimationFrame(t=>this.frame(t));}

  offset(part) {
    const lift={deck:.42,mechanism:1.00,head:1.46,cover:1.90,glass:1.90,paper:1.01}[part] || 0;
    return [part==='head'?this.headX:0,lift*this.separation,0];
  }

  camera(width,height) {
    const aspect=width/height,halfHeight=Math.max(2.79,3.76/aspect)*(1+.23*this.separation)/this.zoom;
    const halfWidth=halfHeight*aspect, ca=Math.cos(this.yaw),sa=Math.sin(this.yaw),cp=Math.cos(this.pitch),sp=Math.sin(this.pitch);
    const right=[ca,0,-sa],up=[-sa*sp,cp,-ca*sp],forward=[sa*cp,sp,ca*cp];
    const targetY=1.49+.57*this.separation;
    const mat=new Float32Array([
      right[0]/halfWidth,up[0]/halfHeight,-forward[0]/12,0,
      0,up[1]/halfHeight,-forward[1]/12,0,
      right[2]/halfWidth,up[2]/halfHeight,-forward[2]/12,0,
      0,-targetY*up[1]/halfHeight,targetY*forward[1]/12,1
    ]);
    return {mat,eye:forward.map((v,index)=>v*30+(index===1?targetY:0))};
  }

  frame(t) {
    this.request=0;
    if(this.glLost)return;
    const dt=Math.min(.065,Math.max(0,(t-(this.lastFrame||t))/1000));this.lastFrame=t;
    if(this.spinning && !this.pointers.size)this.yaw+=dt*.20;
    this.separation += (this.explodeTarget-this.separation)*(this.reducedMotion?1:Math.min(1,dt*7));
    if(Math.abs(this.separation-this.explodeTarget)<.001)this.separation=this.explodeTarget;
    if(this.state.printing && !this.reducedMotion){
      const phase=(this.state.progress*60)%1.6;
      const sweep=phase<.8?Math.min(1,phase/.76):1-Math.min(1,(phase-.8)/.76);
      this.headX=-1.91+3.52*sweep;
    }else this.headX=this.state.rows?.length?-1.91:-.30;
    const rect=this.canvas.getBoundingClientRect();
    if(rect.width<=0||rect.height<=0)return;
    const density=this.gl?Math.min(window.devicePixelRatio||1,2):Math.min(1.3,840/rect.width);
    const w=Math.max(1,Math.round(rect.width*density)),h=Math.max(1,Math.round(rect.height*density));
    if(this.canvas.width!==w||this.canvas.height!==h){this.canvas.width=w;this.canvas.height=h;}
    const {mat,eye}=this.camera(w,h);
    if(this.gl)this.renderGL(mat,eye,w,h);else this.renderSoftware(mat,eye,w,h);
    if(this.spinning||this.separation!==this.explodeTarget)this.invalidate();
  }

  renderGL(mat,eye,w,h) {
    const gl=this.gl, u=this.uniforms;
    gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(this.program);
    gl.uniformMatrix4fv(u.camera,false,mat);gl.uniform3fv(u.eye,eye);
    gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,this.textureIds.get('grain'));
    gl.activeTexture(gl.TEXTURE0);
    const draw=batch=>{
      if(!batch.buffer)return;
      const shadow=batch.part==='shadow';
      gl.depthMask(!shadow && batch.alpha===1);
      gl.bindBuffer(gl.ARRAY_BUFFER,batch.buffer);
      const sizes=[3,3,3,2],offsets=[0,3,6,9];
      for(let i=0;i<4;i++){const a=this.attributes[i];gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,sizes[i],gl.FLOAT,false,44,offsets[i]*4);}
      gl.uniform3fv(u.offset,this.offset(batch.part));gl.uniform1f(u.opacity,batch.alpha);gl.uniform1f(u.finish,batch.finish);
      gl.uniform1f(u.mode,shadow?3:batch.surface==='white'?0:1);
      gl.bindTexture(gl.TEXTURE_2D,this.textureIds.get(batch.surface));
      gl.drawArrays(gl.TRIANGLES,0,batch.data.length/11);
    };
    for(const batch of this.batches.values())if(batch.part==='shadow')draw(batch);
    for(const batch of this.batches.values())if(batch.part!=='shadow' && batch.alpha===1)draw(batch);
    for(const batch of this.batches.values())if(batch.alpha<1)draw(batch);
    gl.depthMask(true);
  }

  // Canvas fallback rasterizes the same geometry and ink when a GPU context is unavailable.
  renderSoftware(m,eye,w,h) {
    const ctx=this.soft;
    if(!ctx)return;
    if(!this.framePixels||this.framePixels.width!==w||this.framePixels.height!==h){
      this.framePixels=ctx.createImageData(w,h);this.depth=new Float32Array(w*h);
    }
    const pixels=this.framePixels.data,depth=this.depth;
    const viewKey=Array.from(m).concat(w,h,this.separation).join('/');
    if(this.softBase?.key!==viewKey){this.softBase=null;this.softPaper=null;}
    const cached=this.softPaper || this.softBase;
    if(cached){pixels.set(cached.pixels);depth.set(cached.depth);}
    else{pixels.fill(0);depth.fill(Infinity);}
    const snapshot=()=>({key:viewKey,pixels:pixels.slice(),depth:depth.slice()});
    this.pixelCache??=new Map();
    if(!this.pixelCache.has('grain')){
      const g=this.textureSources.get('grain');this.pixelCache.set('grain',g.getContext('2d').getImageData(0,0,g.width,g.height));
    }
    const grain=this.pixelCache.get('grain');
    const order=batch=>batch.part==='shadow'?-1:batch.alpha<1?3:batch.part==='head'?2:batch.part==='paper'?1:0;
    const batchList=[...this.batches.values()].sort((a,b)=>order(a)-order(b));
    const eyeDir=PrinterScene.normalize(eye),light=PrinterScene.normalize([-.68,1,.65]);
    const sheen=PrinterScene.normalize(eyeDir.map((v,i)=>v+light[i]));
    for(const batch of batchList){
      const layer=order(batch);
      if(layer<1 && this.softBase)continue;
      if(layer===1 && this.softPaper)continue;
      if(layer===1 && !this.softBase)this.softBase=snapshot();
      if(layer===2 && !this.softPaper)this.softPaper=snapshot();
      const data=batch.data, offset=this.offset(batch.part),shadow=batch.part==='shadow', textured=batch.surface!=='white';
      let texture;
      if(textured){
        if(!this.pixelCache.has(batch.surface)){
          const s=this.textureSources.get(batch.surface);
          this.pixelCache.set(batch.surface,s.getContext('2d').getImageData(0,0,s.width,s.height));
        }
        texture=this.pixelCache.get(batch.surface);
      }
      const vertex=i=>{
        const x=data[i]+offset[0],y=data[i+1]+offset[1],z=data[i+2]+offset[2];
        const nx=data[i+3],ny=data[i+4],nz=data[i+5];
        const lit=.66+.17*ny+.14*Math.max(0,nx*light[0]+ny*light[1]+nz*light[2])+.09*Math.max(0,nz);
        const gloss=Math.pow(Math.max(0,nx*sheen[0]+ny*sheen[1]+nz*sheen[2]),16+28*batch.finish)*(.048+.29*batch.finish);
        return [(x*m[0]+z*m[8]+1)*w*.5,(1-(x*m[1]+y*m[5]+z*m[9]+m[13]))*h*.5,x*m[2]+y*m[6]+z*m[10]+m[14],data[i+9],data[i+10],(data[i+6]*lit+gloss)*255,(data[i+7]*lit+gloss)*255,(data[i+8]*lit+gloss)*255];
      };
      for(let i=0;i<data.length;i+=33){
        const a=vertex(i),b=vertex(i+11),c=vertex(i+22);
        const left=Math.max(0,Math.floor(Math.min(a[0],b[0],c[0]))),right=Math.min(w-1,Math.ceil(Math.max(a[0],b[0],c[0])));
        const top=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1]))),bottom=Math.min(h-1,Math.ceil(Math.max(a[1],b[1],c[1])));
        const det=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]);if(Math.abs(det)<.0001)continue;
        const inv=1/det;
        const nx=Math.abs(data[i+3]),ny=Math.abs(data[i+4]),nz=Math.abs(data[i+5]);
        const texA=nx>ny&&nx>nz?2:0,texB=ny>=nx&&ny>=nz?2:1;
        for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++){
          const s=((b[1]-c[1])*(x+.5-c[0])+(c[0]-b[0])*(y+.5-c[1]))*inv;
          if(s<0||s>1)continue;
          const v=((c[1]-a[1])*(x+.5-c[0])+(a[0]-c[0])*(y+.5-c[1]))*inv, t=1-s-v;
          if(v<0||t<0)continue;
          const idx=y*w+x,z=a[2]*s+b[2]*v+c[2]*t;
          if(z>depth[idx]+.000001)continue;
          let red=a[5]*s+b[5]*v+c[5]*t,green=a[6]*s+b[6]*v+c[6]*t,blue=a[7]*s+b[7]*v+c[7]*t,alpha=batch.alpha;
          if(texture){
            const tx=Math.min(texture.width-1,Math.max(0,Math.floor((a[3]*s+b[3]*v+c[3]*t)*texture.width)));
            const ty=Math.min(texture.height-1,Math.max(0,Math.floor((a[4]*s+b[4]*v+c[4]*t)*texture.height)));
            const p=(ty*texture.width+tx)*4;alpha*=texture.data[p+3]/255;
            if(alpha<.035)continue;
            if(shadow){red=23;green=27;blue=28;}
            else{red*=texture.data[p]/255;green*=texture.data[p+1]/255;blue*=texture.data[p+2]/255;}
          }
          if(!texture){
            const gx=Math.floor((data[i+texA]*s+data[i+11+texA]*v+data[i+22+texA]*t)*grain.width*1.8)&(grain.width-1);
            const gy=Math.floor((data[i+texB]*s+data[i+11+texB]*v+data[i+22+texB]*t)*grain.height*1.8)&(grain.height-1);
            const roughness=.975+.052*grain.data[(gy*grain.width+gx)*4]/255;
            red*=roughness;green*=roughness;blue*=roughness;
          }
          const j=idx*4;
          if(alpha<1){const dest=pixels[j+3]/255*(1-alpha),out=alpha+dest;pixels[j]=(red*alpha+pixels[j]*dest)/out;pixels[j+1]=(green*alpha+pixels[j+1]*dest)/out;pixels[j+2]=(blue*alpha+pixels[j+2]*dest)/out;pixels[j+3]=out*255;}
          else{pixels[j]=red;pixels[j+1]=green;pixels[j+2]=blue;pixels[j+3]=255;}
          if(!shadow&&batch.alpha===1)depth[idx]=z;
        }
      }
    }
    ctx.putImageData(this.framePixels,0,0);
  }
}
