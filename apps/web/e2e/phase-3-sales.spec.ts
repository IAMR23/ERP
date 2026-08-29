import { expect, test } from "@playwright/test";

test("Ventas: cliente, producto, precio, totales y guardado", async ({ page }) => {
  const suffix = Date.now().toString().slice(-8);
  const customerName = `Cliente Venta ${suffix}`;

  await page.goto("/login");
  await page.getByLabel("Correo").fill(process.env.SEED_ADMIN_EMAIL ?? "admin@example.com");
  await page.getByLabel("Contrasena").fill(process.env.SEED_ADMIN_PASSWORD ?? "ChangeMe123!");
  await page.getByRole("button", { name: /Entrar/ }).click();
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible({ timeout: 15000 });

  await page.getByRole("link", { name: /Ingresos/ }).click();
  await page.getByLabel("Bodega").selectOption({ label: "BOD-MAT - Bodega matriz" });
  await page.getByLabel("Tipo").selectOption("OPENING_BALANCE");
  await page.getByLabel("Producto").selectOption({ label: "PROD-DEMO-001 - Balanceado demo" });
  await page.getByLabel("Cantidad").fill("7");
  await page.getByLabel("Costo unitario").fill("8.50");
  await page.getByRole("button", { name: /Crear ingreso/ }).click();
  await page.getByRole("button", { name: "Confirmar" }).first().click();
  await expect(page.getByText("CONFIRMED").first()).toBeVisible();

  await page.getByRole("link", { name: /Ventas/ }).click();
  await expect(page.getByLabel("Tipo de cliente")).toHaveValue("FINAL_CONSUMER");
  await expect(page.getByLabel("Forma de pago")).toContainText("Efectivo");

  await page.getByTitle("Crear cliente").click();
  const personModal = page.locator(".modal").filter({ hasText: "Crear cliente" });
  await page.getByLabel("Cedula/RUC/pasaporte").fill(`170${suffix.slice(-7)}`);
  await page.getByLabel("Nombre").fill(customerName);
  await personModal.getByLabel("Tipo de cliente").selectOption("RETAIL");
  await personModal.getByLabel("Correo").fill(`cliente-venta-${suffix}@example.com`);
  await personModal.getByRole("button", { name: "Guardar", exact: true }).click();
  await expect(page.getByPlaceholder("Cedula/RUC o nombre")).toHaveValue(new RegExp(customerName));
  await expect(page.getByLabel("Tipo de cliente")).toHaveValue("RETAIL");

  await page.getByRole("button", { name: /Agregar detalle/ }).click();
  await page.getByPlaceholder("Nombre, codigo o barras").fill("Balanceado");
  await page.getByText(/PROD-DEMO-001 - Balanceado demo - stock/).click();
  await page.locator(".sales-lines__qty").first().fill("99");
  await expect(page.getByText("Supera stock")).toBeVisible();
  await page.locator(".sales-lines__qty").first().fill("1");
  await page.locator(".sales-lines__price").first().fill("10,50");
  await expect(page.getByText("Usa punto y maximo 3 decimales")).toBeVisible();
  await page.locator(".sales-lines__price").first().fill("10.50");
  await expect(page.getByText("10%").first()).toBeVisible();
  await expect(page.getByText("Total").first()).toBeVisible();

  await page.getByRole("button", { name: /Guardar venta/ }).click();
  const saleRow = page.getByRole("row").filter({ hasText: customerName });
  await expect(saleRow).toBeVisible({ timeout: 15000 });
  await expect(saleRow).toContainText("Efectivo");
});
