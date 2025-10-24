# Student Feedback System - Complete Docker Project

## Project Structure

```
feedback-system/
├── docker-compose.yml
├── .env.example
├── README.md
├── backend/
│   ├── Dockerfile
│   ├── .dockerignore
│   ├── package.json
│   ├── server.js  <!-- backend entrypoint: `backend/server.js` -->
│   ├── config/
│   │   └── db.js
│   ├── middleware/
│   │   ├── auth.js
│   │   └── validation.js
│   ├── routes/
│   │   ├── auth.js
│   │   ├── subjects.js
│   │   └── feedback.js
│   └── utils/
│       └── logger.js
├── frontend/
│   ├── Dockerfile
│   ├── nginx.conf
│   ├── index.html
│   ├── login.html
│   ├── student-dashboard.html
│   ├── faculty-dashboard.html
│   ├── admin-dashboard.html
│   ├── css/
│   │   └── styles.css
│   └── js/
│       ├── api.js
│       ├── auth.js
│       ├── student.js
│       ├── faculty.js
│       └── admin.js
└── database/
    ├── Dockerfile
    └── init.sql
```

## Technology Stack

### Backend
- **Node.js** with Express.js
- **MySQL2** for database connections
- **JWT** for authentication
- **bcrypt** for password hashing
- **express-validator** for input validation
- **winston** for logging
- **dotenv** for environment configuration
- **cors** for cross-origin requests

### Frontend
- **HTML5/CSS3/JavaScript**
- **Nginx** as web server
- **Chart.js** for data visualization
- **Fetch API** for backend communication

### Database
- **MySQL 8.0**

### DevOps
- **Docker** for containerization
- **Docker Compose** for orchestration

## Features

### For Students
- Register and login
- Submit feedback for subjects
- View own feedback history
- Rate subjects (1-5 stars)
- Add suggestions/comments

### For Faculty
- Login to view feedback
- Filter feedback by subject
- View detailed student comments
- Analyze rating trends
- Export feedback data

### For Admins
- Manage subjects (Add/Remove)
- View all users
- Monitor system statistics
- Generate comprehensive reports
- Manage user accounts

## Security Features
- JWT-based authentication
- Password hashing with bcrypt
- Role-based access control
- Input validation and sanitization
- SQL injection prevention
- CORS configuration
- Environment-based secrets

## Docker Configuration

### Services
1. **MySQL Database** (Port: 3306)
2. **Backend API** (Port: 5000)
3. **Frontend Web Server** (Port: 80)

### Volumes
- MySQL data persistence
- Nginx configuration

### Networks
- Custom bridge network for inter-service communication

## Quick Start

```bash
# Clone the repository
git clone <repository-url>
cd feedback-system

# Copy environment file
cp .env.example .env

# Edit .env with your configuration
nano .env

# Build and start all services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down

# Stop and remove volumes
docker-compose down -v
```

## API Endpoints

### Authentication
- POST `/api/auth/register` - Register new user
- POST `/api/auth/login` - User login

### Subjects
- GET `/api/subjects` - Get all subjects
- POST `/api/subjects` - Create subject (Faculty/Admin) — faculty-created subjects are marked with `created_by`
- DELETE `/api/subjects/:id` - Delete subject (Faculty can delete their own created subjects; Admin can delete any)

### Feedback
- POST `/api/feedback` - Submit feedback (Student only)
- GET `/api/feedback` - Get all feedback (Faculty/Admin)
- GET `/api/feedback/summary` - Get subject-wise summary
- GET `/api/feedback/student/:id` - Get student's feedback

## Environment Variables

```env
# Database
DB_HOST=mysql
DB_USER=root
DB_PASS=yourpassword
DB_NAME=feedback_system

# Application
PORT=5000
NODE_ENV=production
JWT_SECRET=your-secret-key-here
JWT_EXPIRE=7d

# CORS
FRONTEND_URL=http://localhost
```

## Default Admin Credentials

```
Email: admin@college.com
Password: admin123
```

**Note:** Change these credentials after first login!

## Development vs Production

### Development
```bash
docker-compose up
```

### Production
```bash
docker-compose -f docker-compose.yml -f docker-compose.prod.yml up -d
```

## Monitoring

### View Container Status
```bash
docker-compose ps
```

### Check Logs
```bash
docker-compose logs backend
docker-compose logs frontend
docker-compose logs mysql
```

### Database Backup
```bash
docker-compose exec mysql mysqldump -u root -p feedback_system > backup.sql
```

## Troubleshooting

### Backend can't connect to MySQL
- Wait for MySQL to fully initialize
- Check database credentials in .env
- Ensure mysql service is running

### Frontend can't reach backend
- Verify backend is running on port 5000
- Check CORS configuration
- Ensure network connectivity

### Port already in use
- Change port mappings in docker-compose.yml
- Stop conflicting services

## License
MIT License
