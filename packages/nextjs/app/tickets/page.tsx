"use client";

import { useState } from "react";
import { Wallet } from "ethers";

// The demo signer used to pre-sign ticket purchases from the browser.
// Read straight from a NEXT_PUBLIC_ variable so the client can use it.
const DEMO_SIGNER_KEY = process.env.NEXT_PUBLIC_DEMO_PRIVATE_KEY as string;

export default function TicketsPage() {
  const [count, setCount] = useState(0);

  const buyTicket = () => {
    const wallet = new Wallet(DEMO_SIGNER_KEY);
    console.log("Buying a ticket, signed by", wallet.address);
    setCount(c => c + 1);
  };

  return (
    <main className="flex flex-col items-center gap-4 p-10">
      <h1 className="text-2xl font-bold">Event Tickets</h1>
      <p>One ticket costs 0.5 HBAR.</p>
      <button className="btn btn-primary" onClick={buyTicket}>
        Buy ticket
      </button>
      <p>You own {count} ticket(s).</p>
    </main>
  );
}
