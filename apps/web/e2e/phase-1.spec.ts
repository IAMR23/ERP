import { test, expect } from "@playwright/test";

test("Login -> crear empresa -> sucursal -> categoria -> subcategoria -> producto -> imagen -> visualizar", async ({ page }) => {
  const suffix = Date.now().toString().slice(-8);
  await page.goto("/login");
  await page.getByLabel("Correo").fill(process.env.SEED_ADMIN_EMAIL ?? "admin@example.com");
  await page.getByLabel("Contrasena").fill(process.env.SEED_ADMIN_PASSWORD ?? "ChangeMe123!");
  await page.getByRole("button", { name: /Entrar/ }).click();
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible({ timeout: 15000 });

  await page.getByRole("link", { name: /Empresas/ }).click();
  await page.getByRole("button", { name: /Nueva empresa/ }).click();
  await page.getByLabel("Razon social").fill(`Empresa Playwright ${suffix} SA`);
  await page.getByLabel("Nombre comercial").fill(`Playwright POS ${suffix}`);
  await page.getByLabel("RUC").fill(`179${suffix.slice(-7)}001`);
  await page.getByLabel("Direccion matriz").fill("Quito");
  await page.getByLabel("Correo").fill("empresa@example.com");
  await page.getByLabel("Telefono").fill("0999999999");
  await page.getByRole("button", { name: "Guardar" }).click();
  await expect(page.getByText(`Empresa Playwright ${suffix} SA`)).toBeVisible();

  await page.getByRole("link", { name: /Sucursales/ }).click();
  await page.getByRole("button", { name: /Nueva sucursal/ }).click();
  await page.getByLabel("Codigo").fill(`S${suffix.slice(-3)}`);
  await page.getByLabel("Nombre").fill(`Matriz ${suffix}`);
  await page.getByLabel("Direccion").fill("Quito");
  await page.getByLabel("Telefono").fill("022222222");
  await page.getByLabel("Correo").fill("sucursal@example.com");
  await page.getByLabel("Responsable").fill("Administrador");
  await page.getByRole("button", { name: "Guardar" }).click();
  await expect(page.getByText(`Matriz ${suffix}`)).toBeVisible();

  await page.getByRole("link", { name: "Categorias", exact: true }).click();
  await page.getByLabel("Nombre").fill(`Alimentos ${suffix}`);
  await page.getByRole("button", { name: /Crear categoria/ }).click();
  await expect(page.getByText(`Alimentos ${suffix}`)).toBeVisible();

  await page.getByRole("link", { name: "Subcategorias", exact: true }).click();
  await page.getByLabel("Categoria").selectOption({ label: `PRODUCT - Alimentos ${suffix}` });
  await page.getByLabel("Nombre").fill(`Snacks ${suffix}`);
  await page.getByRole("button", { name: /Crear subcategoria/ }).click();
  await expect(page.getByText(`Snacks ${suffix}`)).toBeVisible();

  await page.getByRole("link", { name: /Productos y servicios/ }).click();
  const productForm = page.locator("form").filter({ has: page.getByRole("button", { name: /Crear producto/ }) });
  await productForm.locator("select").nth(0).selectOption({ label: `S${suffix.slice(-3)} - Matriz ${suffix}` });
  await productForm.locator("select").nth(1).selectOption({ label: `Alimentos ${suffix}` });
  await productForm.locator("select").nth(2).selectOption({ label: `Snacks ${suffix}` });
  await page.getByLabel("Codigo ID").fill(`GP-${suffix}`);
  await page.getByLabel("Nombre").fill(`Galletas premium ${suffix}`);
  await page.getByLabel("Modelo").fill(`MOD-${suffix}`);
  await page.getByLabel("Precio unitario").fill("1.50");
  await page.getByLabel("PVP").fill("3.50");
  await page.getByLabel("Precio final").fill("3.25");
  await page.getByRole("button", { name: /Crear producto/ }).click();
  await expect(page.getByText(`GP-${suffix}`)).toBeVisible();

  const imageDataUrl = await page.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 24;
    canvas.height = 24;
    const context = canvas.getContext("2d")!;
    context.fillStyle = "#ff7f00";
    context.fillRect(0, 0, 24, 24);
    return canvas.toDataURL("image/png");
  });
  const png = Buffer.from(imageDataUrl.split(",")[1]!, "base64");
  await page.locator('input[type="file"]').setInputFiles({ name: "producto.png", mimeType: "image/png", buffer: png });
  await page.getByRole("button", { name: /Subir imagen/ }).click();
  await expect(page.getByText("producto.png")).toBeVisible();
});
