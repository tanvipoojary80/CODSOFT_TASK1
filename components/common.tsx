import { GraduationCap } from "lucide-react";
export function Logo() {
  return (
    <strong className="logo">
      <i>
        <GraduationCap size={26} />
      </i>
      EduManage
    </strong>
  );
}
export async function request(
  m: string,
  body?: unknown,
  method = body ? "POST" : "GET",
) {
  const res = await fetch("/api/" + m, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const result = await res.json();
  if (!res.ok) {
    if (res.status === 401 && m !== "login") location.assign("/login");
    throw Error(result.error);
  }
  return result;
}
