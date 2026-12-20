# LOCORA — Setup and Run Guide

## 1. Backend (`d:\xampp\htdocs\locora-backend`)
```powershell
cd d:\xampp\htdocs\locora-backend
composer install
php artisan migrate --force
php artisan db:seed --class=RoleSeeder --force
php artisan storage:link
php artisan serve --host=127.0.0.1 --port=8000
```

### Local Development Credentials
| Role | Email | Password |
|---|---|---|
| Administrator | `admin@locora.test` | `Admin@123` |
| Local Contributor | `contributor@locora.test` | `Contributor@123` |
| Visitor | `visitor@locora.test` | `Visitor@123` |

*(Public registration creates Visitor accounts by default and redirects to `/`. Login also redirects to `/`.)*

## 2. Frontend (`d:\xampp\htdocs\locora-frontend`)
```powershell
cd d:\xampp\htdocs\locora-frontend
npm install
npm run dev -- --host 127.0.0.1 --port 5173
```

## 3. Verification Commands
```powershell
# Backend tests
cd d:\xampp\htdocs\locora-backend
php artisan test

# Frontend lint & build
cd d:\xampp\htdocs\locora-frontend
npm run lint
npm run build
```
