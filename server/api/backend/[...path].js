import { defineEventHandler, getRequestURL, proxyRequest, createError } from 'h3'

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event)
  const base = String(config.backendUrl).replace(/\/+$/, '')
  const path = event.context.params?.path || ''
  if (!path || path.split('/').some(p => p === '..')) throw createError({statusCode:400,statusMessage:'Invalid API path'})
  const url = getRequestURL(event)
  return proxyRequest(event, `${base}/api/v1/${path}${url.search}`, {
    headers: { host: new URL(base).host }
  })
})
