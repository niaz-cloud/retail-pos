import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import process from "node:process";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const reportsDir = path.join(rootDir, "docs", "test-reports");

const args = new Set(process.argv.slice(2));
const shouldRunWriteFlows = args.has("--write");
const saveReport = !args.has("--no-save");

const config = {
  apiBase: process.env.POS_API_BASE ?? "http://localhost:5001/api/v1",
  email: process.env.POS_TEST_EMAIL ?? "superadmin@retailpos.local",
  password: process.env.POS_TEST_PASSWORD ?? "Admin@123",
};

const state = {
  token: null,
  outletId: null,
  cashAccountId: null,
  bankAccountId: null,
  productId: null,
  categoryId: null,
  brandId: null,
  customerId: null,
  supplierId: null,
  saleId: null,
  purchaseId: null,
};

const apiRoot = config.apiBase.replace(/\/+$/, "");
const appOrigin = new URL(config.apiBase).origin;
const resolveApiUrl = (route) => `${apiRoot}${route.startsWith("/") ? route : `/${route}`}`;

const results = [];
const qaStamp = `${Date.now()}`;

const formatError = async (response) => {
  const text = await response.text();

  try {
    const payload = JSON.parse(text);
    return payload.message ?? text;
  } catch {
    return text || `${response.status} ${response.statusText}`;
  }
};

const apiRequest = async (route, { method = "GET", body, token } = {}) => {
  const startedAt = Date.now();
  const response = await fetch(resolveApiUrl(route), {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  const durationMs = Date.now() - startedAt;
  const contentType = response.headers.get("content-type") ?? "";

  if (!response.ok) {
    const message = await formatError(response);
    throw new Error(`${response.status} ${response.statusText}: ${message}`);
  }

  if (contentType.includes("application/json")) {
    return {
      durationMs,
      response,
      data: await response.json(),
    };
  }

  return {
    durationMs,
    response,
    data: await response.text(),
  };
};

const addResult = ({ name, ok, detail, durationMs = 0, severity = "info" }) => {
  results.push({
    name,
    ok,
    detail,
    durationMs,
    severity,
  });
};

const runStep = async (name, action, severity = "info") => {
  try {
    const { detail, durationMs = 0 } = await action();
    addResult({ name, ok: true, detail, durationMs, severity });
  } catch (error) {
    addResult({
      name,
      ok: false,
      detail: error instanceof Error ? error.message : String(error),
      severity,
    });
  }
};

const requireValue = (value, label) => {
  if (!value) {
    throw new Error(`${label} is unavailable from previous step`);
  }

  return value;
};

const buildMarkdownReport = () => {
  const passed = results.filter((result) => result.ok).length;
  const failed = results.length - passed;
  const mode = shouldRunWriteFlows ? "write" : "smoke";

  const lines = [
    "# Manual Test Engine Report",
    "",
    `- Mode: \`${mode}\``,
    `- API Base: \`${config.apiBase}\``,
    `- Generated At: \`${new Date().toISOString()}\``,
    `- Passed: \`${passed}\``,
    `- Failed: \`${failed}\``,
    "",
    "| Result | Step | Detail |",
    "| --- | --- | --- |",
    ...results.map((result) => {
      const symbol = result.ok ? "PASS" : "FAIL";
      const detail = String(result.detail).replaceAll("\n", " ").replaceAll("|", "\\|");
      return `| ${symbol} | ${result.name} | ${detail} |`;
    }),
    "",
  ];

  return lines.join("\n");
};

const writeReports = async () => {
  await mkdir(reportsDir, { recursive: true });

  const summary = {
    generatedAt: new Date().toISOString(),
    mode: shouldRunWriteFlows ? "write" : "smoke",
    apiBase: config.apiBase,
    passed: results.filter((result) => result.ok).length,
    failed: results.filter((result) => !result.ok).length,
    results,
  };

  const jsonPath = path.join(reportsDir, "manual-test-latest.json");
  const mdPath = path.join(reportsDir, "manual-test-latest.md");

  await writeFile(jsonPath, `${JSON.stringify(summary, null, 2)}\n`, "utf8");
  await writeFile(mdPath, `${buildMarkdownReport()}\n`, "utf8");

  return { jsonPath, mdPath };
};

await runStep("API health", async () => {
  const startedAt = Date.now();
  const response = await fetch(`${appOrigin}/health`);
  const durationMs = Date.now() - startedAt;

  if (!response.ok) {
    throw new Error(`${response.status} ${response.statusText}: ${await formatError(response)}`);
  }

  const data = await response.json();
  return { detail: data.message ?? "Health OK", durationMs };
});

await runStep("Auth login", async () => {
  const { data, durationMs } = await apiRequest("/auth/login", {
    method: "POST",
    body: {
      email: config.email,
      password: config.password,
    },
  });

  state.token = data?.data?.token ?? null;
  requireValue(state.token, "JWT token");

  return {
    detail: `${data.message} as ${data?.data?.user?.email ?? config.email}`,
    durationMs,
  };
}, "critical");

await runStep("Auth profile", async () => {
  const { data, durationMs } = await apiRequest("/auth/me", {
    token: requireValue(state.token, "JWT token"),
  });

  return {
    detail: `${data?.data?.fullName ?? "User"} (${data?.data?.role?.name ?? data?.data?.role ?? "unknown role"})`,
    durationMs,
  };
}, "critical");

await runStep("Dashboard snapshot", async () => {
  const { data, durationMs } = await apiRequest("/dashboard", {
    token: requireValue(state.token, "JWT token"),
  });

  return {
    detail: `sales=${data?.data?.kpis?.totalSales ?? "n/a"}, purchases=${data?.data?.kpis?.totalPurchases ?? "n/a"}`,
    durationMs,
  };
});

await runStep("Outlets list", async () => {
  const { data, durationMs } = await apiRequest("/outlets?limit=20", {
    token: requireValue(state.token, "JWT token"),
  });
  state.outletId = data?.data?.[0]?.id ?? null;

  return {
    detail: `count=${data?.data?.length ?? 0}`,
    durationMs,
  };
});

await runStep("Accounts list", async () => {
  const { data, durationMs } = await apiRequest("/accounts?limit=50", {
    token: requireValue(state.token, "JWT token"),
  });

  const rows = data?.data ?? [];
  state.cashAccountId = rows.find((row) => row.type === "CASH")?.id ?? null;
  state.bankAccountId = rows.find((row) => row.type === "BANK")?.id ?? null;

  return {
    detail: `count=${rows.length}`,
    durationMs,
  };
});

await runStep("Products list", async () => {
  const { data, durationMs } = await apiRequest("/products?limit=20", {
    token: requireValue(state.token, "JWT token"),
  });

  return {
    detail: `count=${data?.data?.length ?? 0}`,
    durationMs,
  };
});

await runStep("POS context", async () => {
  const { data, durationMs } = await apiRequest("/sales/context", {
    token: requireValue(state.token, "JWT token"),
  });

  return {
    detail: `outlets=${data?.data?.outlets?.length ?? 0}, accounts=${data?.data?.accounts?.length ?? 0}`,
    durationMs,
  };
});

await runStep("Inventory stock", async () => {
  const { data, durationMs } = await apiRequest("/inventory/stock?limit=20", {
    token: requireValue(state.token, "JWT token"),
  });

  return {
    detail: `rows=${data?.data?.length ?? 0}`,
    durationMs,
  };
});

await runStep("Notifications list", async () => {
  const { data, durationMs } = await apiRequest("/notifications?limit=10", {
    token: requireValue(state.token, "JWT token"),
  });

  return {
    detail: `count=${data?.data?.length ?? 0}; unread=${data?.meta?.unreadCount ?? data?.meta?.unread ?? "n/a"}`,
    durationMs,
  };
});

const reportRoutes = [
  "/reports/sales/daily",
  "/reports/sales/monthly",
  "/reports/profit",
  "/reports/expenses",
  "/reports/customer-dues",
  "/reports/supplier-dues",
  "/reports/product-profit",
  "/reports/category-profit",
  "/reports/stock",
  "/reports/profit-loss",
  "/reports/balance-sheet",
  "/reports/export/pdf",
  "/reports/export/excel",
];

for (const route of reportRoutes) {
  await runStep(`Report ${route}`, async () => {
    const { response, durationMs } = await apiRequest(route, {
      token: requireValue(state.token, "JWT token"),
    });

    return {
      detail: `status=${response.status}; type=${response.headers.get("content-type") ?? "unknown"}`,
      durationMs,
    };
  });
}

if (shouldRunWriteFlows) {
  await runStep("Create category", async () => {
    const { data, durationMs } = await apiRequest("/categories", {
      method: "POST",
      token: requireValue(state.token, "JWT token"),
      body: {
        name: `QA Category ${qaStamp}`,
        description: "Manual test engine generated category",
      },
    });
    state.categoryId = data?.data?.id ?? null;

    return {
      detail: data?.data?.name ?? "Category created",
      durationMs,
    };
  }, "critical");

  await runStep("Create brand", async () => {
    const { data, durationMs } = await apiRequest("/brands", {
      method: "POST",
      token: requireValue(state.token, "JWT token"),
      body: {
        name: `QA Brand ${qaStamp}`,
        description: "Manual test engine generated brand",
      },
    });
    state.brandId = data?.data?.id ?? null;

    return {
      detail: data?.data?.name ?? "Brand created",
      durationMs,
    };
  }, "critical");

  await runStep("Create outlet", async () => {
    const { data, durationMs } = await apiRequest("/outlets", {
      method: "POST",
      token: requireValue(state.token, "JWT token"),
      body: {
        name: `QA Outlet ${qaStamp}`,
        code: `QA${qaStamp.slice(-4)}`,
        address: "Manual test engine branch",
        phone: "01900000000",
        email: `qa.outlet.${qaStamp}@example.com`,
        managerName: "QA Manager",
      },
    });

    state.outletId = data?.data?.id ?? state.outletId;

    return {
      detail: data?.data?.code ?? "Outlet created",
      durationMs,
    };
  }, "critical");

  await runStep("Load outlet accounts", async () => {
    const { data, durationMs } = await apiRequest(
      `/accounts?limit=50&outletId=${requireValue(state.outletId, "Outlet ID")}`,
      {
        token: requireValue(state.token, "JWT token"),
      },
    );

    const rows = data?.data ?? [];
    state.cashAccountId = rows.find((row) => row.type === "CASH")?.id ?? state.cashAccountId;
    state.bankAccountId = rows.find((row) => row.type === "BANK")?.id ?? state.bankAccountId;

    return {
      detail: `cash=${state.cashAccountId ? "yes" : "no"}, bank=${state.bankAccountId ? "yes" : "no"}`,
      durationMs,
    };
  }, "critical");

  await runStep("Create product", async () => {
    const { data, durationMs } = await apiRequest("/products", {
      method: "POST",
      token: requireValue(state.token, "JWT token"),
      body: {
        categoryId: requireValue(state.categoryId, "Category ID"),
        brandId: requireValue(state.brandId, "Brand ID"),
        name: `QA Product ${qaStamp}`,
        sku: `QA-SKU-${qaStamp}`,
        barcode: `9${qaStamp}`,
        description: "Manual test engine generated product",
        purchasePrice: 2,
        sellingPrice: 4,
        reorderLevel: 1,
      },
    });
    state.productId = data?.data?.id ?? null;

    return {
      detail: data?.data?.sku ?? "Product created",
      durationMs,
    };
  }, "critical");

  await runStep("Create customer", async () => {
    const { data, durationMs } = await apiRequest("/customers", {
      method: "POST",
      token: requireValue(state.token, "JWT token"),
      body: {
        fullName: `QA Customer ${qaStamp}`,
        phone: `017${qaStamp.slice(-8)}`,
        email: `qa.customer.${qaStamp}@example.com`,
        address: "Manual test engine customer",
      },
    });
    state.customerId = data?.data?.id ?? null;

    return {
      detail: data?.data?.fullName ?? "Customer created",
      durationMs,
    };
  }, "critical");

  await runStep("Create supplier", async () => {
    const { data, durationMs } = await apiRequest("/suppliers", {
      method: "POST",
      token: requireValue(state.token, "JWT token"),
      body: {
        companyName: `QA Supplier ${qaStamp}`,
        contactName: "QA Contact",
        phone: `018${qaStamp.slice(-8)}`,
        email: `qa.supplier.${qaStamp}@example.com`,
        address: "Manual test engine supplier",
      },
    });
    state.supplierId = data?.data?.id ?? null;

    return {
      detail: data?.data?.companyName ?? "Supplier created",
      durationMs,
    };
  }, "critical");

  await runStep("Inventory adjustment", async () => {
    const { data, durationMs } = await apiRequest("/inventory/adjustments", {
      method: "POST",
      token: requireValue(state.token, "JWT token"),
      body: {
        outletId: requireValue(state.outletId, "Outlet ID"),
        productId: requireValue(state.productId, "Product ID"),
        quantity: 5,
        direction: "IN",
        note: "Manual test engine opening stock",
      },
    });

    return {
      detail: data?.message ?? "Inventory adjusted",
      durationMs,
    };
  }, "critical");

  await runStep("Create sale", async () => {
    const { data, durationMs } = await apiRequest("/sales", {
      method: "POST",
      token: requireValue(state.token, "JWT token"),
      body: {
        outletId: requireValue(state.outletId, "Outlet ID"),
        customerId: requireValue(state.customerId, "Customer ID"),
        accountId: requireValue(state.cashAccountId, "Cash account"),
        paymentMethod: "CASH",
        paidAmount: 2,
        items: [
          {
            productId: requireValue(state.productId, "Product ID"),
            quantity: 1,
            unitPrice: 4,
          },
        ],
      },
    });
    state.saleId = data?.data?.id ?? null;

    return {
      detail: data?.data?.invoiceNo ?? "Sale created",
      durationMs,
    };
  }, "critical");

  await runStep("Sale payment", async () => {
    const { data, durationMs } = await apiRequest(`/sales/${requireValue(state.saleId, "Sale ID")}/payments`, {
      method: "POST",
      token: requireValue(state.token, "JWT token"),
      body: {
        accountId: requireValue(state.cashAccountId, "Cash account"),
        amount: 2,
        paymentMethod: "CASH",
        note: "Manual test engine due collection",
      },
    });

    return {
      detail: data?.message ?? "Sale payment recorded",
      durationMs,
    };
  }, "critical");

  await runStep("Create purchase", async () => {
    const { data, durationMs } = await apiRequest("/purchases", {
      method: "POST",
      token: requireValue(state.token, "JWT token"),
      body: {
        outletId: requireValue(state.outletId, "Outlet ID"),
        supplierId: requireValue(state.supplierId, "Supplier ID"),
        accountId: requireValue(state.cashAccountId, "Cash account"),
        paymentMethod: "CASH",
        paidAmount: 2,
        items: [
          {
            productId: requireValue(state.productId, "Product ID"),
            quantity: 2,
            unitCost: 1,
          },
        ],
      },
    });
    state.purchaseId = data?.data?.id ?? null;

    return {
      detail: data?.data?.referenceNo ?? "Purchase created",
      durationMs,
    };
  }, "critical");

  await runStep("Purchase GRN", async () => {
    const { data, durationMs } = await apiRequest(`/purchases/${requireValue(state.purchaseId, "Purchase ID")}/grn`, {
      method: "POST",
      token: requireValue(state.token, "JWT token"),
    });

    return {
      detail: data?.message ?? "GRN completed",
      durationMs,
    };
  }, "critical");

  await runStep("Purchase return", async () => {
    const { data, durationMs } = await apiRequest(`/purchases/${requireValue(state.purchaseId, "Purchase ID")}/returns`, {
      method: "POST",
      token: requireValue(state.token, "JWT token"),
      body: {
        items: [
          {
            productId: requireValue(state.productId, "Product ID"),
            quantity: 1,
          },
        ],
      },
    });

    return {
      detail: data?.message ?? "Purchase return completed",
      durationMs,
    };
  }, "critical");

  await runStep("Create expense", async () => {
    const { data, durationMs } = await apiRequest("/accounts/expenses", {
      method: "POST",
      token: requireValue(state.token, "JWT token"),
      body: {
        outletId: requireValue(state.outletId, "Outlet ID"),
        accountId: requireValue(state.cashAccountId, "Cash account"),
        title: "QA Expense",
        category: "QA",
        amount: 1,
      },
    });

    return {
      detail: data?.message ?? "Expense created",
      durationMs,
    };
  });

  await runStep("Create income", async () => {
    const { data, durationMs } = await apiRequest("/accounts/incomes", {
      method: "POST",
      token: requireValue(state.token, "JWT token"),
      body: {
        outletId: requireValue(state.outletId, "Outlet ID"),
        accountId: requireValue(state.cashAccountId, "Cash account"),
        title: "QA Income",
        category: "QA",
        amount: 1,
      },
    });

    return {
      detail: data?.message ?? "Income created",
      durationMs,
    };
  });

  await runStep("Account transfer", async () => {
    const { data, durationMs } = await apiRequest("/accounts/transfers", {
      method: "POST",
      token: requireValue(state.token, "JWT token"),
      body: {
        fromAccountId: requireValue(state.cashAccountId, "Cash account"),
        toAccountId: requireValue(state.bankAccountId, "Bank account"),
        amount: 1,
        note: "Manual test engine transfer",
      },
    });

    return {
      detail: data?.message ?? "Transfer recorded",
      durationMs,
    };
  });
}

const passed = results.filter((result) => result.ok).length;
const failed = results.length - passed;

let reportPaths = null;
if (saveReport) {
  reportPaths = await writeReports();
}

console.log("");
console.log("Manual Test Engine");
console.log(`Mode: ${shouldRunWriteFlows ? "write" : "smoke"}`);
console.log(`API: ${config.apiBase}`);
console.log(`Passed: ${passed}`);
console.log(`Failed: ${failed}`);
console.log("");

for (const result of results) {
  const prefix = result.ok ? "[PASS]" : "[FAIL]";
  console.log(`${prefix} ${result.name} - ${result.detail}`);
}

if (reportPaths) {
  console.log("");
  console.log(`Saved JSON report: ${reportPaths.jsonPath}`);
  console.log(`Saved Markdown report: ${reportPaths.mdPath}`);
}

process.exitCode = failed > 0 ? 1 : 0;
