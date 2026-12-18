# ACCESSMIND AI

### AI-Powered Website Accessibility Intelligence Platform

ACCESSMIND AI is a web accessibility analysis platform designed to help developers identify accessibility issues and improve the usability of websites for everyone, including people with disabilities.

## 🚀 Features

- **Website Accessibility Scanner** – Scan publicly accessible websites.
- **Accessibility Violations** – Identify potential accessibility problems.
- **Image Analysis** – Review image accessibility and alternative text.
- **Heading Structure Analysis** – Inspect website heading hierarchy.
- **Interactive Dashboard** – View scan results and accessibility insights.
- **Backend API** – FastAPI-powered scanning service.

## 🛠️ Technology Stack

### Frontend
- React.js
- Vite
- Tailwind CSS
- Recharts
- Lucide React
- Axios

### Backend
- Python
- FastAPI
- Playwright
- axe-core

## 📁 Project Structure

```text
ACCESSMIND-AI/
│
├── backend/
│   ├── app/
│   └── requirements.txt
│
├── frontend/
│   ├── public/
│   ├── src/
│   ├── package.json
│   └── vite.config.js
│
├── .gitignore
└── README.md
```

## ⚙️ Installation and Setup

### 1. Clone the repository

```bash
git clone https://github.com/sinchupavisinchana-rgb/ACCESSMIND-AI.git
cd ACCESSMIND-AI
```

### 2. Backend Setup

```bash
cd backend
python -m venv .venv
```

Activate the virtual environment on Windows:

```powershell
.\.venv\Scripts\Activate.ps1
```

Install dependencies:

```bash
pip install -r requirements.txt
python -m playwright install chromium
```

Start the backend:

```bash
uvicorn app.main:app --host 127.0.0.1 --port 8000
```

Backend API: http://127.0.0.1:8000

API documentation: http://127.0.0.1:8000/docs

### 3. Frontend Setup

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Frontend: http://127.0.0.1:5173

## 🔍 How It Works

1. Enter a publicly accessible website URL.
2. Start an accessibility scan.
3. The backend analyzes the website.
4. Review detected accessibility issues.
5. Explore the results through the dashboard.
6. Use the insights to improve website accessibility.

## 🎯 Project Goal

The goal of ACCESSMIND AI is to make website accessibility testing easier and more understandable by providing developers with useful accessibility insights through an interactive dashboard.

## ⚠️ Disclaimer

This project is intended for educational, research, and accessibility testing purposes. Scan only websites you are authorized to test. Automated results may not identify every accessibility issue and should be supplemented with manual testing.

## 👨‍💻 Author

**ACCESSMIND AI**  
GitHub: https://github.com/sinchupavisinchana-rgb

---

⭐ If you find this project useful, consider giving it a star!
