export default defineNuxtConfig({
  ssr: false,
  devtools: { enabled: false },
  css: ['~/assets/css/main.css'],
  runtimeConfig: {
    backendUrl: process.env.DOCUMENT_API_URL || 'http://localhost:8080'
  },
  app: { head: { title: 'Document Platform · Visual Editor', meta: [{name:'viewport',content:'width=device-width, initial-scale=1'}] } },
  compatibilityDate: '2025-02-01'
})
