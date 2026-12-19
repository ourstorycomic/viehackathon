export async function prepareInterface(page, id, base) {
  if (id === "film" || id === "online") {
    await page.goto(
      base + "/learn/" + (id === "film" ? "metal-swap" : "blue-mystery"),
    );
    await page
      .getByRole("radio")
      .nth(id === "film" ? 2 : 0)
      .click();
    await page
      .getByRole("button", { name: "Test my prediction", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Run experiment", exact: true })
      .click();
    await page.locator(".observation-reveal").waitFor();
  } else {
    await page.goto(base + (id === "library" ? "/videos" : "/lab"));
    if (id === "shelf" || id === "analyst") {
      await page
        .getByRole("button", { name: "Experiments", exact: true })
        .click();
      const row = page
        .getByRole("dialog", { name: "Chemistry experiments" })
        .locator("li")
        .filter({
          has: page.getByRole("heading", {
            name: "Zinc and hydrochloric acid",
            exact: true,
          }),
        });
      await row
        .getByRole("button", { name: "Load on the bench", exact: true })
        .click();
      await page
        .getByRole("button", { name: "I understand, continue", exact: true })
        .click();
    }
  }
}

export async function captureInterface(page, id) {
  if (id === "film" || id === "online") {
    await page
      .getByText("Compare with filmed evidence", { exact: true })
      .click();
    await page.locator(".lesson-film .source-card").first().click();
    const dialog = page.locator(".video-preview");
    await dialog.waitFor();
    if (id === "film") {
      const video = dialog.locator("video");
      await video.evaluate(async (element) => {
        element.muted = true;
        await element.play();
      });
      await page.waitForTimeout(6500);
      await video.evaluate((element) => element.pause());
    } else {
      await dialog
        .getByRole("button", { name: "Load YouTube player" })
        .waitFor();
      await page.waitForFunction(() => {
        const image = document.querySelector(".youtube-poster>img");
        return image && image.naturalWidth > 0;
      });
      await page.waitForTimeout(1600);
    }
  } else if (id === "lab") {
    await page
      .getByRole("button", { name: "Experiments", exact: true })
      .click();
    const row = page
      .getByRole("dialog", { name: "Chemistry experiments" })
      .locator("li")
      .filter({
        has: page.getByRole("heading", {
          name: "Zinc and hydrochloric acid",
          exact: true,
        }),
      });
    await row
      .getByRole("button", { name: "Load on the bench", exact: true })
      .click();
    await page
      .getByRole("button", { name: "I understand, continue", exact: true })
      .click();
    await page.locator(".reaction-references .source-card").first().waitFor();
    await page.waitForFunction(()=>document.querySelector('.reaction-explanation>header>span')?.textContent?.includes('AI explanation'));
    await page.locator(".reaction-explanation").scrollIntoViewIfNeeded();
    await page.waitForTimeout(1800);
  } else if (id === "shelf") {
    await page.getByRole("button", { name: "Beaker", exact: true }).click();
    await page.waitForTimeout(1600);
    await page.getByRole("button", { name: "Flask", exact: true }).click();
    await page.waitForTimeout(1600);
    await page
      .getByRole("button", { name: "Reset bench", exact: true })
      .click();
    await page
      .getByRole("group", { name: "Category" })
      .getByRole("button", { name: "Metals", exact: true })
      .click();
    await page
      .getByRole("searchbox", { name: "Search by name or formula" })
      .pressSequentially("Zinc", { delay: 100 });
    await page.waitForTimeout(1700);
    await page
      .getByRole("searchbox", { name: "Search by name or formula" })
      .fill("");
    await page
      .getByRole("group", { name: "Category" })
      .getByRole("button", { name: "All", exact: true })
      .click();
  } else if (id === "analyst") {
    await page
      .getByRole("button", { name: "Open lab analyst", exact: true })
      .click();
    await page
      .getByRole("textbox", { name: "Question for the lab analyst" })
      .pressSequentially("Which observation supports the formation of a gas?", {
        delay: 22,
      });
    const response = page.waitForResponse((response) =>
      response.url().endsWith("/api/analyze"),
    );
    await page.getByRole("button", { name: "Send", exact: true }).click();
    if ((await response).status() !== 200)
      throw new Error("Live analyst response failed");
    await page.waitForFunction(
      () => document.querySelectorAll(".dat-analyst__message").length === 3,
    );
  } else {
    await page.locator(".video-library-grid .source-card").first().waitFor();
    await page.waitForFunction(() =>
      [...document.querySelectorAll(".video-library-grid .source-card img")]
        .slice(0, 2)
        .every((image) => image.naturalWidth > 0),
    );
    await page.waitForTimeout(2600);
    await page
      .getByRole("combobox", { name: "Source", exact: true })
      .selectOption("youtube");
    await page
      .getByRole("searchbox", { name: "Search references" })
      .pressSequentially("copper", { delay: 90 });
    await page.waitForTimeout(2500);
    await page
      .locator(".source-card")
      .filter({ hasText: "Royal Society of Chemistry" })
      .click();
    await page.waitForFunction(() => {
      const image = document.querySelector(".youtube-poster>img");
      return image && image.naturalWidth > 0;
    });
  }
}
