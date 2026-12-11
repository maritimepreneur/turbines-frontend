"use client"

import { useState, useEffect, useMemo, useCallback } from "react"
import axiosInstance from "@/lib/axios"
import { SearchBar } from "@/components/table/SearchBar"
import { Pagination } from "@/components/table/Pagination"
import { ResponsiveTable } from "@/components/table/ResponsiveTable"
import { EmptyState } from "@/components/table/EmptyState"

interface InterviewCandidate {
  id: number
  batch_number: number
  nama_lengkap: string
  nomor_whatsapp: string
  pendaftaran: string
  instansi_pendidikan_akhir: string
  interview_datetime: string | null
  is_email_sent: boolean | null
  selection_status: string | null
  status: string
}

const extractList = (d: any): any[] => {
  if (Array.isArray(d)) return d
  if (Array.isArray(d?.data)) return d.data
  if (Array.isArray(d?.data?.list)) return d.data.list
  return []
}

export default function InterviewPage() {
  const [data, setData] = useState<InterviewCandidate[]>([])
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
        res = await axiosInstance.get("/api/formdata/")
      } catch {
        res = await axiosInstance.post("/api/formdata/", { page_number: 1, page_size: 1000 })
      }
      setData(extractList(res.data))
    } catch (err) {
      console.error("Error fetching interview data:", err)
      setData([])
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const filteredData = useMemo(() => {
    let result = data.filter((item) => item.interview_datetime || item.selection_status === "Eligible")

    if (search) {
      const q = search.toLowerCase()
      result = result.filter(
        (item) =>
          item.nama_lengkap?.toLowerCase().includes(q) ||
          item.instansi_pendidikan_akhir?.toLowerCase().includes(q) ||
          item.pendaftaran?.toLowerCase().includes(q)
      )
    }

    result.sort((a, b) =>
      (a.nama_lengkap || "").trim().localeCompare((b.nama_lengkap || "").trim(), undefined, {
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
          Training Course / <span className="text-slate-600">Interview</span>
        </p>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
          <h1 className="text-2xl font-semibold mt-1 text-black">Interview Schedule</h1>
          <div className="text-sm text-slate-500">
            Total: <span className="font-semibold text-slate-700">{filteredData.length}</span> candidates
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm p-4 sm:p-6 text-black">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <SearchBar value={search} onChange={setSearch} placeholder="Search candidate, instansi..." />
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
          <ResponsiveTable<InterviewCandidate>
            columns={[
              { header: "No", render: (_, i) => (currentPage - 1) * itemsPerPage + i + 1 },
              { header: "Batch", accessor: "batch_number" },
              { header: "Nama Lengkap", accessor: "nama_lengkap", isPrimary: true, cellClassName: "font-medium" },
              { header: "WhatsApp", accessor: "nomor_whatsapp" },
              { header: "Program", accessor: "pendaftaran" },
              {
                header: "Interview Date",
                render: (item) =>
                  item.interview_datetime
                    ? new Date(item.interview_datetime).toLocaleString("id-ID", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })
                    : "-",
              },
              {
                header: "Email Sent",
                render: (item) => (
                  <span
                    className={`px-2 py-0.5 rounded text-xs font-medium ${
                      item.is_email_sent ? "bg-green-100 text-green-700" : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {item.is_email_sent ? "Sent" : "Pending"}
                  </span>
                ),
              },
              { header: "Status", accessor: "status" },
            ]}
            data={paginatedData}
            keyAccessor={(item) => item.id}
            showTopBorder={false}
            emptyState={search ? <EmptyState type="search" /> : <EmptyState title="No interview schedules found" />}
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
