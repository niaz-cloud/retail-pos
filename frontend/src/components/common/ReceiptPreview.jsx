import { api } from "../../services/api.js";
import { formatCurrency, formatDateTime } from "../../utils/format.js";

const printReceipt = (receipt) => {
  const printWindow = window.open("", "_blank", "width=420,height=720");

  if (!printWindow) {
    return;
  }

  const rows = receipt.items
    .map(
      (item) => `
        <tr>
          <td style="padding:8px 0;border-bottom:1px dashed #d4d4d8;">${item.product?.name ?? "Item"}</td>
          <td style="padding:8px 0;border-bottom:1px dashed #d4d4d8;text-align:center;">${item.quantity}</td>
          <td style="padding:8px 0;border-bottom:1px dashed #d4d4d8;text-align:right;">${formatCurrency(item.lineTotal)}</td>
        </tr>
      `,
    )
    .join("");

  printWindow.document.write(`
    <html>
      <head>
        <title>Receipt ${receipt.invoiceNo}</title>
      </head>
      <body style="font-family: Arial, sans-serif; margin: 24px; color: #111827;">
        <div style="max-width: 360px; margin: 0 auto;">
          <h1 style="font-size: 22px; margin: 0;">${receipt.outlet?.name ?? "Retail POS"}</h1>
          <p style="margin: 6px 0 0; color: #4b5563;">${receipt.outlet?.address ?? "Outlet receipt"}</p>
          <hr style="margin: 18px 0;" />
          <p style="margin: 4px 0;"><strong>Invoice:</strong> ${receipt.invoiceNo}</p>
          <p style="margin: 4px 0;"><strong>Date:</strong> ${formatDateTime(receipt.saleDate)}</p>
          <p style="margin: 4px 0;"><strong>Customer:</strong> ${receipt.customer?.fullName ?? "Walk-in customer"}</p>
          <table style="width: 100%; border-collapse: collapse; margin-top: 18px;">
            <thead>
              <tr>
                <th style="text-align:left; padding-bottom: 8px;">Item</th>
                <th style="text-align:center; padding-bottom: 8px;">Qty</th>
                <th style="text-align:right; padding-bottom: 8px;">Total</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
          <div style="margin-top: 18px;">
            <p style="display:flex;justify-content:space-between;margin:6px 0;"><span>Subtotal</span><strong>${formatCurrency(receipt.totals.subTotal)}</strong></p>
            <p style="display:flex;justify-content:space-between;margin:6px 0;"><span>Discount</span><strong>${formatCurrency(receipt.totals.discountAmount)}</strong></p>
            <p style="display:flex;justify-content:space-between;margin:6px 0;"><span>Tax</span><strong>${formatCurrency(receipt.totals.taxAmount)}</strong></p>
            <p style="display:flex;justify-content:space-between;margin:6px 0;"><span>Paid</span><strong>${formatCurrency(receipt.totals.paidAmount)}</strong></p>
            <p style="display:flex;justify-content:space-between;margin:6px 0;"><span>Due</span><strong>${formatCurrency(receipt.totals.dueAmount)}</strong></p>
            <p style="display:flex;justify-content:space-between;margin:10px 0 0;font-size:18px;"><span>Grand Total</span><strong>${formatCurrency(receipt.totals.grandTotal)}</strong></p>
          </div>
        </div>
        <script>
          window.onload = () => {
            window.print();
          };
        </script>
      </body>
    </html>
  `);
  printWindow.document.close();
};

const downloadInvoicePdf = async (receiptId) => {
  const response = await api.get(`/sales/${receiptId}/invoice.pdf`, {
    responseType: "blob",
  });
  const blob = response.data;
  const objectUrl = window.URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = "invoice.pdf";
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(objectUrl);
};

export function ReceiptPreview({ receipt, onClose }) {
  if (!receipt) {
    return null;
  }

  return (
    <div className="rounded-3xl border border-emerald-200 bg-emerald-50/80 p-5 shadow-panel dark:border-emerald-900/40 dark:bg-emerald-950/20">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[0.28em] text-emerald-700 dark:text-emerald-300">
            Receipt Ready
          </p>
          <h3 className="mt-2 text-xl font-semibold">{receipt.invoiceNo}</h3>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            {receipt.outlet?.name ?? "Outlet"} · {formatDateTime(receipt.saleDate)}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => printReceipt(receipt)}
            className="rounded-2xl bg-ink px-4 py-2 text-sm font-semibold text-white dark:bg-amber-500 dark:text-slate-950"
          >
            Print Receipt
          </button>
          <button
            type="button"
            onClick={() => downloadInvoicePdf(receipt.id)}
            className="rounded-2xl border border-slate-300 px-4 py-2 text-sm font-semibold dark:border-slate-700"
          >
            Invoice PDF
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-2xl border border-slate-300 px-4 py-2 text-sm font-semibold dark:border-slate-700"
          >
            Close
          </button>
        </div>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_220px]">
        <div className="rounded-2xl bg-white/80 p-4 dark:bg-slate-950/50">
          <div className="space-y-3">
            {receipt.items.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 border-b border-dashed border-slate-200 pb-3 dark:border-slate-800"
              >
                <div>
                  <p className="font-medium">{item.product?.name ?? "Item"}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-300">
                    Qty {item.quantity} x {formatCurrency(item.unitPrice)}
                  </p>
                </div>
                <p className="font-semibold">{formatCurrency(item.lineTotal)}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl bg-white/80 p-4 dark:bg-slate-950/50">
          <p className="text-sm text-slate-500 dark:text-slate-300">
            Customer: {receipt.customer?.fullName ?? "Walk-in customer"}
          </p>
          <div className="mt-4 space-y-2 text-sm">
            <div className="flex items-center justify-between">
              <span>Subtotal</span>
              <span>{formatCurrency(receipt.totals.subTotal)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span>Discount</span>
              <span>{formatCurrency(receipt.totals.discountAmount)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span>Tax</span>
              <span>{formatCurrency(receipt.totals.taxAmount)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span>Paid</span>
              <span>{formatCurrency(receipt.totals.paidAmount)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span>Due</span>
              <span>{formatCurrency(receipt.totals.dueAmount)}</span>
            </div>
            <div className="flex items-center justify-between border-t border-slate-200 pt-3 text-base font-semibold dark:border-slate-800">
              <span>Grand Total</span>
              <span>{formatCurrency(receipt.totals.grandTotal)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
