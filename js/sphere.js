// Figure 1. The contours follow the posed figure, including when viewed from behind.
(() => {
  const figure = document.getElementById('umwelt');
  const canvas = figure.querySelector('canvas');
  const image = figure.querySelector('img');
  const tools = figure.querySelector('.sphere-tools');
  const help = figure.querySelector('#sphere-help');

  const sub = (a,b) => a.map((x,i) => x-b[i]);
  const cross = ([a,b,c],[d,e,f]) => [b*f-c*e, c*d-a*f, a*e-b*d];
  const unit = v => {
    const length = Math.hypot(...v) || 1;
    return v.map(x => x/length);
  };

  async function geometry() {
    const script = document.createElement('script');
    script.src = 'assets/sphere-data.js';
    await new Promise((resolve,reject) => {
      script.onload = resolve;
      script.onerror = reject;
      document.head.append(script);
    });
    script.remove();
    const bytes = Uint8Array.from(atob(script.mesh), c => c.charCodeAt(0));
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
    const data = new Int16Array(await new Response(stream).arrayBuffer());
    const [vertices, triangles, nodes, edges, spikes] = data;
    let index = 5;
    const point = () => [data[index++]/30000, data[index++]/30000, data[index++]/30000];
    const positions = [], contours = [], normals = [];
    for (let i = 0; i < vertices; i++) {
      positions.push(point());
      contours.push(data[index++]/2000);
      normals.push([0,0,0]);
    }
    const faces = Array.from(data.subarray(index, index + triangles*3));
    index += triangles*3;
    for (let i = 0; i < faces.length; i += 3) {
      const a = faces[i], b = faces[i+1], c = faces[i+2];
      const n = cross(sub(positions[b],positions[a]), sub(positions[c],positions[a]));
      for (const id of [a,b,c]) {
        for (let k = 0; k < 3; k++) normals[id][k] += n[k];
      }
    }

    // Interleave position, normal and contour coordinate. The shell uses the
    // normal slot for a radial offset and the last component for tube radius.
    const mesh = [];
    positions.forEach((p,i) => mesh.push(...p, ...unit(normals[i]), contours[i]));
    const joints = Array.from({length:nodes}, point);
    function tube(a,b,r1,r2) {
      const axis = unit(sub(b,a));
      const u = unit(cross(axis, Math.abs(axis[1]) > .9 ? [1,0,0] : [0,1,0]));
      const v = cross(axis,u);
      const first = mesh.length/7;
      for (let i = 0; i < 8; i++) {
        const t = Math.PI*i/4;
        const dir = u.map((x,k) => x*Math.cos(t) + v[k]*Math.sin(t));
        mesh.push(...a,...dir,r1,...b,...dir,r2);
        const j = first+2*i, k = first+2*((i+1)%8);
        faces.push(j,j+1,k,k,j+1,k+1);
      }
    }
    for (let i = 0; i < edges; i++) {
      tube(joints[data[index++]],joints[data[index++]],.008,.008);
    }
    // Round off each three-way joint so the black pass cannot show through
    // the open ends of the tubes when seen along their axes.
    function joint(p,radius) {
      const first = mesh.length/7;
      for (let row=0; row<=4; row++) {
        const t = row*Math.PI/4;
        for (let i=0; i<8; i++) {
          const a = i*Math.PI/4;
          mesh.push(...p,Math.sin(t)*Math.cos(a),Math.cos(t),Math.sin(t)*Math.sin(a),radius);
          if (row===0) continue;
          const j = first+row*8+i, k = first+row*8+(i+1)%8;
          faces.push(j-8,k-8,k,j-8,k,j);
        }
      }
    }
    const anchors = new Set();
    for (let i = 0; i < spikes; i++) {
      const p = joints[data[index++]];
      anchors.add(p);
      tube(p,p.map(x => x*1.38),.013,0);
    }
    joints.forEach(p => joint(p,anchors.has(p) ? .013 : .0082));
    return {mesh: new Float32Array(mesh), faces: new Uint16Array(faces), body: triangles*3};
  }

  const vertex = `#version 300 es
    layout(location=0) in vec3 position;
    layout(location=1) in vec3 normal;
    layout(location=2) in float detail;
    uniform bool shell, outline;
    uniform vec2 angle;
    out vec3 paper;
    out vec3 N;
    out float contour;
    out float depth;
    vec3 turn(vec3 p) {
      vec2 c=cos(angle), s=sin(angle);
      p.xz=mat2(c.x,-s.x,s.x,c.x)*p.xz;
      p.yz=mat2(c.y,s.y,-s.y,c.y)*p.yz;
      return p;
    }
    void main() {
      vec3 p=turn(position);
      N=turn(normal);
      contour=detail;
      depth=p.z;
      paper=position+normal*detail;
      if(shell) {
        float thickness=mix(.25,1.,smoothstep(-.26,.30,p.z));
        // A slightly wider black impression sits just behind the white one.
        // Scale both widths together so the spike tips still taper to zero.
        p+=N*detail*thickness*(outline ? 1.31 : 1.);
        if(outline) p.z-=.04;
      }
      gl_Position=vec4(.709*p.xy, -.6*p.z, 1.);
    }`;

  const fragment = `#version 300 es
    precision highp float;
    uniform bool shell, outline;
    uniform highp sampler3D fibre;
    in vec3 paper;
    in vec3 N;
    in float contour;
    in float depth;
    out vec4 color;
    void main() {
      if(outline) {
        color=vec4(.009,.009,.009,1.);
        return;
      }
      float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))-.5;
      vec3 n=normalize(N);
      vec3 ink;
      if(shell) {
        float front=smoothstep(-.27,.36,depth);
        // Sample the grain in model space so the flecks turn with each strut.
        float tooth=texture(fibre,paper*3.8).r;
        float mottling=texture(fibre,paper*1.65).r;
        float flecks=1.-smoothstep(.14,.34,tooth);
        float paint=mix(.28,.97,front);
        float coverage=.98+.18*(tooth-.5)+.17*(mottling-.5)-.46*flecks;
        ink=vec3(.97,.98,.97)*paint*coverage*(.95+.05*abs(n.z));
      } else {
        float light=clamp(dot(n,normalize(vec3(-.87,.42,.23))),0.,1.);
        float rim=1.-smoothstep(.08,.50,abs(n.z));
        float phase=contour*6.55;
        float aa=max(.008,fwidth(phase));
        float width=.095+.26*light;
        float line=1.-smoothstep(width-aa*.5,width+aa*.5,abs(fract(phase)-.5));
        line=mix(line,2.*width,smoothstep(.5,1.2,aa));
        float green=max(rim*.94,line*(.72+.28*light));
        ink=mix(vec3(.033,.046,.036),vec3(.26,.92,.37),green)*(1.+grain*.15);
      }
      color=vec4(ink,1.);
    }`;

  function renderer(gl,{mesh,faces,body}) {
    const program = gl.createProgram();
    function attach(type,source) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader,source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program,shader);
      gl.deleteShader(shader);
    }
    attach(gl.VERTEX_SHADER,vertex);
    attach(gl.FRAGMENT_SHADER,fragment);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    gl.enable(gl.DEPTH_TEST);
    // A repeatable, mipmapped volume keeps the print texture fine at phone size.
    const grain = new Uint8Array(64**3);
    let seed = 97;
    for (let i=0; i<grain.length; i++) {
      seed = (Math.imul(seed,1664525)+1013904223) >>> 0;
      grain[i] = seed >>> 24;
    }
    gl.bindTexture(gl.TEXTURE_3D,gl.createTexture());
    gl.texImage3D(gl.TEXTURE_3D,0,gl.R8,64,64,64,0,gl.RED,gl.UNSIGNED_BYTE,grain);
    gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.generateMipmap(gl.TEXTURE_3D);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,mesh,gl.STATIC_DRAW);
    for (let i=0; i<3; i++) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i,i===2?1:3,gl.FLOAT,false,28,i*12);
    }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,faces,gl.STATIC_DRAW);
    const angle = gl.getUniformLocation(program,'angle');
    const shell = gl.getUniformLocation(program,'shell');
    const outline = gl.getUniformLocation(program,'outline');
    return (yaw,tilt) => {
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform2f(angle,yaw,tilt);
      gl.uniform1i(shell,0);
      gl.drawElements(gl.TRIANGLES,body,gl.UNSIGNED_SHORT,0);
      gl.uniform1i(shell,1);
      gl.uniform1i(outline,1);
      gl.drawElements(gl.TRIANGLES,faces.length-body,gl.UNSIGNED_SHORT,body*2);
      gl.uniform1i(outline,0);
      gl.drawElements(gl.TRIANGLES,faces.length-body,gl.UNSIGNED_SHORT,body*2);
    };
  }

  function controls(draw) {
    let yaw=0, tilt=.09, drag=null, frame=null;
    function view(x,y) {
      yaw=x;
      tilt=Math.max(-Math.PI/2,Math.min(Math.PI/2,y));
      if (frame !== null) return;
      frame=requestAnimationFrame(() => {
        frame=null;
        draw(yaw,tilt);
      });
    }
    function reset() { view(0,.09) }
    tools.querySelector('button').addEventListener('click',reset);
    canvas.addEventListener('pointerdown', e => {
      if (!e.isPrimary || e.button!==0) return;
      canvas.setPointerCapture(e.pointerId);
      drag={x:e.clientX,y:e.clientY,yaw,tilt};
    });
    canvas.addEventListener('pointermove', e => {
      if (!drag || !canvas.hasPointerCapture(e.pointerId)) return;
      const rate=5/canvas.clientWidth;
      view(drag.yaw+(e.clientX-drag.x)*rate,drag.tilt+(e.clientY-drag.y)*rate);
    });
    canvas.addEventListener('lostpointercapture', () => {drag=null});
    canvas.addEventListener('keydown', e => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      switch(e.key) {
        case 'ArrowLeft': view(yaw-.15,tilt); break;
        case 'ArrowRight': view(yaw+.15,tilt); break;
        case 'ArrowUp': view(yaw,tilt-.15); break;
        case 'ArrowDown': view(yaw,tilt+.15); break;
        case 'Home': case '0': reset(); break;
        default: return;
      }
      e.preventDefault();
    });
    canvas.addEventListener('focus', () => {
      if (canvas.matches(':focus-visible')) help.textContent='Arrow keys to rotate';
    });
    canvas.addEventListener('blur', () => {help.textContent='Drag to rotate'});
    new ResizeObserver(() => {
      const size=Math.min(2048,Math.round(canvas.clientWidth*Math.max(2,window.devicePixelRatio)));
      if (!size) return;
      canvas.width=canvas.height=size;
      view(yaw,tilt);
    }).observe(canvas);
  }

  function interactive(on) {
    image.hidden=on;
    canvas.hidden=tools.hidden=!on;
  }
  async function init() {
    const gl=canvas.getContext('webgl2',{alpha:true,antialias:true});
    if (!gl) return;
    const model=await geometry();
    let draw=renderer(gl,model);
    controls((yaw,tilt)=>draw(yaw,tilt));
    canvas.addEventListener('webglcontextlost',e=>{
      e.preventDefault();
      interactive(false);
    });
    canvas.addEventListener('webglcontextrestored',()=>{
      draw=renderer(gl,model);
      interactive(true);
    });
    interactive(true);
  }
  if (!window.IntersectionObserver || !window.DecompressionStream) return;
  const observer=new IntersectionObserver(entries=>{
    if (!entries.some(entry=>entry.isIntersecting)) return;
    observer.disconnect();
    init().catch(error=>{interactive(false);console.warn('Unable to show the figure',error)});
  },{rootMargin:'600px'});
  observer.observe(figure);
})();
