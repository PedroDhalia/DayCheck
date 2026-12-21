import { handler, json, readJson } from '../_lib/http.js'
import { parseDeviceId, sendTest } from '../_lib/push.js'
import { createRedis } from '../_lib/redis.js'
import { createSender } from '../_lib/sender.js'

/** "Enviar notificação de teste" in Ajustes. */
export const POST = handler(async (request) => {
  await sendTest(createRedis(), createSender(), parseDeviceId(await readJson(request)))
  return json({ ok: true })
})
