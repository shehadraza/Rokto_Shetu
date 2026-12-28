# ROKTO-SETU — Blood Donation Platform

ROKTO-SETU is a full-stack blood donation platform that connects voluntary blood donors with people in need of blood. It helps users discover donors, create and manage blood donation requests, and coordinate donation activities through a centralized platform.

## Live Application

- **Live Website:** [Add your deployed frontend URL]
- **GitHub Repository:** https://github.com/shehadraza/Rokto_Shetu

## Project Purpose

The purpose of ROKTO-SETU is to make blood donation coordination easier, improve access to donor information, and encourage voluntary blood donation. The platform provides tools for donors, volunteers, and administrators to manage donation activities efficiently.

## Key Features

### User Authentication
- User registration and login.
- Secure authentication and protected routes.
- User profile and avatar management.
- Role-based access control.

### Donor Management
- Search donors by blood group and location.
- View donor information.
- Support for all eight blood groups.
- District and upazila-based donor search.

### Donation Requests
- Create blood donation requests.
- View and manage personal donation requests.
- Track donation request status.
- Manage pending, in-progress, completed, and canceled requests.

### Role-Based Dashboard
- Dedicated dashboards for Admin, Donor, and Volunteer.
- Dashboard statistics and activity summaries.
- Admin user management.
- Donation request management.

### Funding
- Funding interface.
- Payment integration structure with SSLCommerz.

### AI Blood Donation Assistant
- AI-powered chatbot for blood donation-related questions.
- Powered by Google Gemini API.

### Responsive Design
- Responsive interface for desktop, tablet, and mobile devices.
- Modern interface with interactive animations.

## User Roles

| Role | Responsibilities |
|---|---|
| Donor | Manage profile, search donors, create and manage donation requests. |
| Volunteer | View and manage donation-related activities. |
| Admin | Manage users, monitor donation requests, and oversee platform activities. |

## Technology Stack

### Frontend
- Next.js
- React
- TypeScript
- Tailwind CSS
- Framer Motion
- GSAP
- Lenis
- Lucide React
- Recharts
- React Markdown

### Backend
- Node.js
- Express.js
- TypeScript
- MongoDB
- Mongoose
- JSON Web Token (JWT)
- Zod

### Authentication and Integrations
- Better Auth
- MongoDB
- Google Gemini API
- SSLCommerz

## Project Structure

```text
Rokto_Shetu/
│
├── public/
│
├── src/
│   ├── app/
│   ├── components/
│   ├── hooks/
│   ├── lib/
│   └── ...
│
├── server/
│   ├── data/
│   ├── src/
│   │   ├── config/
│   │   ├── middlewares/
│   │   ├── modules/
│   │   │   ├── chatbot/
│   │   │   ├── dashboard/
│   │   │   ├── donation-request/
│   │   │   └── funding/
│   │   ├── routes/
│   │   ├── scripts/
│   │   ├── app.ts
│   │   └── server.ts
│   │
│   ├── .env.example
│   ├── package.json
│   └── tsconfig.json
│
├── package.json
├── package-lock.json
├── next.config.ts
├── tsconfig.json
└── README.md
```

## Getting Started

### Prerequisites

Make sure you have installed:

- Node.js
- npm
- MongoDB database (local or MongoDB Atlas)
- Google Gemini API key

### 1. Clone the Repository

```bash
git clone https://github.com/shehadraza/Rokto_Shetu.git
cd Rokto_Shetu
```

### 2. Install Frontend Dependencies

Run this command from the repository root:

```bash
npm install
```

### 3. Configure Frontend Environment

Create a `.env.local` file in the repository root.

Add the frontend environment variables required by the authentication and API configuration in the application source code.

Do not commit `.env.local` or expose private credentials.

### 4. Install Backend Dependencies

Open a terminal from the repository root:

```bash
cd server
npm install
```

### 5. Configure Backend Environment

Create your environment file using the example:

```bash
copy .env.example .env
```

Configure the following variables in `server/.env`:

| Variable | Description |
|---|---|
| NODE_ENV | Application environment |
| PORT | Backend server port (default: 5000) |
| MONGODB_URI | MongoDB connection string |
| CLIENT_URL | Frontend application URL |
| SERVER_URL | Backend application URL |
| GEMINI_API_KEY | Google Gemini API key |
| GEMINI_MODEL | Gemini model name |
| SSLCOMMERZ_STORE_ID | SSLCommerz store ID |
| SSLCOMMERZ_STORE_PASSWORD | SSLCommerz store password |
| SSLCOMMERZ_IS_LIVE | Payment mode: true or false |

Example local configuration:

```env
NODE_ENV=development
PORT=5000
MONGODB_URI=your_mongodb_connection_string
CLIENT_URL=http://localhost:3000
SERVER_URL=http://localhost:5000
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-2.5-flash
SSLCOMMERZ_STORE_ID=
SSLCOMMERZ_STORE_PASSWORD=
SSLCOMMERZ_IS_LIVE=false
```

Replace the example values with your own credentials. Never commit `.env` files or private API keys.

### 6. Run the Backend Server

From the `server` directory:

```bash
npm run dev
```

The backend API runs on:

```text
http://localhost:5000
```

### 7. Run the Frontend Application

Open another terminal from the repository root:

```bash
npm run dev
```

The frontend application runs on:

```text
http://localhost:3000
```

## Available Scripts

### Frontend

| Command | Description |
|---|---|
| `npm run dev` | Start the Next.js development server |
| `npm run build` | Build the production application |
| `npm run start` | Start the production server |
| `npm run lint` | Run ESLint |

### Backend

Run these commands from the `server` directory.

| Command | Description |
|---|---|
| `npm run dev` | Start the backend in development mode |
| `npm run build` | Compile TypeScript |
| `npm run start` | Start the compiled backend |
| `npm run typecheck` | Check TypeScript types |

## API Overview

The backend provides API functionality for:

- Authentication and authorization.
- User and donor management.
- Donor search.
- Donation request management.
- Dashboard statistics.
- AI chatbot responses.
- Funding and payment operations.
- Health checks.

The backend API uses environment-based configuration and validates incoming data using Zod.

## Security

- Private credentials are stored in environment variables.
- Protected API routes use authentication middleware.
- Role-based middleware restricts access to authorized users.
- Input validation is handled through Zod schemas.
- Environment files are excluded from version control.

## Development Notes

The frontend and backend are maintained in a single GitHub repository but have separate dependency configurations.

- Install frontend dependencies from the repository root.
- Install backend dependencies from the `server` directory.
- Run the frontend and backend in separate terminals.
- Configure the required environment variables before starting the applications.

## Author

**Shehad Raza**

Software Engineering Student | Full-Stack Developer

GitHub: https://github.com/shehadraza

## License

This project was developed as a blood donation platform project.
