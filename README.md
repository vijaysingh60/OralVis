# OralVis Healthcare System

A MERN stack application for oral health screening with image annotation and PDF report generation.

## 🏗️ Project Structure

```
project/
├── backend/          # Node.js/Express backend
│   ├── models/       # MongoDB models
│   ├── routes/       # API routes
│   ├── middleware/   # Authentication middleware
│   ├── uploads/      # File storage (images, reports)
│   └── server.js     # Main server file
└── frontend/         # React/TypeScript frontend
    ├── src/
    │   ├── components/   # React components
    │   ├── contexts/     # React contexts
    │   └── hooks/        # Custom hooks
    └── public/           # Static assets
```

## 🚀 Quick Start

### Prerequisites
- Node.js (v14 or higher)
- MongoDB (local or Atlas)
- npm or yarn

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/vijaysingh60/OralVis.git
   cd project
   ```

2. **Install Backend Dependencies**
   ```bash
   cd backend
   npm install
   ```

3. **Install Frontend Dependencies**
   ```bash
   cd frontend
   npm install
   ```

4. **Set up Environment Variables**
   
   **Backend Environment:**
   ```bash
   # Copy the example environment file
   cp backend/env.example backend/.env
   
   # Edit backend/.env with your configuration
   nano backend/.env
   ```
   
   **Frontend Environment:**
   ```bash
   # Create frontend environment file
   echo "VITE_API_URL=http://localhost:5001" > frontend/.env
   
   # For production, update the URL:
   # echo "VITE_API_URL=https://your-backend-domain.com" > frontend/.env
   ```

5. **Configure MongoDB**
   - **Local MongoDB**: Start MongoDB service
   - **MongoDB Atlas**: Update `MONGODB_URI` in `.env`

### Running the Application

**Option 1: Run Both Services (Recommended)**
```bash
# Terminal 1 - Backend
cd backend
npm run dev

# Terminal 2 - Frontend
cd frontend
npm run dev
```

**Option 2: Run Individually**
```bash
# Backend only
cd backend && npm run dev

# Frontend only
cd frontend && npm run dev
```

### Access the Application
- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:5001

## 🔑 Test Credentials

### Patient Account
- **Email**: patient@example.com
- **Password**: password123

### Admin Account
- **Email**: admin@oralvis.com
- **Password**: admin123

## ✨ Features

### Patient Features
- 🔐 **Secure Authentication** - JWT-based login/registration
- 📸 **Multi-Image Upload** - Upload multiple dental images
- 📋 **Submission Management** - View submission history
- 📄 **PDF Reports** - Download generated reports

### Admin Features
- 🔐 **Admin Authentication** - Secure admin login
- 📊 **Dashboard** - View all patient submissions
- 🎨 **Image Annotation** - Annotate dental images with various tools
  - Rectangle, Circle, Line, Freehand drawing
  - Color-coded annotations for different problems
  - Undo/Redo functionality
- 📄 **PDF Generation** - Generate professional dental reports
- 👥 **Patient Management** - Review and manage submissions

### Technical Features
- 🖼️ **Image Processing** - Support for multiple image formats
- 📱 **Responsive Design** - Mobile-friendly interface
- 🎯 **Real-time Annotation** - Smooth drawing experience
- 📊 **PDF Reports** - Professional single-page reports
- 🔒 **Role-based Access** - Patient and Admin roles
- 💾 **Local Storage** - No cloud dependencies

## 🛠️ Technology Stack

### Backend
- **Node.js** - Runtime environment
- **Express.js** - Web framework
- **MongoDB** - Database
- **Mongoose** - ODM
- **JWT** - Authentication
- **Multer** - File uploads
- **PDFKit** - PDF generation
- **bcrypt** - Password hashing

### Frontend
- **React** - UI library
- **TypeScript** - Type safety
- **Vite** - Build tool
- **Tailwind CSS** - Styling
- **Axios** - HTTP client
- **React Router** - Navigation
- **Lucide React** - Icons

## 📁 API Endpoints

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `GET /api/auth/me` - Get current user

### Submissions
- `POST /api/submissions` - Create submission
- `GET /api/submissions/my` - Get user's submissions
- `GET /api/submissions/:id` - Get specific submission

### Admin
- `GET /api/admin/submissions` - Get all submissions
- `GET /api/admin/submissions/:id` - Get submission details
- `POST /api/admin/submissions/:id/annotate` - Save annotations
- `POST /api/admin/submissions/:id/report` - Generate PDF report

## 🎨 Annotation Tools

### Drawing Tools
- **Rectangle** - Draw rectangular annotations
- **Circle** - Draw circular annotations
- **Line** - Draw straight lines
- **Freehand** - Draw free-form annotations

### Problem Types
- **Inflamed** - Dark red (#8B0000)
- **Stains** - Red (#FF0000)
- **Malaligned** - Gold (#FFD700)
- **Attrition** - Light blue (#00BFFF)
- **Receded Gums** - Gray (#808080)
- **Crowns** - Pink (#FF69B4)

## 📄 PDF Report Features

- **Patient Information** - Name, ID, Email, Date
- **Dental Images** - Up to 3 images with annotations
- **Legend** - Color-coded problem types
- **Treatment Recommendations** - Based on annotations
- **Doctor's Notes** - Admin comments
- **Single Page Layout** - Professional format

## 🔧 Development

### Backend Development
```bash
cd backend
npm run dev          # Start with nodemon
npm start           # Start production server
npm run seed        # Seed database with test data
```

### Frontend Development
```bash
cd frontend
npm run dev         # Start development server
npm run build       # Build for production
npm run preview     # Preview production build
```

## 📦 Environment Variables

### Backend (.env)
```env
PORT=5001
MONGODB_URI=mongodb://localhost:27017/oralvis
JWT_SECRET=your_jwt_secret_here
JWT_EXPIRES_IN=7d
NODE_ENV=development
```

### Frontend (.env)
```env
# Backend API URL
VITE_API_URL=http://localhost:5001

# For production:
# VITE_API_URL=https://your-backend-domain.com
```

## 🚀 Deployment

### Backend Deployment
1. Set production environment variables
2. Build and start the server
3. Ensure MongoDB is accessible
4. Configure file upload directories

### Frontend Deployment
1. Build the React app: `npm run build`
2. Deploy the `dist/` folder to your hosting service
3. Configure API endpoints for production

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📝 License

This project is licensed under the MIT License.

## 🆘 Support

For support or questions, please contact the development team.

---

**OralVis Healthcare System** - Revolutionizing dental care through technology.
