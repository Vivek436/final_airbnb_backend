import mongoose from "mongoose";

const connectDb = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("DB connected");
  } catch (error) {
    console.error("DB connection error:", error.message);
    // DB ke bina server chalane ka koi fayda nahi
    process.exit(1);
  }
};

export { connectDb };
