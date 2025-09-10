import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import User from './models/User.js';

dotenv.config();

const seedUsers = async () => {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/oralvis_healthcare');
    console.log('Connected to MongoDB');

    // Clear existing users
    await User.deleteMany({});
    console.log('Cleared existing users');

    // Create test users
    const users = [
      {
        name: 'Test Patient',
        email: 'patient@example.com',
        password: 'password123',
        role: 'patient',
        patientId: 'PAT001'
      },
      {
        name: 'Test Admin',
        email: 'admin@example.com',
        password: 'admin123',
        role: 'admin'
      },
      {
        name: 'John Doe',
        email: 'john@example.com',
        password: 'password123',
        role: 'patient',
        patientId: 'PAT002'
      },
      {
        name: 'Dr. Smith',
        email: 'doctor@example.com',
        password: 'admin123',
        role: 'admin'
      }
    ];

    for (const userData of users) {
      const user = new User(userData);
      await user.save();
      console.log(`Created ${user.role}: ${user.email}`);
    }

    console.log('\n✅ Seed data created successfully!');
    console.log('\nTest credentials:');
    console.log('Patient: patient@example.com / password123');
    console.log('Admin: admin@example.com / admin123');
    console.log('Patient: john@example.com / password123');
    console.log('Admin: doctor@example.com / admin123');

  } catch (error) {
    console.error('Error seeding data:', error);
  } finally {
    await mongoose.disconnect();
    console.log('\nDisconnected from MongoDB');
  }
};

seedUsers();

