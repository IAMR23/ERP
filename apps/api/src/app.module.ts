import { Module } from "@nestjs/common";
import { JwtModule } from "@nestjs/jwt";
import { APP_GUARD } from "@nestjs/core";
import { PrismaService } from "./shared/prisma.service";
import { AuditService } from "./shared/audit.service";
import { AuthGuard } from "./shared/auth.guard";
import { PermissionGuard } from "./shared/permission.guard";
import { HealthController } from "./health.controller";
import { AuthController } from "./modules/auth/auth.controller";
import { AuthService } from "./modules/auth/auth.service";
import { CompaniesController } from "./modules/companies/companies.controller";
import { CompaniesService } from "./modules/companies/companies.service";
import { BranchesController } from "./modules/branches/branches.controller";
import { BranchesService } from "./modules/branches/branches.service";
import { RolesController } from "./modules/roles/roles.controller";
import { RolesService } from "./modules/roles/roles.service";
import { CatalogController } from "./modules/catalog/catalog.controller";
import { CatalogService } from "./modules/catalog/catalog.service";
import { StorageService } from "./modules/catalog/storage.service";
import { PeopleController } from "./modules/people/people.controller";
import { PeopleService } from "./modules/people/people.service";
import { SuppliersController } from "./modules/suppliers/suppliers.controller";
import { SuppliersService } from "./modules/suppliers/suppliers.service";
import { WarehousesController } from "./modules/warehouses/warehouses.controller";
import { WarehousesService } from "./modules/warehouses/warehouses.service";
import { InventoryController } from "./modules/inventory/inventory.controller";
import { InventoryService } from "./modules/inventory/inventory.service";
import { PaymentMethodsController } from "./modules/payment-methods/payment-methods.controller";
import { PaymentMethodsService } from "./modules/payment-methods/payment-methods.service";
import { SalesController } from "./modules/sales/sales.controller";
import { SalesService } from "./modules/sales/sales.service";

@Module({
  imports: [JwtModule.register({})],
  controllers: [
    HealthController,
    AuthController,
    CompaniesController,
    BranchesController,
    RolesController,
    CatalogController,
    PeopleController,
    SuppliersController,
    WarehousesController,
    InventoryController,
    PaymentMethodsController,
    SalesController
  ],
  providers: [
    PrismaService,
    AuditService,
    AuthService,
    CompaniesService,
    BranchesService,
    RolesService,
    CatalogService,
    StorageService,
    PeopleService,
    SuppliersService,
    WarehousesService,
    InventoryService,
    PaymentMethodsService,
    SalesService,
    { provide: APP_GUARD, useClass: AuthGuard },
    { provide: APP_GUARD, useClass: PermissionGuard }
  ]
})
export class AppModule {}
