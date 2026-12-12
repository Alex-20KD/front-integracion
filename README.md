# MedTriaje — Nodo Proxy + Frontend sobre Tailscale (`desktop-9bjbvoa` · `100.108.93.56`)

Aplicación Frontend desacoplada en **React + Vite + Tailwind CSS** integrada bajo el mismo origen con el **Proxy Inverso NGINX (`:8088`)** sobre la red Tailscale del equipo.

## Topología Real (Tailscale)

| Nodo | Hostname | IP Tailscale | Rol y Puertos |
|---|---|---|---|
| **Mi PC** | `desktop-9bjbvoa` | `100.108.93.56` | **Proxy Inverso NGINX (`:8088`)** + **Frontend React/Vite (`:8080`)** |
| **Backend** | `cachyos-x8664` | `100.123.155.113` | API Laravel `medtriaje` balanceada (`:8080` y `:8081`) |
| **Base de Datos** | `void` | `100.90.47.78` | MySQL Server (`:3306`) |

## Flujo de Tráfico Unificado (Cero CORS)

1. Los usuarios o nodos de Tailscale entran por **`http://100.108.93.56:8088`** (o localmente en **`http://localhost:8088`**).
2. **NGINX (`:8088`)** enruta:
   - `GET /lb-health` → responde `200 OK` directamente.
   - `/api/*`, `/sanctum/*`, `/health`, `/up` → balancea entre `100.123.155.113:8080` y `100.123.155.113:8081` con failover automático, inyectando `X-Request-ID`, `X-Upstream-Addr` y `X-Upstream-Status`.
   - `/` → sirve el Frontend React desde `http://127.0.0.1:8080` (con soporte WebSocket para HMR de Vite).
3. El cliente HTTP (`src/services/api.js`) usa `VITE_API_BASE_URL=/api` y genera `X-Request-ID` con `crypto.randomUUID()` en cada petición.

## Puesta en Marcha

### 1. Validar y recargar NGINX (`8088`)
```powershell
cd C:\Users\lenovo\Desktop\nginx\nginx-1.30.8\nginx-1.30.8
.\nginx.exe -t
.\nginx.exe -s reload
```

### 2. Levantar el Frontend en puerto `8080`
```powershell
cd C:\Users\lenovo\Desktop\proyectoIntegracion\frontend
npm run dev
```

Abre en tu navegador:
- **Portal Clínico Principal:** **`http://100.108.93.56:8088/`** (o **`http://localhost:8088/`**)
- **Página dedicada de Health Check (estado de conexiones):** **`http://100.108.93.56:8088/health-check`** (o **`http://localhost:8088/health-check`**)
