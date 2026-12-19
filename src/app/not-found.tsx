import Link from "next/link";
export default function NotFound() {
  return (
    <main style={{ maxWidth: 550, margin: "15vh auto", padding: 30 }}>
      <p style={{ fontSize: 12, color: "#6b665e" }}>404 / VieHackathon</p>
      <h1
        style={{ fontFamily: "Georgia,serif", fontWeight: 400, fontSize: 40 }}
      >
        Page not found
      </h1>
      <p style={{ color: "#6b665e", lineHeight: 1.8 }}>
        The page may have moved, or the address may be incorrect.
      </p>
      <Link
        href="/learn"
        style={{
          display: "inline-block",
          marginTop: 20,
          padding: "13px 21px",
          background: "#833d32",
          color: "white",
          textDecoration: "none",
          borderRadius: 3,
        }}
      >
        Back to lessons
      </Link>
    </main>
  );
}
