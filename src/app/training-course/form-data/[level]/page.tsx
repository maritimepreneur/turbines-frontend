"use client"

import { useState, useEffect, useMemo, useCallback } from "react"
import { useParams } from "next/navigation"
import axiosInstance from "@/lib/axios"
import { SearchBar } from "@/components/table/SearchBar"
import { Pagination } from "@/components/table/Pagination"
import { ResponsiveTable } from "@/components/table/ResponsiveTable"
import { EmptyState } from "@/components/table/EmptyState"

interface FormDataItem {
  id: number
  batch_number: number
  nama_lengkap: string
  nomor_whatsapp: string
  domisili: string
  pendaftaran: string
  instansi_pendidikan_akhir: string
  prodi: string
  status: string
  selection_status: string | null
}

const LEVEL_TITLES: Record<string, string> = {
  all: "All Registrations",
  foundation: "Foundation",
  specialization: "Specialization",
  "foundation-specialization": "Foundation and Specialization",
  executive: "Executive",
}

const extractList = (d: any): any[] => {
  if (Array.isArray(d)) return d
  if (Array.isArray(d?.data)) return d.data
  if (Array.isArray(d?.data?.list)) return d.data.list
  return []
}

export default function RegistrationLevelPage() {
  const params = useParams()
  const level = (params?.level as string) || "all"
  const title = LEVEL_TITLES[level] || "Registration"

  const [data, setData] = useState<FormDataItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [currentPage, setCurrentPage] = useState(1)
  const [itemsPerPage, setItemsPerPage] = useState(10)

  useEffect(() => {
    setCurrentPage(1)
  }, [search, level])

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
      console.error("Error fetching registration data:", err)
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

    if (level !== "all") {
      const target = LEVEL_TITLES[level]?.toLowerCase() || level.toLowerCase()
      result = result.filter((item) => {
        const p = (item.pendaftaran || "").toLowerCase()
        if (level === "foundation-specialization") {
          return p.includes("foundation") && p.includes("specialization")
        }
        return p.includes(target)
      })
    }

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
  }, [data, level, search])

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
          Training Course / Registration / <span className="text-slate-600">{title}</span>
        </p>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
          <h1 className="text-2xl font-semibold mt-1 text-black">{title}</h1>
          <div className="text-sm text-slate-500">
            Total: <span className="font-semibold text-slate-700">{filteredData.length}</span> participants
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm p-4 sm:p-6 text-black">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <SearchBar value={search} onChange={setSearch} placeholder="Search participant, instansi..." />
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
          <ResponsiveTable<FormDataItem>
            columns={[
              { header: "No", render: (_, i) => (currentPage - 1) * itemsPerPage + i + 1 },
              { header: "Batch", accessor: "batch_number" },
              { header: "Nama Lengkap", accessor: "nama_lengkap", isPrimary: true, cellClassName: "font-medium" },
              { header: "WhatsApp", accessor: "nomor_whatsapp" },
              { header: "Pendaftaran", accessor: "pendaftaran" },
              { header: "Instansi", accessor: "instansi_pendidikan_akhir" },
              { header: "Status", accessor: "status" },
            ]}
            data={paginatedData}
            keyAccessor={(item) => item.id}
            showTopBorder={false}
            emptyState={search ? <EmptyState type="search" /> : <EmptyState title={`No ${title} data found`} />}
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
