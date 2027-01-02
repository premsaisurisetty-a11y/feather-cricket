import { URL } from "node:url"
import assert from 'node:assert/strict'
import { readFileSync, statSync } from 'node:fs'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { measure, readPilot } from './measure-poses.mjs'

const common = ['Idle','Walk','Run','Turn','Catch','Captain stance','Call heads or tails','Watch coin','Win reaction','Loss reaction']
const required = {
  pigeon: [...common,'Batting stance','Backlift','Front foot','Cover drive','Defensive stroke','Lofted stroke','Follow through','Celebration'],
  rooster: [...common,'Bowling preparation','Run-up','Gather','Delivery stride','Fast delivery','Follow through','Appeal'],
}
const requiredSockets=['SOCKET_BAT_PRIMARY','SOCKET_BAT_SECONDARY','MARK_BAT_FACE','SOCKET_RELEASE','SOCKET_HELMET',
  'SOCKET_GLOVE_L','SOCKET_GLOVE_R','SOCKET_PAD_L','SOCKET_PAD_R','SOCKET_KEEPER_L','SOCKET_KEEPER_R','MARK_SOLE_L','MARK_SOLE_R']
function parse(name) {
  const binary=readFileSync(new URL('public/models/'+name,import.meta.url))
  assert.equal(binary.toString('ascii',0,4),'glTF')
  assert.equal(binary.readUInt32LE(4),2)
  assert.equal(binary.readUInt32LE(8),binary.length)
  const split=binary.readUInt32LE(12)+20
  return { gltf:JSON.parse(binary.toString('utf8',20,split)), binary, bufferStart:split+8 }
}

for(const species of Object.keys(required)){
  test(species+' editable Blender source compressed',()=>{
    const file=new URL('source/'+species+'.blend',import.meta.url)
    assert.ok(statSync(file).size>200000)
  })
  const sizes=[]
  for(const lod of [0,1,2])test(species+' LOD '+lod+' skin, UVs, markers and named clips',()=>{
    const {gltf:g,binary,bufferStart}=parse(species+'-lod'+lod+'.glb')
    const nodes=g.nodes.map(node=>node.name)
    const skeleton=g.skins[0]
    assert.equal(g.skins.length,1)
    assert.equal(skeleton.joints.length,lod===2?19:27)
    assert.ok(requiredSockets.every(s=>nodes.includes(s)))
    assert.ok(['Body','Jersey','Bat','PadsHelmet','Keeper'].every(s=>nodes.includes(s)))
    assert.ok(required[species].every(s=>g.animations.some(a=>a.name===s)))
    assert.ok(g.animations.every(a=>a.channels.length>5))
    assert.equal(g.materials.length,2)
    assert.equal(g.images.length,1)
    assert.equal(g.images[0].uri,'pilot-atlas.png')
    assert.ok(!('bufferView' in g.images[0]))
    const atlas=readFileSync(new URL('public/models/'+g.images[0].uri,import.meta.url))
    assert.equal(atlas.toString('hex',0,8),'89504e470d0a1a0a')
    assert.equal(atlas.readUInt32BE(16),1024)
    assert.equal(atlas.readUInt32BE(20),1024)
    assert.ok(!g.extensionsRequired?.includes('KHR_draco_mesh_compression'))
    let triangles=0
    for(const mesh of g.meshes)for(const primitive of mesh.primitives) {
      const ix=g.accessors[primitive.indices]
      const attr=primitive.attributes
      const pos=g.accessors[attr.POSITION]
      for(const key of ['NORMAL','TEXCOORD_0','JOINTS_0','WEIGHTS_0']) assert.equal(g.accessors[attr[key]].count,pos.count)
      assert.ok(pos.min.every((n,i)=>Number.isFinite(n)&&n<pos.max[i]))
      assert.equal(ix.count%3,0)
      triangles+=ix.count/3
      const w=g.accessors[attr.WEIGHTS_0], view=g.bufferViews[w.bufferView]
      const j=g.accessors[attr.JOINTS_0], jv=g.bufferViews[j.bufferView]
      assert.equal(w.componentType,5126)
      assert.equal(j.componentType,5121)
      for(let i=0;i<w.count;i++){
        const loc=bufferStart+view.byteOffset+(w.byteOffset??0)+i*(view.byteStride??16)
        const js=bufferStart+jv.byteOffset+(j.byteOffset??0)+i*(jv.byteStride??4)
        const weights=Array.from({length:4},(_,k)=>binary.readFloatLE(loc+4*k))
        assert.ok(weights.every((value,k)=>value>=0&&value<=1&&(value===0||binary[js+k]<skeleton.joints.length)))
        assert.ok(Math.abs(weights.reduce((a,b)=>a+b,0)-1)<.00002)
      }
    }
    if(sizes.length)assert.ok(triangles<sizes.at(-1))
    sizes.push(triangles)
  })
}
test('Historical comparison uses unmodified prototype GLBs',()=>{
  for(const [pilot,original] of [['pigeon','batter'],['rooster','bowler']]) {
    assert.deepEqual(readFileSync(new URL('public/models/prototype-'+pilot+'.glb',import.meta.url)),
      readFileSync(new URL('../reconstruction-slice/public/models/'+original+'.glb',import.meta.url)))
  }
})

test('Continuous batting grip and authored plant intervals survive the export',()=>{
  const result=measure(fileURLToPath(new URL('public/models/',import.meta.url)))
  assert.ok(result.grip.primary.max<=2)
  assert.ok(result.grip.secondary.p95<=3)
  assert.ok(result.grip.secondary.max<=12)
  for(const [primary,secondary] of Object.values(result.grip.criticalMm)) {
    assert.ok(primary<=2&&secondary<=3)
  }
  assert.ok(result.feet.coverFront.horizontal.max<20)
  assert.ok(result.feet.coverBack.horizontal.max<8)
  assert.ok(result.feet.deliveryFront.horizontal.max<12)
  for(const pilot of ['pigeon','rooster']) {
    const close=result.models[pilot+'-lod0'], field=result.models[pilot+'-lod1']
    const distant=result.models[pilot+'-lod2']
    assert.ok(Math.max(close.role,close.batting,close.keeper)<=14000)
    assert.ok(field.role>=5000&&field.role<=7000)
    assert.ok(distant.role>=2000&&distant.role<=3000)
  }
})

test('Authored contact and release positions stay compatible across render LODs',()=>{
  for(const [species,clip,marker,frame] of [
    ['pigeon','Cover drive','MARK_BAT_FACE',28],
    ['rooster','Fast delivery','SOCKET_RELEASE',77]
  ]){
    const positions=[0,1,2].map(lod=>{
      const pilot=readPilot(fileURLToPath(new URL('public/models/'+species+'-lod'+lod+'.glb',import.meta.url)))
      const animation=pilot.loadAnimation(clip)
      const start=Math.min(...animation.map(channel=>channel.times[0]))
      return pilot.world(animation,start+(frame-1)/30)(pilot.find(marker)).getTranslation()
    })
    for(const point of positions.slice(1))assert.ok(point.subtract(positions[0]).length()<.003)
  }
})
