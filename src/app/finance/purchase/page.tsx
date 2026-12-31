"use client";

import Link from "next/link";
import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faFilePdf, faPenToSquare, faTrashCan } from "@fortawesome/free-solid-svg-icons";
import { ConfirmationModal } from "@/components/modals/ConfirmationModal";
import { NotificationModal } from "@/components/modals/NotificationModal";
import axiosInstance from "@/lib/axios";
import { SearchBar } from "@/components/table/SearchBar";
import { FilterPanel } from "@/components/table/FilterPanel";
import { Pagination } from "@/components/table/Pagination";
import { ResponsiveTable } from "@/components/table/ResponsiveTable";
import { EmptyState } from "@/components/table/EmptyState";
import { useTableFilters } from "@/hooks/useTableFilters";
import { PurchaseOrder } from "@/types/purchaseOrder";

type PurchaseOrderRow = {
  id: number;
  number: string;
  clientName: string;
  contactName: string;
  summary: string;
  attachment: string | null;
  status: string;
};

export default function PurchaseOrderListPage() {
  const router = useRouter();

  const [showFilter, setShowFilter] = useState(false);
  const [activeTab, setActiveTab] = useState("New");
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [confirmModal, setConfirmModal] = useState({ open: false, id: 0 });
  const [notifModal, setNotifModal] = useState({ open: false, title: "", message: "", type: "success" as "success" | "error" | "info" });

  const fetchPurchaseOrders = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await axiosInstance.get("/api/purchase-orders");
      const data =
        response.data?.data?.list ||
        response.data?.data ||
        response.data ||
        [];
      setPurchaseOrders(Array.isArray(data) ? data : []);
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ||
        err?.response?.data?.detail ||
        "Gagal memuat data Purchase Order";
      setNotifModal({ open: true, title: "Gagal", message: msg, type: "error" });
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPurchaseOrders();
  }, [fetchPurchaseOrders]);

  const mappedData: PurchaseOrderRow[] = purchaseOrders.map((po) => {
    let attachment: string | null = null;
    if (typeof po.attachments === "string" && po.attachments.trim() !== "") {
      attachment = po.attachments;
    } else if (Array.isArray(po.attachments) && po.attachments.length > 0) {
      attachment = po.attachments[0];
    }
    return {
      id: Number(po.id),
      number: po.number || `PO-${po.id}`,
      clientName: po.partner?.name || "-",
      contactName: po.contact?.name || "-",
      summary: po.quotation?.summary || "-",
      attachment,
      status: po.status || "New",
    };
  });

  const tabFilteredData = mappedData.filter((item) => item.status === activeTab);

  const {
    filters,
    search,
    currentPage,
    paginatedData,
    filteredData,
    totalPages,
    addFilter,
    removeFilter,
    updateFilterField,
    updateFilterValue,
    resetFilters,
    setSearch,
    setCurrentPage,
  } = useTableFilters(tabFilteredData, 5);

  const fieldOptions = [
    { label: "PO Number", value: "number" },
    { label: "Client Name", value: "clientName" },
    { label: "Contact Name", value: "contactName" },
  ];

  const handleDeleteConfirm = async () => {
    setDeleting(true);
    try {
      await axiosInstance.delete(`/api/purchase-orders/${confirmModal.id}`);
      setNotifModal({ open: true, title: "Berhasil", message: "Purchase Order berhasil dihapus", type: "success" });
      await fetchPurchaseOrders();
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ||
        err?.response?.data?.detail ||
        err?.response?.data?.error ||
        "Gagal menghapus Purchase Order";
      setNotifModal({ open: true, title: "Gagal", message: msg, type: "error" });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div>
      {/* Header */}
      <div className="mb-4 sm:mb-6">
        <p className="text-sm text-slate-400">
          Finance / <span className="text-slate-600">Purchase Order</span>
        </p>
        <h1 className="text-xl font-semibold mt-1 text-slate-900 sm:text-2xl">Purchase Order</h1>
      </div>

      {/* Navigation Tabs */}
      <div className="mb-4 overflow-x-auto border-b border-gray-400">
        <nav className="flex min-w-max space-x-5 px-1 pt-3 sm:space-x-8 sm:px-6 sm:pt-4">
          {["New", "Pending", "Approved", "Rejected"].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`pb-2 px-1 border-b-2 font-medium text-sm transition ${
                activeTab === tab
                  ? "border-blue-500 text-blue-600"
                  : "border-transparent text-gray-500 hover:text-gray-700"
              }`}
            >
              {tab}
            </button>
          ))}
        </nav>
      </div>

      {/* Toolbar */}
      <div className="mb-4 flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:gap-3">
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
            placeholder="Search number, client, or contact..."
          />
        </div>

        <Link href="/finance/purchase/purchase-form" className="w-full sm:w-auto">
          <button className="min-h-10 w-full rounded-lg bg-sky-500 px-4 py-2 text-sm text-white transition hover:bg-sky-600 sm:w-auto">
            + Add
          </button>
        </Link>
      </div>

      {/* Filter Panel */}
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
      <div className="min-w-0 rounded-xl bg-white p-3 text-black shadow-sm sm:p-5 lg:p-6">
        {isLoading ? (
          <div className="flex min-h-48 items-center justify-center text-sm text-slate-500">
            Loading...
          </div>
        ) : (
          <ResponsiveTable<PurchaseOrderRow>
            columns={[
              {
                header: "Number",
                accessor: "number",
                isPrimary: true,
                render: (item) => (
                  <Link
                    href={`/finance/purchase/purchase-form?id=${item.id}`}
                    className="text-blue-500 hover:text-blue-700 hover:underline"
                  >
                    {item.number}
                  </Link>
                ),
              },
              { header: "Client Name", accessor: "clientName" },
              { header: "Contact Name", accessor: "contactName" },
              { header: "Summary", accessor: "summary" },
              {
                header: "Doc",
                render: (item) =>
                  item.attachment ? (
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        window.open(item.attachment!, "_blank", "noopener,noreferrer");
                      }}
                      className="inline-flex min-h-10 min-w-10 items-center justify-center text-red-600 transition-colors hover:text-red-800"
                      title="View document"
                      aria-label={`View document for ${item.number}`}
                    >
                      <FontAwesomeIcon icon={faFilePdf} size="lg" />
                    </button>
                  ) : (
                    <span className="text-gray-400">—</span>
                  ),
              },
              {
                header: "Status",
                render: (item) => (
                  <span className="inline-flex rounded-full bg-blue-100 px-2 py-1 text-xs font-medium text-blue-700">
                    {item.status}
                  </span>
                ),
              },
              {
                header: "Action",
                render: (item) => (
                  <div className="flex items-center justify-end gap-1">
                    <button
                      type="button"
                      title="Edit"
                      aria-label={`Edit ${item.number}`}
                      onClick={(event) => {
                        event.stopPropagation();
                        router.push(`/finance/purchase/purchase-form?id=${item.id}`);
                      }}
                      className="inline-flex min-h-10 min-w-10 items-center justify-center text-sky-500 transition-colors hover:text-sky-700"
                    >
                      <FontAwesomeIcon icon={faPenToSquare} size="lg" />
                    </button>
                    <button
                      type="button"
                      title="Delete"
                      aria-label={`Delete ${item.number}`}
                      onClick={(event) => {
                        event.stopPropagation();
                        setConfirmModal({ open: true, id: item.id });
                      }}
                      className="inline-flex min-h-10 min-w-10 items-center justify-center text-red-500 transition-colors hover:text-red-700"
                    >
                      <FontAwesomeIcon icon={faTrashCan} size="lg" />
                    </button>
                  </div>
                ),
              },
            ]}
            data={paginatedData}
            keyAccessor={(item) => item.id}
            tableBreakpoint="2xl"
            emptyState={<EmptyState type="search" />}
          />
        )}

        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          totalItems={filteredData.length}
          itemsPerPage={5}
          onPageChange={setCurrentPage}
        />
      </div>

      {/* Confirmation Modal */}
      <ConfirmationModal
        isOpen={confirmModal.open}
        title="Hapus Purchase Order"
        message="Apakah Anda yakin ingin menghapus Purchase Order ini? Tindakan ini tidak dapat dibatalkan."
        confirmText={deleting ? "Menghapus..." : "Hapus"}
        cancelText="Batal"
        type="reject"
        onConfirm={handleDeleteConfirm}
        onClose={() => setConfirmModal({ open: false, id: 0 })}
      />

      {/* Notification Modal */}
      <NotificationModal
        isOpen={notifModal.open}
        title={notifModal.title}
        message={notifModal.message}
        type={notifModal.type}
        onClose={() => setNotifModal({ open: false, title: "", message: "", type: "success" })}
      />
    </div>
  );
}