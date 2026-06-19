# EPR Solution — Backend API

A Node.js + Express REST API that handles contact form submissions for the EPR Solution landing page.
It stores inquiries in MongoDB Atlas and sends email notifications to the admin via Gmail SMTP.

---

## 📁 Project Structure

```
backend/
├── server.js          ← Express app entry point
├── routes/
│   └── contact.js     ← POST /api/contact handler
├── models/
│   └── Contact.js     ← Mongoose schema
├── .env.example       ← Environment variable template
├── package.json
└── README.md
```

---

## ⚙️ Prerequisites

- Node.js 18+ installed
- A MongoDB Atlas account (free tier)
- A Gmail account (for sending admin notifications)

---

## 🛠️ Step 1 — MongoDB Atlas Setup (Free Tier)

1. Go to [https://www.mongodb.com/cloud/atlas/register](https://www.mongodb.com/cloud/atlas/register) and create a free account.
2. Click **"Build a Database"** → choose **"M0 Free"** (shared cluster).
3. Select your preferred cloud provider & region → click **"Create"**.
4. Under **"Security Quickstart"**:
   - Create a database user with a username + password (save these!).
   - Under "Where would you like to connect from?" → choose **"Allow Access from Anywhere"** (or add `0.0.0.0/0` to the IP Access List).
5. Go to **"Database"** → Click **"Connect"** → **"Drivers"**.
6. Select **Node.js** driver → Copy the connection string. It looks like:
   ```
   mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
   ```
7. Replace `<password>` with your actual database password and add `/epr_db` before the `?`:
   ```
   mongodb+srv://myuser:mypassword@cluster0.xxxxx.mongodb.net/epr_db?retryWrites=true&w=majority
   ```
8. Paste this as `MONGODB_URI` in your `.env` file.

---

## 📧 Step 2 — Gmail App Password Setup

> ⚠️ You must use a **Gmail App Password**, NOT your regular Gmail password.

1. Go to [https://myaccount.google.com/security](https://myaccount.google.com/security).
2. Make sure **2-Step Verification** is **enabled** (required for App Passwords).
3. Search for **"App passwords"** in the search bar, or go directly to [https://myaccount.google.com/apppasswords](https://myaccount.google.com/apppasswords).
4. Select **"Mail"** from the app dropdown and click **"Generate"**.
5. Copy the **16-character password** shown (spaces don't matter).
6. Set `GMAIL_USER=yourname@gmail.com` and `GMAIL_APP_PASSWORD=xxxx xxxx xxxx xxxx` in your `.env`.

---

## 🔧 Step 3 — Local Development

```bash
# 1. Navigate to the backend folder
cd backend

# 2. Install dependencies
npm install

# 3. Copy the example env file and fill in your credentials
copy .env.example .env    # Windows
# OR
cp .env.example .env      # Mac/Linux

# 4. Edit .env with your actual credentials (see above steps)

# 5. Start the development server with auto-reload
npm run dev

# OR without nodemon (plain Node.js):
npm start
```

The API will be running at: `http://localhost:5000`

Test the health endpoint: [http://localhost:5000/api/health](http://localhost:5000/api/health)

---

## 🧪 Step 4 — Testing the API

Use curl or any REST client (Postman, Insomnia, Thunder Client):

```bash
curl -X POST http://localhost:5000/api/contact \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test User",
    "company": "Test Company",
    "phone": "9876543210",
    "email": "test@example.com",
    "city": "Delhi",
    "epr_category": "Plastic Waste",
    "message": "I need EPR registration for plastic packaging."
  }'
```

Expected response:
```json
{
  "success": true,
  "message": "Inquiry received! Our expert will contact you within 2 hours.",
  "id": "..."
}
```

---

## 🚀 Step 5 — Deploy on Render.com (Free Tier)

> Render.com free tier spins down after 15 minutes of inactivity and wakes up on the next request (~30–50 second cold start). Acceptable for a low-traffic landing page.

### Method A: Deploy from GitHub (Recommended)

1. Push your entire project (including `/backend`) to a GitHub repository.
2. Go to [https://dashboard.render.com](https://dashboard.render.com) → **"New"** → **"Web Service"**.
3. Connect your GitHub account and select the repository.
4. Configure the service:
   - **Name**: `epr-solution-api` (or any name)
   - **Root Directory**: `backend`  ← **Important!**
   - **Runtime**: `Node`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - **Plan**: Free
5. Click **"Advanced"** → **"Add Environment Variables"** and add ALL variables from your `.env` file:
   - `MONGODB_URI` → your Atlas connection string
   - `ADMIN_EMAIL` → your admin email
   - `GMAIL_USER` → your Gmail address
   - `GMAIL_APP_PASSWORD` → your 16-char app password
   - `FRONTEND_URL` → your Netlify/Vercel URL (add after frontend is deployed)
   - `NODE_ENV` → `production`
6. Click **"Create Web Service"**. Render will build and deploy.
7. Your API will be live at: `https://epr-solution-api.onrender.com` (or similar URL Render assigns).

### Update the Frontend

After getting your Render URL, open `js/script.js` in the frontend and update:

```js
// Change this line:
const API_URL = 'http://localhost:5000';

// To your Render URL:
const API_URL = 'https://epr-solution-api.onrender.com';
```

---

## 📋 API Endpoints

| Method | Endpoint        | Description                          |
|--------|-----------------|--------------------------------------|
| GET    | `/`             | Health check / welcome message       |
| GET    | `/api/health`   | Returns DB connection status         |
| POST   | `/api/contact`  | Submit contact/inquiry form          |

### POST `/api/contact` — Request Body

```json
{
  "name":         "string (required)",
  "company":      "string (optional)",
  "phone":        "string (required, 10-digit Indian mobile)",
  "email":        "string (required, valid email)",
  "city":         "string (optional)",
  "epr_category": "Plastic Waste | E-Waste | Battery | Tyre | All Categories",
  "message":      "string (optional)"
}
```

---

## 🔐 Security Notes

- Never commit your `.env` file to Git. It's listed in `.gitignore`.
- Use Gmail App Password — never your actual Gmail password.
- In production, restrict `CORS` to your frontend URL via `FRONTEND_URL` in `.env`.
- MongoDB Atlas IP allowlist should be set to `0.0.0.0/0` only if required (Render uses dynamic IPs).

---

## 📞 Support

For questions about this setup, contact the development team.
