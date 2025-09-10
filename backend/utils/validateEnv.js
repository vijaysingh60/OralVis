import dotenv from 'dotenv';

dotenv.config();

const requiredEnvVars = [
  'JWT_SECRET',
  'JWT_EXPIRES_IN'
];

const optionalEnvVars = {
  'MONGODB_URI': 'mongodb://localhost:27017/oralvis_healthcare',
  'PORT': '5001',
  'NODE_ENV': 'development',
  'FRONTEND_URL': 'http://localhost:5173'
};

// Validate required environment variables
const missingVars = requiredEnvVars.filter(varName => !process.env[varName]);

if (missingVars.length > 0) {
  console.warn('⚠️  Missing required environment variables:', missingVars.join(', '));
  console.warn('💡 Using fallback values. For production, set these in your .env file');
}

// Set default values for optional variables
Object.entries(optionalEnvVars).forEach(([key, defaultValue]) => {
  if (!process.env[key]) {
    process.env[key] = defaultValue;
    console.log(`🔧 Set ${key}=${defaultValue} (default)`);
  }
});

// Validate JWT secret strength
if (process.env.JWT_SECRET && process.env.JWT_SECRET.length < 32) {
  console.warn('⚠️  JWT_SECRET should be at least 32 characters long for security');
}

export const validateEnvironment = () => {
  console.log('✅ Environment validation completed');
  console.log(`🔧 Server will run on port: ${process.env.PORT}`);
  console.log(`🗄️  Database: ${process.env.MONGODB_URI}`);
  console.log(`🔐 JWT expires in: ${process.env.JWT_EXPIRES_IN}`);
  console.log(`🌐 Frontend URL: ${process.env.FRONTEND_URL}`);
};

export default {
  validateEnvironment
};

