# MediSync Login Credentials & Setup Guide

## 🏗️ System Architecture

**MediSync** is a comprehensive healthcare management system with role-based interfaces:

- **🌐 Web App** (`/web` folder): **Admin Management Interface** - Full system management, user control, analytics
- **📱 Mobile App** (`/mobile` folder): **Patient & Doctor Interface** - Appointment booking, queue management, consultations
- **⚙️ Backend** (`/backend` folder): **API Server** - Handles all business logic and database operations

## 🚀 Quick Start

### 1. Database Setup
```bash
# Navigate to backend directory
cd Medisync/backend

# Install dependencies
npm install

# Set up your PostgreSQL database
# Update database connection in src/config/database.ts

# Run the database schema
psql -U your_username -d your_database -f medisync.sql
```

### 2. Backend Setup
```bash
# Start the backend server
npm run dev

# Server will run on http://localhost:3000
```

### 3. Mobile App Setup (Patients & Doctors)
```bash
# Navigate to mobile directory
cd Medisync/mobile

# Install dependencies
npm install

# Start Expo development server
npx expo start

# Use Expo Go app on your phone to scan QR code
```

### 4. Web Admin Setup (System Administrators)
```bash
# Navigate to web directory
cd Medisync/web

# Install dependencies
npm install

# Start development server
npm run dev

# Web app will run on http://localhost:5173
# Access via browser for admin management
```

## 🔑 Login Credentials

### **Admin User** (Web Interface - Management Information System)
- **Email:** `admin@medisync.com`
- **Password:** `password123`
- **Role:** ADMIN
- **Access:** Full system management, user management, reports, system settings
- **Interface:** Web browser (localhost:5173)

### **Doctor Users** (Mobile App - Doctor Interface)

#### Dr. John Smith (Cardiologist)
- **Email:** `dr.smith@medisync.com`
- **Password:** `password123`
- **Specialization:** Cardiology
- **License:** MD12345
- **Access:** Patient management, appointments, queue management, medical records
- **Interface:** Mobile app (Expo)

#### Dr. Sarah Johnson (Pediatrician)
- **Email:** `dr.johnson@medisync.com`
- **Password:** `password123`
- **Specialization:** Pediatrics
- **License:** MD12346
- **Access:** Child patient management, pediatric appointments
- **Interface:** Mobile app (Expo)

#### Dr. Michael Wilson (General Medicine)
- **Email:** `dr.wilson@medisync.com`
- **Password:** `password123`
- **Specialization:** General Medicine
- **License:** MD12347
- **Access:** Family medicine, general consultations
- **Interface:** Mobile app (Expo)

### **Patient Users** (Mobile App - Patient Interface)

#### Alice Brown
- **Email:** `patient1@medisync.com`
- **Password:** `password123`
- **Gender:** Female
- **Date of Birth:** 1990-05-15
- **Access:** Book appointments, view medical records, chat with doctors
- **Interface:** Mobile app (Expo)

#### Bob Davis
- **Email:** `patient2@medisync.com`
- **Password:** `password123`
- **Gender:** Male
- **Date of Birth:** 1985-08-22
- **Access:** Schedule consultations, manage appointments
- **Interface:** Mobile app (Expo)

#### Carol Miller
- **Email:** `patient3@medisync.com`
- **Password:** `password123`
- **Gender:** Female
- **Date of Birth:** 1992-12-10
- **Access:** Healthcare services, appointment booking
- **Interface:** Mobile app (Expo)

## 📱 Mobile App Features by Role

### **Patient Interface** (Mobile App)
- Book appointments with doctors
- View appointment history
- Access medical records
- Real-time chat with healthcare providers
- Queue status updates
- Health tips and reminders

### **Doctor Interface** (Mobile App)
- View patient queue
- Manage appointments
- Update patient status
- Access patient medical records
- Schedule management
- Consultation notes

## 💻 Web Admin Dashboard Features (Browser Interface)

### **System Overview**
- Total users, doctors, patients count
- Appointment statistics
- System health monitoring
- Real-time data visualization

### **User Management**
- Add/edit/delete users
- Role assignment
- Account activation/deactivation
- User activity monitoring

### **Doctor Management**
- Specialization management
- Schedule configuration
- License verification
- Performance metrics

### **Reports & Analytics**
- Appointment analytics
- User activity reports
- System usage statistics
- Performance metrics

### **System Settings**
- Database configuration
- API settings
- Notification preferences
- Backup management

## 🔧 Configuration

### **Database Connection**
Update `Medisync/backend/src/config/database.ts`:
```typescript
export const dbConfig = {
  host: 'localhost',
  port: 5432,
  database: 'medisync',
  user: 'your_username',
  password: 'your_password',
};
```

### **API URLs**
Update mobile app API configuration in `Medisync/mobile/src/context/AuthContext.tsx`:
```typescript
const API_URL = 'http://YOUR_COMPUTER_IP:3000/api/auth';
```

### **Environment Variables**
Create `.env` file in backend directory:
```env
DB_HOST=localhost
DB_PORT=5432
DB_NAME=medisync
DB_USER=your_username
DB_PASSWORD=your_password
JWT_SECRET=your_jwt_secret_key
PORT=3000
```

## 🚨 Security Notes

- **Default Password:** All sample users have password `password123`
- **Production:** Change all passwords immediately in production
- **JWT Secret:** Use a strong, unique JWT secret in production
- **Database:** Use strong database passwords and restrict access
- **HTTPS:** Enable HTTPS in production environments

## 📋 Testing Scenarios

### **Admin Testing** (Web Browser)
1. Open browser and go to `http://localhost:5173`
2. Login with admin credentials
3. View system overview dashboard
4. Navigate to user management
5. Check system health status

### **Doctor Testing** (Mobile App)
1. Open Expo Go app on your phone
2. Scan QR code from mobile development server
3. Login with doctor credentials
4. View patient queue
5. Manage appointments
6. Update patient status

### **Patient Testing** (Mobile App)
1. Open Expo Go app on your phone
2. Scan QR code from mobile development server
3. Login with patient credentials
4. Book new appointment
5. View appointment history
6. Check queue status

## 🆘 Troubleshooting

### **Common Issues**
- **Database Connection:** Check PostgreSQL service and credentials
- **API Errors:** Verify backend server is running and accessible
- **Mobile App:** Ensure correct IP address in API configuration
- **Authentication:** Check JWT secret and token expiration
- **Web Admin:** Ensure web server is running on port 5173

### **Support**
- Check console logs for detailed error messages
- Verify all dependencies are installed
- Ensure database schema is properly loaded
- Check network connectivity between services

## 🔄 Updates & Maintenance

- Regularly update dependencies
- Monitor system performance
- Backup database regularly
- Review and update security settings
- Monitor user activity and system logs

## 📱 Mobile Development Notes

- **Expo Go App:** Required for testing mobile app on physical devices
- **Network Access:** Mobile devices need to access your computer's IP address
- **API Testing:** Use real devices or simulators for full functionality testing
- **Push Notifications:** Configure Expo push tokens for real-time updates
