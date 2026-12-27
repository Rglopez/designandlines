import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { readFileSync } from 'node:fs'

// encargo.php calcula el total con las mismas tarifas que la página
const precios = { name: 'precios', generateBundle() { this.emitFile({ type: 'asset', fileName: 'precios.json', source: readFileSync(new URL('./src/prices.json', import.meta.url)) }) } }
// base relativa: la carpeta dist funciona en la raíz del dominio o en una subcarpeta
export default defineConfig({ base: './', plugins: [react(), precios], build: { assetsInlineLimit: 0 } })
