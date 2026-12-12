import type { PastShift, RideOrder, MaintenanceRecord, ExpenseEntry } from "../context/types";

interface ExportData {
  shifts: PastShift[];
  rides: RideOrder[];
  maintenance: MaintenanceRecord[];
  expenses: ExpenseEntry[];
  totalRevenue: number;
  totalKm: number;
  netProfit: number;
}

function formatCurrencyEGP(amount: number): string {
  const safe = typeof amount === "number" && isFinite(amount) ? amount : 0;
  return `${safe.toFixed(2)} ج.م`;
}

export async function exportToPDF(data: ExportData, periodLabel: string): Promise<void> {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pageW = 190;
  let y = 20;
  const pageHeight = 297;
  const marginBottom = 25;

  const checkPage = () => {
    if (y > pageHeight - marginBottom) {
      doc.addPage();
      y = 20;
    }
  };

  const rtlText = (text: string, x: number, maxW?: number) => {
    doc.text(text, x, y, { align: "right", maxWidth: maxW || pageW });
  };

  const section = (title: string) => {
    checkPage();
    doc.setFontSize(14);
    doc.setFont("Helvetica", "bold");
    rtlText(title, pageW);
    y += 8;
    doc.setDrawColor(13, 204, 242);
    doc.setLineWidth(0.5);
    doc.line(10, y - 1, pageW + 10, y - 1);
    y += 3;
  };

  const smallText = (text: string, bold = false) => {
    checkPage();
    doc.setFontSize(10);
    doc.setFont("Helvetica", bold ? "bold" : "normal");
    rtlText(text, pageW);
    y += 5;
  };

  const kv = (k: string, v: string) => {
    checkPage();
    y += 1;
    doc.setFontSize(10);
    doc.setFont("Helvetica", "bold");
    doc.text(k, 10, y);
    doc.setFont("Helvetica", "normal");
    doc.text(v, pageW, y, { align: "right" });
    y += 5;
  };

  doc.setFontSize(18);
  doc.setFont("Helvetica", "bold");
  rtlText(`تقرير الأداء - ${periodLabel}`, pageW);
  y += 10;

  section("ملخص الأداء");
  kv("إجمالي الإيرادات", formatCurrencyEGP(data.totalRevenue));
  kv("إجمالي الكيلومترات", `${data.totalKm.toFixed(0)} كم`);
  kv("تقدير تكلفة الوقود (0.65 ج/كم)", formatCurrencyEGP(data.totalKm * 0.65));
  kv("صافي الربح", formatCurrencyEGP(data.netProfit));

  if (data.shifts.length > 0) {
    section("تفاصيل الورديات");
    for (const s of data.shifts) {
      smallText(`${s.date} | ${s.ordersCount} رحلات | ${formatCurrencyEGP(s.totalEarnings)} | ${s.drivenKm} كم`, true);
    }
  }

  if (data.maintenance.length > 0) {
    section("سجل الصيانة");
    for (const m of data.maintenance) {
      smallText(`${new Date(m.timestamp).toLocaleDateString("ar-EG")} | ${m.type === "oil_change" ? "غيار زيت" : "وقود"} | ${formatCurrencyEGP(m.cost)} | ${m.detail}`);
    }
  }

  if (data.expenses.length > 0) {
    section("المصروفات");
    for (const e of data.expenses) {
      const cat = e.category === "fuel" ? "وقود" : e.category === "maintenance" ? "صيانة" : "أخرى";
      smallText(`${new Date(e.timestamp).toLocaleDateString("ar-EG")} | ${cat} | ${formatCurrencyEGP(e.amount)} | ${e.description}`);
    }
  }

  const footerY = 285;
  doc.setFontSize(8);
  doc.setTextColor(148, 163, 184);
  doc.text("تم إنشاؤه بواسطة ديليفر هيرو - مساعدك الذكي", 105, footerY, { align: "center" });
  doc.text(new Date().toLocaleDateString("ar-EG", { numberingSystem: "latn", year: "numeric", month: "numeric", day: "numeric" }), 105, footerY + 4, { align: "center" });

  doc.save(`DeliverHero_Report_${periodLabel.replace(/\s+/g, "_")}.pdf`);
}

export async function exportToExcel(data: ExportData, periodLabel: string): Promise<void> {
  const XLSX = await import("xlsx");
  const wb = XLSX.utils.book_new();

  const summaryRows = [
    ["البيان", "القيمة"],
    ["إجمالي الإيرادات", data.totalRevenue],
    ["إجمالي الكيلومترات", data.totalKm],
    ["تكلفة الوقود (تقديرية)", data.totalKm * 0.65],
    ["صافي الأرباح", data.netProfit],
  ];
  const summarySheet = XLSX.utils.aoa_to_sheet(summaryRows);
  summarySheet["!cols"] = [{ wch: 30 }, { wch: 20 }];
  XLSX.utils.book_append_sheet(wb, summarySheet, "ملخص مالي");

  if (data.shifts.length > 0) {
    const shiftRows = [
      ["التاريخ", "عدد الرحلات", "الإيرادات", "المسافة (كم)"],
      ...data.shifts.map((s) => [s.date, s.ordersCount, s.totalEarnings, s.drivenKm]),
    ];
    const shiftSheet = XLSX.utils.aoa_to_sheet(shiftRows);
    shiftSheet["!cols"] = [{ wch: 15 }, { wch: 15 }, { wch: 15 }, { wch: 15 }];
    XLSX.utils.book_append_sheet(wb, shiftSheet, "الورديات");
  }

  if (data.maintenance.length > 0) {
    const maintRows = [
      ["التاريخ", "النوع", "التكلفة", "التفاصيل"],
      ...data.maintenance.map((m) => [
        new Date(m.timestamp).toLocaleDateString("ar-EG", { numberingSystem: "latn", year: "numeric", month: "numeric", day: "numeric" }),
        m.type === "oil_change" ? "غيار زيت" : "وقود",
        m.cost,
        m.detail,
      ]),
    ];
    const maintSheet = XLSX.utils.aoa_to_sheet(maintRows);
    maintSheet["!cols"] = [{ wch: 15 }, { wch: 12 }, { wch: 12 }, { wch: 30 }];
    XLSX.utils.book_append_sheet(wb, maintSheet, "الصيانة");
  }

  if (data.expenses.length > 0) {
    const expRows = [
      ["التاريخ", "التصنيف", "المبلغ", "الوصف"],
      ...data.expenses.map((e) => [
        new Date(e.timestamp).toLocaleDateString("ar-EG", { numberingSystem: "latn", year: "numeric", month: "numeric", day: "numeric" }),
        e.category === "fuel" ? "وقود" : e.category === "maintenance" ? "صيانة" : "أخرى",
        e.amount,
        e.description,
      ]),
    ];
    const expSheet = XLSX.utils.aoa_to_sheet(expRows);
    expSheet["!cols"] = [{ wch: 15 }, { wch: 12 }, { wch: 12 }, { wch: 30 }];
    XLSX.utils.book_append_sheet(wb, expSheet, "المصروفات");
  }

  XLSX.writeFile(wb, `DeliverHero_Report_${periodLabel.replace(/\s+/g, "_")}.xlsx`);
}

export function exportToCSV<R extends Record<string, unknown>>(rows: R[], filename: string): void {
  if (rows.length === 0) return;
  const headers = Object.keys(rows[0]);
  const csvContent = [
    headers.join(","),
    ...rows.map((row) => headers.map((h) => {
      const val = row[h];
      const str = val == null ? "" : String(val);
      return str.includes(",") || str.includes('"') ? `"${str.replace(/"/g, '""')}"` : str;
    }).join(",")),
  ].join("\n");

  const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename.endsWith(".csv") ? filename : `${filename}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
