import { auth, currentUser } from "@clerk/nextjs/server";
import { connectDB } from "@/lib/db";
import User from "@/models/User";

export async function requireUser() {
  if (!process.env.CLERK_SECRET_KEY || !process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) {
    const error = new Error("Clerk keys are missing. Add them to .env.local and restart the app.");
    error.status = 503;
    throw error;
  }
  const session = await auth();
  if (!session.userId) {
    const error = new Error("Sign in to continue");
    error.status = 401;
    throw error;
  }
  await connectDB();
  const now = new Date();
  const activeUser = await User.findOneAndUpdate(
    { clerkId: session.userId, expiresAt: { $gt: now } },
    { $set: { expiresAt: new Date(now.getTime() + 12 * 60 * 60 * 1000) } },
    { new: true },
  );
  if (activeUser) return { user: activeUser, userId: session.userId };
  const clerkUser = await currentUser();
  if (!clerkUser) {
    const error = new Error("Your session is no longer valid");
    error.status = 401;
    throw error;
  }
  const email = clerkUser.emailAddresses?.find((item) => item.id === clerkUser.primaryEmailAddressId)?.emailAddress
    || clerkUser.emailAddresses?.[0]?.emailAddress || "";
  const name = [clerkUser.firstName, clerkUser.lastName].filter(Boolean).join(" ") || clerkUser.username || "Player";
  let user;
  try {
    user = await User.findOneAndUpdate(
      { clerkId: session.userId },
      { $set: { name, email, imageUrl: clerkUser.imageUrl, expiresAt: new Date(now.getTime() + 12 * 60 * 60 * 1000) }, $setOnInsert: { createdAt: now } },
      { upsert: true, new: true, runValidators: true },
    );
  } catch (error) {
    if (error.code !== 11000) throw error;
    user = await User.findOneAndUpdate(
      { clerkId: session.userId },
      { $set: { expiresAt: new Date(now.getTime() + 12 * 60 * 60 * 1000) } },
      { new: true },
    );
  }
  return { user, userId: session.userId };
}
