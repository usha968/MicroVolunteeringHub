# Backend Testing Guide

## Test Sequence

### 1. Register Volunteer
```http
POST http://localhost:5000/auth/register
Content-Type: application/json

{
  "name": "Alice Volunteer",
  "email": "alice@volunteer.com",
  "password": "password123",
  "role": "VOLUNTEER",
  "skills": ["Writing", "Translation", "Design"]
}
```

### 2. Register NGO
```http
POST http://localhost:5000/auth/register
Content-Type: application/json

{
  "name": "Help Foundation",
  "email": "help@ngo.com",
  "password": "password123",
  "role": "NGO"
}
```

### 3. Login as NGO
```http
POST http://localhost:5000/auth/login
Content-Type: application/json

{
  "email": "help@ngo.com",
  "password": "password123"
}
```
**Save the token from response!**

### 4. Create Task (Use NGO token)
```http
POST http://localhost:5000/tasks
Authorization: Bearer <NGO_TOKEN>
Content-Type: application/json

{
  "title": "Translate Document",
  "description": "Translate a 2-page document from English to Spanish",
  "category": "Translation",
  "skillsRequired": ["Translation", "Spanish"],
  "estimatedTime": 30,
  "deadline": "2024-12-31T23:59:59Z"
}
```

### 5. Get All Available Tasks
```http
GET http://localhost:5000/tasks
```

### 6. Login as Volunteer
```http
POST http://localhost:5000/auth/login
Content-Type: application/json

{
  "email": "alice@volunteer.com",
  "password": "password123"
}
```
**Save the volunteer token!**

### 7. Accept Task (Use Volunteer token)
```http
PUT http://localhost:5000/tasks/1/accept
Authorization: Bearer <VOLUNTEER_TOKEN>
```

### 8. Start Task
```http
PUT http://localhost:5000/tasks/1/start
Authorization: Bearer <VOLUNTEER_TOKEN>
```

### 9. Submit Task
```http
PUT http://localhost:5000/tasks/1/submit
Authorization: Bearer <VOLUNTEER_TOKEN>
```

### 10. Review Task (Use NGO token)
```http
PUT http://localhost:5000/tasks/1/review
Authorization: Bearer <NGO_TOKEN>
Content-Type: application/json

{
  "action": "COMPLETED"
}
```

### 11. Get My Tasks (Volunteer)
```http
GET http://localhost:5000/tasks/my/all
Authorization: Bearer <VOLUNTEER_TOKEN>
```

### 12. Get Analytics
```http
GET http://localhost:5000/tasks/analytics/stats
```

### 13. Get User Profile
```http
GET http://localhost:5000/auth/profile
Authorization: Bearer <VOLUNTEER_TOKEN>
```

### 14. Update Profile
```http
PUT http://localhost:5000/auth/profile
Authorization: Bearer <VOLUNTEER_TOKEN>
Content-Type: application/json

{
  "name": "Alice Updated",
  "skills": ["Writing", "Translation", "Design", "Video Editing"]
}
```

### 15. Get All Volunteers
```http
GET http://localhost:5000/users/volunteers
```

### 16. Get All NGOs
```http
GET http://localhost:5000/users/ngos
```

### 17. Filter Tasks by Status
```http
GET http://localhost:5000/tasks?status=POSTED
```

### 18. Filter Tasks by Skills
```http
GET http://localhost:5000/tasks?skills=Translation,Writing
```

---

## Expected Results

✅ Volunteer can accept max 5 tasks per day  
✅ Only NGOs can create tasks  
✅ Only Volunteers can accept tasks  
✅ Task status follows proper flow  
✅ Analytics show correct counts  
✅ Profile updates work  
✅ Filters return correct results  

---

## Common Errors to Test

1. **Try accepting 6 tasks in one day** → Should get 429 error
2. **Try creating task as Volunteer** → Should get 403 error
3. **Try accepting already accepted task** → Should get 400 error
4. **Try submitting without starting** → Should get 403 error
5. **Try reviewing as Volunteer** → Should get 403 error

---

## Quick Test with cURL

```bash
# Register
curl -X POST http://localhost:5000/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Test User","email":"test@test.com","password":"pass123","role":"VOLUNTEER","skills":["Writing"]}'

# Login
curl -X POST http://localhost:5000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@test.com","password":"pass123"}'

# Get Tasks
curl http://localhost:5000/tasks
```
