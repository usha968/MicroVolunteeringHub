# Micro Volunteering Hub - Backend API Documentation

## Base URL
```
http://localhost:5000
```

---

## Authentication Endpoints

### 1. Register User
**POST** `/auth/register`

**Body:**
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "password123",
  "role": "VOLUNTEER",
  "skills": ["Writing", "Translation"]
}
```

**Response:**
```json
{
  "message": "User registered successfully",
  "user": {
    "id": 1,
    "email": "john@example.com",
    "role": "VOLUNTEER"
  }
}
```

### 2. Login
**POST** `/auth/login`

**Body:**
```json
{
  "email": "john@example.com",
  "password": "password123"
}
```

**Response:**
```json
{
  "message": "Login successful",
  "token": "jwt_token_here",
  "user": {
    "id": 1,
    "name": "John Doe",
    "role": "VOLUNTEER"
  }
}
```

### 3. Get User Profile
**GET** `/auth/profile`

**Headers:**
```
Authorization: Bearer <token>
```

**Response:**
```json
{
  "id": 1,
  "name": "John Doe",
  "email": "john@example.com",
  "role": "VOLUNTEER",
  "skills": ["Writing", "Translation"]
}
```

### 4. Update User Profile
**PUT** `/auth/profile`

**Headers:**
```
Authorization: Bearer <token>
```

**Body:**
```json
{
  "name": "John Updated",
  "skills": ["Writing", "Translation", "Design"]
}
```

---

## Task Endpoints

### 5. Create Task (NGO Only)
**POST** `/tasks`

**Headers:**
```
Authorization: Bearer <token>
```

**Body:**
```json
{
  "title": "Translate Document",
  "description": "Translate a 2-page document from English to Spanish",
  "category": "Translation",
  "skillsRequired": ["Translation", "Spanish"],
  "estimatedTime": 30,
  "deadline": "2024-12-31T23:59:59Z"
}
```

### 6. Get All Tasks
**GET** `/tasks`

**Query Parameters:**
- `status` - Filter by status (POSTED, ACCEPTED, etc.)
- `category` - Filter by category
- `skills` - Comma-separated skills (e.g., "Writing,Design")

**Example:**
```
GET /tasks?status=POSTED&category=Translation
```

### 7. Get Single Task
**GET** `/tasks/:id`

**Example:**
```
GET /tasks/1
```

### 8. Get My Tasks
**GET** `/tasks/my/all`

**Headers:**
```
Authorization: Bearer <token>
```

Returns tasks created by NGO or assigned to Volunteer.

### 9. Accept Task (Volunteer Only)
**PUT** `/tasks/:id/accept`

**Headers:**
```
Authorization: Bearer <token>
```

**Note:** Limited to 5 tasks per day per volunteer.

### 10. Start Task (Volunteer Only)
**PUT** `/tasks/:id/start`

**Headers:**
```
Authorization: Bearer <token>
```

### 11. Submit Task (Volunteer Only)
**PUT** `/tasks/:id/submit`

**Headers:**
```
Authorization: Bearer <token>
```

### 12. Review Task (NGO Only)
**PUT** `/tasks/:id/review`

**Headers:**
```
Authorization: Bearer <token>
```

**Body:**
```json
{
  "action": "COMPLETED"
}
```

**Actions:** `COMPLETED` or `REJECTED`

### 13. Get Analytics
**GET** `/tasks/analytics/stats`

**Response:**
```json
{
  "totalTasksCompleted": 45,
  "activeVolunteers": 12,
  "avgCompletionTime": 35
}
```

---

## User Endpoints

### 14. Get All Volunteers
**GET** `/users/volunteers`

**Response:**
```json
[
  {
    "id": 1,
    "name": "John Doe",
    "email": "john@example.com",
    "skills": ["Writing", "Translation"]
  }
]
```

### 15. Get All NGOs
**GET** `/users/ngos`

**Response:**
```json
[
  {
    "id": 2,
    "name": "Help Foundation",
    "email": "help@ngo.com"
  }
]
```

---

## Task Status Flow

```
POSTED → ACCEPTED → IN_PROGRESS → SUBMITTED → COMPLETED/REJECTED
```

---

## User Roles

- **VOLUNTEER** - Can accept and complete tasks
- **NGO** - Can create and review tasks
- **ADMIN** - Full access (future use)

---

## Anti-Abuse Features

1. **Daily Task Limit:** Volunteers can accept max 5 tasks per day
2. **Task Status Validation:** Ensures proper workflow
3. **Role-Based Access:** Strict permission checks

---

## Error Responses

**400 Bad Request:**
```json
{
  "message": "Task not available"
}
```

**401 Unauthorized:**
```json
{
  "message": "Invalid token"
}
```

**403 Forbidden:**
```json
{
  "message": "Only NGOs can create tasks"
}
```

**429 Too Many Requests:**
```json
{
  "message": "Daily task limit reached (5 tasks/day)"
}
```

**500 Internal Server Error:**
```json
{
  "error": "Error message"
}
```
