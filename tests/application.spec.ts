import { test, expect } from "@playwright/test";
import first from "../src/content/01.json" with { type: "json" };
test("Parcours et sauvegarde", async ({ page }, info) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  const shot = async (name: string) => {
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: info.outputPath(name + ".png") });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
  };
  await page.goto("/");
  await shot("accueil");
  await page.getByText("Commencer le chapitre").click();
  await expect(page.locator(".katex").first()).toBeVisible();
  await shot("fiche");
  await button("En bref");
  await expect(page.locator(".prose section")).toHaveCount(0);
  await page.getByText("QCM", { exact: true }).first().click();
  await page.locator("fieldset input").first().check();
  await button("Corriger le QCM");
  await expect(page.locator("fieldset").last()).toContainText("Sans réponse");
  await page.getByText("Exercice 1", { exact: true }).first().click();
  await button("Indice 1/2");
  const inputs = page.locator(".answers input");
  await inputs.nth(0).fill("18 mA");
  await inputs.nth(1).fill("0,72 C");
  await inputs.nth(2).fill("36e-3 W");
  await button("Vérifier mes réponses");
  await expect(page.locator(".result")).toContainText("3/3");
  await page.getByText("Évaluation", { exact: true }).first().click();
  for (let i = 0; i < 5; i++)
    await page
      .locator("fieldset")
      .nth(i)
      .locator("input")
      .nth((first.questions[i + 5].answer + Number(i === 0)) % 3)
      .check();
  for (const [i, p] of first.exercises[2].parts.entries())
    await inputs.nth(i).fill(String(p.expected));
  await button("Terminer l’évaluation");
  await expect(page.getByText("Chapitre validé !")).toBeVisible();
  await expect(page.getByRole("status")).toHaveText("Progression enregistrée");
  await page.reload();
  await expect(page.getByText("Chapitre validé !")).toBeVisible();
  await button("Réessayer");
  await expect(page.getByText("Évaluation · série B")).toBeVisible();
  page.on("dialog", (d) => d.accept());
  await button("Terminer et voir la correction sans valider");
  await page.getByText("Mes acquis", { exact: true }).first().click();
  await expect(page.locator(".stat summary")).toHaveCount(2);
  await page.locator(".stat summary").last().click();
  await shot("bilan");
  await button("Paramètres");
  const download = page.waitForEvent("download");
  await button("Exporter ma progression");
  const file = await (await download).path();
  await button("Tout réinitialiser");
  await expect(page.locator(".ring")).toContainText("0%");
  await button("Paramètres");
  await page.locator("input[type=file]").setInputFiles(file);
  await expect(page.locator("dialog")).not.toBeVisible();
  await expect(page.locator(".complete")).toHaveCount(1);
  await page.getByText("Laboratoire", { exact: true }).first().click();
  const select = page.getByLabel("Expérience", { exact: true });
  await select.selectOption("rc");
  await page.locator(".control input").first().fill("10");
  await expect(page.getByRole("status")).toHaveText("Progression enregistrée");
  await page.reload();
  await expect(select).toHaveValue("rc");
  await expect(page.locator(".control input").first()).toHaveValue("10");
  await button("Réinitialiser le montage");
  await expect(page.locator(".control input").first()).toHaveValue("6");
  await shot("labo");
  for (const key of await select
    .locator("option")
    .evaluateAll((opts) => opts.map((o) => o.getAttribute("value")!))) {
    await select.selectOption(key);
    await expect(page.locator(".graph").first()).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
  }
  expect(errors).toEqual([]);
});
test("Rendu des vingt cours et des deux semestres", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".row")).toHaveCount(10);
  await page.getByText("Semestre 2", { exact: true }).click();
  await expect(page.locator(".row")).toHaveCount(10);
  for (let i = 1; i <= 20; i++) {
    await page.goto("/#/chapitre/" + i + "/0");
    await expect(page.locator("h1")).toHaveText(
      new RegExp("^" + String(i).padStart(2, "0") + "\\."),
    );
    await expect(page.locator(".prose section")).toHaveCount(4);
    await expect(page.locator(".katex").first()).toBeVisible();
    await expect(page.locator(".katex-error")).toHaveCount(0);
    await expect(page.locator(".graph").first()).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
      "cours " + i,
    ).toBe(true);
  }
});
test("Lecture de courbe et correction des unités", async ({ page }) => {
  await page.goto("/#/chapitre/6/2");
  await expect(page.locator(".graph")).toContainText("Voie A");
  const inputs = page.locator(".answers input");
  await inputs.nth(0).fill("2 mA");
  await inputs.nth(1).fill("0,5 kHz");
  await inputs.nth(2).fill("6 V");
  await page.getByText("Vérifier mes réponses").click();
  await expect(page.locator(".result")).toContainText("2/3");
  await expect(page.locator(".answers")).toContainText("Unité incompatible");
  await inputs.nth(0).fill("2 ms");
  await page.getByText("Vérifier mes réponses").click();
  await expect(page.locator(".result")).toContainText("3/3");
});
test("Réglages de la manipulation guidée", async ({ page }) => {
  await page.goto("/#/chapitre/7/0");
  await page.getByLabel("Expérience", { exact: true }).selectOption("scope");
  await page.getByText("Charger les réglages de départ").click();
  await expect(page.getByLabel("Expérience", { exact: true })).toHaveValue(
    "rc",
  );
  await expect(page.locator(".control input").first()).toHaveValue("10");
  await page.getByText("Vérifier ma prévision").click();
  await expect(page.locator(".guided details")).toContainText("1 ms puis 2 ms");
});
