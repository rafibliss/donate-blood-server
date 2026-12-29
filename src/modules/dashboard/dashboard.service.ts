import { DonationRequest } from "../donationRequest/donationRequest.model.js";
import { Funding } from "../funding/funding.model.js";
import { User } from "../user/user.model.js";

export async function getDashboardStats() {
  const [totalUsers, totalRequests, fundingAgg] = await Promise.all([
    User.countDocuments(),
    DonationRequest.countDocuments(),
    Funding.aggregate<{ total: number }>([
      { $match: { status: "paid" } },
      { $group: { _id: null, total: { $sum: "$amount" } } },
    ]),
  ]);

  return {
    totalUsers,
    totalRequests,
    totalFunding: fundingAgg[0]?.total ?? 0,
  };
}
