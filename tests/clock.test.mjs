import test from "node:test"
import assert from "node:assert/strict"
import {readClock, release} from "../src/config/clock.ts"
test("medianoche CDMX y límites de la pista", () => {
  assert.equal(release, Date.parse("2026-12-02T06:00:00Z"))
  assert.equal(readClock(release - 1).seconds, "01")
  assert.equal(readClock(release - 1).released, false)
  for (const instant of [release, release + 86400000]) {
    assert.deepEqual(readClock(instant), {days:"00",hours:"00",minutes:"00",seconds:"00",progress:100,released:true})
  }
  assert.equal(readClock(release - 8 * 86400000).progress, 0)
  assert.equal(readClock(release - 3.5 * 86400000).progress, 50)
})
