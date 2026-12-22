const publishableKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY || "";
const secretKey = process.env.CLERK_SECRET_KEY || "";

export function hasClerkConfig() {
  const testKeys = publishableKey.startsWith("pk_test_") && secretKey.startsWith("sk_test_");
  const liveKeys = publishableKey.startsWith("pk_live_") && secretKey.startsWith("sk_live_");
  return testKeys || liveKeys;
}
