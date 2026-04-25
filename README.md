# 🚀 FreelanceHub — Full-Stack Freelance Platform

A full-stack web application inspired by Fiverr/Upwork, built with **Express.js** (Node.js) backend and **vanilla HTML/CSS/JavaScript** frontend.

---

## ✨ Features

### Frontend
- 🏠 **Home Page** — Hero section, featured services, drag & drop zones, category pills
- 🔍 **Services Listing** — Dynamic grid with search, filter, and sort
- 📋 **Service Detail Modal** — Full info, seller profile, hire & save actions
- 📊 **User Dashboard** — Stats, saved services, active hires
- 🖱️ **Drag & Drop** — Drag cards into Save or Hire drop zones
- 🔔 **Toast Notifications** — Real-time feedback on all actions
- 💀 **Skeleton Loading** — Graceful loading states
- 📱 **Fully Responsive** — Mobile-first CSS design

### Backend (Express.js)
- RESTful API with proper status codes (200, 201, 400, 404, 409, 500)
- Request validation and error handling middleware
- In-memory data store (easily swappable for a real DB)
- Search, filter, and sort on the server side
- Toggle save (bookmark) and hire with conflict detection

---

## 📡 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/services` | Get all services (supports query params) |
| `GET` | `/api/services/:id` | Get single service by ID |
| `POST` | `/api/services` | Add a new service |
| `POST` | `/api/save` | Toggle save/unsave a service |
| `POST` | `/api/hire` | Hire a service |
| `GET` | `/api/saved` | Get all saved services |
| `GET` | `/api/hired` | Get all hired services |
| `GET` | `/api/categories` | Get category list with counts |
| `GET` | `/api/stats` | Get dashboard stats |

### Query Parameters for `GET /api/services`
| Param | Example | Description |
|-------|---------|-------------|
| `search` | `?search=logo` | Search by title/description/tags |
| `category` | `?category=Design` | Filter by category |
| `sort` | `?sort=price_asc` | Sort (price_asc, price_desc, rating, reviews, delivery) |
| `minPrice` | `?minPrice=100` | Minimum price filter |
| `maxPrice` | `?maxPrice=500` | Maximum price filter |
| `minRating` | `?minRating=4.5` | Minimum rating filter |

---

## 🗂️ Project Structure

```
FreelanceHub/
├── client/                  # Frontend (static files served by Express)
│   ├── index.html           # Single-page application shell
│   ├── css/
│   │   └── style.css        # Full design system & responsive styles
│   └── js/
│       └── app.js           # API client, state management, UI logic
│
├── server/                  # Express.js backend
│   ├── server.js            # App entry point, middleware, static serving
│   ├── routes/
│   │   └── api.js           # All route definitions
│   ├── controllers/
│   │   └── servicesController.js  # Business logic for all endpoints
│   └── data/
│       └── services.json    # Seed data (12 services across 7 categories)
│
├── package.json
└── README.md
```

---

## ⚙️ Setup Instructions

### Prerequisites
- Node.js v16+ installed
- npm v8+

### Installation

```bash
# 1. Clone the repository
git clone https://github.com/yourusername/FreelanceHub-FullStack.git
cd FreelanceHub-FullStack

# 2. Install dependencies
npm install

# 3. Start the server
npm start

# For development with auto-reload:
npm run dev
```

### Access the App
- **Frontend:** http://localhost:3000
- **API:** http://localhost:3000/api/services

---

## 🧪 Testing the API

```bash
# Get all services
curl http://localhost:3000/api/services

# Search services
curl "http://localhost:3000/api/services?search=logo&sort=rating"

# Filter by category and price
curl "http://localhost:3000/api/services?category=Design&maxPrice=300"

# Save a service
curl -X POST http://localhost:3000/api/save \
  -H "Content-Type: application/json" \
  -d '{"serviceId": "s001"}'

# Hire a service
curl -X POST http://localhost:3000/api/hire \
  -H "Content-Type: application/json" \
  -d '{"serviceId": "s002", "requirements": "Need it ASAP"}'

# Get saved services
curl http://localhost:3000/api/saved

# Add a new service
curl -X POST http://localhost:3000/api/services \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Custom Illustration",
    "category": "Design",
    "description": "Hand-drawn digital illustrations.",
    "price": 120,
    "deliveryTime": 4
  }'
```

---

## 🎨 Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | HTML5, CSS3 (Custom Design System), Vanilla JS |
| Backend | Node.js, Express.js |
| Data | In-memory JSON (server/data/services.json for seed) |
| Fonts | Syne (display), DM Sans (body), JetBrains Mono |
| Icons | Unicode Emoji |

---

## 📝 GitHub Commit History

```
feat: initial project setup and structure
feat: backend - Express server with middleware
feat: backend - services controller and all API endpoints  
feat: backend - request validation and error handling
feat: frontend - HTML structure and SPA routing
feat: frontend - full CSS design system with dark theme
feat: frontend - service cards with drag & drop
feat: frontend - detail modal and hire confirmation
feat: frontend - dashboard with stats and order lists
feat: integration - fetch() API calls connecting frontend to backend
fix: filter/sort/search fully wired end-to-end
docs: README with full API reference and setup guide
```

---

## 📄 License

MIT — Free to use for educational purposes.
