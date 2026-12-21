# LOCORA Installation Guide (Windows + XAMPP)

## Prerequisites

- Windows 10/11
- **XAMPP** (with Apache, MySQL/MariaDB, and PHP 8.2+)
- **Composer**
- **Node.js** (18+) & **npm**
- **Git**

## 1. Start XAMPP Services

1. Open **XAMPP Control Panel**.
2. Start **MySQL** (and **Apache** if you want to use phpMyAdmin).

## 2. Database Setup

1. Open phpMyAdmin at `http://localhost/phpmyadmin`.
2. Use your existing MySQL/MariaDB database (e.g., `your_database_name`). Do **not** drop or reset an existing database with live records.

## 3. Backend Setup (`locora-backend`)

```powershell
cd d:\xampp\htdocs\locora-backend
composer install
```

Configure `.env` by copying `.env.example` if needed:

```env
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=your_database_name
DB_USERNAME=your_database_user
DB_PASSWORD=
```

Run safe migrations and storage link:

```powershell
php artisan migrate --force
php artisan storage:link
```

Start the Laravel API server:

```powershell
php artisan serve --host=127.0.0.1 --port=8000
```

Verify health: `http://127.0.0.1:8000/api/health`.

## 4. Frontend Setup (`locora-frontend`)

```powershell
cd d:\xampp\htdocs\locora-frontend
npm install
```

Ensure `.env` contains:

```env
VITE_API_URL=http://127.0.0.1:8000/api
```

Start the Vite dev server:

```powershell
npm run dev -- --host 127.0.0.1 --port 5173
```

Open `http://127.0.0.1:5173` in your browser.

## 5. Verification Commands

```powershell
# Backend tests & audit
cd d:\xampp\htdocs\locora-backend
php artisan test
composer audit

# Frontend lint, build & audit
cd d:\xampp\htdocs\locora-frontend
npm run lint
npm run build
npm audit
```

## Troubleshooting

- **Cannot connect to database:** Confirm XAMPP MySQL is running on port `3306` and `.env` credentials match.
- **Images return 404:** Run `php artisan storage:link` in `locora-backend`.
- **CORS error:** Verify `CORS_ALLOWED_ORIGINS` in backend `.env` includes your frontend URL (`http://127.0.0.1:5173` / `http://localhost:5173`).
