"use client"

import { useState, useEffect, useMemo, useCallback } from "react"
import axiosInstance from "@/lib/axios"
import { SearchBar } from "@/components/table/SearchBar"
import { Pagination } from "@/components/table/Pagination"
import { ResponsiveTable } from "@/components/table/ResponsiveTable"
import { EmptyState } from "@/components/table/EmptyState"

interface SpecializationItem {
  id: number
  code: string
  name: string
  description: string
}

const extractList = (d: any): any[] => {
  if (Array.isArray(d)) return d
  if (Array.isArray(d?.data)) return d.data
  if (Array.isArray(d?.data?.list)) return d.data.list
  return []
}

export default function ScholarshipsTypePage() {
  const [data, setData] = useState<SpecializationItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [currentPage, setCurrentPage] = useState(1)
  const [itemsPerPage, setItemsPerPage] = useState(10)

  useEffect(() => {
    setCurrentPage(1)
  }, [search])

  const fetchData = useCallback(async () => {
    setIsLoading(true)
    try {
      let res
      try {
        res = await axiosInstance.get("/api/specializations/")
      } catch {
        res = await axiosInstance.post("/api/specializations/", { page_number: 1, page_size: 1000 })
      }
      setData(extractList(res.data))
    } catch (err) {
      console.error("Error fetching specializations:", err)
      setData([])
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const filteredData = useMemo(() => {
    let result = [...data]
    if (search) {
      const q = search.toLowerCase()
      result = result.filter(
        (item) =>
          item.name?.toLowerCase().includes(q) ||
          item.code?.toLowerCase().includes(q) ||
          item.description?.toLowerCase().includes(q)
      )
    }
    result.sort((a, b) =>
      (a.name || "").trim().localeCompare((b.name || "").trim(), undefined, {
        sensitivity: "base",
        numeric: true,
      })
    )
    return result
  }, [data, search])

  const paginatedData = useMemo(() => {
    if (itemsPerPage >= 99999) return filteredData
    const start = (currentPage - 1) * itemsPerPage
    return filteredData.slice(start, start + itemsPerPage)
  }, [filteredData, currentPage, itemsPerPage])

  const totalPages =
    filteredData.length === 0
      ? 0
      : Math.max(1, Math.ceil(filteredData.length / (itemsPerPage >= 99999 ? filteredData.length : itemsPerPage)))

  return (
    <div>
      <div className="mb-6">
        <p className="text-sm text-slate-400">
          Training Course / <span className="text-slate-600">Scholarships Type</span>
        </p>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
          <h1 className="text-2xl font-semibold mt-1 text-black">Scholarships Type &amp; Specializations</h1>
          <div className="text-sm text-slate-500">
            Total: <span className="font-semibold text-slate-700">{filteredData.length}</span> types
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm p-4 sm:p-6 text-black">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <SearchBar value={search} onChange={setSearch} placeholder="Search name, code, description..." />
          <button
            onClick={fetchData}
            disabled={isLoading}
            className="bg-slate-100 text-slate-700 px-4 py-2 rounded-lg text-sm hover:bg-slate-200 transition disabled:opacity-50"
          >
            {isLoading ? "Loading..." : "Refresh"}
          </button>
        </div>

        {isLoading && data.length === 0 ? (
          <div className="flex items-center justify-center py-12">
            <div className="inline-block w-10 h-10 border-4 border-sky-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <ResponsiveTable<SpecializationItem>
            columns={[
              { header: "No", render: (_, i) => (currentPage - 1) * itemsPerPage + i + 1 },
              { header: "Code", accessor: "code" },
              { header: "Name", accessor: "name", isPrimary: true, cellClassName: "font-medium" },
              { header: "Description", accessor: "description" },
            ]}
            data={paginatedData}
            keyAccessor={(item) => item.id}
            showTopBorder={false}
            emptyState={search ? <EmptyState type="search" /> : <EmptyState title="No scholarship types found" />}
          />
        )}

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
