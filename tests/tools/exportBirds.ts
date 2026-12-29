// Offline Blender interchange. Emit local-space rigid links in glTF 2.0.
import { mkdirSync, writeFileSync } from 'node:fs'
import { species, config, bones, skeleton, validate, type Species } from '../../src/characters/rig'
import { model } from '../../src/characters/model'
function exportBird(name: Species) {
  const c = config(name),
    rig = skeleton(c)
  validate(rig)
  const geo = model(c)
  const chunks: Buffer[] = [],
    bufferViews: object[] = [],
    accessors: object[] = [],
    meshes: object[] = []
  let byteLength = 0
  function add(values: number[], size: number) {
    const view = Buffer.from((size === 1 ? new Uint32Array(values) : new Float32Array(values)).buffer)
    chunks.push(view)
    const bufferView =
      bufferViews.push({ buffer: 0, byteOffset: byteLength, byteLength: view.length }) - 1
    byteLength += view.length
    function bounds(fn: typeof Math.min) {
      return [0, 1, 2].map((i) => fn(...values.filter((_, k) => k % 3 === i)))
    }
    return (
      accessors.push({
        bufferView,
        componentType: size === 1 ? 5125 : 5126,
        count: values.length / size,
        type: size === 1 ? 'SCALAR' : 'VEC' + size,
        ...(size === 3 ? { min: bounds(Math.min), max: bounds(Math.max) } : {})
      }) - 1
    )
  }
  const nodes = bones.map((key) => {
    const node = { name: key, translation: rig[key].offset }
    const children = bones.flatMap((k, i) => (rig[k].parent === key ? [i] : []))
    const positions: number[] = [],
      colors: number[] = [],
      indices: number[] = []
    for (const [i, part] of geo.parts.entries()) {
      if (part.bone !== key || key === 'trophy') continue
      const base = (positions.length - part.first) / 3
      positions.push(...geo.positions.slice(part.first, part.end))
      colors.push(...geo.colors.slice((part.first / 3) * 4, (part.end / 3) * 4))
      indices.push(...geo.indices.slice(part.index, geo.parts[i + 1]?.index).map((n) => base + n))
    }
    const mesh = positions.length
      ? meshes.push({
          primitives: [
            {
              attributes: {
                POSITION: add(positions, 3),
                COLOR_0: add(
                  colors.map((x) => Math.min(x, 1)),
                  4
                )
              },
              indices: add(indices, 1),
              material: 0
            }
          ]
        }) - 1
      : undefined
    return { ...node, mesh, ...(children.length ? { children } : {}) }
  })
  const json = JSON.stringify({
    asset: { version: '2.0', generator: 'Feather Cricket' },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes,
    meshes,
    materials: [{ doubleSided: true, pbrMetallicRoughness: { metallicFactor: 0 } }],
    buffers: [{ byteLength }],
    bufferViews,
    accessors
  })
  const data = Buffer.from(json.padEnd(Math.ceil(json.length / 4) * 4))
  const words = (...values: number[]) => Buffer.from(new Uint32Array(values).buffer)
  writeFileSync(
    'bird-export/' + name + '.glb',
    Buffer.concat([
      words(0x46546c67, 2, 28 + data.length + byteLength, data.length, 0x4e4f534a),
      data,
      words(byteLength, 0x004e4942),
      ...chunks
    ])
  )
}
mkdirSync('bird-export', { recursive: true })
species.forEach(exportBird)
