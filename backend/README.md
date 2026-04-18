# Micro Volunteering Hub - Backend

Complete backend API for the Micro Volunteering Hub platform.

## Features Implemented

✅ User Authentication (Register/Login with JWT)  
✅ User Profile Management  
✅ Task CRUD Operations  
✅ Task Lifecycle Management (POSTED → COMPLETED)  
✅ Role-Based Access Control (VOLUNTEER, NGO, ADMIN)  
✅ Skills-Based Task Filtering  
✅ Anti-Abuse Mechanisms (Daily task limits)  
✅ Analytics Dashboard Data  
✅ Task Search & Filters  

## Tech Stack

- **Node.js** + **Express.js**
- **PostgreSQL** (Database)
- **Prisma ORM**
- **JWT** (Authentication)
- **bcrypt** (Password Hashing)

## Setup Instructions

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Create `.env` file:
```env
DATABASE_URL="postgresql://postgres:password@localhost:5433/micro_volunteering"
JWT_SECRET="your_secret_key"
```

### 3. Run Database Migrations
```bash
npx prisma migrate dev
```

### 4. Start Server
```bash
node index.js
```

Server runs on: `http://localhost:5000`

## API Endpoints

See [API_DOCUMENTATION.md](./API_DOCUMENTATION.md) for complete API reference.

### Quick Overview:

**Auth:**
- POST `/auth/register` - Register user
- POST `/auth/login` - Login user
- GET `/auth/profile` - Get profile
- PUT `/auth/profile` - Update profile

**Tasks:**
- GET `/tasks` - Get all tasks (with filters)
- GET `/tasks/:id` - Get single task
- GET `/tasks/my/all` - Get my tasks
- POST `/tasks` - Create task (NGO)
- PUT `/tasks/:id/accept` - Accept task (Volunteer)
- PUT `/tasks/:id/start` - Start task
- PUT `/tasks/:id/submit` - Submit task
- PUT `/tasks/:id/review` - Review task (NGO)
- GET `/tasks/analytics/stats` - Get analytics

**Users:**
- GET `/users/volunteers` - List volunteers
- GET `/users/ngos` - List NGOs

## Database Schema

### User Model
- id, name, email, password, role
- skills (array)
- tasksAcceptedToday, lastAcceptedDate
- createdAt

### Task Model
- id, title, description, category
- skillsRequired (array), estimatedTime, deadline
- status, createdBy, assignedTo
- acceptedAt, submittedAt, completedAt, createdAt

## Testing with Postman/Thunder Client

1. Register a VOLUNTEER user
2. Register an NGO user
3. Login as NGO → Create tasks
4. Login as VOLUNTEER → Accept & complete tasks
5. Check analytics endpoint

## Project Structure

```
backend/
├── middlewares/
│   └── authMiddleware.js
├── prisma/
│   ├── schema.prisma
│   └── migrations/
├── routes/
│   ├── auth.js
│   ├── task.js
│   └── user.js
├── .env
├── index.js
└── package.json
```

## Next Steps (Frontend Integration)

The backend is complete and ready for frontend integration. Frontend should:
- Implement login/register pages
- Create task browsing interface
- Build volunteer/NGO dashboards
- Add task management UI
- Display analytics

---

**Backend Status:** ✅ COMPLETE
