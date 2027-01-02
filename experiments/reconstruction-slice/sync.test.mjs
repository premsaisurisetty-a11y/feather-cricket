import assert from 'node:assert/strict'
import { test } from 'node:test'
import { DeliveryStudy, contactTick, idealInputTick, swipeIntent } from './sync.ts'

test('ignores dead-zone motion and maps directional intentions', () => {
  assert.equal(swipeIntent(10, 10, 30), undefined)
  assert.equal(swipeIntent(10, -38, 30), 'loft')
  assert.equal(swipeIntent(-40, 4, 30), 'off-side')
  assert.equal(swipeIntent(20, 38, 30), 'defend')
})
test('classifies contact once on the scripted tick', () => {
  const delivery = new DeliveryStudy()
  assert.equal(delivery.commit('straight'), false)
  for (let tick=0; tick<idealInputTick; tick++) delivery.step()
  assert.equal(delivery.commit('straight'), true)
  assert.equal(delivery.commit('loft'), false)
  while (delivery.tick<contactTick-1) delivery.step()
  assert.equal(delivery.contact,false)
  delivery.step()
  assert.equal(delivery.contact,true)
  assert.equal(delivery.outcome,'Perfect')
})
test('no shot results in a miss', () => {
  const delivery = new DeliveryStudy()
  while (delivery.tick<contactTick) delivery.step()
  assert.equal(delivery.outcome,'Miss')
  assert.equal(delivery.commit('straight'),false)
})
