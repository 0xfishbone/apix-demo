import { NextResponse } from "next/server";
import { Wallet } from "ethers";

// Server-side only: the demo signer key is read from a non-public env var and
// never shipped to the browser.
export async function POST() {
  const key = process.env.DEMO_SIGNER_KEY;
  if (!key) {
    return NextResponse.json({ error: "signer not configured" }, { status: 500 });
  }

  const signer = new Wallet(key);
  // In a real app this would submit the ticket purchase transaction.
  return NextResponse.json({ ok: true, signer: signer.address });
}
