"use client";

import { useState } from "react";

export default function TicketsPage() {
  const [count, setCount] = useState(0);

  // The signing happens server-side; the browser never sees the key.
  const buyTicket = async () => {
    const res = await fetch("/api/tickets/buy", { method: "POST" });
    if (res.ok) setCount(c => c + 1);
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
