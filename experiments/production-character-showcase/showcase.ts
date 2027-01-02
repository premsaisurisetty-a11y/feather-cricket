import './style.css'
import { Engine } from '@babylonjs/core/Engines/engine'
import { Scene } from '@babylonjs/core/scene'
import { ArcRotateCamera } from '@babylonjs/core/Cameras/arcRotateCamera'
import { HemisphericLight } from '@babylonjs/core/Lights/hemisphericLight'
import { DirectionalLight } from '@babylonjs/core/Lights/directionalLight'
import { Color3, Color4 } from '@babylonjs/core/Maths/math.color'
import { Vector3, Quaternion } from '@babylonjs/core/Maths/math.vector'
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial'
import { PBRMaterial } from '@babylonjs/core/Materials/PBR/pbrMaterial'
import { CreatePlane } from '@babylonjs/core/Meshes/Builders/planeBuilder'
import { DynamicTexture } from '@babylonjs/core/Materials/Textures/dynamicTexture'
import { roster, entries, crestUrl, isPilot, lineup, stageFrame, traits } from './roster'
import type { Kind } from './roster'
import { CreateBox } from '@babylonjs/core/Meshes/Builders/boxBuilder'
import { CreateSphere } from '@babylonjs/core/Meshes/Builders/sphereBuilder'
import { CreateTorus } from '@babylonjs/core/Meshes/Builders/torusBuilder'
import { CreateLineSystem } from '@babylonjs/core/Meshes/Builders/linesBuilder'
import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import { LoadAssetContainerAsync } from '@babylonjs/core/Loading/sceneLoader'
import { SceneInstrumentation } from '@babylonjs/core/Instrumentation/sceneInstrumentation'
import type { AssetContainer } from '@babylonjs/core/assetContainer'
import type { AnimationGroup } from '@babylonjs/core/Animations/animationGroup'
import type { LinesMesh } from '@babylonjs/core/Meshes/linesMesh'

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T
const canvas = $<HTMLCanvasElement>('world')
const pilot = $<HTMLSelectElement>('pilot'), lod = $<HTMLSelectElement>('lod')
const version = $<HTMLSelectElement>('version'), kit = $<HTMLSelectElement>('kit')
const equipment = $<HTMLSelectElement>('equipment'), quality = $<HTMLSelectElement>('quality')
const clip = $<HTMLSelectElement>('clip'), face = $<HTMLSelectElement>('face')
const play = $<HTMLButtonElement>('play'), seek = $<HTMLInputElement>('seek')
const status = $<HTMLParagraphElement>('status'), study = $<HTMLButtonElement>('study')
const wire = $<HTMLInputElement>('wire'), bones = $<HTMLInputElement>('bones')
const presets = [...document.querySelectorAll<HTMLButtonElement>('[data-view]')]
const metrics = $<HTMLOutputElement>('metrics')
const speed = $<HTMLSelectElement>('speed')
const franchise = $<HTMLSelectElement>('franchise'), player = $<HTMLSelectElement>('player')
const formation = $<HTMLSelectElement>('formation'), silhouette = $<HTMLInputElement>('silhouette')
const batterChoice = $<HTMLSelectElement>('batter'), bowlerChoice = $<HTMLSelectElement>('bowler')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const engine = new Engine(canvas,true,{preserveDrawingBuffer:true})
const scene = new Scene(engine)
scene.clearColor = new Color4(.24,.32,.29,1)
const instrument = new SceneInstrumentation(scene)
const camera = new ArcRotateCamera('Review camera',-1.15,1.38,4.5,new Vector3(0,.92,0),scene)
camera.minZ=.045
camera.maxZ=125
camera.lowerRadiusLimit=.58
camera.upperRadiusLimit=38
camera.wheelDeltaPercentage=.035
camera.pinchDeltaPercentage=.009
camera.panningSensibility=0
camera.attachControl(canvas,true)

const sky = new HemisphericLight('Warm studio fill',new Vector3(.35,1,.72),scene)
sky.intensity=.80
sky.groundColor.set(.29,.31,.30)
const key = new DirectionalLight('Key',new Vector3(-.6,-1.0,-.48),scene)
key.intensity=1.38
const rim = new DirectionalLight('Contouring light',new Vector3(.29,-.32,.8),scene)
rim.diffuse.set(.72,.85,1)
rim.intensity=.61

function surface(name: string,color: string) {
  const m=new StandardMaterial(name,scene)
  m.diffuseColor=Color3.FromHexString(color)
  m.specularColor.set(.06,.06,.06)
  return m
}
const groundMaterial=surface('Matte stage','#364941')
const turf=surface('Turf','#397447'), stripe=surface('Mowing stripe','#467d4d')
const clay=surface('Rolled clay','#ae8a58'), paint=surface('Crease paint','#ebe5ce')
const wood=surface('Wicket wood','#e7ca99'), leather=surface('Red ball','#a3252b')
const seamMaterial=surface('Raised stitched seam','#dab795')
const damp=surface('Contact shade','#283934')
const ground=CreateBox('Inspection floor',{width:20,depth:20,height:.08},scene)
ground.position.y=-.064
ground.material=groundMaterial
const pitchRoot=new TransformNode('Isolated pitch',scene)
function box(name:string,x:number,y:number,z:number,width:number,height:number,depth:number,mat:StandardMaterial) {
  const m=CreateBox(name,{width,height,depth},scene)
  m.position.set(x,y,z)
  m.material=mat
  m.parent=pitchRoot
  return m
}
box('Ground',0,-.08,0,99,.09,100,turf)
for(let x=-36;x<=36;x+=8) box('Grass stripe',x,-.043,0,4,.023,96,stripe)
box('Square',0,-.025,0,3.05,.044,20.12,clay)
for(const end of [-1,1]) {
  for(const z of [8.84,10.06]) box('Crease',0,.007,z*end,3.62,.012,.035,paint)
  for(const x of [-1.32,1.32]) box('Return crease',x,.007,9.44*end,.035,.012,1.24,paint)
  for(const x of [-.1065,0,.1065]) box('Stump',x,.355,10.06*end,.035,.71,.035,wood)
  box('Bails',0,.718,10.06*end,.229,.02,.025,wood)
}
const ball=CreateSphere('Study ball',{diameter:.072,segments:18},scene)
ball.material=leather
ball.parent=pitchRoot
const seam=CreateTorus('Ball seam',{diameter:.0722,thickness:.00165,tessellation:24},scene)
seam.material=seamMaterial
seam.rotation.z=.52
seam.parent=ball
pitchRoot.setEnabled(false)
const blobs=[0,1].map(i=>{
  const mesh=CreateSphere('Foot shade '+i,{diameter:1.02,segments:20},scene)
  mesh.position.y=-.014
  mesh.scaling.set(1,.016,.76)
  mesh.material=damp
  return mesh
})

type Pilot={
  model: AssetContainer; anchor: TransformNode; kind: Kind; old:boolean;
  nodes: Map<string,TransformNode>; group?: AnimationGroup;
  fade?: {started:number; targets:Map<TransformNode,{rotation:Quaternion; position:Vector3}>};
  faceAngles:[number,number,number]; detail: string; role?: string; lastPose?: number;
  identity?: { material: StandardMaterial; ink: DynamicTexture; planes: ReturnType<typeof CreatePlane>[] }


}
const cast:Pilot[]=[]
let frameRatio=0, isPlaying=false, isStudy=false, isDisposed=false, generation=0
let rigLines:LinesMesh|undefined
let rigLineCount=0
let dirty=true
let loader:Promise<unknown>|undefined
let previousLayout=''
const assetBase=import.meta.env.BASE_URL+'models/'
const names=Object.fromEntries(roster.map(({species,name})=>[species,name]))
const faceControls:Record<string,[number,number,number]> = {
  Neutral:[0,0,0], Concentration:[-.36,.36,.025], Confidence:[.27,-.06,.03],
  Happiness:[.22,-.22,.20], Disappointment:[.31,-.31,.06], Surprise:[.47,-.47,.37],
  Determination:[-.26,.26,.10], Celebration:[.37,-.37,.44]
}
const colorHex={pigeon:{home:'#416cef',away:'#d9e8fc'},rooster:{home:'#db355c',away:'#f8c052'}}
const pRelease=new Vector3(), pHit=new Vector3(), pNow=new Vector3(), pBounce=new Vector3()
const leftGrip=new Vector3(), batSocket=new Vector3()
let studyActors: {batter:Pilot;bowler:Pilot}|undefined

function lock(locked:boolean) {
  for (const el of [pilot,version,lod,clip,kit,equipment,play,seek,study,franchise,player,formation,batterChoice,bowlerChoice]) el.disabled=locked
}
function releasePilot(a:Pilot) {
  if(a.identity) {
    a.identity.planes.forEach(mesh=>mesh.dispose())
    a.identity.material.dispose()
    a.identity.ink.dispose()
  }
  a.model.dispose()
  a.anchor.dispose()
}
async function load(kind:Kind,old:boolean,detail:string) {
  const file=old?'prototype-'+kind:(isPilot(kind)?'':'roster/')+kind+'-lod'+detail
  // These pilots require only core glTF 2.0. Load and register it once on demand.
  loader??=import('@babylonjs/loaders/glTF/2.0/glTFLoader')
  await loader
  const model=await LoadAssetContainerAsync(assetBase+file+'.glb',scene).catch(cause=>{
    throw new Error('Could not load '+file+'.glb. Select a different detail tier or retry.',{cause})
  })
  if(isDisposed){model.dispose();throw Error('Viewport disposed')}
  if(!model.meshes.some(mesh=>mesh.name==='Body')&&!old) {
    model.dispose()
    throw Error('Character asset is incomplete: '+kind)
  }
  const anchor=new TransformNode(file+'-anchor',scene)
  model.addAllToScene()
  for (const node of [...model.meshes,...model.transformNodes]) if (!node.parent) node.parent=anchor
  const nodes=new Map([...model.transformNodes,...model.meshes].map(n=>[n.name,n]))
  const actor:Pilot={model,anchor,kind,old,nodes,detail,faceAngles:[0,0,0]}
  for (const group of model.animationGroups) group.stop()
  return actor
}
function pointFor(a:Pilot,name:string,point:Vector3) {
  const node=a.nodes.get(name)
  if(!node)throw Error('Missing marker '+name)
  node.computeWorldMatrix(true)
  point.copyFrom(node.getAbsolutePosition())
}
function selectedPlayer(kind: Kind) {
  const club=entries.get(kind)!
  return club.players.find(p=>p.id===player.value)??club.players[0]
}
function playerIdentity(a: Pilot, inkColor: string) {
  if(a.old||isPilot(a.kind)||isStudy||Number(formation.value)>0||silhouette.checked) {
    a.identity?.planes.forEach(mesh=>mesh.setEnabled(false))
    return
  }
  if(!a.identity) {
    const ink=new DynamicTexture('Active player number',{width:256,height:128},scene,false)
    ink.hasAlpha=true
    const material=new StandardMaterial('One reusable player marking',scene)
    material.diffuseTexture=ink
    material.useAlphaFromDiffuseTexture=true
    material.disableLighting=true
    material.emissiveColor.set(1,1,1)
    material.backFaceCulling=false
    const planes=['front','back'].map((side,i)=>{
      const plane=CreatePlane('Player marking '+side,{width:.21,height:.105},scene)
      const anchor=a.nodes.get(i?'KIT_BACK':'KIT_FRONT')
      // Attachment empties carry the adapted chest transform. Both sides use
      // the same number texture. The preserved pilot has no rear number socket.
      if(anchor) {
        anchor.computeWorldMatrix(true)
        plane.position.copyFrom(anchor.getAbsolutePosition())
        plane.rotation.y=i?0:Math.PI
        plane.setParent(anchor)
      } else {
        plane.setEnabled(false)
      }
      return plane
    })
    a.identity={ink,material,planes}
    planes.forEach(mesh=>{mesh.material=material})
  }
  const {ink,planes}=a.identity
  const ctx=ink.getContext() as unknown as CanvasRenderingContext2D
  ctx.clearRect(0,0,256,128)
  ctx.fillStyle=inkColor
  ctx.textAlign='center'
  ctx.textBaseline='middle'
  ctx.font='bold 94px sans-serif'
  const p=selectedPlayer(a.kind)
  ctx.fillText(String(p.number),128,70)
  if(p.captain) {
    ctx.font='bold 30px sans-serif'
    ctx.fillText('C',220,34)
  }
  ink.update()
  planes.forEach(mesh=>mesh.setEnabled(!isPilot(a.kind)))
}
const silhouetteMat=surface('Silhouette ink','#141d21')
silhouetteMat.disableLighting=true
silhouetteMat.emissiveColor.set(.026,.035,.04)
function palette(a:Pilot) {
  const garment=a.model.materials.find(m=>m.name==='Franchise Fabric')
  const home=kit.value!=='away'
  const colors=entries.get(a.kind)!.kits[home?'Home':'Away']
  const historic=colorHex[a.kind as keyof typeof colorHex]
  if(garment instanceof PBRMaterial) garment.albedoColor=Color3.FromHexString(historic?.[home?'home':'away']??colors.shirt)
  const appearance=selectedPlayer(a.kind)
  const defaults=a.role??(equipment.value==='role'?(appearance.keeper?'keeping':a.kind==='pigeon'?'batting':'uniform'):equipment.value)
  a.nodes.get('PadsHelmet')?.setEnabled(defaults==='batting')
  a.nodes.get('Bat')?.setEnabled(defaults==='batting')
  a.nodes.get('Keeper')?.setEnabled(defaults==='keeping')
  if(silhouette.checked) {
    for(const mesh of a.model.meshes) if(mesh.material)mesh.material=silhouetteMat
  }
  playerIdentity(a,colors.ink)
}
function facial(a:Pilot) {
  if(a.old)return
  const angles=faceControls[face.value] ?? faceControls.Neutral
  for(const [i,name] of ['brow.L','brow.R','jaw'].entries()) {
    const node=a.nodes.get(name)
    if(!node)continue
    // Restore the authored rest orientation before layering the preview-only expression.
    const q=restFace.get(node)
    if(!q)continue
    const delta=angles[i]-a.faceAngles[i]
    a.faceAngles[i]=Math.abs(delta)<.003?angles[i]:a.faceAngles[i]+delta*.28
    if(Math.abs(delta)>=.003)dirty=true
    node.rotationQuaternion=q.multiply(Quaternion.RotationAxis(Vector3.Forward(),a.faceAngles[i]))
    // A very small upper-lid drop follows concentration without scaling the eye.
    if(i<2&&restFacePosition.has(node)) {
      const position=restFacePosition.get(node)!
      node.position.copyFrom(position)
      node.position.y-=Math.abs(a.faceAngles[i])*(face.value==='Concentration'?.030:.009)
    }
  }
}
const restFace=new WeakMap<TransformNode,Quaternion>()
const restFacePosition=new WeakMap<TransformNode,Vector3>()
function selectGroup(a:Pilot,name:string,blend=false) {
  a.fade=undefined
  if (blend&&!reduced.matches&&a.group) {
    const targets=new Map<TransformNode,{rotation:Quaternion; position:Vector3}>()
    for(const anim of a.group.targetedAnimations) {
      const node=anim.target
      if(node instanceof TransformNode && node.rotationQuaternion && !targets.has(node))
        targets.set(node,{rotation:node.rotationQuaternion.clone(),position:node.position.clone()})
    }
    a.fade={started:performance.now(),targets}
  }
  dirty=true
  a.group?.stop()
  a.group=a.model.animationGroups.find(g=>g.name===name) ?? a.model.animationGroups[0]
  if(a.group){a.group.start(false);a.group.pause();a.group.goToFrame(a.group.from)}
  for(const key of ['brow.L','brow.R','jaw']) {
    const node=a.nodes.get(key)
    if(node&&!restFace.has(node)) {
      restFace.set(node,node.rotationQuaternion?.clone()??Quaternion.Identity())
      restFacePosition.set(node,node.position.clone())
    }
  }
}
function pose(a:Pilot,u:number) {
  if(!a.group)return
  a.group.goToFrame(a.group.from+(a.group.to-a.group.from)*Math.max(0,Math.min(1,u)))
  if(a.fade) {
    const t=Math.min(1,(performance.now()-a.fade.started)/180)
    const weight=t*t*(3-2*t)
    for(const [node,from] of a.fade.targets) {
      Vector3.LerpToRef(from.position,node.position,weight,node.position)
      if(node.rotationQuaternion)Quaternion.SlerpToRef(from.rotation,node.rotationQuaternion,weight,node.rotationQuaternion)
    }
    if(t>=1)a.fade=undefined
    else dirty=true
    canvas.dataset.blending=String(!!a.fade)
  }
  facial(a)
}
function orbit(view:string) {
  const isPair=cast.length===2&&!isStudy
  const x=isPair?0:cast[0]?.anchor.position.x??0
  const [height, distance, faceHeight]=stageFrame[cast[0]?.kind]??[.91,3.9,1.49]
  let target=new Vector3(x,height,0), alpha=1.18, beta=1.41, radius=isPair?5.38:distance
  if(view==='front')alpha=Math.PI/2
  if(view==='side')alpha=0
  if(view==='rear')alpha=-Math.PI/2
  if(view==='face'){target=new Vector3(x,faceHeight,0);radius=1.47}
  if(view==='marker') {
    const a=cast[0]
    if(a&&!a.old&&!isStudy){pointFor(a,a.kind==='pigeon'?'SOCKET_BAT_PRIMARY':'SOCKET_RELEASE',target);radius=1.64;alpha=.95}
  }
  if(view==='crease') {
    if(!isStudy)return
    target=new Vector3(0,1.12,-5.9);alpha=-1.16;beta=1.38;radius=6.4
  }
  if(view==='bowl') {
    if(!isStudy)return
    target=new Vector3(.42,1.10,8.7);alpha=.00;beta=1.40;radius=5.15
  }
  if(Number(formation.value)===12&&!isStudy) {
    for(const [index,actor] of cast.entries()) {
      const offset=(index-5.5)*1.36
      actor.anchor.position.set(view==='side'?0:offset,0,view==='side'?offset:0)
    }
    target.set(0,1,0)
    radius=17.4
    beta=Math.PI/2
    if(view!=='side')alpha=view==='rear'?-Math.PI/2:Math.PI/2
  } else if(Number(formation.value)>0&&!isStudy) {
    target.set(0,.94,Number(formation.value)===12?0:-1.3)
    radius=cast.length>=11?17:cast.length>=5?9.3:7
    beta=cast.length>=11?1.3:1.41
  }
  camera.setTarget(target)
  camera.alpha=alpha
  camera.beta=beta
  camera.radius=radius
  canvas.dataset.view=view
  for(const button of presets) button.setAttribute('aria-pressed',String(button.dataset.view===view))
}
function controls() {
  const actor=cast.find(a=>!a.old)??cast[0]
  const selected=clip.value
  clip.replaceChildren()
  for (const group of actor?.model.animationGroups??[]) {
    const option=new Option(group.name,group.name)
    clip.add(option)
  }
  if([...clip.options].some(opt=>opt.value===selected))clip.value=selected
  else if(actor?.kind==='pigeon'&&!actor.old)clip.value='Batting stance'
  canvas.dataset.clip=clip.value
  for(const a of cast) selectGroup(a,clip.value)
  frameRatio=0
  seek.value='0'
}
function setPlaying(value:boolean) {
  isPlaying=value
  play.textContent=value?'Pause':'Play'
  canvas.dataset.playing=String(value)
}
function studyFrame(u:number) {
  if(!studyActors)return
  const {batter,bowler}=studyActors
  const release=.36, contact=.58, celebrate=.83
  const landing=8.45
  const approach=Math.min(1,u/.31)
  const travel=approach*approach*(2.65-1.65*approach)
  bowler.anchor.position.z=landing+3.0*(1-travel)
  pose(bowler,u<=release?u/release*(76/105):76/105+Math.min(1,(u-release)/.20)*(29/105))
  if(u>=celebrate&&batter.group?.name!=='Celebration')selectGroup(batter,'Celebration',isPlaying)
  else if(u<celebrate&&batter.group?.name!=='Cover drive')selectGroup(batter,'Cover drive')
  if(u>=celebrate)pose(batter,(u-celebrate)/(1-celebrate))
  else pose(batter,u<=contact?(Math.max(0,u-.33)/(contact-.33))*(27/61):27/61+Math.min(1,(u-contact)/.22)*(34/61))
  if(u<=release)pointFor(bowler,'SOCKET_RELEASE',pNow)
  else if(u<=contact) {
    const t=(u-release)/(contact-release)
    if(t<=.72) {
      Vector3.LerpToRef(pRelease,pBounce,t/.72,pNow)
      pNow.y+=1.2*(t/.72)*(1-t/.72)
    } else Vector3.LerpToRef(pBounce,pHit,(t-.72)/.28,pNow)
  } else {
    const dt=(u-contact)/(1-contact)
    pNow.set(pHit.x-22*dt,Math.max(.039,pHit.y+8*dt-8*dt*dt),pHit.z+42*dt)
  }
  ball.position.copyFrom(pNow)
  if(Math.abs(u-release)<.0001) {
    pointFor(bowler,'SOCKET_RELEASE',pNow)
    canvas.dataset.releaseError=String(Vector3.Distance(ball.position,pNow))
  }
  if(Math.abs(u-contact)<.0001) {
    pointFor(batter,'MARK_BAT_FACE',pNow)
    canvas.dataset.contactError=String(Vector3.Distance(ball.position,pNow))
  }
  const text=u<release?bowler.kind+' run-up':u<contact?'Release and flight':u<celebrate?'Cover drive through contact':batter.kind+' celebration'
  if(status.textContent!==text)status.textContent=text
}
function alignStudy() {
  if(!studyActors)return
  const {batter,bowler}=studyActors
  bowler.anchor.position.z=8.45
  pose(bowler,76/105)
  pose(batter,27/61)
  pointFor(bowler,'SOCKET_RELEASE',pRelease)
  pointFor(batter,'MARK_BAT_FACE',pHit)
  pBounce.set(pHit.x*.72+pRelease.x*.28,.036,pHit.z*.72+pRelease.z*.28)
}
async function refresh() {
  const id=++generation
  const nextLayout=[pilot.value,version.value,isStudy,formation.value,batterChoice.value,bowlerChoice.value,silhouette.checked].join(':')
  const retain=nextLayout===previousLayout&&cast.length>0
  const priorRatio=frameRatio, wasPlaying=isPlaying
  setPlaying(false)
  lock(true)
  status.textContent='Loading models…'
  canvas.dataset.ready='false'
  delete canvas.dataset.metrics
  const kind=pilot.value as Kind
  const count=isStudy?0:Number(formation.value)
  const positions=count?lineup(count,kind):[]
  const requests=isStudy?[
    load(batterChoice.value as Kind,false,lod.value),load(bowlerChoice.value as Kind,false,lod.value),
  ]:count?positions.map(p=>load(p.kind,false,p.detail)):[
    ...(version.value!=='old'?[load(kind,false,lod.value)]:[]),
    ...(version.value!=='new'?[load(kind,true,lod.value)]:[])
  ]
  const results=await Promise.allSettled(requests)
  const incoming=results.flatMap(result=>result.status==='fulfilled'?[result.value]:[])
  if(id!==generation||isDisposed){incoming.forEach(releasePilot);return}
  lock(false)
  if(incoming.length!==requests.length) {
    incoming.forEach(releasePilot)
    const error=results.find(r=>r.status==='rejected')
    status.textContent=error?.status==='rejected'?String(error.reason):'Asset unavailable'
    return
  }
  cast.splice(0,cast.length,...incoming).forEach(releasePilot)
  const first=cast[0]
  previousLayout=nextLayout
  dirty=true
  pitchRoot.setEnabled(isStudy)
  ground.setEnabled(!isStudy)
  scene.clearColor=silhouette.checked?new Color4(.85,.86,.80,1):isStudy?new Color4(.47,.65,.75,1):new Color4(.24,.32,.29,1)
  studyActors=undefined
  if(isStudy){
    cast[0].anchor.position.set(.73,0,-9.1)
    cast[1].anchor.position.x=.35
    cast[1].anchor.rotation.y=Math.PI
    cast[0].role='batting'
    cast[1].role='uniform'
    studyActors={batter:cast[0],bowler:cast[1]}
    delete canvas.dataset.releaseError
    delete canvas.dataset.contactError
    selectGroup(cast[0],'Cover drive')
    selectGroup(cast[1],'Fast delivery')
    alignStudy()
    frameRatio=0
    seek.value='0'
    studyFrame(0)
  } else {
    for(const [index,p] of positions.entries()) {
      cast[index].anchor.position.set(p.x,0,p.z)
      cast[index].role=p.equipment
    }
    if(!count&&cast.length===2)cast.forEach((a,i)=>a.anchor.position.x=i===0?-1.0:1.0)
    controls()
    if(count)for(const a of cast)selectGroup(a,'Idle')
    status.textContent=count?count+' actors · animation and rendering study':cast.length===2?'Current pilot at left · Phase 15.3A study at right':first.old?'Historical 15.3A character study':'Drag to orbit · scroll or pinch to zoom'
  }
  for(const a of cast){palette(a);for(const mat of a.model.materials)mat.wireframe=wire.checked}
  for(const select of [pilot,franchise,player,clip,kit,equipment,formation,batterChoice,bowlerChoice])select.disabled=isStudy
  version.disabled=isStudy||!isPilot(kind)||!!count
  for(const button of presets) {
    const pitchView=button.dataset.view==='crease'||button.dataset.view==='bowl'
    button.disabled=pitchView!==isStudy
  }
  $<HTMLElement>('asset-title').textContent=isStudy?names[batterChoice.value]+' / '+names[bowlerChoice.value]:count?count+' character formation':names[kind]
  $<HTMLElement>('stage-label').textContent=isStudy?'Scripted pitch study':count?'Formation study':'Character inspection'
  study.textContent=isStudy?'Back to inspection':'Run pitch study'
  if(retain) {
    frameRatio=priorRatio
    seek.value=String(Math.round(frameRatio*1000))
  } else orbit(isStudy?'crease':'three')
  canvas.dataset.ready='true'
  canvas.dataset.mode=isStudy?'study':'inspection'
  canvas.dataset.lod=lod.value
  canvas.dataset.actors=String(cast.length)
  if(retain?wasPlaying:isStudy&&!reduced.matches)setPlaying(true)
}
function updatePose() {
  if(isStudy){studyFrame(frameRatio);return}
  const now=performance.now()
  for(const actor of cast) {
    if(isPlaying&&actor.detail==='2'&&cast.length>1&&now-(actor.lastPose??-Infinity)<66)continue
    actor.lastPose=now
    pose(actor,frameRatio)
  }
}
function configureQuality() {
  engine.setHardwareScalingLevel(quality.value==='Low'?1.55:quality.value==='High'?Math.max(.65,1/devicePixelRatio):1)
  rim.setEnabled(quality.value!=='Low')
  canvas.dataset.quality=quality.value
}
function lines() {
  if(!bones.checked){
    rigLines?.dispose()
    rigLines=undefined
    rigLineCount=0
    canvas.dataset.rigLines='0'
    return
  }
  const points=cast.flatMap(a=>{
    const chain:Vector3[][]=[]
    for(const skeleton of a.model.skeletons)for(const bone of skeleton.bones) {
      const child=bone.getTransformNode()
      const parent=bone.getParent()?.getTransformNode()
      if(!parent||!child)continue
      parent.computeWorldMatrix(true); child.computeWorldMatrix(true)
      chain.push([parent.absolutePosition.clone(),child.absolutePosition.clone()])
    }
    return chain
  })
  if(!points.length)return
  if(rigLines&&rigLineCount===points.length) {
    CreateLineSystem('Rig lines',{lines:points,instance:rigLines},scene)
    return
  }
  rigLines?.dispose()
  rigLines=CreateLineSystem('Rig lines',{lines:points,updatable:true},scene)
  rigLines.color.set(1,.8,.2)
  rigLines.renderingGroupId=1
  rigLines.alwaysSelectAsActiveMesh=true
  rigLineCount=points.length
  canvas.dataset.rigLines=String(rigLineCount)
}

function appearanceControls() {
  const club=entries.get(pilot.value as Kind)!
  const appearance=selectedPlayer(club.species)
  franchise.value=club.species
  player.replaceChildren(...club.players.map(p=>new Option('#'+p.number+' '+p.name,p.id)))
  player.value=appearance.id
  $<HTMLImageElement>('player-crest').src=crestUrl(club.crest)
  $('player-details').textContent=[appearance.role,appearance.captain?'Captain':'',appearance.keeper?'Wicketkeeper':'',
    appearance.starter?'Starting XI':'Reserve'].filter(Boolean).join(' · ')
}
function choose(kind: Kind) {
  pilot.value=kind
  if(!isPilot(kind))version.value='new'
  appearanceControls()
  void refresh()
}
function prepareRoster() {
  pilot.replaceChildren(...roster.map(c=>new Option(c.species[0].toUpperCase()+c.species.slice(1),c.species)))
  for(const c of roster) {
    franchise.add(new Option(c.name,c.species))
    if(c.species!=='rooster')batterChoice.add(new Option(c.name,c.species))
    if(c.species!=='pigeon')bowlerChoice.add(new Option(c.name,c.species))
    const card=document.createElement('article')
    card.className='franchise-card'
    const portrait=new Image()
    portrait.src=assetBase+'portraits/'+c.species+'.jpg'
    portrait.alt=c.species+' in home colours'
    portrait.loading='lazy'
    portrait.width=320
    portrait.height=240
    const title=document.createElement('h3')
    const crest=new Image(28,30)
    crest.alt=''
    crest.src=crestUrl(c.crest)
    title.append(crest,c.name)
    const notes=document.createElement('p')
    const [strength,weakness]=traits[c.species]
    notes.textContent=c.species[0].toUpperCase()+c.species.slice(1)+' · Strength: '+strength+'. Weakness: '+weakness+'.'
    const inspect=document.createElement('button')
    inspect.type='button'
    inspect.textContent='Inspect '+c.species
    inspect.onclick=()=>{
      isStudy=false
      formation.value='0'
      choose(c.species)
      canvas.scrollIntoView({block:'center'})
    }
    card.append(portrait,title,notes,inspect)
    $('franchise-cards').append(card)
  }
  appearanceControls()
}
prepareRoster()
$('lineup').onclick=()=>{
  isStudy=false
  formation.value='12'
  void refresh()
  canvas.scrollIntoView({block:'center'})
}
pilot.onchange=()=>choose(pilot.value as Kind)
franchise.onchange=()=>choose(franchise.value as Kind)
player.onchange=()=>{appearanceControls();cast.forEach(palette)}
for(const el of [lod,version,formation,silhouette])el.onchange=()=>void refresh()
for(const el of [kit,equipment]) el.onchange=()=>cast.forEach(palette)
face.onchange=()=>{dirty=true}
clip.onchange=()=>{
  canvas.dataset.clip=clip.value
  setPlaying(false)
  frameRatio=0
  seek.value='0'
  cast.forEach(a=>selectGroup(a,clip.value,true))
}
quality.onchange=configureQuality
study.onclick=()=>{isStudy=!isStudy;void refresh()}
for(const preset of presets)preset.onclick=()=>orbit(preset.dataset.view!)
$('zoom-in').onclick=()=>{camera.radius=Math.max(.6,camera.radius*.84)}
$('zoom-out').onclick=()=>{camera.radius=Math.min(38,camera.radius*1.18)}
seek.oninput=()=>{setPlaying(false);cast.forEach(a=>{a.fade=undefined});frameRatio=+seek.value/1000;dirty=true;updatePose()}
play.onclick=()=>{
  if(frameRatio>=1){frameRatio=0;seek.value='0'}
  setPlaying(!isPlaying)
}
$('restart').onclick=()=>{frameRatio=0;seek.value='0';dirty=true;updatePose()}
wire.onchange=()=>{for(const a of cast)for(const m of a.model.materials)m.wireframe=wire.checked}
bones.onchange=lines
const resize=new ResizeObserver(()=>engine.resize())
resize.observe(canvas)
document.addEventListener('visibilitychange',()=>{if(document.hidden)setPlaying(false)})
window.addEventListener('pagehide',()=>{
  isDisposed=true
  resize.disconnect()
  engine.stopRenderLoop()
  cast.splice(0).forEach(releasePilot)
  instrument.dispose()
  scene.dispose()
  engine.dispose()
},{once:true})
configureQuality()
void refresh()
let shownAt=0
let samples:number[]=[]
let submitSamples:number[]=[]
function draw() {
  const began=performance.now()
  if(isPlaying) {
    const seconds=isStudy?7.6:Math.max(.35,(cast[0]?.group?.to??30)/30)
    const next=frameRatio+Math.min(.25,engine.getDeltaTime()/1000)*Number(speed.value)/seconds
    frameRatio=!isStudy&&Number(formation.value)>0?next%1:Math.min(1,next)
    seek.value=String(Math.round(frameRatio*1000))
    if(frameRatio>=1){setPlaying(false);dirty=true}
  }
  if(isPlaying||dirty){dirty=false;updatePose()}
  for(const [i,blob] of blobs.entries()){
    const a=cast[i]
    blob.setEnabled(!!a)
    if(a)blob.position.set(a.anchor.position.x,-.008,a.anchor.position.z)
  }
  if(bones.checked)lines()
  samples.push(performance.now()-began)
  const submit=performance.now()
  scene.render()
  const now=performance.now()
  submitSamples.push(now-submit)
  if(now-shownAt>800) {
    const sorted=samples.sort((a,b)=>a-b)
    const p95=sorted[Math.floor((sorted.length-1)*.95)]??0
    const renderP95=submitSamples.sort((a,b)=>a-b)[Math.floor((submitSamples.length-1)*.95)]??0
    const tris=cast.reduce((sum,a)=>sum+a.model.meshes.reduce((n,m)=>n+(m.isEnabled()?m.getTotalIndices()/3:0),0),0)
    const actor=cast.find(a=>!a.old)
    if(actor){
      pointFor(actor,'SOCKET_GLOVE_L',leftGrip)
      pointFor(actor,'SOCKET_BAT_SECONDARY',batSocket)
      canvas.dataset.secondaryGripGap=String(Vector3.Distance(leftGrip,batSocket))
    }
    canvas.dataset.alpha=String(camera.alpha)
    canvas.dataset.radius=String(camera.radius)
    const report={actorSubMeshes:cast.reduce((sum,a)=>sum+a.model.meshes.reduce((n,m)=>n+(m.isEnabled()?(m.subMeshes?.length??0):0),0),0),draws:instrument.drawCallsCounter.current,triangles:tris,joints:cast.reduce((n,a)=>n+a.model.skeletons.reduce((acc,s)=>acc+s.bones.length,0),0),
      poseP95:Number(p95.toFixed(2)),renderP95:Number(renderP95.toFixed(2)),skeletons:scene.skeletons.length,groups:scene.animationGroups.length,fps:Math.round(engine.getFps()),meshes:scene.meshes.length,materials:scene.materials.length,textures:scene.textures.length}
    canvas.dataset.metrics=JSON.stringify(report)
    metrics.value=report.draws+' total draws · '+tris.toLocaleString()+' character triangles · '+report.joints+' joints · '+report.poseP95+' ms pose p95 · '+report.fps+' FPS'
    samples=[]
    submitSamples=[]
    shownAt=now
  }
}
engine.runRenderLoop(draw)
