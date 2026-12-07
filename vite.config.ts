import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
import { defineConfig, loadEnv } from 'vite'

function escapeAttribute(value: string) {
  return value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
}

export default defineConfig(({ mode }) => {
  const presentation = mode === 'presentation'
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  const deploymentHost = process.env.VERCEL_ENV === 'production'
    ? process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL
    : process.env.VERCEL_URL
  const localUrl = `http://127.0.0.1:${presentation ? 4173 : 5173}`
  const publicUrl = (env.VITE_PUBLIC_URL || (deploymentHost ? `https://${deploymentHost}` : localUrl)).replace(/\/+$/, '')
  const previewUrl = env.VITE_OG_IMAGE_URL || `${publicUrl}/navidad-intexa-og.png`

  return {
    base: presentation ? '/' : './',
    resolve: {
      alias: {
        '@local-directory': fileURLToPath(new URL(
          presentation ? './src/directory/presentationData.ts' : './shared/demo-directory.ts',
          import.meta.url,
        )),
      },
    },
    plugins: [
      react(),
      {
        name: 'campaign-metadata',
        transformIndexHtml(html) {
          return html
            .replaceAll('__PUBLIC_URL__', () => escapeAttribute(publicUrl))
            .replaceAll('__PREVIEW_URL__', () => escapeAttribute(previewUrl))
        },
      },
    ],
  }
})
