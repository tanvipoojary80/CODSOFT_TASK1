const { chromium } = require("playwright");
const assert = require("node:assert/strict");
async function main() {
  const browser = await chromium.launch({ channel: "msedge" });
  try {
    const p = await browser.newPage();
    p.setDefaultTimeout(6500);
    await p.goto("http://localhost:3000/login", { waitUntil: "networkidle" });
    await p.fill("[name=email]", "admin@edumanage.com");
    await p.fill("[name=password]", "Admin@123");
    await p.locator("form .btn").click();
    await p.getByText(/Welcome back/).waitFor();
    await p.locator("aside").getByText("Students").click();
    await p.getByText("Add Student", { exact: true }).click();
    const code = "UIT" + Date.now();
    const dialog = p.locator("dialog");
    for (const [k, v] of Object.entries({
      name: "Browser Student",
      code,
      email: code + "@example.org",
      phone: "0000000000",
      birthDate: "2004-01-03",
      guardian: "Demo",
      guardianPhone: "0000000000",
      address: "Test address",
      password: "LocalTest123",
    }))
      await dialog.locator("[name=" + k + "]").fill(v);
    for (const select of await dialog.locator("select").all())
      await select.selectOption({ index: 1 });
    const save = async () => {
      await dialog.getByText("Save record").click();
      await dialog.waitFor({ state: "hidden" });
    };
    await save();
    await p.getByLabel("Search", { exact: true }).fill(code);
    const row = p.locator("tbody tr").filter({ hasText: code });
    await row.getByLabel("Edit", { exact: true }).click();
    await dialog.locator("[name=name]").fill("Updated Student");
    await save();
    assert.match(await row.innerText(), /Updated Student/);
    p.once("dialog", (d) => d.accept());
    await row.getByLabel("Delete", { exact: true }).click();
    await p.getByText("No matching records").waitFor();
    console.log("Student create, edit, delete through browser passed");
  } finally {
    await browser.close();
  }
}
main();
