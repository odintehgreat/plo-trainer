import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const patchedWasmGlue = (code: string) =>
  code.replace(
    /const wasmPath = .*;\r?\nconst wasmBytes = require\(['"]fs['"]\)\.readFileSync\(wasmPath\);/,
    'const wasmBytes = globalThis.__piPokerWasmBytes;',
  )

const patchedBundledGlue = (code: string) =>
  code.replace(
    /(\w+)=`\$\{__dirname\}\/pi_poker_eval_bg\.wasm`,(\w+)=\w+\(\)\.readFileSync\(\1\),(\w+)=new WebAssembly\.Module\(\2\)/,
    '$2=globalThis.__piPokerWasmBytes,$3=new WebAssembly.Module($2)',
  )

const pokerEvalBrowserPlugin = {
  name: 'pi-poker-eval-browser-wasm',
  enforce: 'pre' as const,
  transform(code: string, id: string) {
    if (id.replace(/\\/g, '/').endsWith('/node_modules/pi-poker-eval/pi_poker_eval.js')) {
      return patchedWasmGlue(code)
    }
    return null
  },
  renderChunk(code: string) {
    return patchedBundledGlue(code)
  },
}

const pokerEvalOptimizerPlugin = {
  name: 'pi-poker-eval-browser-wasm',
  transform(code: string, id: string) {
    if (id.replace(/\\/g, '/').endsWith('/node_modules/pi-poker-eval/pi_poker_eval.js')) {
      return patchedWasmGlue(code)
    }
    return null
  },
  renderChunk(code: string) {
    return patchedBundledGlue(code)
  },
}

export default defineConfig({
  plugins: [pokerEvalBrowserPlugin, react(), tailwindcss()],
  optimizeDeps: {
    rolldownOptions: {
      plugins: [pokerEvalOptimizerPlugin],
    },
  },
  worker: {
    format: 'es',
    plugins: () => [{ ...pokerEvalBrowserPlugin }],
  },
})
