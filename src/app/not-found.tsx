import Link from "next/link";
export default function NotFound() {
  return (
    <main className="error-page">
      <h1>This quest went off the map.</h1>
      <Link href="/">Back to your dashboard</Link>
    </main>
  );
}
