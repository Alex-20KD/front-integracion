import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

/**
 * Middleware auxiliar para pruebas dirigidas a un nodo específico de Tailscale
 * desde el selector de diagnóstico sin sufrir bloqueos CORS.
 */
function dynamicBackendProxyPlugin() {
  return {
    name: 'medtriaje-dynamic-proxy',
    configureServer(server) {
      server.middlewares.use('/__medtriaje_proxy', async (req, res) => {
        const targetBase = req.headers['x-medtriaje-target'];
        const targetPath = req.url || '/';

        if (!targetBase || typeof targetBase !== 'string') {
          res.statusCode = 400;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ status: false, message: 'Falta cabecera x-medtriaje-target', data: null }));
          return;
        }

        let upstreamUrl;
        try {
          const normalizedBase = targetBase.replace(/\/+$/, '');
          upstreamUrl = new URL(normalizedBase + targetPath);
        } catch {
          res.statusCode = 400;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ status: false, message: 'URL de nodo Tailscale inválida', data: null }));
          return;
        }

        try {
          const chunks = [];
          for await (const chunk of req) {
            chunks.push(chunk);
          }
          const rawBody = chunks.length > 0 ? Buffer.concat(chunks) : undefined;

          const forwardHeaders = {};
          const allowed = ['authorization', 'accept', 'content-type', 'x-requested-with', 'x-request-id', 'cookie'];
          for (const key of allowed) {
            if (req.headers[key]) {
              forwardHeaders[key] = req.headers[key];
            }
          }

          const controller = new AbortController();
          const timeout = setTimeout(() => controller.abort(), 30000);

          const upstreamRes = await fetch(upstreamUrl.toString(), {
            method: req.method || 'GET',
            headers: forwardHeaders,
            body: ['GET', 'HEAD'].includes((req.method || 'GET').toUpperCase()) ? undefined : rawBody,
            signal: controller.signal,
            redirect: 'manual',
          });
          clearTimeout(timeout);

          res.statusCode = upstreamRes.status;
          const passthroughHeaders = [
            'content-type',
            'content-disposition',
            'x-request-id',
            'x-upstream-addr',
            'x-upstream-status',
            'cache-control',
            'set-cookie',
          ];
          for (const h of passthroughHeaders) {
            const val = upstreamRes.headers.get(h);
            if (val) res.setHeader(h, val);
          }

          const arrayBuf = await upstreamRes.arrayBuffer();
          res.end(Buffer.from(arrayBuf));
        } catch (err) {
          res.statusCode = 502;
          res.setHeader('Content-Type', 'application/json');
          res.end(
            JSON.stringify({
              status: false,
              message: `No se pudo conectar con ${upstreamUrl.origin}: ${err?.message || 'Error de red Tailscale'}`,
              data: null,
            })
          );
        }
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const proxyTarget = (env.VITE_PROXY_TARGET || 'http://127.0.0.1:8088').replace(/\/+$/, '');
  const port = Number(env.VITE_PORT || 8080);

  const proxyRule = {
    target: proxyTarget,
    changeOrigin: true,
    secure: false,
  };

  return {
    plugins: [react(), tailwindcss(), dynamicBackendProxyPlugin()],
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-router-dom', 'lucide-react'],
    },
    build: {
      target: 'es2020',
      cssCodeSplit: true,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules/react') || id.includes('node_modules/react-dom') || id.includes('node_modules/react-router')) {
              return 'vendor-react';
            }
            if (id.includes('node_modules/lucide-react')) {
              return 'vendor-icons';
            }
            return undefined;
          },
        },
      },
    },
    server: {
      host: '0.0.0.0',
      port,
      strictPort: true,
      warmup: {
        clientFiles: [
          './src/main.jsx',
          './src/App.jsx',
          './src/components/Layout.jsx',
          './src/pages/HomePage.jsx',
        ],
      },
      proxy: {
        '/api': proxyRule,
        '/sanctum': proxyRule,
        // /health-check es una ruta del SPA: no debe reenviarse al backend.
        '/health': {
          ...proxyRule,
          bypass: (req) => (req.url?.startsWith('/health-check') ? '/index.html' : undefined),
        },
        '/up': proxyRule,
        '/lb-health': proxyRule,
        '/triage/doctor/cie10': proxyRule,
        '/triage/doctor/medications': proxyRule,
      },
    },
    preview: {
      host: '0.0.0.0',
      port,
      strictPort: true,
    },
  };
});
