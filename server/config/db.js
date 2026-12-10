const mongoose = require('mongoose');

/**
 * Connects to MongoDB Atlas using MONGODB_URI from environment variables.
 * Fails fast with a clear error message if URI is missing or connection fails.
 */
const connectDB = async () => {
  const uri = process.env.MONGODB_URI;

  if (!uri || uri.includes('<username>') || uri.includes('<password>')) {
    console.error(
      'FATAL: MONGODB_URI is not configured properly in server/.env. ' +
      'Please provide a valid MongoDB Atlas connection string.'
    );
    process.exit(1);
  }

  try {
    mongoose.set('strictQuery', true);
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 10000,
    });
    console.log(`MongoDB Atlas connected: ${conn.connection.host} (DB: ${conn.connection.name})`);
    return conn;
  } catch (error) {
    console.error(`MongoDB Atlas connection error: ${error.message}`);
    process.exit(1);
  }
};

module.exports = connectDB;
