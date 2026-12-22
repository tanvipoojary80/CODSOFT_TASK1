import { useState } from "react";
import { Logo, request } from "../components/common";
import { Eye, EyeOff } from "lucide-react";
export default function Login() {
  const [show, set] = useState(false),
    [error, msg] = useState(""),
    [busy, wait] = useState(false);
  return (
    <main className="center">
      <form
        className="panel login"
        onSubmit={async (e) => {
          e.preventDefault();
          wait(true);
          try {
            const u = await request(
              "login",
              Object.fromEntries(new FormData(e.currentTarget)),
            );
            location.assign("/" + u.role.toLowerCase());
          } catch (e: any) {
            msg(e.message);
            wait(false);
          }
        }}
      >
        <a href="/">
          <Logo />
        </a>
        <h2>Welcome back</h2>
        <p>Sign in with your campus account.</p>
        <label>
          Email
          <input name="email" type="email" required autoComplete="username" />
        </label>
        <label>
          Password
          <div className="relative">
            <input
              type={show ? "text" : "password"}
              name="password"
              required
              autoComplete="current-password"
            />
            <button
              type="button"
              className="absolute right-3 top-3"
              aria-label="Toggle password"
              onClick={() => set(!show)}
            >
              {show ? <EyeOff /> : <Eye />}
            </button>
          </div>
        </label>
        <p role="alert">{error}</p>
        <button className="btn w-full" disabled={busy}>
          {busy ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </main>
  );
}
