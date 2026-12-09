"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import axiosInstance from "@/lib/axios";
import { SearchBar } from "@/components/table/SearchBar";
import { ResponsiveTable, TableColumn } from "@/components/table/ResponsiveTable";
import { EmptyState } from "@/components/table/EmptyState";
import { Pagination } from "@/components/table/Pagination";
import { RefreshCw, FileText, ShoppingCart, Receipt, Wallet } from "lucide-react";

type ReportTab = "invoices" | "purchase-orders" | "quotations" | "expenses";

interface ReportInvoice {
  id: number;
  number: string;
  period: string;
  due_date: string;
  partner_name: string;
  po_number: string;
  grand_total: number;
}

interface ReportPurchaseOrder {
  id: number;
  number: string;
  partner_name: string;
  contact_name: string;
  summary: string;
  status: string;
}

interface ReportQuotation {
  id: number;
  contact_name: string;
  lead_name: string;
  summary: string;
  total_amount: number;
}

interface ReportExpense {
  id: number;
  code: string;
  period_date: string;
  status: string;
  notes: string;
  total_amount: number;
}

function formatRupiah(amount: number): string {
  return `Rp ${amount.toLocaleString("id-ID", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })}`;
}

function extractList<T>(res: PromiseSettledResult<{ data: unknown }>): T[] {
  if (res.status !== "fulfilled") return [];
  const body = res.value.data as Record<string, unknown> | unknown[];
  if (Array.isArray(body)) return body as T[];
  const dataField = (body as Record<string, unknown>)?.data;
  if (Array.isArray(dataField)) return dataField as T[];
  const listField = (dataField as Record<string, unknown> | undefined)?.list;
  if (Array.isArray(listField)) return listField as T[];
  return [];
}

export default function FinanceReportsPage() {
  const [activeTab, setActiveTab] = useState<ReportTab>("invoices");
  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [invoices, setInvoices] = useState<ReportInvoice[]>([]);
  const [purchaseOrders, setPurchaseOrders] = useState<ReportPurchaseOrder[]>([]);
  const [quotations, setQuotations] = useState<ReportQuotation[]>([]);
  const [expenses, setExpenses] = useState<ReportExpense[]>([]);

  const fetchReports = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const [invRes, poRes, quotRes, expRes] = await Promise.allSettled([
        axiosInstance.get("/api/invoices"),
        axiosInstance.get("/api/purchase-orders"),
        axiosInstance.get("/api/quotations"),
        axiosInstance.get("/api/expenses"),
      ]);

      const allRejected = [invRes, poRes, quotRes, expRes].every(
        (r) => r.status === "rejected"
      );

      if (allRejected) {
        const firstErr = invRes.status === "rejected" ? invRes.reason : null;
        throw new Error(
          firstErr?.response?.data?.message ||
            firstErr?.message ||
            "Failed to load finance report data"
        );
      }

      const rawInvoices = extractList<Record<string, unknown>>(invRes);
      setInvoices(
        rawInvoices.map((item, idx) => ({
          id: Number(item.id ?? idx + 1),
          number: String(item.number || "-"),
          period: String(item.period || "-"),
          due_date: String(item.due_date || "-"),
          partner_name: String(
            item.partner_name ||
              (item.partner as Record<string, unknown> | undefined)?.name ||
              "-"
          ),
          po_number: String(
            item.po_number ||
              (item.purchase_order as Record<string, unknown> | undefined)
                ?.po_number ||
              "-"
          ),
          grand_total: Number(item.grand_total ?? item.total_amount ?? 0) || 0,
        }))
      );

      const rawPOs = extractList<Record<string, unknown>>(poRes);
      setPurchaseOrders(
        rawPOs.map((item, idx) => ({
          id: Number(item.id ?? idx + 1),
          number: String(item.number || `PO-${item.id ?? idx + 1}`),
          partner_name: String(
            (item.partner as Record<string, unknown> | undefined)?.name || "-"
          ),
          contact_name: String(
            (item.contact as Record<string, unknown> | undefined)?.name || "-"
          ),
          summary: String(
            (item.quotation as Record<string, unknown> | undefined)?.summary ||
              "-"
          ),
          status: String(item.status || "New"),
        }))
      );

      const rawQuotations = extractList<Record<string, unknown>>(quotRes);
      setQuotations(
        rawQuotations.map((item, idx) => ({
          id: Number(item.id ?? idx + 1),
          contact_name: String(
            (item.contact as Record<string, unknown> | undefined)?.name || "-"
          ),
          lead_name: String(
            (item.lead as Record<string, unknown> | undefined)?.name || "-"
          ),
          summary: String(item.summary || "-"),
          total_amount: Number(item.total_amount ?? 0) || 0,
        }))
      );

      const rawExpenses = extractList<Record<string, unknown>>(expRes);
      setExpenses(
        rawExpenses.map((item, idx) => ({
          id: Number(item.id ?? idx + 1),
          code: String(item.code || `EXP-${item.id ?? idx + 1}`),
          period_date: String(item.period_date || "-"),
          status: String(item.status || "-"),
          notes: String(item.notes || "-"),
          total_amount: Number(item.total_amount ?? 0) || 0,
        }))
      );
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to load finance report data";
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  useEffect(() => {
    setCurrentPage(1);
  }, [activeTab, search]);

  const totalInvoiceAmount = useMemo(
    () => invoices.reduce((sum, inv) => sum + inv.grand_total, 0),
    [invoices]
  );

  const totalQuotationAmount = useMemo(
    () => quotations.reduce((sum, q) => sum + q.total_amount, 0),
    [quotations]
  );

  const totalExpenseAmount = useMemo(
    () => expenses.reduce((sum, exp) => sum + exp.total_amount, 0),
    [expenses]
  );

  const query = search.trim().toLowerCase();

  const filteredInvoices = useMemo(
    () =>
      invoices.filter(
        (item) =>
          !query ||
          item.number.toLowerCase().includes(query) ||
          item.partner_name.toLowerCase().includes(query) ||
          item.po_number.toLowerCase().includes(query)
      ),
    [invoices, query]
  );

  const filteredPOs = useMemo(
    () =>
      purchaseOrders.filter(
        (item) =>
          !query ||
          item.number.toLowerCase().includes(query) ||
          item.partner_name.toLowerCase().includes(query) ||
          item.contact_name.toLowerCase().includes(query) ||
          item.status.toLowerCase().includes(query)
      ),
    [purchaseOrders, query]
  );

  const filteredQuotations = useMemo(
    () =>
      quotations.filter(
        (item) =>
          !query ||
          String(item.id).includes(query) ||
          item.contact_name.toLowerCase().includes(query) ||
          item.lead_name.toLowerCase().includes(query) ||
          item.summary.toLowerCase().includes(query)
      ),
    [quotations, query]
  );

  const filteredExpenses = useMemo(
    () =>
      expenses.filter(
        (item) =>
          !query ||
          item.code.toLowerCase().includes(query) ||
          item.status.toLowerCase().includes(query) ||
          item.notes.toLowerCase().includes(query)
      ),
    [expenses, query]
  );

  const activeListLength =
    activeTab === "invoices"
      ? filteredInvoices.length
      : activeTab === "purchase-orders"
        ? filteredPOs.length
        : activeTab === "quotations"
          ? filteredQuotations.length
          : filteredExpenses.length;

  const totalPages = Math.max(1, Math.ceil(activeListLength / itemsPerPage));
  const sliceStart = (currentPage - 1) * itemsPerPage;
  const sliceEnd = sliceStart + itemsPerPage;

  const invoiceColumns: TableColumn<ReportInvoice>[] = [
    { header: "Invoice No", accessor: "number", isPrimary: true, cellClassName: "font-medium text-slate-900" },
    { header: "Period", accessor: "period" },
    { header: "Due Date", accessor: "due_date" },
    { header: "Partner", accessor: "partner_name" },
    { header: "PO Number", accessor: "po_number" },
    {
      header: "Grand Total",
      render: (item) => <span className="font-semibold text-slate-900">{formatRupiah(item.grand_total)}</span>,
    },
  ];

  const poColumns: TableColumn<ReportPurchaseOrder>[] = [
    { header: "PO Number", accessor: "number", isPrimary: true, cellClassName: "font-medium text-slate-900" },
    { header: "Client", accessor: "partner_name" },
    { header: "Contact", accessor: "contact_name" },
    { header: "Summary", accessor: "summary" },
    {
      header: "Status",
      render: (item) => (
        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-sky-100 text-sky-700">
          {item.status}
        </span>
      ),
    },
  ];

  const quotationColumns: TableColumn<ReportQuotation>[] = [
    {
      header: "ID",
      isPrimary: true,
      render: (item) => <span className="font-medium text-slate-900">#{item.id}</span>,
    },
    { header: "Contact", accessor: "contact_name" },
    { header: "Lead / Project", accessor: "lead_name" },
    { header: "Summary", accessor: "summary" },
    {
      header: "Total Amount",
      render: (item) => <span className="font-semibold text-slate-900">{formatRupiah(item.total_amount)}</span>,
    },
  ];

  const expenseColumns: TableColumn<ReportExpense>[] = [
    { header: "Code", accessor: "code", isPrimary: true, cellClassName: "font-medium text-slate-900" },
    { header: "Period Date", accessor: "period_date" },
    { header: "Notes", accessor: "notes" },
    {
      header: "Status",
      render: (item) => (
        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-amber-100 text-amber-800">
          {item.status}
        </span>
      ),
    },
    {
      header: "Total Amount",
      render: (item) => <span className="font-semibold text-slate-900">{formatRupiah(item.total_amount)}</span>,
    },
  ];

  return (
    <div>
      {/* Header */}
      <div className="mb-6">
        <p className="text-sm text-slate-400">
          Finance / <span className="text-slate-600">Reports</span>
        </p>
        <h1 className="text-2xl font-semibold mt-1 text-black">Financial Reports</h1>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-xl shadow-sm p-5 border border-slate-100">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-slate-500">Total Invoices</span>
            <Receipt className="w-4 h-4 text-sky-500" />
          </div>
          <p className="text-xl font-bold text-slate-900">{formatRupiah(totalInvoiceAmount)}</p>
          <p className="text-xs text-slate-400 mt-1">{invoices.length} invoices recorded</p>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-5 border border-slate-100">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-slate-500">Purchase Orders</span>
            <ShoppingCart className="w-4 h-4 text-emerald-500" />
          </div>
          <p className="text-xl font-bold text-slate-900">{purchaseOrders.length}</p>
          <p className="text-xs text-slate-400 mt-1">Total purchase orders</p>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-5 border border-slate-100">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-slate-500">Total Quotations</span>
            <FileText className="w-4 h-4 text-indigo-500" />
          </div>
          <p className="text-xl font-bold text-slate-900">{formatRupiah(totalQuotationAmount)}</p>
          <p className="text-xs text-slate-400 mt-1">{quotations.length} quotations recorded</p>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-5 border border-slate-100">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-slate-500">Total Expenses</span>
            <Wallet className="w-4 h-4 text-amber-500" />
          </div>
          <p className="text-xl font-bold text-slate-900">{formatRupiah(totalExpenseAmount)}</p>
          <p className="text-xs text-slate-400 mt-1">{expenses.length} expenses recorded</p>
        </div>
      </div>

      {/* Main Card */}
      <div className="bg-white rounded-xl shadow-sm p-4 sm:p-6 text-black">
        {/* Tabs & Controls */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-4">
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: "invoices", label: `Invoices (${invoices.length})` },
                { id: "purchase-orders", label: `Purchase Orders (${purchaseOrders.length})` },
                { id: "quotations", label: `Quotations (${quotations.length})` },
                { id: "expenses", label: `Expenses (${expenses.length})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-2 rounded-lg text-sm font-medium transition ${
                  activeTab === tab.id
                    ? "bg-sky-500 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <SearchBar
              value={search}
              onChange={setSearch}
              placeholder="Search report..."
            />
            <button
              onClick={fetchReports}
              disabled={isLoading}
              className="bg-slate-100 text-slate-700 px-3.5 py-2 rounded-lg text-sm hover:bg-slate-200 transition flex items-center gap-2 disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`} />
              Refresh
            </button>
          </div>
        </div>

        {isLoading ? (
          <div className="py-12 flex flex-col items-center justify-center">
            <div className="w-8 h-8 border-4 border-sky-500 border-t-transparent rounded-full animate-spin mb-2"></div>
            <p className="text-slate-500 text-sm">Loading financial reports...</p>
          </div>
        ) : error ? (
          <div className="py-12 text-center">
            <p className="text-red-500 text-sm mb-3">{error}</p>
            <button
              onClick={fetchReports}
              className="text-sky-500 hover:text-sky-600 font-medium text-sm hover:underline"
            >
              Try Again
            </button>
          </div>
        ) : (
          <>
            {activeTab === "invoices" && (
              <ResponsiveTable<ReportInvoice>
                columns={invoiceColumns}
                data={filteredInvoices.slice(sliceStart, sliceEnd)}
                keyAccessor={(item) => item.id}
                showTopBorder={false}
                emptyState={
                  query ? (
                    <EmptyState type="search" />
                  ) : (
                    <EmptyState
                      title="No invoices available"
                      description="There are no invoice records yet."
                    />
                  )
                }
              />
            )}

            {activeTab === "purchase-orders" && (
              <ResponsiveTable<ReportPurchaseOrder>
                columns={poColumns}
                data={filteredPOs.slice(sliceStart, sliceEnd)}
                keyAccessor={(item) => item.id}
                showTopBorder={false}
                emptyState={
                  query ? (
                    <EmptyState type="search" />
                  ) : (
                    <EmptyState
                      title="No purchase orders available"
                      description="There are no purchase order records yet."
                    />
                  )
                }
              />
            )}

            {activeTab === "quotations" && (
              <ResponsiveTable<ReportQuotation>
                columns={quotationColumns}
                data={filteredQuotations.slice(sliceStart, sliceEnd)}
                keyAccessor={(item) => item.id}
                showTopBorder={false}
                emptyState={
                  query ? (
                    <EmptyState type="search" />
                  ) : (
                    <EmptyState
                      title="No quotations available"
                      description="There are no quotation records yet."
                    />
                  )
                }
              />
            )}

            {activeTab === "expenses" && (
              <ResponsiveTable<ReportExpense>
                columns={expenseColumns}
                data={filteredExpenses.slice(sliceStart, sliceEnd)}
                keyAccessor={(item) => item.id}
                showTopBorder={false}
                emptyState={
                  query ? (
                    <EmptyState type="search" />
                  ) : (
                    <EmptyState
                      title="No expenses available"
                      description="There are no expense records yet."
                    />
                  )
                }
              />
            )}

            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              totalItems={activeListLength}
              itemsPerPage={itemsPerPage}
              onPageChange={setCurrentPage}
              onItemsPerPageChange={(val) => {
                setItemsPerPage(val);
                setCurrentPage(1);
              }}
            />
          </>
        )}
      </div>
    </div>
  );
}
