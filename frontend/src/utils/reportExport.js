import { api } from "../services/api.js";

const getFilename = (disposition, fallback) => {
  const match = disposition?.match(/filename="?([^"]+)"?/i);
  return match?.[1] ?? fallback;
};

export async function exportReport(format = "pdf", reportType = "sales") {
  const response = await api.get(`/reports/export/${format}`, {
    params: { reportType },
    responseType: "blob",
  });

  const blob = new Blob([response.data], {
    type: response.headers["content-type"] ?? "application/octet-stream",
  });
  const objectUrl = window.URL.createObjectURL(blob);
  const disposition = response.headers["content-disposition"];
  const filename = getFilename(disposition, format === "excel" ? "report.xlsx" : "report.pdf");

  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(objectUrl);
}
