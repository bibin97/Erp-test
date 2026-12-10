require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');

const seedSuperAdmin = async () => {
  await connectDB();

  const email = (process.env.SUPER_ADMIN_EMAIL || '').toLowerCase().trim();
  const password = process.env.SUPER_ADMIN_PASSWORD;
  const fullName = process.env.SUPER_ADMIN_NAME || 'System Super Admin';
  const employeeId = (process.env.SUPER_ADMIN_EMPLOYEE_ID || 'EMP-0001').toUpperCase().trim();
  const phone = process.env.SUPER_ADMIN_PHONE || '+10000000000';
  const department = process.env.SUPER_ADMIN_DEPARTMENT || 'Administration';
  const designation = process.env.SUPER_ADMIN_DESIGNATION || 'Super Administrator';

  if (!email || !password) {
    console.error('SUPER_ADMIN_EMAIL and SUPER_ADMIN_PASSWORD must be set in server/.env');
    await mongoose.connection.close();
    process.exit(1);
  }

  try {
    const existing = await User.findOne({
      $or: [{ isInitialSuperAdmin: true }, { email }],
    });

    if (existing) {
      console.log(`Initial Super Admin already exists (${existing.email}). Seed skipped safely.`);
      await mongoose.connection.close();
      process.exit(0);
    }

    const admin = await User.create({
      fullName,
      employeeId,
      email,
      password,
      phone,
      department,
      designation,
      role: 'super_admin',
      status: 'active',
      isInitialSuperAdmin: true,
    });

    console.log(`Initial Super Admin seeded successfully: ${admin.email} (${admin.employeeId})`);
    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error('Error seeding Super Admin:', error.message);
    await mongoose.connection.close();
    process.exit(1);
  }
};

seedSuperAdmin();
