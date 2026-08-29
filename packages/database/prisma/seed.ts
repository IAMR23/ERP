import { config } from "dotenv";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

config({ path: "../../.env" });
config();

const permissions = [
  "company.view",
  "company.create",
  "company.update",
  "company.disable",
  "branch.view",
  "branch.create",
  "branch.update",
  "branch.disable",
  "catalog.view",
  "catalog.create",
  "catalog.update",
  "catalog.disable",
  "role.view",
  "role.create",
  "role.update",
  "role.assign",
  "user.view",
  "user.manage",
  "person.read",
  "person.create",
  "person.update",
  "person.disable",
  "supplier.read",
  "supplier.create",
  "supplier.update",
  "supplier.disable",
  "warehouse.read",
  "warehouse.create",
  "warehouse.update",
  "warehouse.disable",
  "inventory.read",
  "inventory.kardex.read",
  "stock_entry.read",
  "stock_entry.create",
  "stock_entry.confirm",
  "stock_transfer.read",
  "stock_transfer.create",
  "stock_transfer.request",
  "stock_transfer.approve",
  "stock_transfer.dispatch",
  "stock_transfer.receive",
  "stock_adjustment.read",
  "stock_adjustment.create",
  "stock_adjustment.approve",
  "stock_count.read",
  "stock_count.create",
  "stock_count.approve",
  "sale.read",
  "sale.create"
];

const prisma = new PrismaClient();

async function main(): Promise<void> {
  const email = process.env.SEED_ADMIN_EMAIL;
  const password = process.env.SEED_ADMIN_PASSWORD;

  if (!email || !password) {
    throw new Error("SEED_ADMIN_EMAIL y SEED_ADMIN_PASSWORD son requeridos para seed.");
  }

  const tenant = await prisma.tenant.upsert({
    where: { id: "00000000-0000-0000-0000-000000000001" },
    update: {},
    create: {
      id: "00000000-0000-0000-0000-000000000001",
      name: "Tenant Demo",
      storageQuotaBytes: BigInt(process.env.TENANT_STORAGE_QUOTA_BYTES ?? "104857600")
    }
  });

  const permissionRows = await Promise.all(
    permissions.map((code) =>
      prisma.permission.upsert({
        where: { tenantId_code: { tenantId: tenant.id, code } },
        update: { description: code },
        create: { tenantId: tenant.id, code, description: code }
      })
    )
  );

  await prisma.paymentMethod.upsert({
    where: { tenantId_code: { tenantId: tenant.id, code: "CASH" } },
    update: { name: "Efectivo", status: "ACTIVE" },
    create: { tenantId: tenant.id, code: "CASH", name: "Efectivo", status: "ACTIVE" }
  });

  const role = await prisma.role.upsert({
    where: { tenantId_name: { tenantId: tenant.id, name: "Administrador" } },
    update: { description: "Administrador inicial con permisos de fases 1 y 2" },
    create: {
      tenantId: tenant.id,
      name: "Administrador",
      description: "Administrador inicial con permisos de fases 1 y 2"
    }
  });

  await prisma.rolePermission.deleteMany({ where: { roleId: role.id } });
  await prisma.rolePermission.createMany({
    data: permissionRows.map((permission) => ({ roleId: role.id, permissionId: permission.id })),
    skipDuplicates: true
  });

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await prisma.user.upsert({
    where: { tenantId_email: { tenantId: tenant.id, email } },
    update: { passwordHash, name: "Administrador Demo" },
    create: {
      tenantId: tenant.id,
      email,
      name: "Administrador Demo",
      passwordHash
    }
  });

  await prisma.userRole.upsert({
    where: { userId_roleId: { userId: user.id, roleId: role.id } },
    update: {},
    create: { userId: user.id, roleId: role.id }
  });

  const company = await prisma.company.upsert({
    where: { tenantId_ruc: { tenantId: tenant.id, ruc: "1790012345001" } },
    update: {},
    create: {
      tenantId: tenant.id,
      legalName: "Mascota Urbana Demo S.A.",
      tradeName: "Mascota Urbana Demo",
      ruc: "1790012345001",
      mainAddress: "Av. Demo y Principal",
      email: "demo@mascotaurbana.local",
      phone: "0999999999",
      createdBy: user.id
    }
  });

  const branch = await prisma.branch.upsert({
    where: { companyId_code: { companyId: company.id, code: "001" } },
    update: {},
    create: {
      tenantId: tenant.id,
      companyId: company.id,
      code: "001",
      name: "Matriz",
      address: "Av. Demo y Principal",
      phone: "0999999999",
      email: "matriz@mascotaurbana.local",
      managerName: "Administrador Demo",
      sriEstablishmentCode: "001"
    }
  });

  await prisma.userCompanyScope.upsert({
    where: { userId_companyId: { userId: user.id, companyId: company.id } },
    update: {},
    create: { userId: user.id, companyId: company.id }
  });
  await prisma.userBranchScope.upsert({
    where: { userId_branchId: { userId: user.id, branchId: branch.id } },
    update: {},
    create: { userId: user.id, branchId: branch.id }
  });

  const iva15 = await prisma.taxRate.upsert({
    where: { tenantId_code: { tenantId: tenant.id, code: "IVA_15" } },
    update: { name: "IVA 15%", ratePercent: "15.00", status: "ACTIVE" },
    create: { tenantId: tenant.id, code: "IVA_15", name: "IVA 15%", ratePercent: "15.00" }
  });
  await prisma.taxRate.upsert({
    where: { tenantId_code: { tenantId: tenant.id, code: "IVA_5" } },
    update: { name: "IVA 5%", ratePercent: "5.00", status: "ACTIVE" },
    create: { tenantId: tenant.id, code: "IVA_5", name: "IVA 5%", ratePercent: "5.00" }
  });
  await prisma.taxRate.upsert({
    where: { tenantId_code: { tenantId: tenant.id, code: "IVA_0" } },
    update: { name: "Sin IVA", ratePercent: "0.00", status: "ACTIVE" },
    create: { tenantId: tenant.id, code: "IVA_0", name: "Sin IVA", ratePercent: "0.00" }
  });

  await Promise.all(
    [
      {
        category: "CLIENT" as const,
        customerType: "FINAL_CONSUMER" as const,
        identificationType: "CEDULA" as const,
        identificationNumber: "1700000001",
        name: "Cliente Demo",
        email: "cliente@example.com",
        phone: "0991111111"
      },
      {
        category: "SUPPLIER" as const,
        customerType: "WHOLESALE" as const,
        identificationType: "RUC" as const,
        identificationNumber: "1790099999001",
        name: "Proveedor Demo S.A.",
        email: "proveedor@example.com",
        phone: "022222222"
      },
      {
        category: "EMPLOYEE" as const,
        customerType: "RETAIL" as const,
        identificationType: "CEDULA" as const,
        identificationNumber: "1700000002",
        name: "Empleado Demo",
        email: "empleado@example.com",
        phone: "0992222222"
      }
    ].map((person) =>
      prisma.person.upsert({
        where: { companyId_identificationNumber: { companyId: company.id, identificationNumber: person.identificationNumber } },
        update: {
          category: person.category,
          customerType: person.customerType,
          identificationType: person.identificationType,
          name: person.name,
          email: person.email,
          phone: person.phone
        },
        create: {
          tenantId: tenant.id,
          companyId: company.id,
          ...person,
          createdBy: user.id
        }
      })
    )
  );

  await prisma.supplier.upsert({
    where: { companyId_fiscalId: { companyId: company.id, fiscalId: "1790099999001" } },
    update: {},
    create: {
      tenantId: tenant.id,
      companyId: company.id,
      fiscalId: "1790099999001",
      identificationType: "RUC",
      legalName: "Proveedor Demo S.A.",
      tradeName: "Proveedor Demo",
      email: "proveedor@example.com",
      phone: "022222222",
      address: "Zona industrial demo",
      createdBy: user.id
    }
  });

  await Promise.all(
    [
      { code: "BOD-MAT", name: "Bodega matriz", isMain: true },
      { code: "BOD-TRF", name: "Bodega transferencias", isMain: false }
    ].map((warehouse) =>
      prisma.warehouse.upsert({
        where: { companyId_code: { companyId: company.id, code: warehouse.code } },
        update: {},
        create: {
          tenantId: tenant.id,
          companyId: company.id,
          branchId: branch.id,
          code: warehouse.code,
          name: warehouse.name,
          description: "Bodega demostrativa para fase 2",
          isMain: warehouse.isMain,
          createdBy: user.id
        }
      })
    )
  );

  const productCategory = await prisma.category.upsert({
    where: { tenantId_type_name: { tenantId: tenant.id, type: "PRODUCT", name: "Alimentos" } },
    update: {},
    create: { tenantId: tenant.id, type: "PRODUCT", name: "Alimentos", description: "Productos inventariables demo" }
  });
  const subcategory = await prisma.subcategory.upsert({
    where: { tenantId_categoryId_name: { tenantId: tenant.id, categoryId: productCategory.id, name: "Balanceados" } },
    update: {},
    create: { tenantId: tenant.id, categoryId: productCategory.id, name: "Balanceados" }
  });
  await prisma.catalogItem.upsert({
    where: { tenantId_internalCode: { tenantId: tenant.id, internalCode: "PROD-DEMO-001" } },
    update: {
      branchId: branch.id,
      model: "DEMO-2026",
      unitPrice: "8.00",
      pvp: "12.50",
      finalPrice: "12.50",
      taxRateId: iva15.id,
      salePrice: "12.50",
      cost: "8.00"
    },
    create: {
      tenantId: tenant.id,
      branchId: branch.id,
      subcategoryId: subcategory.id,
      name: "Balanceado demo",
      description: "Producto demo para inventario",
      internalCode: "PROD-DEMO-001",
      model: "DEMO-2026",
      unitPrice: "8.00",
      pvp: "12.50",
      finalPrice: "12.50",
      taxRateId: iva15.id,
      salePrice: "12.50",
      cost: "8.00"
    }
  });
}

main()
  .then(async () => prisma.$disconnect())
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
