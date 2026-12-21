import { handler, json, readJson } from '../_lib/http.js'
import { clearDevice, parseDeviceId, parseSchedule, saveSchedule } from '../_lib/push.js'
import { createRedis } from '../_lib/redis.js'

/** Saves this device's push subscription and its upcoming notifications (replacing the previous ones). */
export const POST = handler(async (request) => {
  const schedule = parseSchedule(await readJson(request), Date.now())
  await saveSchedule(createRedis(), schedule)
  return json({ ok: true, saved: schedule.items.length, skipped: schedule.skipped })
})

/** Notifications turned off on the device: forget it. */
export const DELETE = handler(async (request) => {
  await clearDevice(createRedis(), parseDeviceId(await readJson(request)))
  return json({ ok: true })
})
