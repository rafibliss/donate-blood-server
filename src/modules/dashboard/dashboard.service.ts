import { DonationRequest } from "../donationRequest/donationRequest.model.js";
import { User } from "../user/user.model.js";

export async function getDashboardStats() {
  const [totalUsers, totalRequests] = await Promise.all([
    User.countDocuments(),
    DonationRequest.countDocuments(),
  ]);

  return {
    totalUsers,
    totalRequests,
    totalFunding: 0,
  };
}
