/* global process, console */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { gzipSync } from 'node:zlib'
import { Matrix, Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector.js'

export function readPilot(path) {
  const bytes=readFileSync(path)
  const jsonLength=bytes.readUInt32LE(12)
  const doc=JSON.parse(bytes.toString('utf8',20,20+jsonLength))
  const data=bytes.subarray(28+jsonLength)
  const parents=new Map()
  doc.nodes.forEach((node,i)=>node.children?.forEach(child=>parents.set(child,i)))
  const find=name=>doc.nodes.findIndex(node=>node.name===name)
  const accessor=id=>{
    const item=doc.accessors[id], view=doc.bufferViews[item.bufferView]
    const width={SCALAR:1,VEC3:3,VEC4:4}[item.type]
    if(item.componentType!==5126||!width)throw Error('Unrecognized animation accessor')
    const start=(view.byteOffset??0)+(item.byteOffset??0)
    return Array.from({length:item.count},(_,i)=>Array.from({length:width},(_,j)=>
      data.readFloatLE(start+i*(view.byteStride??4*width)+4*j)))
  }
  const loadAnimation=name=>{
    const animation=doc.animations.find(a=>a.name===name)
    return animation.channels.map(channel=>{
      const sampler=animation.samplers[channel.sampler]
      const times=accessor(sampler.input).flat()
      return {node:channel.target.node,key:channel.target.path,times,values:accessor(sampler.output)}
    })
  }
  const world=(channels,time)=>{
    const values=doc.nodes.map(node=>({translation:node.translation??[0,0,0],rotation:node.rotation??[0,0,0,1],scale:node.scale??[1,1,1]}))
    for(const c of channels) {
      const next=c.times.findIndex(k=>k>=time)
      const end=next<0?c.times.length-1:next
      const from=Math.max(0,end-1)
      const a=c.values[from], b=c.values[end]
      const t=from===end?0:Math.min(1,Math.max(0,(time-c.times[from])/(c.times[end]-c.times[from])))
      values[c.node][c.key]=c.key==='rotation'?Quaternion.Slerp(new Quaternion(...a),new Quaternion(...b),t).asArray():
        a.map((x,j)=>x+(b[j]-x)*t)
    }
    const cache=new Map()
    const matrix=i=>{
      if(!cache.has(i)) {
        const v=values[i]
        const local=Matrix.Compose(new Vector3(...v.scale),new Quaternion(...v.rotation),new Vector3(...v.translation))
        cache.set(i,parents.has(i)?local.multiply(matrix(parents.get(i))):local)
      }
      return cache.get(i)
    }
    return matrix
  }
  const neutral=world([],0)
  const soles=Object.fromEntries(['L','R'].map(side=>{
    const actual=find('MARK_SOLE_'+side)
    if(actual>=0)return [side,{node:actual,offset:Vector3.Zero()}]
    const foot=find('foot.'+side)
    const rest=new Vector3(.16*(side==='L'?-1:1),.023,.105)
    return [side,{node:foot,offset:Vector3.TransformCoordinates(rest,Matrix.Invert(neutral(foot)))}]
  }))
  return {bytes:bytes.length,gzip:gzipSync(bytes,{level:9}).length,doc,find,loadAnimation,world,soles}
}
const summary=list=>{
  const values=[...list].sort((a,b)=>a-b)
  return {samples:list.length,p50:values[Math.ceil(.5*values.length)-1],p95:values[Math.ceil(.95*values.length)-1],max:values.at(-1)}
}
const mm=metres=>Number((1000*metres).toFixed(4))
export function measure(directory) {
  const models={}, roleSets={pigeon:['Body','Jersey','PadsHelmet','Bat'],rooster:['Body','Jersey']}
  for(const type of ['pigeon','rooster'])for(const i of [0,1,2]){
    const p=readPilot(resolve(directory,type+'-lod'+i+'.glb'))
    const byMesh=Object.fromEntries(p.doc.nodes.filter(n=>n.mesh!==undefined).map(n=>[n.name,
      p.doc.meshes[n.mesh].primitives.reduce((t,entry)=>t+p.doc.accessors[entry.indices].count/3,0)]))
    const asset={bytes:p.bytes,gzip:p.gzip,total:Object.values(byMesh).reduce((a,b)=>a+b,0),
      role:roleSets[type].reduce((n,name)=>n+byMesh[name],0),batting:roleSets.pigeon.reduce((n,name)=>n+byMesh[name],0),
      keeper:['Body','Jersey','Keeper'].reduce((n,name)=>n+byMesh[name],0),joints:p.doc.skins[0].joints.length,
      animations:p.doc.animations.length,materials:p.doc.materials.length}
    models[type+'-lod'+i]=asset
  }
  const pigeon=readPilot(resolve(directory,'pigeon-lod0.glb'))
  const rooster=readPilot(resolve(directory,'rooster-lod0.glb'))
  const gripClips=['Batting stance','Backlift','Front foot','Cover drive','Defensive stroke','Lofted stroke','Follow through']
  const clips={}
  const primary=[], secondary=[]
  for(const clip of gripClips) {
    const channels=pigeon.loadAnimation(clip)
    const start=Math.min(...channels.map(c=>c.times[0]))
    const duration=Math.max(...channels.map(c=>c.times.at(-1)))-start
    const pairs=[['SOCKET_BAT_PRIMARY','SOCKET_GLOVE_R'],['SOCKET_BAT_SECONDARY','SOCKET_GLOVE_L']]
      .map(pair=>pair.map(pigeon.find))
    const distance=time=>pairs.map(([a,b])=>{
      const pose=pigeon.world(channels,start+time)
      return mm(Vector3.Distance(pose(a).getTranslation(),pose(b).getTranslation()))
    })
    for(let sample=0;sample<=Math.round(duration*120);sample++){
      const [a,b]=distance(sample/120)
      primary.push(a); secondary.push(b)
    }
    if(['Cover drive','Defensive stroke','Lofted stroke'].includes(clip))clips[clip]=distance(27/30)
  }
  const planted=(p,clip,side,first,last,forward=0)=>{
    const channels=p.loadAnimation(clip), marker=p.soles[side]
    const start=Math.min(...channels.map(c=>c.times[0]))
    const point=t=>{
      const matrix=p.world(channels,start+t)(marker.node)
      const pos=Vector3.TransformCoordinates(marker.offset,matrix)
      pos.z+=forward*(t-first)
      return pos
    }
    const initial=point(first)
    const horizontal=[], height=[]
    for(let i=0;i<=Math.floor((last-first)*120);i++){
      const v=point(first+i/120)
      horizontal.push(mm(Math.hypot(v.x-initial.x,v.z-initial.z)))
      height.push(mm(Math.abs(v.y-initial.y)))
    }
    return {horizontal:summary(horizontal),height:summary(height)}
  }
  return {models,grip:{primary:summary(primary),secondary:summary(secondary),criticalMm:clips},feet:{
    coverFront:planted(pigeon,'Cover drive','L',20/30,41/30),
    coverBack:planted(pigeon,'Cover drive','R',0,41/30),
    deliveryFront:planted(rooster,'Fast delivery','L',64/30,88/30),
    walkLeft:planted(rooster,'Walk','L',0,15/30,.84/(32/30)),
    runLeft:planted(rooster,'Run','L',0,13/30,1.12/(28/30)),
  }}
}
if(process.argv[1]?.endsWith('measure-poses.mjs')) {
  console.log(JSON.stringify(measure(process.argv[2]??'experiments/production-character-showcase/public/models'),null,2))
}
