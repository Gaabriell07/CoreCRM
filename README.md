# CoreCRM Backend

Backend de un sistema CRM multi-tenant construido con **NestJS**, **TypeORM** y **PostgreSQL**. Permite gestionar empresas, usuarios, clientes, oportunidades (deals) y tareas desde una API REST con autenticación JWT.

## Tecnologías

| Tecnología       | Versión       |
| ---------------- | ------------- |
| NestJS           | ^11           |
| TypeORM          | ^0.3          |
| PostgreSQL       | vía Docker    |
| Passport JWT     | ^11           |
| bcrypt           | ^6            |
| XLSX / PapaParse | export/import |

## Requisitos

- Node.js >= 18
- Docker y Docker Compose

## Instalación

```bash
# Instalar dependencias
npm install

# Levantar la base de datos
docker-compose up -d

# Iniciar en modo desarrollo
npm run start:dev
```

La API estará disponible en `http://localhost:3000/api`.

## Variables de entorno

Crea un archivo `.env` en la raíz del proyecto con las siguientes variables:

```env
DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_USER=postgres
DATABASE_PASSWORD=postgres
DATABASE_NAME=crmdb
JWT_SECRET=tu_secreto_jwt
PORT=3000
```

## Estructura del proyecto

```
src/
├── main.ts                         # Bootstrap de la aplicación
├── app.module.ts                   # Módulo raíz
├── common/
│   └── services/
│       └── export.service.ts       # Exportación a Excel/CSV e importación de CSV
├── core/
│   ├── auth/                       # Autenticación JWT
│   │   ├── auth.controller.ts
│   │   ├── auth.service.ts
│   │   ├── auth.module.ts
│   │   ├── decorators/             # @CurrentUser, @Public
│   │   ├── dto/                    # LoginDto, RegisterDto
│   │   ├── guards/                 # JwtAuthGuard, CompanyGuard
│   │   └── strategies/             # JwtStrategy
│   ├── companies/                  # Gestión de empresas
│   └── users/                      # Gestión de usuarios
└── modules/
    └── crm/
        ├── customers/              # Clientes
        ├── deals/                  # Oportunidades de venta
        └── tasks/                  # Tareas
```

## Endpoints de la API

Todos los endpoints (excepto auth) requieren el header `Authorization: Bearer <token>`.

### Autenticación — `/api/auth`

| Método | Ruta             | Descripción                       |
| ------ | ---------------- | --------------------------------- |
| POST   | `/auth/register` | Registrar empresa y usuario admin |
| POST   | `/auth/login`    | Iniciar sesión y obtener token    |
| GET    | `/auth/profile`  | Perfil del usuario autenticado    |
| GET    | `/auth/me`       | Datos del usuario actual          |

### Empresas — `/api/companies`

| Método | Ruta                    | Descripción              |
| ------ | ----------------------- | ------------------------ |
| POST   | `/companies`            | Crear empresa            |
| GET    | `/companies`            | Listar empresas activas  |
| GET    | `/companies/:id`        | Obtener empresa por ID   |
| GET    | `/companies/slug/:slug` | Obtener empresa por slug |

### Usuarios — `/api/users`

| Método | Ruta         | Descripción                     |
| ------ | ------------ | ------------------------------- |
| POST   | `/users`     | Crear usuario (solo admin)      |
| GET    | `/users`     | Listar usuarios de la empresa   |
| GET    | `/users/:id` | Obtener usuario por ID          |
| PATCH  | `/users/:id` | Actualizar usuario (solo admin) |
| DELETE | `/users/:id` | Desactivar usuario (solo admin) |

### Clientes — `/api/customers`

| Método | Ruta                      | Descripción                         |
| ------ | ------------------------- | ----------------------------------- |
| POST   | `/customers`              | Crear cliente                       |
| GET    | `/customers`              | Listar clientes (filtros: `search`) |
| GET    | `/customers/stats`        | Estadísticas de clientes            |
| GET    | `/customers/export/excel` | Exportar a Excel                    |
| GET    | `/customers/export/csv`   | Exportar a CSV                      |
| POST   | `/customers/import/csv`   | Importar desde CSV (multipart)      |
| GET    | `/customers/:id`          | Obtener cliente por ID              |
| PATCH  | `/customers/:id`          | Actualizar cliente                  |
| DELETE | `/customers/:id`          | Eliminar cliente                    |

### Oportunidades (Deals) — `/api/deals`

| Método | Ruta                  | Descripción                            |
| ------ | --------------------- | -------------------------------------- |
| POST   | `/deals`              | Crear oportunidad                      |
| GET    | `/deals`              | Listar oportunidades (filtro: `stage`) |
| GET    | `/deals/stats`        | Estadísticas y métricas de pipeline    |
| GET    | `/deals/export/excel` | Exportar a Excel                       |
| GET    | `/deals/export/csv`   | Exportar a CSV                         |
| GET    | `/deals/:id`          | Obtener oportunidad por ID             |
| PATCH  | `/deals/:id`          | Actualizar oportunidad                 |
| DELETE | `/deals/:id`          | Eliminar oportunidad                   |

**Etapas del pipeline:** `lead` → `proposal` → `negotiation` → `won` / `lost`

### Tareas — `/api/tasks`

| Método | Ruta                  | Descripción                                                                         |
| ------ | --------------------- | ----------------------------------------------------------------------------------- |
| POST   | `/tasks`              | Crear tarea                                                                         |
| GET    | `/tasks`              | Listar tareas (filtros: `status`, `priority`, `assignedTo`, `customerId`, `dealId`) |
| GET    | `/tasks/stats`        | Estadísticas de tareas                                                              |
| GET    | `/tasks/export/excel` | Exportar a Excel                                                                    |
| GET    | `/tasks/export/csv`   | Exportar a CSV                                                                      |
| GET    | `/tasks/:id`          | Obtener tarea por ID                                                                |
| PATCH  | `/tasks/:id`          | Actualizar tarea                                                                    |
| DELETE | `/tasks/:id`          | Eliminar tarea                                                                      |

**Estados de tarea:** `pending` · `in_progress` · `completed`  
**Prioridades:** `low` · `medium` · `high`

## Multi-tenancy

El sistema es **multi-tenant basado en empresa**. Cada registro (clientes, deals, tareas, usuarios) pertenece a una `companyId`. El tenant se determina automáticamente desde el token JWT del usuario autenticado; no se necesita pasarlo en los requests.

## Scripts disponibles

```bash
npm run start:dev      # Desarrollo con hot-reload
npm run start:prod     # Producción
npm run build          # Compilar TypeScript
npm run test           # Tests unitarios
npm run test:e2e       # Tests end-to-end
npm run lint           # Lint y corrección automática
```

## Docker

El archivo `docker-compose.yml` levanta una instancia de PostgreSQL lista para usar con las variables por defecto del `.env`.

```bash
docker-compose up -d    # Iniciar base de datos
docker-compose down     # Detener
```
