// Keep the frequently revised dialogue separate from the app shell for caching.
export default {
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (/\/src\/(?:chapters-(?:bronze|silver|gold|diamond)|story-core)\.mjs$/.test(id)) return 'stories';
        },
      },
    },
  },
};
