import { onRequest } from '../functions/api/weather/summary'
import { onRequest as onForecastRequest } from '../functions/api/weather/forecast'
import { onRequest as onWarningsRequest } from '../functions/api/warnings/victoria'

interface Env {
  ASSETS: {
    fetch(request: Request): Promise<Response>
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)

    if (url.pathname === '/api/weather/summary') {
      return onRequest({ request })
    }
    if (url.pathname === '/api/weather/forecast') {
      return onForecastRequest({ request })
    }
    if (url.pathname === '/api/warnings/victoria') {
      return onWarningsRequest({ request })
    }

    return env.ASSETS.fetch(request)
  },
}
