import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Everything 3D (three.js, react-three-fiber, post-processing and their helpers) goes in one lazily loaded chunk.
const threeDeps = /node_modules[\\/](three|three-stdlib|@react-three|postprocessing|maath|n8ao|zustand|its-fine|react-reconciler|suspend-react)[\\/]/

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    chunkSizeWarningLimit: 1100,
    rollupOptions: {
      output: {
        manualChunks: (id) => (threeDeps.test(id) ? 'three' : undefined),
      },
    },
  },
})
