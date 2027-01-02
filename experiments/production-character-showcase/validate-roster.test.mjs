import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { URL, fileURLToPath } from 'node:url'
import { test } from 'node:test'

const here=new URL('./',import.meta.url)
const data=JSON.parse(readFileSync(new URL('public/models/appearances.json',here),'utf8'))
const catalog=JSON.parse(execFileSync('node',[fileURLToPath(new URL('measure-roster.mjs',here))],{encoding:'utf8'})).catalog
const root=fileURLToPath(new URL('../..',here))
const kinds=['pigeon','rooster','eagle','crow','duck','parrot','owl','peacock','penguin','flamingo','sparrow','ostrich']
const base='838004c23ef8a62ec1dca7728fc403d2f0e7b442'

test('all twelve canonical clubs have distinctive original crests and alternate palettes',()=>{
  assert.deepEqual(data.map(c=>c.species),kinds)
  assert.equal(new Set(data.map(c=>c.id)).size,12)
  assert.equal(new Set(data.map(c=>c.crest)).size,12)
  for(const c of data) {
    assert.match(c.crest,/^<svg /)
    assert.notEqual(c.kits.Home.shirt,c.kits.Away.shirt)
    for(const kit of Object.values(c.kits))for(const color of Object.values(kit))assert.match(color,/^#[0-9a-f]{6}$/i)
  }
})

test('180 distinct appearance IDs, 132 starters and stable role flags',()=>{
  const players=data.flatMap(c=>c.players)
  assert.equal(players.length,180)
  assert.equal(new Set(players.map(p=>p.id)).size,180)
  assert.equal(players.filter(p=>p.starter).length,132)
  for(const c of data) {
    assert.equal(c.players.length,15)
    assert.equal(c.players.filter(p=>p.captain).length,1)
    assert.equal(c.players.filter(p=>p.keeper).length,1)
    assert.equal(new Set(c.players.map(p=>p.number)).size,15)
    assert.ok(c.players.every(p=>p.name&&p.role))
    assert.ok(c.players.every(p=>Object.keys(p).length===7))
  }
})

test('all 12 sources and 36 assets resolve with decreasing detail and bounded rigs',()=>{
  assert.deepEqual(catalog.map(x=>x.species),kinds)
  for(const c of catalog) {
    assert.ok(c.masterBytes>1000)
    for(const [i,lod] of c.detail.entries()) {
      assert.equal(lod.joints,i===2?19:27)
      assert.ok(existsSync(new URL('public/models/'+lod.atlas,here)))
      if(i)assert.ok(lod.triangles<c.detail[i-1].triangles,c.species)
      assert.deepEqual(new Set(lod.materials),new Set(['Pilot Atlas','Franchise Fabric']))
      for(const marker of ['SOCKET_BAT_PRIMARY','SOCKET_BAT_SECONDARY','MARK_BAT_FACE','SOCKET_RELEASE','SOCKET_GLOVE_L','SOCKET_GLOVE_R','SOCKET_PAD_L','SOCKET_PAD_R','SOCKET_HELMET','SOCKET_KEEPER_L','SOCKET_KEEPER_R'])
        assert.ok(lod.sockets.includes(marker),[c.species,lod.file,marker].join(' '))
      if(c.source.includes('/roster/'))for(const marker of ['SOCKET_SHOE_L','SOCKET_SHOE_R','MARK_SOLE_L','MARK_SOLE_R','KIT_FRONT','KIT_BACK'])
        assert.ok(lod.sockets.includes(marker),[c.species,lod.file,marker].join(' '))
    }
  }
})

test('each new rig carries the shared movement catalog at every LOD',()=>{
  for(const c of catalog.slice(2))for(const lod of c.detail)
    for(const clip of ['Idle','Athletic stance','Walk','Run','Turn','Batting stance','Backlift','Cover drive',
      'Defensive stroke','Lofted stroke','Bowling preparation','Fast delivery','Catch',
      'Wicketkeeping stance','Celebration','Captain stance'])assert.ok(lod.clips.includes(clip),c.species+' '+clip)
})

test('new-species contact key poses meet critical grip tolerances and keep cover-drive front plant',()=>{
  for(const c of catalog.slice(2)) {
    const pose=c.detail[0].pose
    for(const clip of ['Cover drive','Defensive stroke','Lofted stroke']) {
      const [primary,secondary]=pose[clip].contact
      assert.ok(primary<=2,c.species+' '+clip+' dominant grip')
      assert.ok(secondary<=3,c.species+' '+clip+' supporting grip')
      assert.ok(pose[clip].secondary.count>150)
    }
    assert.ok(pose['Cover drive'].soleDrift.max<1,c.species+' foot plant')
    assert.ok(pose.releaseMarker.every(Number.isFinite))
  }
})

test('approved pilot binaries and production systems still match the base',()=>{
  const run=(...args)=>execFileSync('git',args,{cwd:root,encoding:'utf8'}).trim()
  const scope=['src','server','tests','index.html','package.json','package-lock.json','vite.config.ts',
    'experiments/reconstruction-slice','docs/reconstruction/character-production/assets',
    'docs/reconstruction/character-production/recovery-evidence']
  assert.equal(run('diff','--name-only',base,'--',...scope),'')
  const paths=['source/pigeon.blend','source/rooster.blend','public/models/pilot-atlas.png',
    ...['pigeon','rooster'].flatMap(name=>[0,1,2].map(lod=>'public/models/'+name+'-lod'+lod+'.glb'))]
  for(const path of paths) {
    const full='experiments/production-character-showcase/'+path
    assert.equal(run('hash-object',full),run('rev-parse',base+':'+full),path)
  }
})
