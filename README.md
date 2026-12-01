# ERP System

## i. Short description

This project is a web-based Enterprise Resource Planning (ERP) system built with Django. It supports business workflows such as inventory management, item requisitions, supplier and purchase-order management, delivery and receiving records, document uploads, and role-based access for administrators, managers, staff, and super administrators.

## ii. Technologies used

- Python
- Django 5.1 or later
- SQLite
- HTML, CSS, and JavaScript
- Pandas
- Scikit-learn
- ReportLab
- Pillow

## iii. Setup instructions

### 1. Clone or download the project

Open a terminal in the project folder:

```powershell
cd C:\Users\ryume\OneDrive\Desktop\ERPSystem
```

### 2. Create and activate a virtual environment

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
```

If PowerShell prevents script execution, activate the environment using Command Prompt instead:

```bat
.venv\Scripts\activate.bat
```

### 3. Install the dependencies

```powershell
python -m pip install --upgrade pip
pip install -r requirements.txt
```

### 4. Apply database migrations

```powershell
python manage.py migrate
```

The project includes an SQLite database named `db.sqlite3`. Running migrations ensures the database schema is up to date.

### 5. Create an administrator account (optional)

```powershell
python manage.py createsuperuser
```

Follow the prompts to create an account for the Django administration site.

### 6. Start the development server

```powershell
python manage.py runserver
```

Open `http://127.0.0.1:8000/` in a web browser. The Django administration site is available at `http://127.0.0.1:8000/admin/`.

### 7. Stop the server

Press `Ctrl+C` in the terminal.

