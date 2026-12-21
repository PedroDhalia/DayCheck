import { isAuthorized } from '../_lib/auth.js'
import { handler, HttpError, json, requireEnv } from '../_lib/http.js'
import { runTick } from '../_lib/push.js'
import { createRedis } from '../_lib/redis.js'
import { createSender } from '../_lib/sender.js'

/** Called once a minute by the external clock (cron-job.org): sends what is due. */
export const GET = handler(async (request) => {
  if (!isAuthorized(request, requireEnv(process.env, 'CRON_SECRET'))) throw new HttpError(401, 'Não autorizado.')
  const stats = await runTick(createRedis(), createSender(), Date.now())
  return json({ ok: true, ...stats })
})

export const POST = GET
