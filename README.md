# 🐺 Lobo entregas

Plataforma de entregas basada en microservicios. Proyecto de Ingeniería de Software II.

| Servicio | Puerto local | Descripción |
|---|---:|---|
| `auth-service` | 3001 | Registro/login de clientes, repartidores y restaurantes con JWT |
| `catalog-service` | 3002 | Restaurantes y menús (REST + GraphQL en `/graphql`) |
| `order-service` | 3003 | Checkout y seguimiento de pedidos |
| `frontend` | 8080 | React + Vite |

## Ejecutar localmente

```bash
docker compose up --build
```

Abre <http://localhost:8080>. Para detenerlo usa `Ctrl+C`; para limpiar los contenedores, `docker compose down`. Los datos de MongoDB permanecen en el volumen `mongo-data`.

## Pruebas

```bash
for service in auth-service catalog-service order-service frontend; do
  (cd "$service" && npm ci && npm test)
done
```

## Desplegar en un VPS con Docker Compose

No se necesita Kubernetes. El CD publica las imágenes en GHCR y luego entra por SSH al VPS para actualizar los contenedores. `staging` sirve en el puerto 8081 y `main` en el 8080. MongoDB conserva sus datos en un volumen Docker y no se expone directamente a Internet.

### Preparar el VPS

En un VPS Ubuntu:

1. Instala Docker Engine y el plugin Docker Compose.
2. Crea un usuario de despliegue y dale acceso a Docker.
3. Crea las carpetas de despliegue y asígnalas al usuario (reemplaza `deploy` si elegiste otro nombre):
   ```bash
   sudo mkdir -p /opt/lobo-entregas /opt/lobo-entregas-staging
   sudo chown deploy:deploy /opt/lobo-entregas /opt/lobo-entregas-staging
   ```
4. Permite SSH en el puerto 22 y HTTP en 8080 y 8081 en el firewall. Asegúrate de que el VPS pueda salir a GHCR para descargar imágenes.

### Configurar GitHub Actions

Genera una clave SSH dedicada en tu computadora:

```bash
ssh-keygen -t ed25519 -C github-actions-lobo -f ./lobo-deploy-key -N ""
```

Agrega el contenido de `lobo-deploy-key.pub` a `~deploy/.ssh/authorized_keys` en el VPS. Verifica la huella SSH del VPS por un canal confiable y crea la entrada `known_hosts`:

```bash
ssh-keyscan -H <IP-o-DNS-del-VPS>
```

En el repositorio, ve a **Settings → Secrets and variables → Actions → New repository secret** y configura:

| Secret | Valor |
|---|---|
| `DEPLOY_HOST` | IP o nombre DNS del VPS (puerto SSH 22) |
| `DEPLOY_USER` | Usuario SSH creado para despliegues |
| `DEPLOY_SSH_KEY` | Contenido completo de `lobo-deploy-key` (clave privada; no la compartas) |
| `DEPLOY_KNOWN_HOSTS` | Línea verificada que produjo `ssh-keyscan` |
| `JWT_SECRET` | Valor aleatorio largo para firmar los JWT |

`GITHUB_TOKEN` es proporcionado automáticamente por Actions para descargar las imágenes privadas de GHCR; no tienes que crearlo. Mantén la aprobación requerida en el environment `production` si quieres revisar los despliegues a `main`.

Después de fusionar cambios en `staging` o `main`, revisa **Actions**. Cuando finalice correctamente, abre `http://<IP-o-DNS-del-VPS>:8081` para staging o `:8080` para producción. Estos puertos sirven HTTP; configura un dominio y un proxy TLS antes de usarlo con datos reales.

## Flujo de trabajo

- Los cambios se integran mediante Pull Request.
- CI (`.github/workflows/ci.yml`) ejecuta pruebas, builds Docker y auditoría de dependencias; CodeQL analiza el código.
- CD (`.github/workflows/cd.yml`) publica imágenes en GHCR y las despliega al VPS por SSH con Docker Compose.

Los manifiestos de `k8s/` son opcionales y no forman parte del despliegue automatizado actual.
