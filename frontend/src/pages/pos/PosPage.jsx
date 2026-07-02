import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { PageHeader } from "../../components/common/PageHeader.jsx";
import { LoadingSpinner } from "../../components/common/LoadingSpinner.jsx";
import { ReceiptPreview } from "../../components/common/ReceiptPreview.jsx";
import { api } from "../../services/api.js";
import { formatCurrency } from "../../utils/format.js";
import { getApiErrorMessage } from "../../utils/apiError.js";

export function PosPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [selectedOutletId, setSelectedOutletId] = useState("");
  const [selectedAccountId, setSelectedAccountId] = useState("");
  const [selectedCustomerId, setSelectedCustomerId] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("CASH");
  const [saleDiscount, setSaleDiscount] = useState(0);
  const [paidAmount, setPaidAmount] = useState(0);
  const [cart, setCart] = useState([]);
  const [latestSaleId, setLatestSaleId] = useState("");
  const [checkoutError, setCheckoutError] = useState("");
  const [barcodeInput, setBarcodeInput] = useState("");

  const { data: productsData, isLoading } = useQuery({
    queryKey: ["pos-products", search],
    queryFn: async () => {
      const response = await api.get("/products", {
        params: {
          search,
          limit: 20,
        },
      });
      return response.data.data;
    },
    retry: false,
  });

  const { data: posContext } = useQuery({
    queryKey: ["pos-context", selectedOutletId],
    queryFn: async () => {
      const response = await api.get("/sales/context", {
        params: selectedOutletId ? { outletId: selectedOutletId } : undefined,
      });
      return response.data.data;
    },
    retry: false,
  });

  const { data: customers = [] } = useQuery({
    queryKey: ["customers-select"],
    queryFn: async () => {
      const response = await api.get("/customers", { params: { limit: 100 } });
      return response.data.data;
    },
    retry: false,
  });

  const saleMutation = useMutation({
    mutationFn: async (payload) => {
      const response = await api.post("/sales", payload);
      return response.data.data;
    },
    onSuccess: (sale) => {
      setCart([]);
      setSaleDiscount(0);
      setPaidAmount(0);
      setSelectedCustomerId("");
      setSelectedAccountId("");
      setCheckoutError("");
      setLatestSaleId(sale.id);
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["pos-products"] });
      queryClient.invalidateQueries({ queryKey: ["sale-receipt", sale.id] });
    },
    onError: (error) => {
      setCheckoutError(getApiErrorMessage(error, "Unable to complete sale."));
    },
  });

  const { data: receiptData } = useQuery({
    queryKey: ["sale-receipt", latestSaleId],
    queryFn: async () => (await api.get(`/sales/${latestSaleId}/receipt`)).data.data,
    enabled: Boolean(latestSaleId),
    retry: false,
  });

  const outlets = posContext?.outlets ?? [];
  const accounts = posContext?.accounts ?? [];

  useEffect(() => {
    if (!selectedOutletId && posContext?.selectedOutletId) {
      setSelectedOutletId(posContext.selectedOutletId);
    }
  }, [posContext?.selectedOutletId, selectedOutletId]);

  useEffect(() => {
    if (accounts.length === 0) {
      if (selectedAccountId) {
        setSelectedAccountId("");
      }
      return;
    }

    const selectedAccountStillAvailable = accounts.some((account) => account.id === selectedAccountId);
    if (selectedAccountStillAvailable) {
      return;
    }

    const preferredAccountId =
      accounts.find((account) => account.type === "CASH")?.id ?? accounts[0]?.id ?? "";
    setSelectedAccountId(preferredAccountId);
  }, [accounts, selectedAccountId]);

  const addToCart = (product) => {
    setCheckoutError("");
    setCart((current) => {
      const existing = current.find((item) => item.productId === product.id);
      if (existing) {
        return current.map((item) =>
          item.productId === product.id ? { ...item, quantity: item.quantity + 1 } : item,
        );
      }

      return [
        ...current,
        {
          productId: product.id,
          name: product.name,
          quantity: 1,
          unitPrice: Number(product.sellingPrice),
        },
      ];
    });
  };

  const handleBarcodeSubmit = async (event) => {
    event.preventDefault();

    if (!barcodeInput.trim()) {
      return;
    }

    try {
      const response = await api.get(`/products/barcode/${encodeURIComponent(barcodeInput.trim())}`);
      addToCart(response.data.data);
      setBarcodeInput("");
    } catch (error) {
      setCheckoutError(getApiErrorMessage(error, "No product matched that barcode."));
    }
  };

  const updateCartQuantity = (productId, quantity) => {
    setCheckoutError("");
    if (!Number.isFinite(quantity) || quantity <= 0) {
      setCart((current) => current.filter((item) => item.productId !== productId));
      return;
    }

    setCart((current) =>
      current.map((item) =>
        item.productId === productId ? { ...item, quantity: Math.max(1, quantity) } : item,
      ),
    );
  };

  const removeFromCart = (productId) => {
    setCheckoutError("");
    setCart((current) => current.filter((item) => item.productId !== productId));
  };

  const subtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0),
    [cart],
  );
  const discountAmount = Number(saleDiscount || 0);
  const collectedAmount = Number(paidAmount || 0);
  const grandTotal = Math.max(0, subtotal - discountAmount);
  const dueAmount = Math.max(0, grandTotal - collectedAmount);
  const isDueSale = collectedAmount === 0;
  const isOverpaid = collectedAmount > grandTotal;
  const itemCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const handleCheckout = async () => {
    if (!selectedOutletId || cart.length === 0) {
      setCheckoutError("Choose an outlet and add at least one product before checkout.");
      return;
    }

    if (discountAmount > subtotal) {
      setCheckoutError("Discount cannot be greater than the subtotal.");
      return;
    }

    if (isOverpaid) {
      setCheckoutError("Paid amount cannot be greater than the grand total.");
      return;
    }

    if (collectedAmount > 0 && !selectedAccountId) {
      setCheckoutError("Choose the account where this payment will be received.");
      return;
    }

    await saleMutation.mutateAsync({
      outletId: selectedOutletId,
      accountId: selectedAccountId,
      customerId: selectedCustomerId || null,
      paymentMethod,
      discountAmount,
      paidAmount: collectedAmount,
      items: cart.map((item) => ({
        productId: item.productId,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
      })),
    });
  };

  if (isLoading) {
    return <LoadingSpinner />;
  }

  if (!productsData) {
    return (
      <div className="rounded-3xl border border-red-200 bg-red-50 p-6 text-sm text-red-700 dark:border-red-900/40 dark:bg-red-950/30 dark:text-red-200">
        POS data is unavailable. Start the backend and seed the database so outlets, accounts, customers, and products can load.
      </div>
    );
  }

  const products = productsData ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="POS Terminal"
        description="Fast search, barcode entry, cart handling, multi-method payment, due support, and printable receipt flow live here."
      />

      {receiptData ? (
        <ReceiptPreview receipt={receiptData} onClose={() => setLatestSaleId("")} />
      ) : null}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_420px]">
        <section className="rounded-3xl border border-white/40 bg-white/70 p-5 shadow-panel dark:border-slate-800 dark:bg-slate-900/70">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="text-lg font-semibold">Product Search</h2>
              <p className="text-sm text-slate-500 dark:text-slate-300">
                Search by name, SKU, or barcode and add products to the cart.
              </p>
            </div>
            <div className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
              {products.length} products shown
            </div>
          </div>

          <div className="mt-4">
            <input
              placeholder="Search by product name, SKU, or barcode"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="w-full rounded-2xl border border-slate-300 bg-white/70 px-4 py-3 dark:border-slate-700 dark:bg-slate-950/50"
            />
          </div>

          <form onSubmit={handleBarcodeSubmit} className="mt-4 flex flex-col gap-3 md:flex-row">
            <input
              placeholder="Scan barcode and press Enter"
              value={barcodeInput}
              onChange={(event) => setBarcodeInput(event.target.value)}
              className="flex-1 rounded-2xl border border-slate-300 bg-white/70 px-4 py-3 dark:border-slate-700 dark:bg-slate-950/50"
            />
            <button
              type="submit"
              className="rounded-2xl border border-slate-300 px-5 py-3 text-sm font-semibold dark:border-slate-700"
            >
              Add by Barcode
            </button>
          </form>

          <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {products.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl border border-slate-200/70 p-5 dark:border-slate-700"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold">{item.name}</p>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-300">{item.sku}</p>
                  </div>
                  <span className="rounded-full bg-emerald-100 px-2 py-1 text-xs font-semibold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200">
                    {formatCurrency(item.sellingPrice)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => addToCart(item)}
                  className="mt-4 rounded-xl bg-ink px-4 py-2 text-sm font-semibold text-white dark:bg-amber-500 dark:text-slate-950"
                >
                  Add to cart
                </button>
              </div>
            ))}
            {products.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 p-5 text-sm text-slate-600 dark:border-slate-700 dark:text-slate-300">
                No products found. Add products from the Products module first.
              </div>
            ) : null}
          </div>
        </section>

        <aside className="rounded-3xl border border-white/40 bg-white/70 p-5 shadow-panel dark:border-slate-800 dark:bg-slate-900/70">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold">Checkout Panel</h2>
              <p className="text-sm text-slate-500 dark:text-slate-300">
                Review the cart, select the customer, then collect payment.
              </p>
            </div>
            <div className="rounded-2xl bg-amber-100 px-3 py-2 text-right text-xs font-semibold text-amber-900 dark:bg-amber-500/15 dark:text-amber-200">
              <p>{itemCount} item{itemCount === 1 ? "" : "s"}</p>
              <p>{cart.length} line{cart.length === 1 ? "" : "s"}</p>
            </div>
          </div>

          <div className="mt-5 space-y-5">
            <div className="rounded-2xl border border-slate-200/70 p-4 dark:border-slate-800">
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500 dark:text-slate-400">
                1. Sale Setup
              </p>
              <div className="mt-3 space-y-3">
                <label className="block">
                  <span className="mb-2 block text-sm font-medium">Outlet</span>
                  <select
                    value={selectedOutletId}
                    onChange={(event) => setSelectedOutletId(event.target.value)}
                    disabled={outlets.length <= 1}
                    className="w-full rounded-2xl border border-slate-300 bg-white/70 px-4 py-3 dark:border-slate-700 dark:bg-slate-950/50"
                  >
                    <option value="">Choose outlet</option>
                    {outlets.map((outlet) => (
                      <option key={outlet.id} value={outlet.id}>
                        {outlet.name}
                      </option>
                    ))}
                  </select>
                  <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                    {outlets.length <= 1
                      ? "Your assigned outlet is selected automatically for POS checkout."
                      : "Choose the outlet where this sale is being processed."}
                  </p>
                </label>

                <label className="block">
                  <span className="mb-2 block text-sm font-medium">Customer</span>
                  <select
                    value={selectedCustomerId}
                    onChange={(event) => setSelectedCustomerId(event.target.value)}
                    className="w-full rounded-2xl border border-slate-300 bg-white/70 px-4 py-3 dark:border-slate-700 dark:bg-slate-950/50"
                  >
                    <option value="">Walk-in customer</option>
                    {customers.map((customer) => (
                      <option key={customer.id} value={customer.id}>
                        {customer.fullName}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200/70 p-4 dark:border-slate-800">
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500 dark:text-slate-400">
                  2. Cart Items
                </p>
                {cart.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => {
                      setCart([]);
                      setCheckoutError("");
                    }}
                    className="text-xs font-semibold text-red-600 dark:text-red-300"
                  >
                    Clear cart
                  </button>
                ) : null}
              </div>

              <div className="mt-3 space-y-3">
                {cart.map((row) => (
                  <div key={row.productId} className="rounded-2xl border border-slate-200/70 p-4 dark:border-slate-800">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-medium">{row.name}</p>
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-300">
                          Unit price: {formatCurrency(row.unitPrice)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFromCart(row.productId)}
                        className="text-xs font-semibold text-red-600 dark:text-red-300"
                      >
                        Remove
                      </button>
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-3">
                      <label className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-300">
                        <span>Qty</span>
                        <input
                          type="number"
                          min="1"
                          value={row.quantity}
                          onChange={(event) =>
                            updateCartQuantity(row.productId, Number(event.target.value))
                          }
                          className="w-20 rounded-xl border border-slate-300 bg-white/70 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950/50"
                        />
                      </label>
                      <p className="font-semibold">{formatCurrency(row.unitPrice * row.quantity)}</p>
                    </div>
                  </div>
                ))}

                {cart.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-300 p-4 text-sm text-slate-500 dark:border-slate-700 dark:text-slate-300">
                    Your cart is empty. Add products from the left side to begin.
                  </div>
                ) : null}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200/70 p-4 dark:border-slate-800">
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500 dark:text-slate-400">
                3. Payment Details
              </p>

              <div className="mt-3 space-y-3">
                <label className="block">
                  <span className="mb-2 block text-sm font-medium">Payment account</span>
                  <select
                    value={selectedAccountId}
                    onChange={(event) => setSelectedAccountId(event.target.value)}
                    disabled={accounts.length === 0}
                    className="w-full rounded-2xl border border-slate-300 bg-white/70 px-4 py-3 dark:border-slate-700 dark:bg-slate-950/50"
                  >
                    <option value="">Choose account {isDueSale ? "(optional for due sale)" : ""}</option>
                    {accounts.map((account) => (
                      <option key={account.id} value={account.id}>
                        {account.name}
                      </option>
                    ))}
                  </select>
                  <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                    Leave this empty only if no money is collected right now.
                  </p>
                </label>

                <label className="block">
                  <span className="mb-2 block text-sm font-medium">Payment method</span>
                  <select
                    value={paymentMethod}
                    onChange={(event) => setPaymentMethod(event.target.value)}
                    className="w-full rounded-2xl border border-slate-300 bg-white/70 px-4 py-3 dark:border-slate-700 dark:bg-slate-950/50"
                  >
                    <option value="CASH">Cash</option>
                    <option value="BANK">Bank</option>
                    <option value="MOBILE_BANKING">Mobile Banking</option>
                  </select>
                </label>

                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block">
                    <span className="mb-2 block text-sm font-medium">Sale discount</span>
                    <input
                      type="number"
                      min="0"
                      max={subtotal}
                      value={saleDiscount}
                      onChange={(event) => setSaleDiscount(event.target.value)}
                      placeholder="0"
                      className="w-full rounded-2xl border border-slate-300 bg-white/70 px-4 py-3 dark:border-slate-700 dark:bg-slate-950/50"
                    />
                  </label>

                  <label className="block">
                    <span className="mb-2 block text-sm font-medium">Paid amount</span>
                    <input
                      type="number"
                      min="0"
                      max={grandTotal}
                      value={paidAmount}
                      onChange={(event) => setPaidAmount(event.target.value)}
                      placeholder="0"
                      className={`w-full rounded-2xl border bg-white/70 px-4 py-3 dark:bg-slate-950/50 ${
                        isOverpaid
                          ? "border-red-400 dark:border-red-500"
                          : "border-slate-300 dark:border-slate-700"
                      }`}
                    />
                  </label>
                </div>

                {isOverpaid ? (
                  <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/40 dark:bg-red-950/20 dark:text-red-300">
                    Paid amount is higher than the grand total. Reduce it before checkout.
                  </div>
                ) : (
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-950/30 dark:text-slate-300">
                    {dueAmount > 0
                      ? `This sale will keep ${formatCurrency(dueAmount)} as customer due.`
                      : "This sale is fully paid and ready to complete."}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="mt-6 rounded-2xl border border-slate-200/70 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/30">
            <div className="space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <span>Subtotal</span>
                <span>{formatCurrency(subtotal)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Discount</span>
                <span>{formatCurrency(discountAmount)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Collected now</span>
                <span>{formatCurrency(collectedAmount)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Due after sale</span>
                <span>{formatCurrency(dueAmount)}</span>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-slate-200 pt-4 text-base font-semibold dark:border-slate-800">
              <span>Grand Total</span>
              <span>{formatCurrency(grandTotal)}</span>
            </div>

            <button
              type="button"
              onClick={handleCheckout}
              disabled={saleMutation.isPending || cart.length === 0}
              className="mt-4 w-full rounded-2xl bg-amber-500 px-5 py-3 text-sm font-semibold text-slate-950 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saleMutation.isPending ? "Processing sale..." : "Complete Checkout"}
            </button>

            {saleMutation.isSuccess ? (
              <p className="mt-3 text-sm text-emerald-700 dark:text-emerald-300">
                Sale completed successfully. Receipt {receiptData?.invoiceNo ? `for ${receiptData.invoiceNo}` : "is ready"}.
              </p>
            ) : null}

            {saleMutation.isError || checkoutError ? (
              <p className="mt-3 text-sm text-red-700 dark:text-red-300">
                {checkoutError || "Unable to complete sale. Check outlet, account, stock, and payment values."}
              </p>
            ) : null}
          </div>
        </aside>
      </div>
    </div>
  );
}
