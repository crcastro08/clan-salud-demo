# Clan Salud — Demo de Aplicación Móvil y Panel Administrativo

Demo interactiva para **Clan Salud** (empresa de cuidado domiciliario de adultos mayores con ~40 pacientes y ~90 cuidadores), construida con:

- **Frontend:** React 19 + TypeScript + Vite + Tailwind CSS v4 + Recharts + Lucide Icons (**PWA instalable** en Android e iOS).
- **Backend:** Netlify Functions v2 (`/api/*`) integradas en desarrollo con `@netlify/vite-plugin`.
- **Base de datos:** **Netlify Database (`@netlify/database` — PostgreSQL gestionado)** con migraciones SQL en `netlify/database/migrations/`.

## 5 Perfiles Demo (RBAC real)

Todas las cuentas demo usan la contraseña `demo1234` (o ingreso en 1 clic desde la pantalla principal):

| Perfil | Usuario demo | Email | Vista |
| :--- | :--- | :--- | :--- |
| **Cuidador** | Sofía Benítez | `cuidador@clansalud.demo` | Móvil (Check-in/out, turnos, signos vitales, evolución diaria) |
| **Familiar** | Martín Fernández | `familiar@clansalud.demo` | Móvil (Historial, gráficos, agenda, documentos, contrato y facturas) |
| **Médico** | Dr. Alejandro Quiroga | `medico@clansalud.demo` | Móvil (Visitas, evolución médica, indicaciones activas, alertas) |
| **Kinesiólogo** | Lic. Lucas Herrera | `kinesiologo@clansalud.demo` | Móvil (Sesiones, terapia, dolor EVA, movilidad) |
| **Administrador** | Lic. Valeria Morales | `admin@clansalud.demo` | Panel web (40 pacientes, 90 cuidadores, turnos, facturación, auditoría y reset demo) |

## Estructura

- `netlify/database/migrations/001_schema.sql`: Esquema completo (usuarios, pacientes, asignaciones, turnos, asistencia, signos vitales, evoluciones, indicaciones, documentos, contratos, facturas, notificaciones y auditoría).
- `netlify/database/migrations/002_seed.sql`: Datos simulados idempotentes (40 pacientes, 90 cuidadores, 4 médicos, 4 kinesiólogos, 6 familiares y 1 administrador + 14 días de historial rico para los pacientes protagonistas).
- `netlify/functions/`: API REST con sesiones `HttpOnly` firmadas (HMAC-SHA256), validación RBAC por rol y asignación de paciente, alertas automáticas de signos vitales y auditoría.

## Desarrollo local

```bash
npm install
npm run dev
```

## Vincular con GitHub y Netlify CLI

1. Iniciar sesión en GitHub CLI y crear el repositorio:
```bash
gh auth login
gh repo create clan-salud-demo --public --source=. --remote=origin --push
```

2. Iniciar sesión en Netlify CLI, vincular el sitio e inicializar la base de datos integrada:
```bash
npx netlify login
npx netlify init
npx netlify db init
```

3. Desplegar a producción:
```bash
npx netlify deploy --prod
```
