// Disposable, isolated accounts for the user-authorized localhost system test.
import { readFile, writeFile, unlink } from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import nextEnv from "@next/env";
const file = path.resolve(process.cwd(), ".qa-system-fixtures.json");
if (process.argv[2] === "create") {
  const run = `qa.simlab.${Date.now()}`;
  const password = `Qa!${crypto.randomBytes(12).toString("hex")}`;
  const fixture = { run, password, users: [] };
  await writeFile(file, JSON.stringify(fixture), { flag: "wx" });
  for (const role of ["teacher", "student"]) {
    const email = `${run}.${role}@example.invalid`;
    const response = await fetch("http://127.0.0.1:3000/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: `QA hệ thống ${role}`,
        email,
        password,
        role,
        school: "Dữ liệu kiểm thử tạm",
      }),
    });
    const result = await response.json();
    if (response.status !== 201)
      throw new Error(`Fixture ${role}: ${result.error || response.status}`);
    fixture.users.push({ id: result.id, email, role });
    await writeFile(file, JSON.stringify(fixture));
  }
  console.log(JSON.stringify(fixture));
} else if (process.argv[2] === "status") {
  const fixture = JSON.parse(await readFile(file, "utf8"));
  if (!/^qa\.simlab\.\d+$/.test(fixture.run))
    throw new Error("Invalid fixture");
  nextEnv.loadEnvConfig(process.cwd(), false, { info() {}, error() {} });
  const headers = {
    apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    Authorization: `Bearer ${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY}`,
  };
  const query = async (table, filter, id, select) => {
    if (!id) throw new Error("Missing fixture identity");
    const url = new URL(
      `/rest/v1/${table}`,
      process.env.NEXT_PUBLIC_SUPABASE_URL,
    );
    url.searchParams.set(filter, `eq.${id}`);
    url.searchParams.set("select", select);
    const response = await fetch(url, { headers });
    if (!response.ok)
      throw new Error(`Fixture status: ${table} ${response.status}`);
    return response.json();
  };
  const teacher = fixture.users.find((u) => u.role === "teacher").id;
  const student = fixture.users.find((u) => u.role === "student").id;
  console.log(
    JSON.stringify({
      classes: await query("classes", "teacher_id", teacher, "id,name,code"),
      assignments: await query(
        "assignments",
        "teacher_id",
        teacher,
        "id,title,experiment_id",
      ),
      submissions: await query(
        "submissions",
        "student_id",
        student,
        "assignment_id,correct_count,total_questions",
      ),
      memberships: await query(
        "class_members",
        "student_id",
        student,
        "class_code",
      ),
    }),
  );
} else if (process.argv[2] === "cleanup") {
  const fixture = JSON.parse(await readFile(file, "utf8"));
  if (
    !/^qa\.simlab\.\d+$/.test(fixture.run) ||
    fixture.users.some(
      (u) => u.email !== `${fixture.run}.${u.role}@example.invalid`,
    )
  )
    throw new Error("Refusing cleanup of an unrecognized fixture");
  nextEnv.loadEnvConfig(process.cwd(), false, { info() {}, error() {} });
  const headers = {
    apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    Authorization: `Bearer ${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY}`,
  };
  const url = new URL("/rest/v1/users", process.env.NEXT_PUBLIC_SUPABASE_URL);
  const ids = fixture.users.map((u) => u.id);
  if (ids.length) {
    url.searchParams.set("select", "id,email");
    url.searchParams.set("id", `in.(${ids.join(",")})`);
    const foundResponse = await fetch(url, { headers });
    if (!foundResponse.ok)
      throw new Error(`Fixture lookup: ${foundResponse.status}`);
    const found = { data: await foundResponse.json() };
    if (
      found.data.some(
        (u) => !fixture.users.some((f) => f.id === u.id && f.email === u.email),
      )
    )
      throw new Error("Fixture identity mismatch");
    url.searchParams.set("email", `like.${fixture.run}.%`);
    const deleted = await fetch(url, { method: "DELETE", headers });
    if (!deleted.ok) throw new Error(`Fixture delete: ${deleted.status}`);
    url.searchParams.delete("email");
    const remainingResponse = await fetch(url, { headers });
    const remaining = await remainingResponse.json();
    if (!remainingResponse.ok || remaining.length)
      throw new Error("Fixture cleanup not confirmed");
  }
  await unlink(file);
  console.log(
    "PASS disposable account cleanup; dependent classroom data removed by the database cascades",
  );
} else throw new Error("Use create or cleanup");
