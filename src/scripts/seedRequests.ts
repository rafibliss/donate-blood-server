import "dotenv/config";
import mongoose from "mongoose";
import { User } from "../modules/user/user.model.js";
import {
  DonationRequest,
  type DonationStatus,
} from "../modules/donationRequest/donationRequest.model.js";

interface SeedTemplate {
  recipientName: string;
  recipientDistrict: string;
  recipientUpazila: string;
  hospitalName: string;
  fullAddressLine: string;
  bloodGroup: "A+" | "A-" | "B+" | "B-" | "AB+" | "AB-" | "O+" | "O-";
  donationDate: string;
  donationTime: string;
  requestMessage: string;
  status: DonationStatus;
}

const SEED_REQUESTS: SeedTemplate[] = [
  {
    recipientName: "Kamrul Hasan",
    recipientDistrict: "Dhaka",
    recipientUpazila: "Dhanmondi",
    hospitalName: "Dhaka Medical College Hospital",
    fullAddressLine: "Ward 204, Secretariat Rd, Shahbagh, Dhaka 1000",
    bloodGroup: "A+",
    donationDate: "2027-01-05",
    donationTime: "10:00",
    requestMessage: "Urgent requirement for scheduled orthopedic surgery.",
    status: "pending",
  },
  {
    recipientName: "Nusrat Jahan",
    recipientDistrict: "Chattogram",
    recipientUpazila: "Panchlaish",
    hospitalName: "Chattogram Medical College Hospital",
    fullAddressLine: "Medicine Ward 13, K.B. Fazlul Kader Rd, Chattogram 4203",
    bloodGroup: "O+",
    donationDate: "2027-01-06",
    donationTime: "11:30",
    requestMessage: "Patient needs 1 bag of O+ blood for severe anemia treatment.",
    status: "pending",
  },
  {
    recipientName: "Tanvir Ahmed",
    recipientDistrict: "Cumilla",
    recipientUpazila: "Cumilla Sadar",
    hospitalName: "Cumilla Medical College Hospital",
    fullAddressLine: "Surgery Unit 2, Kuchaitoli, Cumilla 3500",
    bloodGroup: "B+",
    donationDate: "2027-01-07",
    donationTime: "09:00",
    requestMessage: "Needed before morning operation. Please contact upon arrival.",
    status: "pending",
  },
  {
    recipientName: "Farhana Akter",
    recipientDistrict: "Sylhet",
    recipientUpazila: "Sylhet Sadar",
    hospitalName: "Sylhet MAG Osmani Medical College Hospital",
    fullAddressLine: "Gynae Ward 3, Kajolshah, Sylhet 3100",
    bloodGroup: "AB+",
    donationDate: "2027-01-08",
    donationTime: "14:00",
    requestMessage: "Emergency maternity care requirement at Osmani Medical.",
    status: "pending",
  },
  {
    recipientName: "Sajjad Hossain",
    recipientDistrict: "Dhaka",
    recipientUpazila: "Mirpur",
    hospitalName: "National Institute of Cardiovascular Diseases",
    fullAddressLine: "Bed 18, Sher-e-Bangla Nagar, Dhaka 1207",
    bloodGroup: "O-",
    donationDate: "2027-01-09",
    donationTime: "08:30",
    requestMessage: "Rare O- blood needed urgently for cardiac procedure.",
    status: "pending",
  },
  {
    recipientName: "Marium Begum",
    recipientDistrict: "Chattogram",
    recipientUpazila: "Kotwali",
    hospitalName: "Chattogram General Hospital",
    fullAddressLine: "Female Ward 1, Anderkilla, Chattogram 4000",
    bloodGroup: "A-",
    donationDate: "2027-01-10",
    donationTime: "15:30",
    requestMessage: "Looking for an A- donor for post-operative recovery.",
    status: "pending",
  },
  {
    recipientName: "Rakibul Islam",
    recipientDistrict: "Dhaka",
    recipientUpazila: "Uttara",
    hospitalName: "Kurmitola General Hospital",
    fullAddressLine: "Emergency Block, New Airport Rd, Dhaka 1206",
    bloodGroup: "B-",
    donationDate: "2027-01-03",
    donationTime: "12:00",
    requestMessage: "Road accident patient requires B- blood transfusion.",
    status: "inprogress",
  },
  {
    recipientName: "Tasnim Chowdhury",
    recipientDistrict: "Sylhet",
    recipientUpazila: "Beanibazar",
    hospitalName: "Sylhet Women's Medical College Hospital",
    fullAddressLine: "Floor 4, Mirboxtula, Sylhet 3100",
    bloodGroup: "O+",
    donationDate: "2027-01-04",
    donationTime: "16:00",
    requestMessage: "Scheduled transfusion for thalassemia patient.",
    status: "inprogress",
  },
  {
    recipientName: "Mahfuzur Rahman",
    recipientDistrict: "Cumilla",
    recipientUpazila: "Daudkandi",
    hospitalName: "Cumilla Medical College Hospital",
    fullAddressLine: "ICU Cabin 5, Kuchaitoli, Cumilla 3500",
    bloodGroup: "A+",
    donationDate: "2026-12-20",
    donationTime: "10:30",
    requestMessage: "Blood needed after emergency abdominal surgery.",
    status: "done",
  },
  {
    recipientName: "Sharmin Sultana",
    recipientDistrict: "Dhaka",
    recipientUpazila: "Mohammadpur",
    hospitalName: "Shaheed Suhrawardy Medical College Hospital",
    fullAddressLine: "Ward 9, Sher-e-Bangla Nagar, Dhaka 1207",
    bloodGroup: "B+",
    donationDate: "2026-12-22",
    donationTime: "13:00",
    requestMessage: "Backup blood unit requested for minor surgical procedure.",
    status: "canceled",
  },
];

async function run() {
  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) {
    console.error("Missing MONGODB_URI in environment.");
    process.exit(1);
  }

  await mongoose.connect(mongoUri);
  console.log("Connected to MongoDB.");

  try {
    const users = await User.find({ role: { $in: ["donor", "volunteer"] } })
      .select("_id name email role")
      .lean();

    if (users.length === 0) {
      console.log(
        "No donor or volunteer users found in the database. Please register at least 1-2 users before seeding requests."
      );
      return;
    }

    let created = 0;
    let skipped = 0;

    for (let i = 0; i < SEED_REQUESTS.length; i++) {
      const template = SEED_REQUESTS[i];
      const requester = users[i % users.length];

      const existing = await DonationRequest.findOne({
        recipientName: template.recipientName,
        donationDate: template.donationDate,
        requesterId: requester._id,
      }).lean();

      if (existing) {
        skipped++;
        continue;
      }

      const needsDonor = template.status !== "pending";
      const donor =
        needsDonor && users.length > 1
          ? users[(i + 1) % users.length]
          : undefined;

      await DonationRequest.create({
        requesterId: requester._id,
        requesterName: requester.name,
        requesterEmail: requester.email,
        recipientName: template.recipientName,
        recipientDistrict: template.recipientDistrict,
        recipientUpazila: template.recipientUpazila,
        hospitalName: template.hospitalName,
        fullAddressLine: template.fullAddressLine,
        bloodGroup: template.bloodGroup,
        donationDate: template.donationDate,
        donationTime: template.donationTime,
        requestMessage: template.requestMessage,
        status: template.status,
        ...(donor
          ? {
              donorId: donor._id,
              donorName: donor.name,
              donorEmail: donor.email,
            }
          : {}),
      });

      created++;
    }

    console.log(
      `Seed complete: ${created} created, ${skipped} skipped (total templates: ${SEED_REQUESTS.length}).`
    );
  } finally {
    await mongoose.disconnect();
    console.log("Disconnected from MongoDB.");
  }
}

run().catch(async (err) => {
  console.error("Seed failed:", err instanceof Error ? err.message : err);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
