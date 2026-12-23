// Coordinates in metres east and south of LV95 2684150, 1250000.
(() => {
  const root = document.querySelector('#model')
  const frame = root.querySelector('.frame')
  const city = frame.querySelector('.city')
  const ground = frame.querySelector('.ground').getContext('2d')
  const ink = frame.querySelector('.routes').getContext('2d')
  const disk = frame.querySelector('.disk')
  // The 2 minute story shows the map without stops and names, ready to turn.
  const plain = () => document.documentElement.dataset.t==='2'
  const tabs = [...root.querySelectorAll('.stages button')]
  const base = document.currentScript.src
  const radius = 6900
  // Locations are east / south of LV95 2684000 E, 1247000 N. Those of the club's space, Umwelt House and everything in 2034 are placeholders.
  const hub = ['J Floor + Bluelion Hub', -2304, -2060, 'Hardbrücke · Josefstrasse', 'Bluelion’s converted laundry is a home for founders. We group J Floor with Bluelion here to show the connection between student projects and new companies.', 'hub']
  const sph = ['SPH', -259, -1040, 'Student Project House', 'The former ETH heating plant houses Student Project House (SPH). Students prototype ideas here and find collaborators in its workshops.', 'sph']
  const club = ['ETH AI Club', -3400, -4360, 'Location TBD · Open Frontier', 'Students and staff build tools to automate research and design, and test them on any question they like. Some may come from Umwelt.']
  const house = ['Umwelt House', 295, 1140, 'Location TBD', 'Imagine twelve people living together. They bring questions from art, science and public life to the students building tools for research and design at the club.']
  const lab = ['Invention Factory', 4220, -4170, 'Location TBD', 'An ETH AI Club engineer and an urban planner from Umwelt work side by side. They ask which streets could stay cool in a heatwave, run thousands of simulations and publish the results.']
  const startup = ['Research spinouts', -3200, -1840, 'Imagined example', 'Founders from J Floor, Bluelion Hub and SPH build a company around the centre’s heat simulations. Their tool lets cities compare trees, shade and paving before rebuilding a street.']
  const studio = ['Creative work', -4280, -390, 'Imagined example · Artists’ studio', 'Filmmakers and sound artists turn the same simulations into a film projected onto Zürich’s façades. Neighbours watch their own street live through two different summers, then vote on a redesign.']
  const oat = ['ETH AI Center', -338, -4953, 'Andreasturm · Oerlikon', 'Researchers here connect ETH to a wider network. Together, ETH Zürich, EPFL and the Swiss National Supercomputing Centre developed Apertus, a family of open AI models.', 'oat']
  const eth = ['ETH Zürich', -234, -879, 'Hauptgebäude · Rämistrasse', 'ETH Zürich ranks 8th in the world and first in continental Europe (QS 2027). 22 Nobel Prizes have gone to people connected with it, and companies created here raised CHF 540 million in 2025.', 'eth']
  const gallery = ['The Gallery', 529, -6261, 'Glattpark · Opfikon', 'Gravis Robotics, whose excavators work on their own, and other robotics teams share a building between Oerlikon and the airport, with space to prototype and test hardware.', 'gallery']
  const airport = ['The Circle', 976, -9082, 'Kloten · Zürich Airport', 'Novo Nordisk, Microsoft and Oracle have offices in the same airport complex. Microsoft’s Spatial AI Lab is a separate site on the lakeshore in Wollishofen.', 'circle']
  const ipz = ['ETH Hangar at IPZ', 6058, -4246, 'Dübendorf', 'The ETH Hangar at Innovation Park Zürich (IPZ) is home to ARIS, AMZ Racing, CRATER, the ETH Robotics Club, IVY Robotics, Project Daedalus and others. The airfield gives these student teams space to build and test full-sized machines.', 'ipz']
  const today = [
    eth,
    ['University of Zürich', -191, -698, 'Kollegiengebäude · Rämistrasse', 'Across from ETH, the University of Zürich brings researchers from medicine, the sciences and the humanities into the city’s AI community.', 'uzh'],
    oat, sph, hub, gallery, ipz, airport,
    ['RAI Institute', -771, -4890, 'Elias-Canetti-Strasse · Oerlikon', 'The Robotics and AI Institute studies how robots can learn to move, manipulate objects and work with people.', 'rai'],
    ['Disney Research', -593, -1328, 'Stampfenbachstrasse', 'Disney Research Studios develops tools for filmmaking, from facial animation to visual effects.', 'disney'],
    ['On', -3208, -2630, 'Förrlibuckstrasse · Zürich West', 'At the headquarters of On, robots make the upper part of running shoes. Each one sprays it in a single piece, in about three minutes.'],
    ['NVIDIA', -1427, -1113, 'Europaallee · Zürich', 'NVIDIA’s Zürich team develops simulation tools that let robots learn tasks in virtual environments before trying them in the physical world.', 'nvidia'],
    ['OpenAI', -1277, -384, 'Talstrasse · Registered address', 'OpenAI has a research team in Zürich. This building is the Swiss company’s registered address. Its research office may be elsewhere.', 'openai'],
    ['Anthropic', -709, -24, 'Fraumünsterpost · Planned move', 'Anthropic plans to move its Zürich team into the former post office beside the Limmat. The building shown is its future office.', 'anthropic'],
    ['Google', -1156, -978, 'Sihlpost · Zürich HB', 'Google engineers work in the former postal building beside Zürich’s main station.', 'google'],
    ['Meta', -2214, 1183, 'Giesshübelstrasse · Sihlcity', 'Meta’s Zürich teams work on computer vision and augmented and virtual reality.', 'meta'],
    ['Microsoft AI', -1297, 2583, 'Wollishofen and The Circle', 'The Spatial AI Lab on Seestrasse works with ETH on AI that understands physical spaces. Microsoft AI’s Superintelligence team has people in Zürich too, and Microsoft’s Swiss headquarters are at The Circle, by the airport.', 'microsoft'],
    ['Apple', -1139, -684, 'Löwenstrasse · Apple Switzerland', 'Apple develops AI systems in Zürich. The map shows its registered Swiss office, which may differ from the research lab.', 'apple']
  ]
  const planned = [club,house,...today]
  const outcomes = [lab,startup,studio]
  const stages = [today,planned,[...outcomes,...planned]]
  // The anchors indicate related work in Zürich, not a formal partnership.
  const links = [
    ['SNAI',eth,'Swiss National AI Institute','ETH Zürich and EPFL jointly founded SNAI to connect AI researchers across Switzerland.'],
    ['Robotics startups',gallery,'Across the Zürich region','ANYbotics builds four-legged inspection robots, Flexion software for humanoids, Gravis Robotics excavators that work on their own, Enact robots with a sense of touch, and Black Forest Labs Robotics, formerly mimic, robot hands. microagi gets robots from the demo into factories, and Verity’s drones count stock in warehouses. Also here: Voliro, Embotech, Ascento, Duatic, Tethys, Flink, Loki, Forgis and Dream Machines.'],
    ['AI startups',eth,'Across the Zürich region','LatticeFlow AI tests whether AI systems are safe and follow the rules. Seldon makes training data and tests for AI labs. DeepJudge builds AI search for law firms, Jua weather models, EthonAI software that finds faults in factories, Unique agents for banks. Invariant Labs, now part of Snyk, and Lakera, bought by Check Point, protect AI agents from attacks.'],
    ['ELLIS',oat,'European research network','The ETH AI Center hosts the Zürich unit of the European Laboratory for Learning and Intelligent Systems.'],
    ['Established companies',eth,'Across the Zürich region','Tecan builds lab robots, Mettler-Toledo lab instruments, ABB Robotics robot arms and Hexagon a humanoid for factories. Sensirion and Kistler make sensors, Hitachi Energy transformers for power grids.'],
    ['IBM Research',eth,'Research lab · Rüschlikon','IBM’s lab in Rüschlikon works on quantum computers and on AI that simulates physics for engineers. It also built a robot lab that makes molecules from recipes written by AI.'],
    ['CSCS',oat,'Swiss National Supercomputing Centre · Lugano','CSCS worked with ETH Zürich and EPFL on Apertus, providing the computing power to train open models.'],
    ['EUAIS',club,'European student network','In this scenario the ETH AI Club connects students at Open Frontier with AI societies across Europe through EUAIS.']
  ]
  let connections
  const hud=frame.querySelector('.landmark')
  const label=hud.querySelector('button')
  const leader=hud.querySelector('.leader')
  let baseline, labelEnd
  function measureLabel() {
    baseline=label.offsetHeight
    labelEnd=label.offsetLeft+label.offsetWidth
  }
  // Match the fixed phosphor readout and 45-degree elbow on the home page.
  function trackRoof(index) {
    const [x,groundY]=points[index]
    const y=groundY-Math.max(8,Math.min(24,scale*130))
    hud.style.opacity=fade
    const limit=Math.max(0,Math.min(60,y-baseline-5))
    const elbow=Math.max(x-limit,Math.min(x+limit,labelEnd))
    const knee=baseline+Math.abs(x-elbow)
    leader.setAttribute('d',`M3 ${baseline}H${Math.max(labelEnd,elbow)}M${elbow} ${baseline}L${x} ${knee}V${y}`)
  }
  const view = { angle: -.93, tilt: .63, zoom: 1 }
  let w, h, cx, cy, scale, cos, sin, stage, selected, buttons, points, drag
  const terrain = new Image()
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let focus, gl, count, transform, clock = 0, visible = false
  function project(x, y, z = 0) {
    // Shift landmark coordinates to the centre of the wider airport disk.
    x-=150
    y+=3000
    return [cx + scale*(cos*x - sin*y), cy + scale*((sin*x + cos*y)*view.tilt - z)]
  }

  // A single static triangle buffer. Render only when the camera changes.
  async function loadCity() {
    terrain.onload = draw
    terrain.src = new URL('ground.webp', base)
    gl = city.getContext('webgl2', {antialias:true, alpha:true})
    if (!gl || !window.DecompressionStream) return
    const response = await fetch(new URL('city.bin.gz',base))
    if (!response.ok) throw Error(response.statusText)
    const bytes = await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
    const program = gl.createProgram()
    function compile(type, source) {
      const shader = gl.createShader(type)
      gl.shaderSource(shader, source)
      gl.compileShader(shader)
      if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader))
      gl.attachShader(program,shader)
    }
    compile(gl.VERTEX_SHADER, `#version 300 es
      layout(location=0) in vec2 xy;
      layout(location=1) in vec2 roof;
      uniform mat3 camera;
      out float light;
      void main(){
        vec3 p = camera * vec3(xy,1.);
        gl_Position = vec4(p.x,p.y + roof.x * camera[2].z,
          -dot(xy,vec2(camera[0].z,camera[1].z)) - roof.x*.00025,1.);
        light = roof.y/255.;
      }`)
    compile(gl.FRAGMENT_SHADER, `#version 300 es
      precision mediump float;
      in float light;
      out vec4 color;
      void main(){color=vec4(vec3(light),1.);}`)
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program))
    gl.useProgram(program)
    transform = gl.getUniformLocation(program,'camera')
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER,bytes,gl.STATIC_DRAW)
    gl.vertexAttribPointer(0,2,gl.SHORT,false,6,0)
    gl.vertexAttribPointer(1,2,gl.UNSIGNED_BYTE,false,6,4)
    gl.enableVertexAttribArray(0)
    gl.enableVertexAttribArray(1)
    gl.enable(gl.DEPTH_TEST)
    count = bytes.byteLength / 6
    draw()
  }

  function draw() {
    if (!w) return
    cos = Math.cos(view.angle)
    sin = Math.sin(view.angle)
    scale = Math.min(w*.475,(h-(plain()?64:148))/2/view.tilt) / radius * view.zoom
    cx = w/2
    cy = h/2 - 2
    if (view.zoom>1 && focus) {
      // Keep the chosen site visible when zooming or turning the disk.
      const [x,y]=project(focus[1],focus[2])
      const shift=1-1/view.zoom
      cx-=(x-cx)*shift
      cy-=(y-cy)*shift
    }
    const r = scale*radius
    Object.assign(disk.style,{left:cx+'px', top:cy+'px',width:2*r+'px',height:2*r*view.tilt+'px'})
    ground.clearRect(0,0,w,h)
    if (terrain.naturalWidth) {
      ground.save()
      ground.translate(cx,cy)
      ground.scale(1,view.tilt)
      ground.rotate(view.angle)
      ground.beginPath()
      ground.arc(0,0,r,0,Math.PI*2)
      ground.clip()
      ground.drawImage(terrain,-r,-r,2*r,2*r)
      ground.restore()
    }
    if (count) {
      gl.viewport(0,0,city.width,city.height)
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
      const sx=2*scale/w, sy=-2*scale/h
      gl.uniformMatrix3fv(transform,false,[
        cos*sx,sin*sy*view.tilt,sin/9000,
        -sin*sx,cos*sy*view.tilt,cos/9000,
        2*cx/w-1,1-2*cy/h,-sy*2.15
      ])
      gl.drawArrays(gl.TRIANGLES,0,count)
    }
    points = stages[stage].map(([,x,y])=>project(x,y))
    renderDetail()
    overlay(performance.now())
  }

  function path(vertices, color, width=1, fill=false) {
    ink.beginPath()
    vertices.forEach(([x,y])=>ink.lineTo(x,y))
    ink.lineWidth=width
    ink.strokeStyle=color
    ink.fillStyle=color
    if (fill) ink.fill()
    else ink.stroke()
  }

  // Architectural miniatures share the map projection, exaggerated at regional scale.
  function building(site,active,i) {
    const thumb=thumbnails.get(site[5])
    if(thumb) {
      const [x,y]=points[i]
      const width=Math.max(17,Math.min(56,scale*220))*(active?1.5:1)
      ink.shadowColor=active?'#62ff74':'#002110'
      ink.shadowBlur=active?10:2
      ink.drawImage(thumb(view.angle),x-width/2,y-width*.53,width,width*.8)
      ink.shadowBlur=0
      return
    }
    const [,x,y]=site
    const unit=Math.max(1.45,scale*34)/scale
    const point=(a,b,z)=>project(x+a*unit,y+b*unit,z*unit)
    function block(a,b,width,depth,height,pitch=0) {
      const corners=[[a,b],[a+width,b],[a+width,b+depth],[a,b+depth]]
      const base=corners.map(p=>point(...p,0))
      const top=corners.map(p=>point(...p,height))
      function face(poly,color) {
        path(poly,color,1,true)
        path([...poly,poly[0]],'#042a15',.8)
      }
      for(let i=0;i<4;i++) {
        const j=(i+1)%4
        if(base[j][0]>=base[i][0]) continue
        face([base[i],base[j],top[j],top[i]],i%2?'#11aa46':'#38dd60')
        for(let z=2; z<height; z+=2) {
          path([point(...corners[i],z),point(...corners[j],z)],'#002a1699',.7)
        }
      }
      if(pitch) {
        const l=point(a,b+depth/2,height+pitch), r=point(a+width,b+depth/2,height+pitch)
        face([top[0],top[3],l],'#20ae4b')
        face([top[1],top[2],r],'#20ae4b')
        face([top[0],top[1],r,l],'#53f779')
        face([top[2],top[3],l,r],active?'#ceffae':'#93ff74')
      } else face(top,active?'#c3ff9e':'#7fff80')
    }
    ink.shadowColor='#12fc50'
    ink.shadowBlur=active?7:2
    if(site===house) {
      block(-5,-4,10,8,5,4)
      block(-2,3,4,3,4,2)
    } else if(site===lab) {
      block(-8,-5,16,10,4)
      block(-6,-4,4,8,7)
      block(2,-4,4,8,7)
    } else if(site===club) {
      block(-6,-5,12,10,4)
      block(-4,-3,7,6,12)
    } else if(site===studio) {
      for(let j=0;j<3;j++) block(-6,-6+j*4,12,4,4,3)
    } else if(site===startup) {
      block(-7,-5,6,8,8)
      block(1,-2,6,8,6)
    } else block(-3,-2,6,5,4)
    ink.shadowBlur=0
  }

  // Render each surveyed mesh once per angle. Reuse it for the map and detail view.
  const thumbnails = new Map()
  const detail = root.querySelector('.mini').getContext('2d')
  async function loadLandmarks() {
    const models = await (await fetch(new URL('landmarks.json',base))).json()
    const canvas = document.createElement('canvas')
    canvas.width=400
    canvas.height=320
    const gpu=canvas.getContext('webgl2',{alpha:true,antialias:true})
    if(!gpu) return
    const program=gpu.createProgram()
    function shader(type,source) {
      const s=gpu.createShader(type)
      gpu.shaderSource(s,source)
      gpu.compileShader(s)
      if(!gpu.getShaderParameter(s,gpu.COMPILE_STATUS)) throw Error(gpu.getShaderInfoLog(s))
      gpu.attachShader(program,s)
    }
    shader(gpu.VERTEX_SHADER,`#version 300 es
      layout(location=0) in vec3 position;
      uniform vec4 view;
      out vec3 world;
      void main(){
        vec2 p=mat2(view.x,view.y,-view.y,view.x)*position.xy;
        world=vec3(p,position.z);
        gl_Position=vec4(p.x*.8*view.z,((position.z-view.w)*.82-p.y*.57)*view.z,
                         -(p.y*.82+position.z*.57)/350.,1.);
      }`)
    shader(gpu.FRAGMENT_SHADER,`#version 300 es
      precision highp float;
      in vec3 world;
      out vec4 color;
      void main(){
        vec3 n=normalize(cross(dFdy(world),dFdx(world)));
        float light=clamp(.36+.72*dot(n,normalize(vec3(-.65,.06,.9))),.05,1.);
        if(abs(n.z)<.1) light*=.75+.25*smoothstep(.04,.18,fract(world.z/3.65));
        color=vec4(mix(vec3(.005,.28,.08),vec3(.57,1.08,.54),light),1.);
      }`)
    gpu.linkProgram(program)
    if(!gpu.getProgramParameter(program,gpu.LINK_STATUS)) throw Error(gpu.getProgramInfoLog(program))
    gpu.useProgram(program)
    const camera=gpu.getUniformLocation(program,'view')
    gpu.enable(gpu.DEPTH_TEST)
    function unpack(str){return Uint8Array.from(atob(str),ch=>ch.charCodeAt(0)).buffer}
    for(const [name,[vertices,indices]] of Object.entries(models)) {
      const xyz=Float32Array.from(new Int16Array(unpack(vertices)),v=>v/4)
      const idx=new Uint16Array(unpack(indices))
      let extent=0,height=0
      for(let i=0;i<xyz.length;i+=3) {
        extent=Math.max(extent,Math.hypot(xyz[i],xyz[i+1]))
        height=Math.max(height,xyz[i+2])
      }
      const size=Math.max(extent*.84,extent*.57+height*.42)
      const vao=gpu.createVertexArray()
      gpu.bindVertexArray(vao)
      for(const [type,data] of [[gpu.ARRAY_BUFFER,xyz],[gpu.ELEMENT_ARRAY_BUFFER,idx]]) {
        gpu.bindBuffer(type,gpu.createBuffer())
        gpu.bufferData(type,data,gpu.STATIC_DRAW)
      }
      gpu.enableVertexAttribArray(0)
      gpu.vertexAttribPointer(0,3,gpu.FLOAT,false,0,0)
      const copy=document.createElement('canvas')
      copy.width=canvas.width
      copy.height=canvas.height
      const ctx=copy.getContext('2d')
      let previous
      thumbnails.set(name,angle=>{
        // Avoid GPU readbacks for subpixel changes in the small map thumbnails.
        if(previous===undefined || Math.abs(angle-previous)>.035) {
          gpu.bindVertexArray(vao)
          gpu.clear(gpu.COLOR_BUFFER_BIT|gpu.DEPTH_BUFFER_BIT)
          gpu.uniform4f(camera,Math.cos(angle),Math.sin(angle),.97/size,height/2)
          gpu.drawElements(gpu.TRIANGLES,idx.length,gpu.UNSIGNED_SHORT,0)
          ctx.clearRect(0,0,400,320)
          ctx.drawImage(canvas,0,0)
          previous=angle
        }
        return copy
      })
    }
    draw()
  }
  const directory=root.querySelector('.sites')
  const captions=root.querySelector('.place')
  let external=-1
  function arc([x,y],[u,v],time,emphasis=false) {
    const lift=Math.min(105,Math.hypot(u-x,v-y)*.23)
    ink.beginPath()
    ink.moveTo(x,y)
    ink.quadraticCurveTo((x+u)/2,Math.max(46,Math.min(y,v)-lift),u,v)
    ink.strokeStyle=emphasis?'#051a0ecc':'#04180e77'
    ink.lineWidth=emphasis?3:2
    ink.stroke()
    ink.strokeStyle=emphasis?'#a1ff95':'#62f983'
    ink.lineWidth=emphasis?1.7:1
    ink.setLineDash(emphasis?[9,5]:[4,6])
    ink.lineDashOffset=reduced.matches?0:-time/65
    ink.stroke()
    ink.setLineDash([])
  }

  function overlay(time) {
    ink.clearRect(0,0,w,h)
    const sites=stages[stage], chosen=plain()?null:sites[selected]
    const location=site=>points[sites.indexOf(site)]
    if(stage===2) {
      for(const site of planned) arc(location(site),location(lab),time,chosen===site)
      for(const site of [startup,studio]) {
        arc(location(lab),location(site),time,chosen===site || chosen===lab)
      }
    }
    if(plain()) {
      sites.forEach((site,i)=>building(site,false,i))
      return
    }
    const active=external<0?selected:sites.indexOf(connections[external][1])
    ink.globalAlpha=.6
    sites.forEach((site,i)=>building(site,false,i))
    ink.globalAlpha=fade
    building(sites[active],true,active)
    ink.globalAlpha=1
    trackRoof(active)
  }

  function renderDetail(){
    const site=stages[stage][selected]
    const thumb=site && thumbnails.get(site[5])
    detail.canvas.hidden=!thumb
    if(thumb) {
      detail.clearRect(0,0,400,320)
      detail.drawImage(thumb(view.angle),0,0)
    }
  }

  // Only these stops advance automatically. Earlier buildings remain inspectable.
  const tours=[
    [...today,...links.filter(([,site])=>site!==club)],
    [club,house,links.find(([,site])=>site===club)],
    outcomes
  ]
  const toggle=root.querySelector('.play')
  const counter=root.querySelector('.position')
  const pane=root.querySelector('.detail')
  const dwell=6500, fadeTime=500, turn=120000
  let playing=!reduced.matches, cursor=0, hovering=false
  let elapsed=fadeTime, fade=1, lastTime=null, resumeAt=0
  function animate(time) {
    clock=requestAnimationFrame(animate)
    if(time<resumeAt) return
    const dt=lastTime===null?0:time-lastTime
    if(lastTime!==null && dt<32) return
    lastTime=time
    if(!reduced.matches) view.angle+=Math.PI*2*Math.min(dt,100)/turn
    if(plain()) return draw()
    elapsed+=dt
    if(elapsed>=dwell) {
      elapsed%=dwell
      fade=reduced.matches?1:0
      step(1,false,true)
    }
    fade=reduced.matches?1:Math.min(1,elapsed/fadeTime,(dwell-elapsed)/fadeTime)
    draw()
  }
  function schedule() {
    cancelAnimationFrame(clock)
    lastTime=null
    toggle.textContent=playing?'Ⅱ':'▶'
    toggle.setAttribute('aria-label',playing?'Pause tour':'Play tour')
    captions.setAttribute('aria-live',playing?'off':'polite')
    if(playing && visible && !document.hidden && !drag && !hovering)
      clock=requestAnimationFrame(animate)
    else if(fade!==1) {
      fade=1
      elapsed=fadeTime
      if(points) overlay(performance.now())
    }
  }
  function holdCamera() {
    resumeAt=performance.now()+3000
    elapsed=fadeTime
    fade=1
    lastTime=null
  }
  function pause() {
    playing=false
    schedule()
  }
  function visit(index,manual=false,scroll=true,automatic=false) {
    if(manual) pause()
    const tour=tours[stage]
    cursor=(index+tour.length)%tour.length
    const site=tour[cursor]
    select(stages[stage].indexOf(site),connections.indexOf(site),true,scroll,automatic)
  }
  function step(delta,manual=false,automatic=false) {
    visit(cursor+delta,manual,true,automatic)
  }
  label.onclick=()=>step(1)
  toggle.onclick=()=>{
    playing=!playing
    if(playing && !buttons.some(b=>b.getAttribute('aria-pressed')==='true')) visit(cursor)
    schedule()
  }
  root.querySelector('.previous').onclick=()=>step(-1,true)
  root.querySelector('.next').onclick=()=>step(1,true)
  document.addEventListener('visibilitychange',schedule)
  directory.onkeydown=e=>{
    if(e.key!=='ArrowLeft' && e.key!=='ArrowRight') return
    e.preventDefault()
    step(e.key==='ArrowRight'?1:-1,true)
    buttons[cursor].focus({preventScroll:true})
  }
  // Native snapping keeps trackpad, scrollbar and touch browsing in sync.
  function center(button) {
    return button.offsetLeft+(button.offsetWidth-directory.clientWidth)/2
  }
  directory.onpointerdown=pause
  directory.onwheel=e=>{
    if(directory.scrollWidth<=directory.clientWidth) return
    pause()
    if(Math.abs(e.deltaY)>Math.abs(e.deltaX)) {
      if((cursor===0 && e.deltaY<0)||(cursor===buttons.length-1 && e.deltaY>0)) return
      e.preventDefault()
      if(Math.abs(e.deltaY)>2 && e.timeStamp-lastWheel>300) {
        step(Math.sign(e.deltaY),true)
        lastWheel=e.timeStamp
      }
    }
  }
  let lastWheel=-Infinity
  directory.onscroll=()=>{
    if(playing || !buttons.length) return
    const distance=b=>Math.abs(center(b)-directory.scrollLeft)
    const nearest=buttons.reduce((a,b)=>distance(a)<distance(b)?a:b)
    if(nearest!==buttons[cursor]) visit(buttons.indexOf(nearest),true,false)
  }
  let touch
  pane.ontouchstart=e=>{ touch=e.touches[0] }
  pane.ontouchend=e=>{
    if(!touch) return
    const dx=e.changedTouches[0].clientX-touch.clientX
    const dy=e.changedTouches[0].clientY-touch.clientY
    if(Math.abs(dx)>40 && Math.abs(dx)>Math.abs(dy)) step(dx<0?1:-1,true)
    touch=null
  }

  function select(i,link=-1,recenter=false,scroll=true,automatic=false) {
    selected=i
    external=link
    const item=link<0?stages[stage][i]:connections[link]
    const index=tours[stage].indexOf(item)
    if(index>=0) {
      cursor=index
      if(scroll) directory.scrollTo({left:center(buttons[index]),behavior:automatic && !reduced.matches?'smooth':'instant'})
    }
    counter.textContent=index<0?'':(index+1)+' / '+buttons.length
    buttons.forEach((b,j)=>b.setAttribute('aria-pressed',j===index))
    if(!automatic) {
      fade=1
      elapsed=fadeTime
      schedule()
    }
    const name=item[0]
    const [title,text]=item.slice(link<0?3:2)
    hud.hidden=false
    label.querySelector('span').textContent=name
    label.querySelector('small').textContent=link<0?title.split(' · ')[0]:'Outside connection'
    label.setAttribute('aria-label',name+'. Show next stop')
    measureLabel()
    const heading=document.createElement('b')
    heading.textContent=name+' · '+title
    captions.replaceChildren(heading,text)
    if(recenter && view.zoom>1) {
      focus=i>=0?item:item[1]
      if(!automatic) draw()
    } else if(points && !automatic) {
      renderDetail()
      overlay(performance.now())
    }
  }
  function show(index) {
    stage=index
    points=null
    tabs.forEach((b,i)=>b.setAttribute('aria-pressed',i===index))
    hovering=false
    buttons=tours[index].map(([name],i)=>{
      const button=document.createElement('button')
      button.textContent=tours[index][i]===airport ? "The Circle · Novo Nordisk, Microsoft, Oracle" : name
      button.onclick=()=>visit(i,true)
      return button
    })
    directory.replaceChildren(...buttons)

    connections=links.filter(link=>tours[index].includes(link))
    root.querySelector('.story').textContent=[
      'From student robots to automated labs, Zürich’s researchers and founders build on one another’s work.',
      'The ETH AI Club’s space and Umwelt connect local projects with students across Europe through EUAIS, a planned network of student AI societies.',
      'What if the people behind an Invention Factory for research, engineering and design shared their work as openly as the teams behind Apertus? One study could spark a startup and a film that changes how a city votes.'
    ][index]
    resumeAt=0
    visit(0)
    reset()
  }
  function reset() {
    focus=null
    Object.assign(view,{angle:stage===1?-.93:stage===2?-.14:.46,tilt:.61,zoom:1})
    draw()
  }
  function zoom(step) {
    holdCamera()
    focus=plain()?null:external>=0?connections[external][1]:stages[stage][selected]
    view.zoom=Math.max(1,Math.min(4,view.zoom+step))
    draw()
  }
  tabs.forEach((b,i)=>b.onclick=()=>show(i))
  frame.querySelectorAll('.zoom button').forEach((b,i)=>b.onclick=[()=>zoom(-.5),()=>zoom(.5),reset][i])
  city.onkeydown=e=>{
    if(e.key===' ') {e.preventDefault();toggle.click();return}
    const action={
      ArrowLeft:()=>view.angle-=.12, ArrowRight:()=>view.angle+=.12,
      ArrowUp:()=>view.tilt=Math.min(.91,view.tilt+.05),
      ArrowDown:()=>view.tilt=Math.max(.36,view.tilt-.05),
      Home:reset,'+':()=>zoom(.5),'=':()=>zoom(.5),'-':()=>zoom(-.5)
    }[e.key]
    if(action){e.preventDefault();holdCamera();action();draw()}
  }
  function hit(e) {
    if(!points || plain()) return -1
    const d=points.map(([x,y])=>Math.hypot(e.offsetX-x,e.offsetY-y+5))
    return Math.min(...d)<Math.max(18,scale*200)?d.indexOf(Math.min(...d)):-1
  }
  city.onpointerdown=e=>{
    city.setPointerCapture(e.pointerId)
    drag={x:e.clientX,angle:view.angle}
    city.style.cursor="grabbing"
    const i=hit(e)
    if(i>=0) {pause();select(i)}
    schedule()
  }
  city.onpointermove=e=>{
    if(drag) {
      view.angle=drag.angle+(e.clientX-drag.x)*5/w
      draw()
    } else {
      const i=hit(e)
      city.style.cursor=i<0?'grab':'pointer'
      const wasHovering=hovering
      hovering=i>=0
      if(hovering && selected!==i) select(i)
      else if(hovering!==wasHovering) schedule()
    }
  }
  city.onpointerleave=()=>{hovering=false;schedule()}
  city.onlostpointercapture=()=>{drag=null;city.style.cursor="";holdCamera();schedule()}
  const first=()=>show(plain()?2:1)
  first()
  new MutationObserver(first).observe(document.documentElement,{attributeFilter:['data-t']})
  document.fonts.ready.then(()=>{measureLabel();draw()})
  new ResizeObserver(()=>{
    w=frame.clientWidth
    h=frame.clientHeight
    directory.scrollLeft=center(buttons[cursor])
    measureLabel()
    const dpr=Math.min(2,Math.max(1.5,devicePixelRatio))
    for(const canvas of [city,ground.canvas,ink.canvas]) {
      canvas.width=w*dpr
      canvas.height=h*dpr
    }
    for(const ctx of [ground,ink]) ctx.scale(dpr,dpr)
    draw()
  }).observe(frame)
  new IntersectionObserver(([entry],observer)=>{
    if(entry.isIntersecting) {
      observer.disconnect()
      loadCity().catch(console.warn)
      loadLandmarks().catch(console.warn)
    }
  },{rootMargin:'500px'}).observe(frame)
  new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting
    schedule()
    if(points) overlay(performance.now())
  }).observe(frame)
  reduced.onchange=()=>{if(reduced.matches) pause();draw()}
})()
