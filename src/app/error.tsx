"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="error-page">
      <h1>A little bump in the road.</h1>
      <p>Your next small win is still waiting.</p>
      <button className="primary" onClick={reset}>
        Try again
      </button>
    </main>
  );
}
