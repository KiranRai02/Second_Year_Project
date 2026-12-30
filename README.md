# 🏡 Property Management System

[![MERN Stack](https://img.shields.io/badge/Stack-MERN-blue?style=for-the-badge&logo=mongodb&logoColor=white)](https://github.com/KiranRai02/Second_Year_Project)
[![React](https://img.shields.io/badge/Frontend-React-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![Node.js](https://img.shields.io/badge/Backend-Node.js-339933?style=for-the-badge&logo=node.js&logoColor=white)](https://nodejs.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=for-the-badge)](https://opensource.org/licenses/MIT)
[![Academic Project](https://img.shields.io/badge/Project-Academic%20%2F%20Second%20Year-orange?style=for-the-badge)](https://github.com/KiranRai02/Second_Year_Project)

A centralized, full-stack **Property Management System** built using the **MERN Stack** (MongoDB, Express.js, React.js, Node.js). The platform seamlessly connects **Customers**, **Sellers**, and **Administrators** through dedicated, role-based workflows for discovering, listing, booking, and managing real estate properties.

---

## 🎯 Project Objective

The primary objective of this project is to provide an all-in-one centralized platform that streamlines property discovery, listings, and bookings. By segregating roles into Customers, Sellers, and Administrators, the application demonstrates real-world enterprise software patterns including role-based access control (RBAC), map-based location queries, cloud asset management, and secure request-approval lifecycles.

---

## ✨ Features

### 👤 Customer Features
* **Authentication & Profiles:** Secure registration, login, and personal profile management with a dedicated Customer Dashboard.
* **Property Discovery:** Advanced multi-criteria search, category filtering, and location-based exploration.
* **Detailed Listings:** High-resolution image galleries, amenities checklist, maps, pricing, and seller contact information.
* **Booking Management:** Direct booking requests, booking history tracking, and status updates (Pending / Confirmed / Canceled).

### 🏠 Seller Features
* **Seller Onboarding:** Application portal to become verified property sellers, reviewed and vetted by Administrators.
* **Seller Dashboard:** Insights into property listings, booking inquiries, and listing performance.
* **Listing Management:** Create, update, and remove listings with comprehensive details (price, area, amenities, location coordinates).
* **Cloud Asset Upload:** Multi-image uploads via Cloudinary integrated with Multer.

### 🛡️ Admin Features
* **Admin Dashboard:** High-level platform statistics (total users, active sellers, approved listings, total bookings).
* **User & Role Management:** View, search, and manage registered users and access rights.
* **Seller Vetting:** Review pending seller applications; approve or reject applicant requests with notification workflows.
* **Property Moderation:** Review property submissions for quality and policy compliance before publishing live.
* **Platform Audit:** Monitor active listings and manage platform-wide transactions.

### 📍 Core Architectural Features
* **Role-Based Authorization (RBAC):** JWT tokens with custom middleware ensuring isolated route access for `Customer`, `Seller`, and `Admin`.
* **Map & Location Integration:** Leaflet / Mapbox interactive map integration for geographical property pinning and search.
* **Cloud Infrastructure:** Cloudinary for secure, optimized image hosting.
* **Responsive UI:** Fully responsive design adapting smoothly from mobile screens to desktop monitors.

---

## 🛠️ Tech Stack

| Domain | Technologies |
| :--- | :--- |
| **Frontend** | React.js (Vite), JavaScript (ES6+), React Router DOM, Axios, Leaflet / Mapbox, HTML5, CSS3 |
| **Backend** | Node.js, Express.js, JSON Web Tokens (JWT), bcryptjs, Multer, Cloudinary SDK |
| **Database** | MongoDB, Mongoose ODM |
| **Tools & DevOps** | Git & GitHub, VS Code, npm, Postman, dotenv |

---

## 📂 Project Structure

```text
Second_Year_Project/
│
├── client/                       # React Frontend
│   ├── public/                   # Static assets
│   ├── src/
│   │   ├── assets/               # Images, icons, and styling assets
│   │   ├── components/           # Reusable UI components (Navbar, Cards, Map, Modals)
│   │   ├── pages/                # Page views (Home, Dashboard, ListingDetails, Admin, Auth)
│   │   ├── api/                  # Axios configuration and API request modules
│   │   ├── App.jsx               # App routing and entry structure
│   │   └── App.css               # Global styles
│   ├── .gitignore
│   ├── package.json
│   └── package-lock.json
│
├── server/                       # Node.js Backend
│   ├── config/                   # MongoDB and Cloudinary configurations
│   ├── controllers/              # Business logic (auth, properties, bookings, admin, users)
│   ├── cron/                     # Scheduled background tasks
│   ├── models/                   # Mongoose Schemas (User, Property, Booking, Application)
│   ├── routes/                   # API Endpoints
│   ├── utils/                    # Helper functions (Cloudinary upload, tokens)
│   ├── server.js                 # Server entry point
│   ├── package.json
│   └── package-lock.json
│
└── README.md                     # Documentation
```

---

## ⚙️ Installation and Setup

Follow these steps to run the application on your local machine.

### Prerequisites
* Node.js (v16+ recommended)
* npm or yarn
* MongoDB Atlas account or local MongoDB instance
* Cloudinary account (for image upload)

### 1. Clone the Repository
```bash
git clone https://github.com/KiranRai02/Second_Year_Project.git
cd Second_Year_Project
```

### 2. Install Dependencies

**Install Frontend Dependencies:**
```bash
cd client
npm install
```

**Install Backend Dependencies:**
```bash
cd ../server
npm install
```

### 3. Configure Environment Variables

Create a `.env` file in the **server** directory:
```env
PORT=5000
MONGO_URI=mongodb+srv://your_username:your_password@cluster.mongodb.net/property_db?retryWrites=true&w=majority
JWT_SECRET=your_super_secret_jwt_key
JWT_EXPIRE=7d

CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

Create a `.env` file in the **client** directory:
```env
VITE_API_BASE_URL=http://localhost:5000/api
VITE_MAPBOX_TOKEN=your_mapbox_access_token # (if using Mapbox)
```

> ⚠️ **Security Warning:** Never upload `.env` files, passwords, API secrets, or database credentials to GitHub.

### 4. Running the Application

Run both the backend and frontend simultaneously in separate terminals:

**Start Backend Server:**
```bash
cd server
npm run dev
```

**Start Frontend Client:**
```bash
cd client
npm run dev
```
Open the local URL provided by Vite in your browser (typically `http://localhost:5173`).

---

## 🔒 Security & Best Practices

* **Authentication:** Stateless token-based auth using securely stored JSON Web Tokens (JWT).
* **Password Protection:** Secure password hashing and authentication handling.
* **RBAC (Role-Based Access Control):** Protected frontend routes and Express middleware restricting administrative functionalities.
* **Environment Safety:** Sensitive credentials isolated in `.env` files.

---

## 📡 API Architecture Overview

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| **POST** | `/api/auth/register` | Public | Register a new user |
| **POST** | `/api/auth/login` | Public | User authentication & token issue |
| **GET** | `/api/properties` | Public | Fetch all approved properties |
| **GET** | `/api/properties/:id` | Public | Fetch detailed property by ID |
| **POST** | `/api/properties` | Seller | Submit a new property listing |
| **POST** | `/api/bookings` | Customer | Request a property booking |
| **POST** | `/api/sellers/apply` | Customer | Apply to become a seller |
| **GET** | `/api/admin/applications` | Admin | Review seller applications |
| **PUT** | `/api/admin/applications/:id` | Admin | Approve / reject seller application |
| **PUT** | `/api/admin/properties/:id` | Admin | Approve / reject property listing |

---

## 👨‍💻 Author

**Kiran Rai**
* **GitHub:** [@KiranRai02](https://github.com/KiranRai02)
* **Project Repository:** [Second Year Project](https://github.com/KiranRai02/Second_Year_Project)
* **Project Type:** Academic / Second Year Project (Full-Stack Web Development)

---

## ⭐ Support

If you find this project interesting, feel free to explore the repository and give it a ⭐ on [GitHub](https://github.com/KiranRai02/Second_Year_Project)!
