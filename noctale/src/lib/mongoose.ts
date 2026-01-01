import mongoose from "mongoose";

let conn: typeof mongoose | null = null;

export async function connectDB() {
  if (conn) {
    console.log("Using existing MongoDB connection");
    return conn;
  }
  
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error("MONGODB_URI environment variable is missing. Please set it in your .env file.");
  }
  
  // Check if already connected
  if (mongoose.connection.readyState === 1) {
    console.log("MongoDB already connected");
    return mongoose;
  }
  
  console.log("Connecting to MongoDB...");
  
  try {
    conn = await mongoose.connect(uri, {
      dbName: "storybook",
      serverSelectionTimeoutMS: 10000, // 10 seconds timeout
      socketTimeoutMS: 45000, // 45 seconds socket timeout
      connectTimeoutMS: 10000, // 10 seconds connection timeout
      maxPoolSize: 10,
      retryWrites: true,
      w: "majority",
    });
    
    console.log("MongoDB connected successfully");
    return conn;
  } catch (error) {
    console.error("MongoDB connection error:", error);
    
    // Provide more helpful error messages
    if (error instanceof Error) {
      if (error.message.includes("ENOTFOUND") || error.message.includes("getaddrinfo")) {
        throw new Error(
          `MongoDB connection failed: Unable to resolve hostname. Please check your MONGODB_URI. Error: ${error.message}`
        );
      }
      if (error.message.includes("authentication failed")) {
        throw new Error(
          `MongoDB authentication failed: Please check your MongoDB credentials in MONGODB_URI. Error: ${error.message}`
        );
      }
      if (error.message.includes("timeout")) {
        throw new Error(
          `MongoDB connection timed out: The server did not respond. Please check if MongoDB is running and accessible. Error: ${error.message}`
        );
      }
    }
    
    throw new Error(`MongoDB connection failed: ${error instanceof Error ? error.message : String(error)}`);
  }
}

