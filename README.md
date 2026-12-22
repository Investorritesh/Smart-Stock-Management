# Smart Stock Management System

A full-stack, database-driven **Smart Stock Management System** built with **Spring Boot 3 (Java 17/21)**, **MySQL 8+**, **Flyway**, **Spring Security + JWT**, **React 18 + Vite + TypeScript + Tailwind CSS**, and **Recharts**.

---

## Key Features

- **Role-Based JWT Authentication (`ADMIN`, `MANAGER`, `EMPLOYEE`)** with BCrypt password hashing (`cost = 12`), protected routes, and automatic session expiration handling.
- **Real-Time MySQL Dashboard** with 6 live KPI cards, Monthly Stock-In vs Stock-Out bar chart, Stock Distribution donut chart, Product Category distribution chart, Recent Activity table, and Low-Stock Alert panel.
- **Product Catalog Management** with unique SKU enforcement, category assignment, barcode, min/reorder/max thresholds, cost/selling prices, pagination, sorting, search, soft deactivation, and product detail history view.
  - Direct stock balance edits are strictly disallowed through product update endpoints.
- **Concurrency-Safe Stock Operations** using `@Transactional` and JPA **`PESSIMISTIC_WRITE`** row locks on the product record:
  - **Stock-In** (supplier linking, unit cost, purchase reference, automatic alert resolution).
  - **Stock-Out** (negative-stock prevention, available-stock check, confirmation modal, reason tracking).
  - **Stock Adjustment** (`ADMIN` / `MANAGER` only, physical vs system variance preview, audit remarks).
- **Immutable Stock Movement Ledger** (read-only audit trail with product, type, employee, and date-range filters, pagination, detail modal, and formula-injection-safe **CSV export**).
- **Persistent Low-Stock Notification Center** with unread badge polling, duplicate active alert suppression, `LOW_STOCK` ↔ `OUT_OF_STOCK` transitions, mark read / mark all read, and automatic resolution once replenished above the reorder level.
- **Categories, Suppliers, Reports & Admin User Management**.
- **Interactive OpenAPI / Swagger UI** at `http://localhost:8080/swagger-ui.html`.

---

## Project Structure

```text
GPROJ/
├── .env.example
├── README.md
├── backend/
│   ├── pom.xml
│   └── src/
│       ├── main/java/com/smartstock/
│       │   ├── config/          # SecurityConfig, OpenApiConfig, DataSeeder (dev only)
│       │   ├── controller/      # Auth, Dashboard, Product, Stock, Notification, Category, Supplier, Report, User
│       │   ├── dto/             # Typed request/response DTOs & ApiResponse<T>
│       │   ├── entity/          # JPA entities matching Flyway schema
│       │   ├── enums/           # Role, MovementType, NotificationType, StockStatus, reasons
│       │   ├── exception/       # GlobalExceptionHandler & custom domain exceptions
│       │   ├── repository/      # Spring Data JPA + PESSIMISTIC_WRITE locking
│       │   ├── security/        # JWT provider, filter, entry point, UserPrincipal
│       │   ├── service/         # Service interfaces + transactional impls
│       │   └── util/            # CsvExportUtil, ReferenceNumberGenerator
│       ├── main/resources/
│       │   ├── application.yml
│       │   ├── application-dev.yml
│       │   └── db/migration/V1__init_schema.sql
│       └── test/
│           ├── resources/application-test.yml
│           └── java/com/smartstock/
│               ├── StockServiceIntegrationTest.java
│               ├── StockConcurrencyTest.java
│               ├── AuthAndSecurityIntegrationTest.java
│               └── ProductServiceTest.java
└── frontend/
    ├── package.json
    ├── vite.config.ts
    └── src/
        ├── components/          # Reusable UI primitives, badges, modals, pagination
        ├── contexts/            # AuthContext, NotificationContext, ToastContext
        ├── hooks/               # useDebounce
        ├── layouts/             # AppLayout, Sidebar, Navbar
        ├── pages/               # All 15 complete application screens
        ├── routes/              # ProtectedRoute, AppRoutes
        ├── services/            # Axios API client & domain services
        ├── types/               # TypeScript domain types
        └── utils/               # Formatters & enum options
```

---

## Prerequisites

- **Java 17+ or Java 21 LTS** (`pom.xml` targets Java 17 so it compiles and runs smoothly on both JDK 17 and JDK 21)
- **Apache Maven 3.9+**
- **MySQL 8.0+** (compatible with MySQL Workbench)
- **Node.js 20+ & npm**

---

## 1. Database Setup (MySQL 8+)

Create the database (or let the JDBC URL parameter `createDatabaseIfNotExist=true` create it automatically):

```sql
CREATE DATABASE IF NOT EXISTS smart_stock_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
```

Flyway will automatically run `backend/src/main/resources/db/migration/V1__init_schema.sql` on startup to create all tables, foreign keys, check constraints, and indexes.

---

## 2. Backend Setup & Run

Set environment variables (PowerShell example):

```powershell
$env:DB_URL="jdbc:mysql://localhost:3306/smart_stock_db?createDatabaseIfNotExist=true&useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC"
$env:DB_USERNAME="root"
$env:DB_PASSWORD="your_mysql_password"
$env:SPRING_PROFILES_ACTIVE="dev"
```

Run tests and start Spring Boot:

```powershell
cd backend
mvn test
mvn spring-boot:run
```

Backend API runs at: `http://localhost:8080`
Swagger UI runs at: `http://localhost:8080/swagger-ui.html`

> Note: Production deployments should set `SPRING_PROFILES_ACTIVE=prod`, `SEED_DEMO_DATA=false`, and supply a strong Base64-encoded `JWT_SECRET`.

---

## 3. Frontend Setup & Run

```powershell
cd frontend
npm install
npm run dev
```

Frontend runs at: `http://localhost:5173` (proxies `/api` to `http://localhost:8080` automatically).

To build for production:

```powershell
npm run build
```

---

## Development Demo Accounts (`dev` profile)

When `SEED_DEMO_DATA=true` in the `dev` profile and the database is empty, the seeder creates:

| Role | Email | Password |
| :--- | :--- | :--- |
| **ADMIN** | `admin@smartstock.com` | `Admin@123` |
| **MANAGER** | `manager@smartstock.com` | `Manager@123` |
| **EMPLOYEE** | `employee@smartstock.com` | `Employee@123` |

---

## Key REST API Endpoints

- **Auth**: `POST /api/auth/login`, `POST /api/auth/register`, `GET /api/auth/me`
- **Dashboard**: `GET /api/dashboard/summary`, `GET /api/dashboard/stock-overview`, `GET /api/dashboard/recent-activities`, `GET /api/dashboard/low-stock`
- **Products**: `GET /api/products`, `GET /api/products/{id}`, `POST /api/products`, `PUT /api/products/{id}`, `PUT /api/products/{id}/thresholds`, `DELETE /api/products/{id}`
- **Stock**: `POST /api/stock/in`, `POST /api/stock/out`, `POST /api/stock/adjustment`, `GET /api/stock/current`, `GET /api/stock/history`, `GET /api/stock/history/{id}`
- **Notifications**: `GET /api/notifications`, `GET /api/notifications/unread-count`, `PUT /api/notifications/{id}/read`, `PUT /api/notifications/read-all`
- **Reports**: `GET /api/reports/stock-movements`, `GET /api/reports/export/csv`
- **Categories / Suppliers / Users**: `/api/categories`, `/api/suppliers`, `/api/users`

---

## Deployment Guide (Vercel Frontend + Spring Boot Backend)

Vercel hosts the **React/Vite frontend** natively (via `vercel.json` and `frontend/vercel.json` SPA rewrites). Because Vercel does not run persistent Java/Spring Boot servers, deploy the backend separately using the included [backend/Dockerfile](backend/Dockerfile) on **Render**, **Railway**, **Fly.io**, or **Google Cloud Run**.

### 1. Deploy Backend + MySQL 8+
1. Provision a MySQL 8+ database (e.g., Railway MySQL, Aiven, PlanetScale, or AWS RDS).
2. Deploy `backend/` using `backend/Dockerfile`.
3. Set these environment variables on your backend host:
   - `SPRING_PROFILES_ACTIVE=prod`
   - `DB_URL=jdbc:mysql://<host>:<port>/<db>?useSSL=true&allowPublicKeyRetrieval=true&serverTimezone=UTC`
   - `DB_USERNAME=<db_user>`
   - `DB_PASSWORD=<db_password>`
   - `JWT_SECRET=<strong-random-base64-secret-min-32-bytes>`
   - `CORS_ALLOWED_ORIGINS=https://<your-project>.vercel.app`
   - `SEED_DEMO_DATA=false` *(keep `false` in production)*

### 2. Deploy Frontend on Vercel
1. Go to [vercel.com/new](https://vercel.com/new) and import `Investorritesh/Smart-Stock-Management`.
2. Leave Root Directory as `./` *(root `vercel.json` handles building `frontend/` and SPA routing)* **OR** set Root Directory to `frontend` *(uses `frontend/vercel.json`)*.
3. Add the environment variable:
   - `VITE_API_BASE_URL=https://<your-backend-domain>/api`
4. Click **Deploy**.
5. After Vercel assigns your live URL, add that exact `https://<your-project>.vercel.app` origin to the backend's `CORS_ALLOWED_ORIGINS` variable and restart the backend.

---

## Optional Local Preview Without MySQL

If MySQL is not running locally, you can start the backend with the embedded file-backed H2 `local` profile:

```powershell
cd backend
mvn spring-boot:run -Plocal "-Dspring-boot.run.profiles=local"
```
