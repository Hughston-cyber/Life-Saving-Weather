import { onRequest } from '../functions/api/weather/summary'

interface Env {
  ASSETS: {
    fetch(request: Request): Promise<Response>
  }
  CF_ACCESS_TEAM_DOMAIN: string
  CF_ACCESS_AUD: string
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)

    if (url.pathname === '/api/weather/summary') {
      return onRequest({ request, env })
    }

    return env.ASSETS.fetch(request)
  },
}
