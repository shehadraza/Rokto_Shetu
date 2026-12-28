\# ROKTO-SETU — Server



ROKTO-SETU is a blood donation application backend designed to connect blood donors with people who need blood. It provides APIs for authentication, donor management, donation requests, dashboard statistics, funding and an AI-powered blood donation assistant.



\## Features



\- Authentication and protected API routes

\- Role-based access for Admin, Donor and Volunteer

\- Donor search and management

\- Donation request creation and management

\- Donation request status management

\- Dashboard statistics

\- AI-powered blood donation chatbot

\- Funding and payment integration structure

\- MongoDB database integration

\- Environment-based configuration and validation

\- Input validation using Zod



\## Technology Stack



\- Node.js

\- Express.js

\- TypeScript

\- MongoDB

\- Mongoose

\- JSON Web Token (JWT)

\- Zod

\- Google Gemini API

\- SSLCommerz integration



\## Project Structure



```text

server/

├── data/

├── src/

│   ├── config/

│   ├── middlewares/

│   ├── modules/

│   │   ├── chatbot/

│   │   ├── dashboard/

│   │   ├── donation-request/

│   │   └── funding/

│   ├── routes/

│   ├── scripts/

│   ├── app.ts

│   └── server.ts

├── .env.example

├── .gitignore

├── package.json

├── package-lock.json

└── tsconfig.json

