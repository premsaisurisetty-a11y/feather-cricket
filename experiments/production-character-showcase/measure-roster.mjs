/* global process, console */
import { createHash } from 'node:crypto'
import { readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Vector3 } from '@babylonjs/core/Maths/math.vector.js'
import { readPilot } from './measure-poses.mjs'

const here=fileURLToPath(new URL('.',import.meta.url))
const models=join(here,'public/models')
const roster=JSON.parse(readFileSync(join(models,'appearances.json'),'utf8'))
const checksum=path=>createHash('sha256').update(readFileSync(path)).digest('hex')
const pilots=new Set(['pigeon','rooster'])
const targets={
  'Cover drive':27/30,'Defensive stroke':27/30,'Lofted stroke':27/30,
}
const pairs=[['SOCKET_BAT_PRIMARY','SOCKET_GLOVE_R'],['SOCKET_BAT_SECONDARY','SOCKET_GLOVE_L']]
const round=n=>Number(n.toFixed(4))
const mm=n=>round(n*1000)
const distribution=samples=>{
  const s=[...samples].sort((a,b)=>a-b)
  return {count:s.length,p95:s[Math.ceil(s.length*.95)-1],max:s.at(-1)}
}
function clipData(p,name) {
  if(!p.doc.animations.some(a=>a.name===name))return
  const channels=p.loadAnimation(name)
  const start=Math.min(...channels.map(c=>c.times[0]))
  const end=Math.max(...channels.map(c=>c.times.at(-1)))
  return {length:end-start,at:t=>p.world(channels,start+t)}
}
function poseMetrics(p) {
  const byClip={}
  for(const [clip,contact] of Object.entries(targets)) {
    const data=clipData(p,clip)
    if(!data)continue
    const distances=t=>{
      const world=data.at(t)
      return pairs.map(([a,b])=>mm(Vector3.Distance(world(p.find(a)).getTranslation(),world(p.find(b)).getTranslation())))
    }
    const samples=Array.from({length:Math.floor(data.length*120)+1},(_,i)=>distances(i/120))
    byClip[clip]={primary:distribution(samples.map(x=>x[0])),secondary:distribution(samples.map(x=>x[1])),contact:distances(contact)}
    if(clip==='Cover drive') {
      const sole=p.soles.L
      const at=t=>Vector3.TransformCoordinates(sole.offset,data.at(t)(sole.node))
      const first=at(20/30)
      const planted=Array.from({length:85},(_,i)=>at(20/30+i/120))
      byClip[clip].soleDrift=distribution(planted.map(q=>mm(Math.hypot(q.x-first.x,q.z-first.z))))
      byClip[clip].soleHeight=distribution(planted.map(q=>mm(Math.abs(q.y-first.y))))
    }
  }
  const delivery=clipData(p,'Fast delivery')
  if(delivery) {
    const release=delivery.at(76/30)(p.find('SOCKET_RELEASE')).getTranslation()
    byClip.releaseMarker=release.asArray().map(round)
  }
  return byClip
}
const catalog=roster.map(club=>{
  const prefix=pilots.has(club.species)?'':'roster/'
  const source='source/'+prefix+club.species+'.blend'
  const detail=[0,1,2].map(lod=>{
    const file=prefix+club.species+'-lod'+lod+'.glb'
    const path=join(models,file)
    const p=readPilot(path)
    const meshes=Object.fromEntries(p.doc.nodes.filter(n=>n.mesh!==undefined).map(n=>[n.name,
      p.doc.meshes[n.mesh].primitives.reduce((total,part)=>total+p.doc.accessors[part.indices].count/3,0)]))
    const triangles=Object.values(meshes).reduce((a,b)=>a+b,0)
    const skin=p.doc.skins[0].joints.map(i=>p.doc.nodes[i].name)
    return {file,sha256:checksum(path),bytes:p.bytes,gzip:p.gzip,triangles,batting:triangles-meshes.Keeper,
      joints:skin.length,materials:p.doc.materials.map(m=>m.name),atlas:prefix+p.doc.images[0]?.uri,
      sockets:p.doc.nodes.map(n=>n.name).filter(n=>/^(SOCKET_|MARK_|KIT_)/.test(n)),
      clips:p.doc.animations.map(a=>a.name),pose:lod===0?poseMetrics(p):undefined}
  })
  return {species:club.species,franchise:club.id,players:club.players.length,source,
    masterBytes:statSync(join(here,source)).size,masterSha256:checksum(join(here,source)),detail}
})
console.log(JSON.stringify({schema:1,units:'millimetres for grip and drift, metres for release marker',catalog},null,2))
