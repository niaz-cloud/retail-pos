import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, AccountType } from "@prisma/client";
import pg from "pg";
import dotenv from "dotenv";
import { permissionCatalog, rolePermissionMap } from "../src/config/permissions.js";

dotenv.config();

const { Pool } = pg;
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  await prisma.permission.createMany({
    data: permissionCatalog,
    skipDuplicates: true,
  });

  const roleNames = Object.keys(rolePermissionMap);

  for (const roleName of roleNames) {
    await prisma.role.upsert({
      where: { name: roleName },
      update: {},
      create: {
        name: roleName,
        description: `${roleName} system role`,
      },
    });
  }

  const permissions = await prisma.permission.findMany();
  const roles = await prisma.role.findMany();

  for (const role of roles) {
    const permissionCodes = rolePermissionMap[role.name] ?? [];
    const selectedPermissions = permissions.filter((permission) =>
      permissionCodes.includes(permission.code),
    );

    for (const permission of selectedPermissions) {
      await prisma.rolePermission.upsert({
        where: {
          roleId_permissionId: {
            roleId: role.id,
            permissionId: permission.id,
          },
        },
        update: {},
        create: {
          roleId: role.id,
          permissionId: permission.id,
        },
      });
    }
  }

  const outlet = await prisma.outlet.upsert({
    where: { code: "HQ" },
    update: {},
    create: {
      name: "Head Office",
      code: "HQ",
      address: "Primary retail control center",
    },
  });

  const superAdminRole = roles.find((role) => role.name === "Super Admin");
  const adminRole = roles.find((role) => role.name === "Admin");
  const managerRole = roles.find((role) => role.name === "Manager");
  const cashierRole = roles.find((role) => role.name === "Cashier");
  const passwordHash = await bcrypt.hash("Admin@123", 10);

  if (superAdminRole) {
    await prisma.user.upsert({
      where: { email: "superadmin@retailpos.local" },
      update: {},
      create: {
        fullName: "Super Admin",
        email: "superadmin@retailpos.local",
        passwordHash,
        roleId: superAdminRole.id,
        outletId: outlet.id,
      },
    });
  }

  const staffUsers = [
    { fullName: "Operations Admin", email: "admin@retailpos.local", roleId: adminRole?.id },
    { fullName: "Store Manager", email: "manager@retailpos.local", roleId: managerRole?.id },
    { fullName: "Front Desk Cashier", email: "cashier@retailpos.local", roleId: cashierRole?.id },
  ].filter((user) => user.roleId);

  for (const staffUser of staffUsers) {
    await prisma.user.upsert({
      where: { email: staffUser.email },
      update: {
        fullName: staffUser.fullName,
        roleId: staffUser.roleId,
        outletId: outlet.id,
      },
      create: {
        fullName: staffUser.fullName,
        email: staffUser.email,
        passwordHash,
        roleId: staffUser.roleId,
        outletId: outlet.id,
      },
    });
  }

  const systemAccounts = [
    { name: "Cash Account", code: "ACC-CASH-001", type: AccountType.CASH },
    { name: "Bank Account", code: "ACC-BANK-001", type: AccountType.BANK },
    {
      name: "Mobile Banking Account",
      code: "ACC-MOB-001",
      type: AccountType.MOBILE_BANKING,
    },
    { name: "Sales Revenue", code: "ACC-SALES-001", type: AccountType.INCOME },
    { name: "Accounts Receivable", code: "ACC-AR-001", type: AccountType.ASSET },
  ];

  for (const account of systemAccounts) {
    await prisma.account.upsert({
      where: { code: account.code },
      update: {},
      create: {
        ...account,
        outletId: outlet.id,
        isSystem: true,
      },
    });
  }

  const beveragesCategory = await prisma.category.upsert({
    where: { name: "Beverages" },
    update: {
      description: "Seeded product category",
    },
    create: {
      name: "Beverages",
      description: "Seeded product category",
    },
  });

  const snacksCategory = await prisma.category.upsert({
    where: { name: "Snacks" },
    update: {
      description: "Seeded snack category",
    },
    create: {
      name: "Snacks",
      description: "Seeded snack category",
    },
  });

  const houseBrand = await prisma.brand.upsert({
    where: { name: "RetailPOS House Brand" },
    update: {
      description: "Seeded demo brand",
    },
    create: {
      name: "RetailPOS House Brand",
      description: "Seeded demo brand",
    },
  });

  const demoProducts = [
    {
      name: "Premium Tea Pack",
      sku: "TEA-001",
      barcode: "890000000001",
      purchasePrice: 3.5,
      sellingPrice: 5,
      reorderLevel: 10,
      categoryId: beveragesCategory.id,
      brandId: houseBrand.id,
    },
    {
      name: "Salted Biscuits",
      sku: "SNK-001",
      barcode: "890000000002",
      purchasePrice: 1.8,
      sellingPrice: 3,
      reorderLevel: 12,
      categoryId: snacksCategory.id,
      brandId: houseBrand.id,
    },
  ];

  for (const product of demoProducts) {
    const savedProduct = await prisma.product.upsert({
      where: { sku: product.sku },
      update: {
        name: product.name,
        barcode: product.barcode,
        purchasePrice: product.purchasePrice,
        sellingPrice: product.sellingPrice,
        reorderLevel: product.reorderLevel,
        categoryId: product.categoryId,
        brandId: product.brandId,
      },
      create: product,
    });

    const openingQuantity = savedProduct.sku === "TEA-001" ? 40 : 30;

    await prisma.productStock.upsert({
      where: {
        outletId_productId: {
          outletId: outlet.id,
          productId: savedProduct.id,
        },
      },
      update: {
        quantity: openingQuantity,
      },
      create: {
        outletId: outlet.id,
        productId: savedProduct.id,
        quantity: openingQuantity,
      },
    });

    const existingOpening = await prisma.stockMovement.findFirst({
      where: {
        outletId: outlet.id,
        productId: savedProduct.id,
        movementType: "OPENING",
        note: "Seed opening stock",
      },
    });

    if (!existingOpening) {
      await prisma.stockMovement.create({
        data: {
          outletId: outlet.id,
          productId: savedProduct.id,
          movementType: "OPENING",
          quantity: openingQuantity,
          note: "Seed opening stock",
        },
      });
    }
  }

  await prisma.customer.upsert({
    where: { phone: "01700000001" },
    update: {
      fullName: "Walk-in Preferred Customer",
      email: "customer@retailpos.local",
      address: "Demo customer address",
    },
    create: {
      fullName: "Walk-in Preferred Customer",
      phone: "01700000001",
      email: "customer@retailpos.local",
      address: "Demo customer address",
    },
  });

  await prisma.supplier.upsert({
    where: { phone: "01800000001" },
    update: {
      companyName: "RetailPOS Demo Supplier",
      contactName: "Supplier Desk",
      email: "supplier@retailpos.local",
      address: "Demo supplier address",
    },
    create: {
      companyName: "RetailPOS Demo Supplier",
      contactName: "Supplier Desk",
      phone: "01800000001",
      email: "supplier@retailpos.local",
      address: "Demo supplier address",
    },
  });
}

main()
  .then(async () => {
    await prisma.$disconnect();
    await pool.end();
    console.log("Retail POS seed completed.");
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    await pool.end();
    process.exit(1);
  });
