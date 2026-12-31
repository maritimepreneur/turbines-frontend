"use client";

import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { useState, useEffect, useMemo } from "react";
import { AxiosError } from "axios";
import { SearchBar } from "@/components/table/SearchBar";
import { FilterPanel } from "@/components/table/FilterPanel";
import { Pagination } from "@/components/table/Pagination";
import { ResponsiveTable } from "@/components/table/ResponsiveTable";
import { EmptyState } from "@/components/table/EmptyState";
import { ConfirmationModal } from "@/components/modals/ConfirmationModal";
import { NotificationModal } from "@/components/modals/NotificationModal";
import { useModal } from "@/hooks/useModal";
import { useNotification } from "@/hooks/useNotification";
import axiosInstance from "@/lib/axios";

type AttendanceRecord = {
  id: number;
  date: string;
  clock_in: {
    status: string;
    latitude: number;
    longitude: number;
    timestamp: string;
  };
  clock_out: {
    status: string;
    latitude: number;
    longitude: number;
    timestamp: string;
    desc?: string;
  };
  checked: boolean;
  employee_id: number;
  employee_name: string;
  employee_code: string;
};

interface AttendanceResponse {
  message: string;
  code: number;
  data: {
    list: AttendanceRecord[];
    pagination: {
      current_page: number;
      page_size: number;
      total_pages: number;
      total_items: number;
    };
  };
}

const TABS = [
  {
    label: "Recent Activity",
    href: "/human-resources/attendance/recent-activity",
  },
  { label: "Summary", href: "/human-resources/attendance/summary" },
  { label: "Absent", href: "/human-resources/attendance/absent" },
];

export default function RecentActivityPage() {
  const router = useRouter();
  const pathname = usePathname();
  const [showFilter, setShowFilter] = useState(false);
  const [attendanceData, setAttendanceData] = useState<AttendanceRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState<number | null>(null);
  // Mapping employee_id → employee_code dari /api/employees/
  const [employeeCodeMap, setEmployeeCodeMap] = useState<
    Record<number, string>
  >({});

  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(5);
  const [pagination, setPagination] = useState({
    current_page: 1,
    page_size: 5,
    total_pages: 1,
    total_items: 0,
  });

  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState<
    Array<{ id: string; field: string; value: string }>
  >([]);

  // Modal state using custom hooks
  const confirmModal = useModal<{
    type: "approve";
    id: number;
    employeeName: string;
  }>();
  const notify = useNotification();

  const fieldOptions = [
    { label: "Employee Name", value: "employee_name" },
    { label: "Status", value: "clock_in.status" },
    { label: "Date", value: "date" },
  ];

  const fetchAttendances = async () => {
    try {
      setIsLoading(true);
      setError(null);

      const response = await axiosInstance.post<AttendanceResponse>(
        "/api/attendances/",
        {
          page: 1,
          page_size: 150,
          sort_by: "id",
        },
      );

      if (response.data.code === 200) {
        setAttendanceData(response.data.data.list);
        setPagination(response.data.data.pagination);
      } else {
        throw new Error(response.data.message || "Failed to fetch attendance");
      }
    } catch (err: any) {
      if (err.response?.status === 401) {
        setError("Session expired. Please login again.");
        router.push("/login");
      } else if (err.response?.data?.message) {
        setError(err.response.data.message);
      } else {
        setError("Failed to load attendance data. Please try again.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAttendances();
    // Fetch employee list untuk mapping employee_id → employee_code
    axiosInstance
      .get("/api/employees/")
      .then((res) => {
        const list: any[] = Array.isArray(res.data)
          ? res.data
          : (res.data?.data ?? []);
        const map: Record<number, string> = {};
        list.forEach((emp) => {
          if (emp.id && emp.employee_code) {
            map[emp.id] = emp.employee_code;
          }
        });
        setEmployeeCodeMap(map);
      })
      .catch(() => {
        // Jika gagal, biarkan kosong — fallback ke format EMP-XXXX
      });
  }, []);

  const filteredAttendances = useMemo(() => {
    let filtered = [...attendanceData];

    // Filter to show only today's data
    const today = new Date();
    const todayString = today.toLocaleDateString("id-ID", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      timeZone: "Asia/Jakarta",
    });

    filtered = filtered.filter((record) => {
      if (!record.date) return false;
      const recordDate = new Date(record.date);
      const recordDateString = recordDate.toLocaleDateString("id-ID", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        timeZone: "Asia/Jakarta",
      });
      return recordDateString === todayString;
    });

    if (search) {
      filtered = filtered.filter(
        (record) =>
          record.employee_name?.toLowerCase().includes(search.toLowerCase()) ||
          (
            employeeCodeMap[record.employee_id] ||
            `EMP-${String(record.employee_id).padStart(4, "0")}`
          )
            .toLowerCase()
            .includes(search.toLowerCase()) ||
          record.date?.toLowerCase().includes(search.toLowerCase()),
      );
    }

    filters.forEach((filter) => {
      if (filter.value) {
        filtered = filtered.filter((record) => {
          // Dukung nested field seperti clock_in.status
          const fieldParts = filter.field.split(".");
          let fieldValue: any = record;
          for (const part of fieldParts) {
            fieldValue = fieldValue?.[part];
          }
          return (
            fieldValue &&
            String(fieldValue)
              .toLowerCase()
              .includes(filter.value.toLowerCase())
          );
        });
      }
    });

    return filtered;
  }, [attendanceData, search, filters, employeeCodeMap]);

  // Client-side pagination
  const paginatedAttendances = useMemo(() => {
    if (itemsPerPage >= 99999) return filteredAttendances;
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    return filteredAttendances.slice(startIndex, endIndex);
  }, [filteredAttendances, currentPage, itemsPerPage]);

  const totalPages = filteredAttendances.length === 0
    ? 0
    : Math.max(1, Math.ceil(filteredAttendances.length / (itemsPerPage >= 99999 ? filteredAttendances.length : itemsPerPage)));

  const handleApprove = async (id: number, employeeName: string) => {
    confirmModal.open({
      type: "approve",
      id,
      employeeName,
    });
  };

  // Function to handle approve action
  const executeAction = async () => {
    if (!confirmModal.data) return;

    const { id } = confirmModal.data;
    try {
      setIsProcessing(id);

      const response = await axiosInstance.patch(
        `/api/attendances/${id}/check`,
      );

      if (response.data.code === 200) {
        // Update local state with response data
        setAttendanceData((prevData) =>
          prevData.map((item) => {
            if (item.id === id) {
              if (response.data.data) {
                return { ...item, ...response.data.data };
              } else {
                // Fallback: manually set checked status
                return { ...item, checked: true };
              }
            }
            return item;
          }),
        );

        // Show success notification
        notify.showSuccess(
          "Attendance Approved",
          "Attendance has been approved successfully!",
        );
      } else {
        throw new Error(
          response.data.message || "Failed to approve attendance",
        );
      }
    } catch (err) {
      // Type-safe error handling
      const error = err as AxiosError<{ message?: string }>;
      const message =
        error.response?.data?.message ||
        "Failed to approve attendance. Please try again.";
      notify.showError("Approval Failed", message);
    } finally {
      setIsProcessing(null);
    }
  };

  const formatTime = (timestamp: string) => {
    if (!timestamp) return "-";

    // Check if timestamp is likely missing timezone information (common with some SQL drivers)
    // If it looks like an ISO string but has no Z or offset, append Z to treat it as UTC
    let dateStr = timestamp;
    if (
      typeof dateStr === "string" &&
      dateStr.includes("T") &&
      !dateStr.endsWith("Z") &&
      !/[+-]\d{2}:?\d{2}/.test(dateStr)
    ) {
      dateStr += "Z";
    }

    const date = new Date(dateStr);
    return date
      .toLocaleTimeString("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false,
        timeZone: "Asia/Jakarta",
      })
      .replace(/\./g, ":");
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return "-";
    const date = new Date(dateString);
    return date.toLocaleDateString("id-ID", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      timeZone: "Asia/Jakarta",
    });
  };

  const addFilter = () => {
    const newFilter = {
      id: Date.now().toString(),
      field: fieldOptions[0].value,
      value: "",
    };
    setFilters([...filters, newFilter]);
  };

  const removeFilter = (id: string) => {
    setFilters(filters.filter((f) => f.id !== id));
  };

  const updateFilterField = (id: string, field: string) => {
    setFilters(
      filters.map((f) => (f.id === id ? { ...f, field, value: "" } : f)),
    );
  };

  const updateFilterValue = (id: string, value: string) => {
    setFilters(filters.map((f) => (f.id === id ? { ...f, value } : f)));
  };

  const resetFilters = () => {
    setFilters([]);
    setSearch("");
  };

  const handlePageChange = (newPage: number) => {
    setCurrentPage(newPage);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleItemsPerPageChange = (newValue: number) => {
    setItemsPerPage(newValue);
    setCurrentPage(1);
  };

  if (isLoading && attendanceData.length === 0) {
    return (
      <div>
        <div className="mb-4 sm:mb-6">
          <p className="text-sm text-slate-400">
            HR / <span className="text-slate-600">Attendance</span>
          </p>
          <h1 className="text-2xl font-semibold mt-1 text-black">Attendance</h1>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6">
          <div className="flex items-center justify-center py-12">
            <div className="text-center">
              <div className="inline-block w-12 h-12 border-4 border-sky-500 border-t-transparent rounded-full animate-spin mb-4"></div>
              <p className="text-slate-600">Loading attendance data...</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error && attendanceData.length === 0) {
    return (
      <div>
        <div className="mb-6">
          <p className="text-sm text-slate-400">
            HR / <span className="text-slate-600">Attendance</span>
          </p>
          <h1 className="text-2xl font-semibold mt-1 text-black">Attendance</h1>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6">
          <div className="flex flex-col items-center justify-center py-12">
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
                  d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </div>
            <h3 className="text-lg font-semibold text-slate-800 mb-2">
              Failed to Load Data
            </h3>
            <p className="text-slate-600 mb-4">{error}</p>
            <button
              onClick={() => fetchAttendances()}
              className="bg-sky-500 text-white px-6 py-2 rounded-lg hover:bg-sky-600 transition"
            >
              Try Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6">
        <p className="text-sm text-slate-400">
          HR / <span className="text-slate-600">Attendance</span>
        </p>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <h1 className="mt-1 text-xl font-semibold text-black sm:text-2xl">Attendance</h1>
          <div className="text-sm text-slate-500">
            Total:{" "}
            <span className="font-semibold text-slate-700">
              {pagination.total_items}
            </span>{" "}
            records
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="mb-4 flex max-w-full gap-4 overflow-x-auto border-b sm:mb-6 sm:gap-6">
        {TABS.map((tab) => (
          <Link
            key={tab.href}
            href={tab.href}
            className={`shrink-0 px-1 pb-3 text-sm font-medium transition ${
              pathname === tab.href
                ? "text-sky-600 border-b-2 border-sky-600"
                : "text-gray-500 hover:text-gray-700"
            }`}
          >
            {tab.label}
          </Link>
        ))}
      </div>

      <div className="rounded-xl bg-white p-3 text-black shadow-sm sm:p-5 lg:p-6">
        <div className="mb-4 flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:flex-wrap">
            <button
              onClick={() => setShowFilter(!showFilter)}
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-sky-500 px-4 py-2 text-sm text-white transition hover:bg-sky-600 sm:w-auto"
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
              placeholder="Search employee name or ID..."
            />
          </div>

          <button
            onClick={() => fetchAttendances()}
            disabled={isLoading}
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-slate-100 px-4 py-2 text-sm text-slate-700 transition hover:bg-slate-200 disabled:opacity-50 sm:w-auto"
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

        <ResponsiveTable<AttendanceRecord>
          columns={[
            {
              header: "Employee Code",
              render: (item) => (
                <span className={item.checked ? "text-gray-500" : ""}>
                  {employeeCodeMap[item.employee_id] ||
                    `EMP-${String(item.employee_id).padStart(4, "0")}`}
                </span>
              ),
            },
            {
              header: "Employee Name",
              isPrimary: true,
              render: (item) => (
                <Link
                  href={`/human-resources/attendance/recent-activity/${item.id}?name=${encodeURIComponent(item.employee_name || "Employee #" + item.employee_id)}`}
                  className={`font-medium hover:text-sky-600 transition cursor-pointer hover:underline ${item.checked ? "text-gray-500" : ""}`}
                >
                  {item.employee_name || `Employee #${item.employee_id}`}
                </Link>
              ),
            },
            {
              header: "Date",
              render: (item) => (
                <span
                  className={`whitespace-nowrap ${item.checked ? "text-gray-500" : ""}`}
                >
                  {formatDate(item.date)}
                </span>
              ),
            },
            {
              header: "Clock In",
              render: (item) => (
                <div className="flex flex-col">
                  <span
                    className={
                      item.checked
                        ? "text-gray-500"
                        : "text-sky-600 font-medium"
                    }
                  >
                    {formatTime(item.clock_in.timestamp)}
                  </span>
                  {(() => {
                    if (!item.clock_in.timestamp) return null;
                    let dateStr = item.clock_in.timestamp;
                    if (
                      typeof dateStr === "string" &&
                      dateStr.includes("T") &&
                      !dateStr.endsWith("Z") &&
                      !/[+-]\d{2}:?\d{2}/.test(dateStr)
                    ) {
                      dateStr += "Z";
                    }
                    const date = new Date(dateStr);
                    const jakartaOptions = {
                      timeZone: "Asia/Jakarta",
                      hour: "numeric",
                      hour12: false,
                    } as const;
                    const jakartaHour = parseInt(
                      date.toLocaleTimeString("en-US", jakartaOptions),
                    );
                    const jakartaMinute = parseInt(
                      date.toLocaleTimeString("en-US", {
                        timeZone: "Asia/Jakarta",
                        minute: "numeric",
                      }),
                    );
                    // On Time: ≤ 09:15, Late: > 09:15
                    const isLate =
                      jakartaHour > 9 ||
                      (jakartaHour === 9 && jakartaMinute > 15);
                    const statusText = isLate ? "Late" : "On Time";
                    const statusColor = isLate
                      ? "text-red-500"
                      : "text-emerald-500";
                    return (
                      <span
                        className={`text-xs ${item.checked ? "text-gray-400" : statusColor} font-medium`}
                      >
                        {statusText}
                      </span>
                    );
                  })()}
                </div>
              ),
            },
            {
              header: "Clock Out",
              render: (item) => (
                <span
                  className={`whitespace-nowrap ${item.checked ? "text-gray-500" : "text-sky-600 font-medium"}`}
                >
                  {formatTime(item.clock_out.timestamp)}
                  <span className="ml-1 text-xs text-gray-500">
                    ({item.clock_out.status})
                  </span>
                </span>
              ),
            },
            {
              header: "Status",
              render: (item) =>
                item.checked ? (
                  <span className="px-2 py-1 bg-green-100 text-green-800 rounded-full text-xs font-medium">
                    Approved
                  </span>
                ) : (
                  <span className="px-2 py-1 bg-yellow-100 text-yellow-800 rounded-full text-xs font-medium">
                    Pending
                  </span>
                ),
            },
            {
              header: "Action",
              render: (item) =>
                item.checked ? (
                  <span className="text-slate-400 text-xs">-</span>
                ) : (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleApprove(item.id, item.employee_name);
                    }}
                    disabled={isProcessing === item.id}
                    className="text-green-500 hover:text-green-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
                    title="Approve"
                  >
                    {isProcessing === item.id ? (
                      <div className="w-4 h-4 border-2 border-green-500 border-t-transparent rounded-full animate-spin"></div>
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
                          d="M5 13l4 4L19 7"
                        />
                      </svg>
                    )}
                  </button>
                ),
            },
          ]}
          data={paginatedAttendances}
          keyAccessor={(item) => item.id}
          showTopBorder={false}
          tableBreakpoint="xl"
          rowClassName={(item) => (item.checked ? "bg-gray-50" : "")}
          emptyState={
            search || filters.length > 0 ? (
              <EmptyState type="search" />
            ) : (
              <EmptyState title="No attendance data available" />
            )
          }
        />

        {/* Pagination */}
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          totalItems={filteredAttendances.length}
          itemsPerPage={itemsPerPage}
          onPageChange={handlePageChange}
          onItemsPerPageChange={handleItemsPerPageChange}
        />
      </div>

      {/* Modals */}
      <ConfirmationModal
        isOpen={confirmModal.isOpen}
        onClose={confirmModal.close}
        onConfirm={executeAction}
        title="Approve Attendance"
        message={`Are you sure you want to approve attendance for "${confirmModal.data?.employeeName || "this employee"}"?`}
        confirmText="Approve"
        type="approve"
      />

      <NotificationModal
        isOpen={notify.isOpen}
        onClose={notify.close}
        title={notify.notification?.title || ""}
        message={notify.notification?.message || ""}
        type={notify.notification?.type || "success"}
      />
    </div>
  );
}
