const dns = require('dns');
const mongoose = require('mongoose');

dns.setServers(['8.8.8.8', '1.1.1.1']);

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI, {
      serverSelectionTimeoutMS: 10000,
    });
    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error('MongoDB Error:', error.message);
    console.error(
      'Server details:',
      [...(error.reason?.servers?.values() || [])].map((s) => ({
        addr: s.address,
        err: s.error?.message || s.error,
      }))
    );
    process.exit(1);
  }
};

module.exports = connectDB;