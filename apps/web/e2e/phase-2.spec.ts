import { expect, test } from "@playwright/test";

test("Login -> proveedor -> bodegas -> ingreso -> kardex -> transferencia completa", async ({ page }) => {
  const suffix = Date.now().toString().slice(-8);
  const originCode = `ORI-${suffix.slice(-4)}`;
  const destinationCode = `DST-${suffix.slice(-4)}`;
  const originName = `Bodega origen ${suffix}`;
  const destinationName = `Bodega destino ${suffix}`;

  await page.goto("/login");
  await page.getByLabel("Correo").fill(process.env.SEED_ADMIN_EMAIL ?? "admin@example.com");
  await page.getByLabel("Contrasena").fill(process.env.SEED_ADMIN_PASSWORD ?? "ChangeMe123!");
  await page.getByRole("button", { name: /Entrar/ }).click();
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible({ timeout: 15000 });

  await page.getByRole("link", { name: /Proveedores/ }).click();
  await page.getByRole("button", { name: /Nuevo proveedor/ }).click();
  await page.getByLabel("Identificacion").fill(`1790${suffix}001`);
  await page.getByLabel("Razon social").fill(`Proveedor Playwright ${suffix}`);
  await page.getByLabel("Nombre comercial").fill(`Proveedor PW ${suffix}`);
  await page.getByLabel("Correo").fill(`proveedor${suffix}@example.com`);
  await page.getByRole("button", { name: "Guardar" }).click();
  await expect(page.getByText(`Proveedor Playwright ${suffix}`)).toBeVisible();

  await page.getByRole("link", { name: /Bodegas/ }).click();
  for (const warehouse of [
    { code: originCode, name: originName },
    { code: destinationCode, name: destinationName }
  ]) {
    await page.getByRole("button", { name: /Nueva bodega/ }).click();
    await page.getByLabel("Codigo").fill(warehouse.code);
    await page.getByLabel("Nombre").fill(warehouse.name);
    await page.getByLabel("Descripcion").fill("E2E fase 2");
    await page.getByRole("button", { name: "Guardar" }).click();
    await expect(page.getByText(warehouse.name)).toBeVisible();
  }

  await page.getByRole("link", { name: /Ingresos/ }).click();
  await page.getByLabel("Bodega").selectOption({ label: `${originCode} - ${originName}` });
  await page.getByLabel("Tipo").selectOption("PURCHASE_INVOICE");
  await page.getByLabel("Proveedor").selectOption({ label: `Proveedor Playwright ${suffix}` });
  await page.getByLabel("Documento").fill(`FAC-${suffix}`);
  await page.getByLabel("Fecha").fill("2026-08-26");
  await page.getByLabel("Producto").selectOption({ label: "PROD-DEMO-001 - Balanceado demo" });
  await page.getByLabel("Cantidad").fill("10");
  await page.getByLabel("Costo unitario").fill("8.50");
  await page.getByRole("button", { name: /Crear ingreso/ }).click();
  await expect(page.getByText(`FAC-${suffix}`)).toBeVisible();
  await page.getByRole("button", { name: "Confirmar" }).first().click();
  await expect(page.getByText("CONFIRMED").first()).toBeVisible();

  await page.getByRole("link", { name: /Existencias/ }).click();
  await expect(page.getByText("Balanceado demo").first()).toBeVisible();
  await expect(page.getByText("10").first()).toBeVisible();

  await page.getByRole("link", { name: /Kardex/ }).click();
  await expect(page.getByText("STOCK_ENTRY").first()).toBeVisible();

  await page.getByRole("link", { name: /Transferencias/ }).click();
  const transferSelects = page.getByRole("combobox");
  await transferSelects.nth(0).selectOption({ label: `${originCode} - ${originName}` });
  await transferSelects.nth(1).selectOption({ label: `${destinationCode} - ${destinationName}` });
  await transferSelects.nth(2).selectOption({ label: "PROD-DEMO-001 - Balanceado demo" });
  await page.getByLabel("Cantidad").fill("4");
  await page.getByLabel("Referencia").fill(`TRF-${suffix}`);
  await page.getByRole("button", { name: /Crear transferencia/ }).click();
  const transferRow = page.getByRole("row").filter({ hasText: originName }).filter({ hasText: destinationName });
  await expect(transferRow).toBeVisible();
  await transferRow.getByRole("button", { name: "Solicitar" }).click();
  await expect(transferRow.getByText("REQUESTED")).toBeVisible();
  await transferRow.getByRole("button", { name: "Aprobar" }).click();
  await expect(transferRow.getByText("APPROVED")).toBeVisible();
  await transferRow.getByRole("button", { name: "Despachar" }).click();
  await expect(transferRow.getByText("DISPATCHED")).toBeVisible();
  await transferRow.getByRole("button", { name: "Recibir" }).click();
  await expect(transferRow.getByText("RECEIVED")).toBeVisible();

  await page.getByRole("link", { name: /Existencias/ }).click();
  await expect(page.getByText(originName).first()).toBeVisible();
  await expect(page.getByText(destinationName).first()).toBeVisible();
});
