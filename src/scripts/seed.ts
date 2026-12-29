import "dotenv/config";
import mongoose from "mongoose";
import { auth } from "../config/auth.js";
import { connectDB, mongoClient } from "../config/db.js";
import { User } from "../modules/user/user.model.js";

const DEV_PASSWORD = "Test1234!";

interface SeedUser {
  name: string;
  email: string;
  bloodGroup: "A+" | "A-" | "B+" | "B-" | "AB+" | "AB-" | "O+" | "O-";
  district: string;
  upazila: string;
  role: "donor" | "volunteer";
  status: "active" | "blocked";
}

const SEED_USERS: SeedUser[] = [
  {
    name: "Rafiqul Islam",
    email: "rafiq.donor@blooddrop.test",
    bloodGroup: "A+",
    district: "Dhaka",
    upazila: "Dhanmondi",
    role: "donor",
    status: "active",
  },
  {
    name: "Nusrat Jahan",
    email: "nusrat.donor@blooddrop.test",
    bloodGroup: "B+",
    district: "Cumilla",
    upazila: "Nangalkot",
    role: "donor",
    status: "active",
  },
  {
    name: "Tanvir Ahmed",
    email: "tanvir.donor@blooddrop.test",
    bloodGroup: "O+",
    district: "Chattogram",
    upazila: "Panchlaish",
    role: "donor",
    status: "active",
  },
  {
    name: "Farhana Akter",
    email: "farhana.donor@blooddrop.test",
    bloodGroup: "AB-",
    district: "Sylhet",
    upazila: "Sylhet Sadar",
    role: "donor",
    status: "active",
  },
  {
    name: "Mehedi Hasan",
    email: "mehedi.volunteer@blooddrop.test",
    bloodGroup: "O+",
    district: "Dhaka",
    upazila: "Mirpur",
    role: "volunteer",
    status: "active",
  },
  {
    name: "Sadia Rahman",
    email: "sadia.volunteer@blooddrop.test",
    bloodGroup: "A+",
    district: "Rajshahi",
    upazila: "Boalia",
    role: "volunteer",
    status: "active",
  },
];

async function seed() {
  await connectDB();

  console.log(`\nSeeding test users (password: ${DEV_PASSWORD})\n`);

  for (const user of SEED_USERS) {
    const existing = await User.findOne({ email: user.email }).lean();
    if (existing) {
      console.log(`- SKIPPED (exists): ${user.email} [${user.role}]`);
      continue;
    }

    await auth.api.signUpEmail({
      body: {
        name: user.name,
        email: user.email,
        password: DEV_PASSWORD,
        bloodGroup: user.bloodGroup,
        district: user.district,
        upazila: user.upazila,
      },
    });

    if (user.role !== "donor" || user.status !== "active") {
      await User.updateOne(
        { email: user.email },
        { $set: { role: user.role, status: user.status } }
      );
    }

    console.log(`+ CREATED: ${user.email} [${user.role}] (${user.bloodGroup}, ${user.district}/${user.upazila})`);
  }

  console.log("\nSeed complete.\n");
}

seed()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await Promise.allSettled([mongoose.disconnect(), mongoClient.close()]);
  });
