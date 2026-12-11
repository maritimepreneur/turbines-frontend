"use client"

import { useState, useEffect, useMemo, useCallback } from "react"
import axiosInstance from "@/lib/axios"
import { SearchBar } from "@/components/table/SearchBar"
import { FilterPanel, FilterItem } from "@/components/table/FilterPanel"
import { Pagination } from "@/components/table/Pagination"
import { ResponsiveTable } from "@/components/table/ResponsiveTable"
import { EmptyState } from "@/components/table/EmptyState"
import * as XLSX from "xlsx-js-style"

interface FormDataItem {
  id: number
  batch_number: number
  timestamp: string
  nama_lengkap: string
  nomor_whatsapp: string
  tempat_lahir: string
  jenis_kelamin: string
  alamat_ktp: string
  domisili: string
  pendaftaran: string
  prodi: string
  status_pendidikan: string
  instansi_pendidikan_akhir: string
  link_cv: string
  is_email_sent: boolean | null
  interview_datetime: string | null
  status: string
  selection_status: string | null
}

const extractList = (d: any): any[] => {
  if (Array.isArray(d)) return d
  if (Array.isArray(d?.data)) return d.data
  if (Array.isArray(d?.data?.list)) return d.data.list
  return []
}

export default function FormDataPage() {
  const [data, setData] = useState<FormDataItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [showFilter, setShowFilter] = useState(false)
  const [search, setSearch] = useState("")
  const [filters, setFilters] = useState<FilterItem[]>([])
  const [currentPage, setCurrentPage] = useState(1)
  const [itemsPerPage, setItemsPerPage] = useState(10)

  useEffect(() => {
    setCurrentPage(1)
  }, [search, filters])

  const fetchData = useCallback(async () => {
    setIsLoading(true)
    try {
      let res
      try {
        res = await axiosInstance.get("/api/formdata/")
      } catch {
        res = await axiosInstance.post("/api/formdata/", { page_number: 1, page_size: 1000 })
      }
      setData(extractList(res.data))
    } catch (err) {
      console.error("Error fetching formdata:", err)
      setData([])
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const fieldOptions = [
    { label: "Batch", value: "batch_number" },
    { label: "Pendaftaran", value: "pendaftaran" },
    { label: "Domisili", value: "domisili" },
    { label: "Status", value: "status" },
    { label: "Selection", value: "selection_status" },
  ]

  const addFilter = () =>
    setFilters([...filters, { id: Date.now().toString(), field: fieldOptions[0].value, value: "" }])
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
    let result = [...data]

    if (search) {
      const q = search.toLowerCase()
      result = result.filter(
        (item) =>
          item.nama_lengkap?.toLowerCase().includes(q) ||
          item.nomor_whatsapp?.toLowerCase().includes(q) ||
          item.instansi_pendidikan_akhir?.toLowerCase().includes(q) ||
          item.prodi?.toLowerCase().includes(q) ||
          item.pendaftaran?.toLowerCase().includes(q)
      )
    }

    filters.forEach((f) => {
      if (f.value) {
        result = result.filter((item) => {
          const val = item[f.field as keyof FormDataItem]
          return val !== null && val !== undefined && String(val).toLowerCase().includes(f.value.toLowerCase())
        })
      }
    })

    result.sort((a, b) =>
      (a.nama_lengkap || "").trim().localeCompare((b.nama_lengkap || "").trim(), undefined, {
        sensitivity: "base",
        numeric: true,
      })
    )

    return result
  }, [data, search, filters])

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
    const rows = filteredData.map((item, idx) => ({
      No: idx + 1,
      Batch: item.batch_number,
      "Nama Lengkap": item.nama_lengkap,
      WhatsApp: item.nomor_whatsapp,
      Domisili: item.domisili,
      Pendaftaran: item.pendaftaran,
      Instansi: item.instansi_pendidikan_akhir,
      Prodi: item.prodi,
      Status: item.status,
      Selection: item.selection_status || "-",
    }))
    const ws = XLSX.utils.json_to_sheet(rows)
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, "Form Data")
    XLSX.writeFile(wb, `Form_Data_${new Date().toISOString().split("T")[0]}.xlsx`)
  }

  return (
    <div>
      <div className="mb-6">
        <p className="text-sm text-slate-400">
          Training Course / <span className="text-slate-600">Form Data</span>
        </p>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
          <h1 className="text-2xl font-semibold mt-1 text-black">Form Data</h1>
          <div className="text-sm text-slate-500">
            Total: <span className="font-semibold text-slate-700">{filteredData.length}</span> applicants
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm p-4 sm:p-6 text-black">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setShowFilter(!showFilter)}
              className="bg-sky-500 text-white px-4 py-2 rounded-lg text-sm flex items-center gap-2 hover:bg-sky-600 transition"
            >
              Filter
              {filters.length > 0 && (
                <span className="bg-white text-sky-500 rounded-full px-2 py-0.5 text-xs font-semibold">
                  {filters.length}
                </span>
              )}
            </button>
            <SearchBar value={search} onChange={setSearch} placeholder="Search name, instansi, prodi..." />
          </div>

          <div className="flex gap-2">
            <button
              onClick={handleDownloadExcel}
              disabled={filteredData.length === 0}
              className="bg-green-500 text-white px-4 py-2 rounded-lg text-sm hover:bg-green-600 transition disabled:opacity-50"
            >
              Excel
            </button>
            <button
              onClick={fetchData}
              disabled={isLoading}
              className="bg-slate-100 text-slate-700 px-4 py-2 rounded-lg text-sm hover:bg-slate-200 transition disabled:opacity-50"
            >
              {isLoading ? "Loading..." : "Refresh"}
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

        <div className="mt-4">
          {isLoading && data.length === 0 ? (
            <div className="flex items-center justify-center py-12">
              <div className="inline-block w-10 h-10 border-4 border-sky-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : (
            <ResponsiveTable<FormDataItem>
              columns={[
                { header: "No", render: (_, i) => (currentPage - 1) * itemsPerPage + i + 1 },
                { header: "Batch", accessor: "batch_number" },
                { header: "Nama Lengkap", accessor: "nama_lengkap", isPrimary: true, cellClassName: "font-medium" },
                { header: "WhatsApp", accessor: "nomor_whatsapp" },
                { header: "Domisili", accessor: "domisili" },
                { header: "Pendaftaran", accessor: "pendaftaran" },
                { header: "Instansi", accessor: "instansi_pendidikan_akhir" },
                {
                  header: "CV",
                  render: (item) =>
                    item.link_cv ? (
                      <a
                        href={item.link_cv}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sky-600 hover:underline text-xs font-medium"
                      >
                        View CV
                      </a>
                    ) : (
                      "-"
                    ),
                },
                {
                  header: "Selection",
                  render: (item) => {
                    const s = item.selection_status || "-"
                    const cls =
                      s === "Eligible"
                        ? "bg-green-100 text-green-700"
                        : s === "Ineligible"
                          ? "bg-red-100 text-red-700"
                          : "bg-slate-100 text-slate-600"
                    return <span className={`px-2 py-0.5 rounded text-xs font-medium ${cls}`}>{s}</span>
                  },
                },
              ]}
              data={paginatedData}
              keyAccessor={(item) => item.id}
              showTopBorder={false}
              emptyState={search || filters.length > 0 ? <EmptyState type="search" /> : <EmptyState title="No form data found" />}
            />
          )}
        </div>

        {totalPages > 0 && (
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={filteredData.length}
            itemsPerPage={itemsPerPage}
            onPageChange={setCurrentPage}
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
