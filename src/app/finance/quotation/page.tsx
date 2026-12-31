"use client";
import Link from "next/link";
import { useState } from "react";
import { SearchBar } from "@/components/table/SearchBar";
import { FilterPanel } from "@/components/table/FilterPanel";
import { Pagination } from "@/components/table/Pagination";
import { ResponsiveTable, TableColumn } from "@/components/table/ResponsiveTable";
import { EmptyState } from "@/components/table/EmptyState";
import { useTableFilters } from "@/hooks/useTableFilters";
import { useQuotationList } from "@/hooks/useQuotationList";
import { NotificationModal } from "@/components/modals/NotificationModal";

export default function QuotationPage() {
  const [showFilter, setShowFilter] = useState(false);
  const {
    leadsData,
    loading,
    isDeleting,
    deleteModal,
    notifModal,
    fetchQuotations,
    handleEdit,
    handleDelete,
    confirmDelete,
    closeDeleteModal,
    closeNotifModal,
  } = useQuotationList();


  const {
    filters,
    search,
    currentPage,
    itemsPerPage,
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
    setItemsPerPage,
  } = useTableFilters(leadsData, 5);

  const fieldOptions = [
    { label: "Projectname", value: "projectname" },
    { label: "Name", value: "name" },
  ];

  return (
    <div>
      {/* Delete Confirmation Modal */}
      {deleteModal.show && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl p-6 max-w-sm w-full shadow-xl">
            <div className="flex flex-col items-center text-center">
              <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mb-4">
                <svg
                  className="w-8 h-8 text-red-500"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                  />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                Delete Quotation
              </h3>
              <p className="text-sm text-gray-600 mb-6">
                Are you sure you want to delete quotation #{deleteModal.id}?
                This action cannot be undone.
              </p>
              <div className="flex gap-3 w-full">
                <button
                  onClick={closeDeleteModal}
                  className="flex-1 bg-gray-100 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-200 transition font-medium"
                >
                  Cancel
                </button>
                <button
                  onClick={confirmDelete}
                  className="flex-1 bg-red-500 text-white px-4 py-2 rounded-lg hover:bg-red-600 transition font-medium"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Notification Modal */}
      <NotificationModal
        isOpen={notifModal.show}
        onClose={closeNotifModal}
        title={notifModal.type === "success" ? "Success!" : "Error!"}
        message={notifModal.message}
        type={notifModal.type}
      />

      {/* Header */}
      <div className="mb-4 sm:mb-6">
        <p className="text-sm text-slate-400">
          Finance / <span className="text-slate-600">Quotation</span>
        </p>
        <h1 className="text-xl font-semibold mt-1 text-black sm:text-2xl">Quotation</h1>
      </div>

      {/* Total */}
      <div className="flex justify-end mb-4">
        <div className="text-xs sm:text-sm text-gray-600">
          Total:{" "}
          <span className="font-semibold text-gray-800">
            {filteredData.length}
          </span>{" "}
          Quotation
        </div>
      </div>

      {/* Card */}
      <div className="min-w-0 rounded-xl bg-white p-3 text-black shadow-sm sm:p-5 lg:p-6">
        {/* Toolbar */}
        <div className="mb-4 flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:gap-3">
            <button
              onClick={() => setShowFilter(!showFilter)}
              className="bg-sky-500 text-white px-3 sm:px-4 py-2 rounded-lg text-xs sm:text-sm flex items-center justify-center gap-2 hover:bg-sky-600 transition"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z"
                />
              </svg>
              <span>Filter</span>
              {filters.length > 0 && (
                <span className="bg-white text-sky-500 rounded-full px-2 py-0.5 text-xs font-semibold">
                  {filters.length}
                </span>
              )}
            </button>

            <SearchBar
              value={search}
              onChange={setSearch}
              placeholder="Search..."
            />
          </div>

          <div className="flex w-full items-center gap-2 sm:w-auto sm:gap-3">
            <button
              onClick={fetchQuotations}
              disabled={loading}
              className="inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-lg bg-gray-100 px-3 py-2 text-xs text-gray-700 transition hover:bg-gray-200 disabled:opacity-50 sm:flex-none sm:px-4 sm:text-sm"
            >
              <svg
                className={`w-4 h-4 ${loading ? "animate-spin" : ""}`}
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
              <span>Refresh</span>
            </button>
            <Link href="/finance/quotation/quotation-form" className="flex-1 sm:flex-none">
              <button className="min-h-10 w-full whitespace-nowrap rounded-lg bg-sky-500 px-3 py-2 text-xs text-white transition hover:bg-sky-600 sm:w-auto sm:px-4 sm:text-sm">
                + Add
              </button>
            </Link>
          </div>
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
        <div className="mt-4 min-w-0">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="text-center">
                <div className="inline-block w-12 h-12 border-4 border-sky-500 border-t-transparent rounded-full animate-spin mb-4"></div>
                <p className="text-slate-600">Loading data...</p>
              </div>
            </div>
          ) : (
            <ResponsiveTable<any>
              columns={[
                {
                  header: "Number",
                  accessor: "number",
                  isPrimary: true,
                  render: (item) => (
                    <Link
                      href={`/finance/quotation/quotation-form?number=${item.number}`}
                      className="text-blue-500 hover:text-blue-700 font-medium whitespace-nowrap hover:underline"
                    >
                      #{item.number}
                    </Link>
                  ),
                },
                {
                  header: "Name",
                  accessor: "name",
                  cellClassName: "font-medium",
                },
                {
                  header: "Project Name",
                  accessor: "projectname",
                  headerClassName: "hidden md:table-cell",
                  cellClassName: "hidden md:table-cell",
                },
                {
                  header: "Total",
                  accessor: "total",
                  cellClassName: "whitespace-nowrap",
                },
                // {
                //   header: "Items",
                //   accessor: "items",
                //   cellClassName: "font-medium",
                // },
                {
                  header: "Action",
                  render: (item) => (
                    <div className="flex gap-2 sm:gap-3">
                      <button
                        onClick={() => handleEdit(item.number)}
                        className="inline-flex min-h-10 min-w-10 items-center justify-center text-sky-500 transition hover:text-sky-700"
                        title="Edit quotation"
                      >
                        <svg
                          className="w-4 h-4"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                          />
                        </svg>
                      </button>
                      <button
                        onClick={() => handleDelete(item.number)}
                        disabled={isDeleting === item.number}
                        className="inline-flex min-h-10 min-w-10 items-center justify-center text-red-500 transition hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                        title="Delete quotation"
                      >
                        {isDeleting === item.number ? (
                          <div className="w-4 h-4 border-2 border-red-500 border-t-transparent rounded-full animate-spin"></div>
                        ) : (
                          <svg
                            className="w-4 h-4"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                            />
                          </svg>
                        )}
                      </button>
                    </div>
                  ),
                },
              ]}
              data={paginatedData}
              keyAccessor={(item) => item.number}
              tableBreakpoint="2xl"
              emptyState={
                search || filters.length > 0 ? (
                  <EmptyState type="search" />
                ) : (
                  <EmptyState
                    title="No quotations found"
                    description="Click '+ Add' to create a new quotation"
                  />
                )
              }
            />
          )}
        </div>

        {/* Pagination */}
        {!loading && totalPages > 0 && (
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={filteredData.length}
            itemsPerPage={itemsPerPage}
            onPageChange={setCurrentPage}
            onItemsPerPageChange={setItemsPerPage}
          />
        )}
      </div>
    </div>
  );
}