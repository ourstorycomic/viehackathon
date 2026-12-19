import { test, expect } from "@playwright/test";

test("the open lab still loads a recorded experiment and links back to the studio", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/lab");
  await page.getByRole("button", { name: "Experiments", exact: true }).click();
  const experiment = page
    .getByRole("dialog", { name: "Chemistry experiments" })
    .locator("li")
    .filter({
      has: page.getByRole("heading", {
        name: "Zinc and hydrochloric acid",
        exact: true,
      }),
    });
  await experiment
    .getByRole("button", { name: "Load on the bench", exact: true })
    .click();
  await expect(
    page.getByRole("dialog", { name: "Safety check" }),
  ).toContainText("corrosive");
  await page
    .getByRole("button", { name: "I understand, continue", exact: true })
    .click();
  await expect(page.locator(".reaction-equation strong")).toContainText("ZnCl");
  await page
    .getByRole("button", { name: "Open lab analyst", exact: true })
    .click();
  await expect(
    page.getByRole("textbox", { name: "Question for the lab analyst" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Lessons", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Your lessons",
  );
  expect(errors).toEqual([]);
});
