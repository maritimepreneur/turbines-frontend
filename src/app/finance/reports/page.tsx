"use client"

import { useState, useEffect, useMemo, useCallback } from "react"
import axiosInstance from "@/lib/axios"
import { SearchBar } from "@/components/table/SearchBar"
import { FilterPanel, FilterItem } from "@/components/table/FilterPanel"
import { Pagination } from "@/components/table/Pagination"
import { ResponsiveTable } from "@/components/table/ResponsiveTable"
import { EmptyState } from "@/components/table/EmptyState"
import * as XLSX from "xlsx-js-style"

type ReportCategory = "ALL" | "INVOICE" | "PAYMENT" | "EXPENSE" | "PO"

interface ReportItem {
  uid: string
  id: number
  category: "Invoice" | "Payment" | "Expense" | "Purchase Order"
  reference_number: string
  partner_or_note: string
  date: string
  amount: number
  status: string
}

const formatCurrency = (val: number) => {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(val)
}

const formatDate = (dateStr?: string) => {
  if (!dateStr || dateStr === "-") return "-"
  const d = new Date(dateStr)
  if (isNaN(d.getTime())) return dateStr
  return d.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  })
}

export default function FinanceReportsPage() {
  const [activeTab, setActiveTab] = useState<ReportCategory>("ALL")
  const [showFilter, setShowFilter] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [filters, setFilters] = useState<FilterItem[]>([])
  const [currentPage, setCurrentPage] = useState(1)
  const [itemsPerPage, setItemsPerPage] = useState(10)

  const [reportItems, setReportItems] = useState<ReportItem[]>([])
  const [summary, setSummary] = useState({
    totalInvoiced: 0,
    totalPaid: 0,
    totalExpenses: 0,
    totalPOs: 0,
  })

  useEffect(() => {
    setCurrentPage(1)
  }, [search, filters, activeTab])

  const fetchReportData = useCallback(async () => {
    setIsLoading(true)
    try {
      const [invRes, payRes, expRes, poRes] = await Promise.allSettled([
        axiosInstance.get("/api/invoices/"),
        axiosInstance.get("/api/payments/"),
        axiosInstance.get("/api/expenses/"),
        axiosInstance.get("/api/purchase-orders/"),
      ])

      const extractList = (res: PromiseSettledResult<any>): any[] => {
        if (res.status !== "fulfilled") return []
        const d = res.value?.data
        if (Array.isArray(d)) return d
        if (Array.isArray(d?.data)) return d.data
        if (Array.isArray(d?.data?.list)) return d.data.list
        return []
      }

      const invoices = extractList(invRes)
      const payments = extractList(payRes)
      const expenses = extractList(expRes)
      const pos = extractList(poRes)

      let totalInvoiced = 0
      let totalPaid = 0
      let totalExpenses = 0

      const mappedInvoices: ReportItem[] = invoices.map((item: any) => {
        const amt = parseFloat(item.grand_total ?? item.total_amount ?? 0) || 0
        totalInvoiced += amt
        return {
          uid: `INV-${item.id}`,
          id: item.id,
          category: "Invoice",
          reference_number: item.number || `INV-${item.id}`,
          partner_or_note: item.partner_name || item.partner?.name || item.notes || "-",
          date: item.period || item.created || "-",
          amount: amt,
          status: item.approval?.status || "Issued",
        }
      })

      const mappedPayments: ReportItem[] = payments.map((item: any) => {
        const amt = parseFloat(item.nominal ?? 0) || 0
        totalPaid += amt
        return {
          uid: `PAY-${item.id}`,
          id: item.id,
          category: "Payment",
          reference_number: item.code || `PAY-${item.id}`,
          partner_or_note: item.notes || "-",
          date: item.date || "-",
          amount: amt,
          status: "Paid",
        }
      })

      const mappedExpenses: ReportItem[] = expenses.map((item: any) => {
        const amt = parseFloat(item.total_amount ?? 0) || 0
        totalExpenses += amt
        return {
          uid: `EXP-${item.id}`,
          id: item.id,
          category: "Expense",
          reference_number: item.code || `EXP-${item.id}`,
          partner_or_note: item.notes || "-",
          date: item.period_date || "-",
          amount: amt,
          status: item.status || "Draft",
        }
      })

      const mappedPOs: ReportItem[] = pos.map((item: any) => ({
        uid: `PO-${item.id}`,
        id: item.id,
        category: "Purchase Order",
        reference_number: item.number || `PO-${item.id}`,
        partner_or_note: item.partner?.name || item.partner_name || "-",
        date: item.meta?.created_at || "-",
        amount: 0,
        status: item.approval?.status || "Recorded",
      }))

      setSummary({
        totalInvoiced,
        totalPaid,
        totalExpenses,
        totalPOs: pos.length,
      })

      setReportItems([
        ...mappedInvoices,
        ...mappedPayments,
        ...mappedExpenses,
        ...mappedPOs,
      ])
    } catch (err) {
      console.error("Error loading finance reports:", err)
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchReportData()
  }, [fetchReportData])

  const fieldOptions = [
    { label: "Category", value: "category" },
    { label: "Reference", value: "reference_number" },
    { label: "Partner / Notes", value: "partner_or_note" },
    { label: "Status", value: "status" },
  ]

  const addFilter = () => {
    setFilters([...filters, { id: Date.now().toString(), field: fieldOptions[0].value, value: "" }])
  }
  const removeFilter = (id: string) => setFilters(filters.filter((f) => f.id !== id))
  const updateFilterField = (id: string, field: string) =>
    setFilters(filters.map((f) => (f.id === id ? { ...f, field, value: "" } : f)))
  const updateFilterValue = (id: string, value: string) =>
    setFilters(filters.map((f) => (f.id === id ? { ...f, value } : f)))
  const resetFilters = () => {
    setFilters([])
    setSearch("")
  }

  const filteredData = useMemo(() => {
    let result = [...reportItems]

    if (activeTab !== "ALL") {
      const tabMap: Record<Exclude<ReportCategory, "ALL">, ReportItem["category"]> = {
        INVOICE: "Invoice",
        PAYMENT: "Payment",
        EXPENSE: "Expense",
        PO: "Purchase Order",
      }
      result = result.filter((item) => item.category === tabMap[activeTab])
    }

    if (search) {
      const q = search.toLowerCase()
      result = result.filter(
        (item) =>
          item.reference_number.toLowerCase().includes(q) ||
          item.partner_or_note.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q) ||
          item.status.toLowerCase().includes(q)
      )
    }

    filters.forEach((f) => {
      if (f.value) {
        result = result.filter((item) => {
          const val = item[f.field as keyof ReportItem]
          return val && String(val).toLowerCase().includes(f.value.toLowerCase())
        })
      }
    })

    result.sort((a, b) =>
      a.reference_number.localeCompare(b.reference_number, undefined, {
        sensitivity: "base",
        numeric: true,
      })
    )

    return result
  }, [reportItems, activeTab, search, filters])

  const paginatedData = useMemo(() => {
    if (itemsPerPage >= 99999) return filteredData
    const start = (currentPage - 1) * itemsPerPage
    return filteredData.slice(start, start + itemsPerPage)
  }, [filteredData, currentPage, itemsPerPage])

  const totalPages =
    filteredData.length === 0
      ? 0
      : Math.max(1, Math.ceil(filteredData.length / (itemsPerPage >= 99999 ? filteredData.length : itemsPerPage)))

  const handleDownloadExcel = () => {
    const dataToExport = filteredData.map((item, idx) => ({
      No: idx + 1,
      Category: item.category,
      "Reference Number": item.reference_number,
      "Partner / Notes": item.partner_or_note,
      Date: formatDate(item.date),
      "Amount (IDR)": item.amount,
      Status: item.status,
    }))

    const worksheet = XLSX.utils.json_to_sheet(dataToExport)
    worksheet["!cols"] = [
      { wch: 6 },
      { wch: 16 },
      { wch: 24 },
      { wch: 36 },
      { wch: 15 },
      { wch: 20 },
      { wch: 14 },
    ]

    const headerStyle = {
      fill: { fgColor: { rgb: "22C55E" } },
      font: { bold: true, color: { rgb: "FFFFFF" } },
      alignment: { horizontal: "center", vertical: "center" },
    }
    ;["A1", "B1", "C1", "D1", "E1", "F1", "G1"].forEach((cell) => {
      if (worksheet[cell]) worksheet[cell].s = headerStyle
    })

    const workbook = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(workbook, worksheet, "Finance Reports")
    XLSX.writeFile(workbook, `Finance_Reports_${new Date().toISOString().split("T")[0]}.xlsx`)
  }

  const getCategoryBadge = (category: ReportItem["category"]) => {
    const styles: Record<ReportItem["category"], string> = {
      Invoice: "bg-sky-100 text-sky-700",
      Payment: "bg-green-100 text-green-700",
      Expense: "bg-rose-100 text-rose-700",
      "Purchase Order": "bg-purple-100 text-purple-700",
    }
    return (
      <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-medium ${styles[category]}`}>
        {category}
      </span>
    )
  }

  const getStatusBadge = (status: string) => {
    const s = status.toLowerCase()
    let cls = "bg-slate-100 text-slate-700"
    if (s.includes("paid") || s.includes("approved")) cls = "bg-green-100 text-green-700"
    else if (s.includes("pending") || s.includes("issued")) cls = "bg-amber-100 text-amber-700"
    else if (s.includes("reject") || s.includes("cancel")) cls = "bg-red-100 text-red-700"
    return <span className={`inline-block px-2 py-0.5 rounded text-xs font-medium ${cls}`}>{status}</span>
  }

  const netCashflow = summary.totalPaid - summary.totalExpenses

  return (
    <div>
      {/* Header */}
      <div className="mb-6">
        <p className="text-sm text-slate-400">
          Finance / <span className="text-slate-600">Reports</span>
        </p>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
          <h1 className="text-xl font-semibold mt-1 text-black sm:text-2xl">Finance Reports</h1>
          <div className="text-sm text-slate-500">
            Total Records: <span className="font-semibold text-slate-700">{filteredData.length}</span>
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 2xl:grid-cols-4">
        <div className="bg-white rounded-xl shadow-sm p-4 border border-slate-100">
          <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Total Invoiced</p>
          <p className="mt-1 break-words text-lg font-bold text-slate-900 sm:text-xl">{formatCurrency(summary.totalInvoiced)}</p>
          <p className="text-xs text-sky-600 mt-1">All recorded invoices</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm p-4 border border-slate-100">
          <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Payments Received</p>
          <p className="mt-1 break-words text-lg font-bold text-green-600 sm:text-xl">{formatCurrency(summary.totalPaid)}</p>
          <p className="text-xs text-slate-500 mt-1">Settled transactions</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm p-4 border border-slate-100">
          <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Total Expenses</p>
          <p className="mt-1 break-words text-lg font-bold text-rose-600 sm:text-xl">{formatCurrency(summary.totalExpenses)}</p>
          <p className="text-xs text-slate-500 mt-1">Operational &amp; project costs</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm p-4 border border-slate-100">
          <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Net Cashflow</p>
          <p className={`mt-1 break-words text-lg font-bold sm:text-xl ${netCashflow >= 0 ? "text-emerald-600" : "text-red-600"}`}>
            {formatCurrency(netCashflow)}
          </p>
          <p className="text-xs text-slate-500 mt-1">Payments minus expenses</p>
        </div>
      </div>

      {/* Main Card */}
      <div className="min-w-0 rounded-xl bg-white p-3 text-black shadow-sm sm:p-5 lg:p-6">
        {/* Category Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-slate-100 pb-4 mb-4">
          {(
            [
              { key: "ALL", label: "All Transactions" },
              { key: "INVOICE", label: "Invoices" },
              { key: "PAYMENT", label: "Payments" },
              { key: "EXPENSE", label: "Expenses" },
              { key: "PO", label: "Purchase Orders" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`px-3.5 py-1.5 rounded-lg text-sm font-medium transition ${
                activeTab === tab.key
                  ? "bg-sky-500 text-white shadow-sm"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Toolbar */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:flex-wrap">
            <button
              onClick={() => setShowFilter(!showFilter)}
              className="bg-sky-500 text-white px-4 py-2 rounded-lg text-sm flex items-center gap-2 hover:bg-sky-600 transition"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z"
                />
              </svg>
              Filter
              {filters.length > 0 && (
                <span className="bg-white text-sky-500 rounded-full px-2 py-0.5 text-xs font-semibold">
                  {filters.length}
                </span>
              )}
            </button>

            <SearchBar
              value={search}
              onChange={setSearch}
              placeholder="Search reference, partner, status..."
            />
          </div>

          <div className="flex gap-2 w-full sm:w-auto">
            <button
              onClick={handleDownloadExcel}
              disabled={filteredData.length === 0}
              className="bg-green-500 text-white px-4 py-2 rounded-lg text-sm hover:bg-green-600 transition flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              title="Download Excel"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                />
              </svg>
              Excel
            </button>

            <button
              onClick={fetchReportData}
              disabled={isLoading}
              className="bg-slate-100 text-slate-700 px-4 py-2 rounded-lg text-sm hover:bg-slate-200 transition flex items-center justify-center gap-2 disabled:opacity-50 flex-1 sm:flex-none"
              title="Refresh data"
            >
              <svg
                className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                />
              </svg>
              Refresh
            </button>
          </div>
        </div>

        <FilterPanel
          show={showFilter}
          filters={filters}
          onAddFilter={addFilter}
          onRemoveFilter={removeFilter}
          onUpdateField={updateFilterField}
          onUpdateValue={updateFilterValue}
          onResetAll={resetFilters}
          fieldOptions={fieldOptions}
        />

        {/* Table */}
        <div className="mt-4">
          {isLoading && reportItems.length === 0 ? (
            <div className="flex items-center justify-center py-12">
              <div className="text-center">
                <div className="inline-block w-10 h-10 border-4 border-sky-500 border-t-transparent rounded-full animate-spin mb-3" />
                <p className="text-slate-500 text-sm">Loading finance reports...</p>
              </div>
            </div>
          ) : (
            <ResponsiveTable<ReportItem>
              columns={[
                {
                  header: "No",
                  showOnMobile: false,
                  render: (_, index) => (currentPage - 1) * itemsPerPage + index + 1,
                },
                {
                  header: "Category",
                  render: (item) => getCategoryBadge(item.category),
                },
                {
                  header: "Reference Number",
                  accessor: "reference_number",
                  isPrimary: true,
                  cellClassName: "font-medium text-slate-900",
                },
                {
                  header: "Partner / Notes",
                  accessor: "partner_or_note",
                },
                {
                  header: "Date",
                  render: (item) => formatDate(item.date),
                  cellClassName: "whitespace-nowrap",
                },
                {
                  header: "Amount",
                  render: (item) =>
                    item.amount > 0 ? (
                      <span className="font-medium text-slate-800">{formatCurrency(item.amount)}</span>
                    ) : (
                      <span className="text-slate-400 text-xs">-</span>
                    ),
                  cellClassName: "whitespace-nowrap",
                },
                {
                  header: "Status",
                  render: (item) => getStatusBadge(item.status),
                },
              ]}
              data={paginatedData}
              keyAccessor={(item) => item.uid}
              showTopBorder={false}
              tableBreakpoint="2xl"
              emptyState={
                search || filters.length > 0 ? (
                  <EmptyState type="search" />
                ) : (
                  <EmptyState
                    title="No financial records found"
                    description="Financial transactions from invoices, payments, expenses, and POs will appear here."
                  />
                )
              }
            />
          )}
        </div>

        {/* Pagination */}
        {totalPages > 0 && (
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={filteredData.length}
            itemsPerPage={itemsPerPage}
            onPageChange={(p) => {
              setCurrentPage(p)
              window.scrollTo({ top: 0, behavior: "smooth" })
            }}
            onItemsPerPageChange={(v) => {
              setItemsPerPage(v)
              setCurrentPage(1)
            }}
          />
        )}
      </div>
    </div>
  )
}
