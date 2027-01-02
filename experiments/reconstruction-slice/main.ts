import './style.css'
import '@babylonjs/loaders/glTF'
import { Engine } from '@babylonjs/core/Engines/engine'
import { Scene } from '@babylonjs/core/scene'
import { FreeCamera } from '@babylonjs/core/Cameras/freeCamera'
import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import { Color3, Color4 } from '@babylonjs/core/Maths/math.color'
import { HemisphericLight } from '@babylonjs/core/Lights/hemisphericLight'
import { DirectionalLight } from '@babylonjs/core/Lights/directionalLight'
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial'
import { CreateBox } from '@babylonjs/core/Meshes/Builders/boxBuilder'
import { CreateSphere } from '@babylonjs/core/Meshes/Builders/sphereBuilder'
import { CreateTorus } from '@babylonjs/core/Meshes/Builders/torusBuilder'
import { ImportMeshAsync } from '@babylonjs/core/Loading/sceneLoader'
import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import { DeliveryStudy, contactTick, idealInputTick, releaseTick, swipeIntent, tickHz, type Intent } from './sync'

const canvas = document.querySelector('canvas')!
const status = document.querySelector<HTMLParagraphElement>('#status')!
const needle = document.querySelector<HTMLElement>('#needle')!
const start = document.querySelector<HTMLButtonElement>('#start')!
const swing = document.querySelector<HTMLButtonElement>('#swing')!
const pause = document.querySelector<HTMLButtonElement>('#pause')!
const select = document.querySelector<HTMLSelectElement>('#shot')!
const still = document.querySelector<HTMLInputElement>('#still')!
still.checked = matchMedia('(prefers-reduced-motion: reduce)').matches
let engine: Engine | undefined
let scene: Scene | undefined

async function run() {
  const renderer = engine = new Engine(canvas, true)
  renderer.setHardwareScalingLevel(Math.max(1, devicePixelRatio / 1.25))
  const world = scene = new Scene(renderer)
  world.clearColor = new Color4(.50,.74,.87,1)
  const camera = new FreeCamera('batting view', new Vector3(3, 2.7, -14), world)
  camera.inputs.clear()
  camera.minZ = .1
  camera.maxZ = 160
  const hemisphere = new HemisphericLight('skylight',new Vector3(-.5,1,.3),world)
  hemisphere.intensity = .75
  const sun = new DirectionalLight('late sun',new Vector3(-.7,-1,.35),world)
  sun.intensity = 1.2
  const material = (name: string, color: string) => {
    const mat = new StandardMaterial(name,world)
    mat.diffuseColor = Color3.FromHexString(color)
    mat.specularColor.set(.09,.1,.08)
    return mat
  }
  const grass = material('striped turf', '#4a985d')
  const darkGrass = material('turf stripe', '#57a56a')
  const clay = material('worn square', '#bd925e')
  const line = material('crease enamel', '#f5e8c0')
  const rail = material('bowl rail', '#255b87')
  const seat = material('covered seating', '#356b94')
  const fascia = material('limestone fascia', '#f3c875')
  const white = material('screens and paint', '#eee7d3')
  const sponsor = material('coral fascia', '#ee775e')
  const canopy = material('pavilion blue', '#356697')
  const red = material('ball lacquer', '#c61922')
  const shade = material('contact shadows', '#397549')
  function box(name: string, x: number, y: number, z: number, width: number, height: number, depth: number, mat: StandardMaterial) {
    const mesh = CreateBox(name, {width,height,depth},world)
    mesh.position.set(x,y,z)
    mesh.material = mat
    return mesh
  }
  box('ground',0,-.13,0,138,.24,138,grass)
  for (let x=-60;x<=60;x+=12) box('mown strip',x,-.013,0,6,.020,126,darkGrass)
  box('pitch',0,0,0,3.05,.05,20.12,clay)
  for (const end of [-1,1]) {
    for (const z of [8.84,10.05]) box('crease',0,.031,z*end,3.55,.014,.037,line)
    for (const x of [-1.32,1.32]) box('return crease',x,.031,9.47*end,.037,.014,1.3,line)
    for (const x of [-.114,0,.114]) box('stump',x,.365,10.05*end,.035,.7,.035,fascia)
    box('bails',0,.722,10.05*end,.29,.032,.027,line)
  }
  const rope = CreateTorus('boundary rope',{diameter:111,thickness:.115,tessellation:84},world)
  rope.scaling.x=.92
  rope.position.y=.065
  rope.material=white
  for(let i=0;i<28;i++) {
    const angle=i*Math.PI*2/28
    const x=Math.cos(angle), z=Math.sin(angle)
    for (const [radius,y,height,width,mat] of [[54,1,2,12.1,i%5===0?sponsor:rail],[62,3.1,6.2,14.2,seat],[65,6.9,.34,14.5,fascia]] as const) {
      const stand=box('venue tier',radius*x,y,radius*z,width,height,6.1,mat)
      stand.rotation.y=Math.PI/2-angle
    }
  }
  for(const x of [-34,34]) {
    box('floodlight mast',x,10,48,.37,20,.46,rail)
    box('floodlight array',x,20,48,5,2,.45,white)
  }
  box('pavilion',0,4.3,58,25,8.6,7.2,rail)
  box('pavilion canopy',0,8.9,56,27,.6,10,canopy)
  box('scoreboard frame',0,8.2,53.9,8,2.4,.35,rail)
  box('scoreboard display',0,8.2,53.69,7.5,1.92,.09,white)
  for (let x=-9;x<=9;x+=4.5) box('pavilion light',x,5.6,54.33,2.6,1.6,.08,white)

  const rootPath = import.meta.env.BASE_URL
  async function actor(role: 'batter' | 'bowler', landmark: string) {
    const proxy = new TransformNode(role,world)
    const result = await ImportMeshAsync(rootPath + 'models/' + role + '.glb',world)
    result.meshes[0]!.parent = proxy
    const marker = world.getTransformNodeByName(landmark)
    const group = result.animationGroups[0]
    if (!marker || !group) throw Error('Asset missing animated landmark ' + landmark)
    group.start(false)
    group.pause()
    return { proxy, marker, group, lastFrame: role==='batter'?124:84 }
  }
  const [batter,bowler] = await Promise.all([actor('batter','BAT_FACE'),actor('bowler','RELEASE_HAND')])
  batter.proxy.position.set(-.79,0,-8.98)
  bowler.proxy.rotation.y=Math.PI
  const ball=CreateSphere('cricket ball',{diameter:.155,segments:12},world)
  ball.material=red
  const shadow=CreateSphere('ball shadow',{diameter:.12,segments:8},world)
  shadow.material=shade
  shadow.scaling.y=.12
  const feetShadows = [batter,bowler].map(({proxy})=>{
    const blob = CreateSphere(proxy.name+' shadow',{diameter:.9,segments:12},world)
    blob.material=shade
    blob.scaling.set(1,.018,.64)
    return { blob, proxy }
  })
  const initialEye=new Vector3(2.65,2.15,-13.6)
  const initialLook=new Vector3(-.24,1.00,.6)
  const cheerEye=new Vector3(1.05,1.48,-6.18)
  const cheerLook=new Vector3(-.61,1.04,-9)
  const flightEye=new Vector3()
  const flightLook=new Vector3()
  const look=new Vector3()
  const impact=new Vector3()
  const release=new Vector3()
  const point=new Vector3()
  let delivery=new DeliveryStudy()
  let intent: Intent='straight'
  let running=false, paused=false
  let prior=performance.now(), carry=0
  const clamp=(value:number)=>Math.min(1,Math.max(0,value))
  const ease=(value:number)=>{const a=clamp(value);return a*a*(3-2*a)}
  // The exporter maps authored frame 1 to the loaded group's first frame.
  const seek=(a: typeof batter, authored: number) =>
    a.group.goToFrame(a.group.from + (a.group.to-a.group.from)*clamp((authored-1)/(a.lastFrame-1)))
  function landmarks() {
    bowler.proxy.position.set(.42,0,9.4)
    seek(bowler,44)
    bowler.marker.computeWorldMatrix(true)
    release.copyFrom(bowler.marker.absolutePosition)
    seek(batter,36)
    batter.marker.computeWorldMatrix(true)
    impact.copyFrom(batter.marker.absolutePosition)
  }
  landmarks()
  function describe(text: string) {
    if (status.textContent!==text) status.textContent=text
  }
  function togglePause() {
    if (!running)return
    paused=!paused
    pause.textContent=paused?'Resume':'Pause'
    gesture=undefined
  }
  function commit(choice: Intent) {
    if (running && !paused && delivery.commit(choice)) {
      intent=choice
      select.value=choice
      describe('Shot committed')
    }
  }
  function reset() {
    delete canvas.dataset.contactDistance
    delete canvas.dataset.releaseDistance
    delivery=new DeliveryStudy()
    intent='straight'
    running=true
    paused=false
    carry=0
    pause.disabled=false
    pause.textContent='Pause'
    start.textContent='Restart'
    gesture=undefined
    describe('Bowler runs in')
  }
  function render() {
    const tick=delivery.tick
    const runUp=clamp(tick/releaseTick)
    const bowlFrame=tick<releaseTick?1+43*runUp:44+Math.min(40,(tick-releaseTick)*.53)
    seek(bowler,bowlFrame)
    bowler.proxy.position.z=9.4+4.2*(1-runUp)-Math.min(.75,Math.max(0,tick-releaseTick)*.014)
    let batFrame=1
    const swingTick=delivery.swing?.tick
    if(swingTick!==undefined) {
      // A readable preparatory phase, with the exact authored frame pinned at the marker.
      batFrame=tick<=contactTick ? 1+35*clamp((tick-swingTick)/Math.max(1,contactTick-swingTick)) :
        36+Math.min(48,(tick-contactTick)*.68)
    }
    const cheering=delivery.outcome==='Perfect' && tick>=contactTick+144
    if(cheering)batFrame=84+Math.min(40,(tick-contactTick-144)*.67)
    seek(batter,batFrame)
    for(const {blob,proxy} of feetShadows) {
      blob.position.set(proxy.position.x,.027,proxy.position.z)
    }
    const incoming=clamp((tick-releaseTick)/(contactTick-releaseTick))
    if(tick<releaseTick) {
      bowler.marker.computeWorldMatrix(true)
      point.copyFrom(bowler.marker.absolutePosition)
    } else if(tick<=contactTick) {
      Vector3.LerpToRef(release,impact,incoming,point)
      point.y=incoming<.74
        ? (release.y-.1)*Math.pow(1-incoming/.74,1.45)+.1
        : .1+(impact.y-.1)*ease((incoming-.74)/.26)
      if(tick===contactTick) point.copyFrom(impact)
    } else if(delivery.contact) {
      const flight=(tick-contactTick)/tickHz
      const side=intent==='off-side'?-12:intent==='leg-side'?12:3
      const speed=intent==='defend'?3.2:14
      const lift=intent==='loft'?7:intent==='defend'?.35:1.9
      point.set(impact.x+side*flight,Math.max(.085,impact.y+lift*flight-4.905*flight*flight), impact.z+speed*flight)
    } else point.set(impact.x,Math.max(.09,impact.y-.025*(tick-contactTick)),impact.z-14*(tick-contactTick)/tickHz)
    ball.setEnabled(running || tick>0)
    ball.position.copyFrom(point)
    shadow.setEnabled(tick>=releaseTick)
    shadow.position.set(point.x,.031,point.z)
    const follow=delivery.contact && !still.checked?ease((tick-contactTick-10)/56):0
    flightEye.set(point.x+5,5.4+point.y*.45,point.z-11.6)
    flightLook.set(point.x,Math.min(4,point.y),point.z+1.6)
    Vector3.LerpToRef(initialEye,flightEye,follow,camera.position)
    Vector3.LerpToRef(initialLook,flightLook,follow,look)
    const reaction=cheering&&!still.checked?ease((tick-contactTick-144)/28):0
    if(reaction>0) {
      Vector3.LerpToRef(camera.position,cheerEye,reaction,camera.position)
      Vector3.LerpToRef(look,cheerLook,reaction,look)
    }
    camera.setTarget(look)
    camera.fov=(.87+.15*follow)*(1-reaction)+.75*reaction
    if(tick===releaseTick) {
      bowler.marker.computeWorldMatrix(true)
      canvas.dataset.releaseDistance=String(Vector3.Distance(bowler.marker.absolutePosition,ball.position))
    }
    canvas.dataset.tick=String(tick)
    canvas.dataset.contact=delivery.contact?'yes':'no'
    canvas.dataset.camera=reaction>0?'celebration':follow>0?'following':'crease'
    canvas.dataset.celebration=cheering?'yes':'no'
    if(tick===contactTick && delivery.contact) {
      batter.marker.computeWorldMatrix(true)
      canvas.dataset.contactDistance=String(Vector3.Distance(batter.marker.absolutePosition,ball.position))
    }
    swing.disabled=!running || paused || tick<releaseTick || tick>=contactTick || !!delivery.swing
    needle.style.left=(100*clamp((tick-releaseTick)/(contactTick-releaseTick)))+'%'
    if(tick>=contactTick)describe(cheering?'Perfect · flock salute':delivery.contact?delivery.outcome+' · ball in play':'Miss · ball through')
    else if(paused)describe('Paused')
    else if(tick>=releaseTick && !delivery.swing)
      describe(tick>=idealInputTick-10?'Commit now':'Watch the bounce')
    world.render()
  }

  let gesture: {id:number,x:number,y:number,time:number}|undefined
  const cancel=()=>{gesture=undefined}
  canvas.addEventListener('pointerdown',event=>{
    if(!event.isPrimary) {cancel();return}
    if(event.button!==0 || swing.disabled)return
    gesture={id:event.pointerId,x:event.clientX,y:event.clientY,time:event.timeStamp}
    canvas.setPointerCapture(event.pointerId)
  })
  canvas.addEventListener('pointermove',event=>{
    if(!gesture || event.pointerId!==gesture.id)return
    if(event.timeStamp-gesture.time>550){cancel();return}
    const value=swipeIntent(event.clientX-gesture.x,event.clientY-gesture.y,
      Math.max(30,Math.min(60,canvas.clientWidth*.047)))
    if(value){cancel();commit(value)}
  })
  for(const event of ['pointerup','pointercancel','lostpointercapture','blur']) canvas.addEventListener(event,cancel)
  start.onclick=reset
  swing.onclick=()=>commit(select.value as Intent)
  pause.onclick=togglePause
  start.disabled=false
  describe('Ready at the crease')
  canvas.onkeydown=event=>{
    if(event.code!=='Space' || event.repeat)return
    event.preventDefault()
    if(!running)reset()
    else commit(select.value as Intent)
  }
  let lastFocus=world.getEngine().getRenderWidth()
  const resized=new ResizeObserver(()=>{
    renderer.resize()
    if(lastFocus!==renderer.getRenderWidth())cancel()
    lastFocus=renderer.getRenderWidth()
  })
  resized.observe(canvas)
  window.addEventListener('pagehide',()=>{
    resized.disconnect()
    renderer.stopRenderLoop()
    world.dispose()
    renderer.dispose()
  },{once:true})
  document.addEventListener('visibilitychange',()=>{
    cancel()
    if(document.hidden && running && !paused)togglePause()
  })
  renderer.runRenderLoop(()=>{
    const now=performance.now()
    if(running && !paused) {
      carry+=Math.min(.1,(now-prior)/1000)
      while(carry>=1/tickHz) {
        carry-=1/tickHz
        delivery.step()
        if(delivery.tick===releaseTick||delivery.tick===contactTick) render()
        if(delivery.tick>=contactTick+205) {
          running=false
          pause.disabled=true
          start.textContent='Try another ball'
          break
        }
      }
    }
    prior=now
    render()
  })
}
run().catch(error=>{
  scene?.dispose()
  engine?.dispose()
  status.textContent=error instanceof Error?error.message:'Prototype unavailable'
})
