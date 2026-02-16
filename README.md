# Secure API Gateway - Submission

Technical Coding Round Task for Intellifer Systems.

### Project Overview
This is a NodeJS and Express based API gateway that handles authentication, rate limiting, and logging.

### How to set up
1. Install dependencies:
   npm install
2. Database:
   - Make sure MySQL is running.
   - Create a database called `api_gateway`.
   - Run the code in `schema.sql` to create the tables.
3. Config:
   - Open the `.env` file and put in your DB credentials (host, user, pass).

### How to run
Run the following to start the server:
npm start
- API Base & Dashboard: http://localhost:3000

### Notes on Implementation
- Rate limiting: I've implemented this manually without using any extra libraries. It checks the `logs` table in the database to count requests per user (limit set to 100/hr).
- Authentication: Custom JWT authentication is used to protect the secure routes.
- Logging: Every API request is logged to the database so it can be seen on the dashboard.
- Dashboard: A simple HTML dashboard to view the total request count and recent logs history.
