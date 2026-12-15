
import dotenv from "dotenv";
import mongoose from "mongoose";

dotenv.config({ path: ".env.atlas" });

const uri = process.env.MONGODB_URI;

async function testAtlasConnection(): Promise<void> {
  if (!uri) {
    throw new Error("MONGODB_URI is missing from .env.atlas");
  }

  const databaseName = decodeURIComponent(
    new URL(uri).pathname.replace(/^\/+/, ""),
  );

  if (databaseName !== "stayse_properties") {
    throw new Error(
      `Expected database stayse_properties, received: ${databaseName || "(empty)"}`,
    );
  }

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 10000,
    });

    await mongoose.connection.db?.admin().ping();

    console.log("Successfully connected to MongoDB Atlas!");
    console.log(`Database: ${mongoose.connection.name}`);
    console.log(`Host: ${mongoose.connection.host}`);
  } finally {
    await mongoose.disconnect();
  }
}

testAtlasConnection().catch((error: unknown) => {
  console.error("Atlas connection failed:");

  if (error instanceof Error) {
    console.error(error.message);
  } else {
    console.error(error);
  }

  process.exitCode = 1;
});
