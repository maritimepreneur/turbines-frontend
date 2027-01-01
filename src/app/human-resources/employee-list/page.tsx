"use client";

import { type FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import {
  BadgeCheck,
  BriefcaseBusiness,
  Clock3,
  Eye,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import axios from "axios";
import {
  employeeService,
  type Employee,
  type EmployeeAccountRole,
  type EmployeeGender,
  type EmployeeProvisionPayload,
  type EmployeeStatus,
} from "@/services/employeeService";

const pageSize = 6;
const statusOptions: { value: EmployeeStatus; label: string }[] = [
  { value: "ACTIVE", label: "Active" },
  { value: "LEAVE", label: "On Leave" },
  { value: "RESIGNED", label: "Resigned" },
  { value: "TERMINATED", label: "Terminated" },
];
const bloodTypeOptions = [
  { value: "APLUS", label: "A+" },
  { value: "AMIN", label: "A-" },
  { value: "BPLUS", label: "B+" },
  { value: "BMIN", label: "B-" },
  { value: "OPLUS", label: "O+" },
  { value: "OMIN", label: "O-" },
  { value: "ABPLUS", label: "AB+" },
  { value: "ABMIN", label: "AB-" },
];
const religionOptions = [
  "ISLAM",
  "CHRISTIANITY",
  "HINDUISM",
  "BUDDHISM",
  "CONFUCIANISM",
  "OTHER",
];
const statusLabels: Record<EmployeeStatus, string> = {
  ACTIVE: "Active",
  LEAVE: "On Leave",
  RESIGNED: "Resigned",
  TERMINATED: "Terminated",
};

function getErrorMessage(error: unknown, fallback: string) {
  if (axios.isAxiosError<{ message?: string }>(error)) {
    return error.response?.data?.message || error.message || fallback;
  }
  return error instanceof Error ? error.message : fallback;
}

export default function EmployeeListPage() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [department, setDepartment] = useState("All Departments");
  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [statusEmployee, setStatusEmployee] = useState<Employee | null>(null);
  const [employeeToDelete, setEmployeeToDelete] = useState<Employee | null>(
    null,
  );
  const [nextStatus, setNextStatus] = useState<EmployeeStatus>("ACTIVE");
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(
    null,
  );
  const [sameAddress, setSameAddress] = useState(false);
  const [customRoles, setCustomRoles] = useState<
    { id: number; name: string; is_active: boolean }[]
  >([]);
  const [customRoleId, setCustomRoleId] = useState("");

  const fetchEmployees = useCallback(async () => {
    setIsLoading(true);
    setError("");
    try {
      setEmployees(await employeeService.getEmployees());
    } catch (fetchError) {
      setError(getErrorMessage(fetchError, "Failed to load employees"));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchEmployees();
  }, [fetchEmployees]);

  useEffect(() => {
    employeeService
      .getCustomRoles()
      .then(setCustomRoles)
      .catch(() => setCustomRoles([]));
  }, []);

  const departments = useMemo(
    () =>
      Array.from(
        new Set(
          employees
            .map((employee) => employee.division)
            .filter((value): value is string => Boolean(value)),
        ),
      ).sort((a, b) => a.localeCompare(b)),
    [employees],
  );

  const filteredEmployees = useMemo(() => {
    const query = search.trim().toLowerCase();
    return employees.filter((employee) => {
      const matchesDepartment =
        department === "All Departments" || employee.division === department;
      const matchesSearch =
        !query ||
        [
          employee.employee_code,
          employee.full_name,
          employee.nickname,
          employee.email,
          employee.division,
          employee.role,
          statusLabels[employee.employment_status],
        ].some((value) => value?.toLowerCase().includes(query));
      return matchesDepartment && matchesSearch;
    });
  }, [department, employees, search]);

  const activeCount = employees.filter(
    (employee) => employee.employment_status === "ACTIVE",
  ).length;
  const inactiveCount = employees.length - activeCount;
  const totalPages = Math.max(
    1,
    Math.ceil(filteredEmployees.length / pageSize),
  );
  const visibleEmployees = filteredEmployees.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );
  const firstItem = filteredEmployees.length
    ? (currentPage - 1) * pageSize + 1
    : 0;
  const lastItem = Math.min(currentPage * pageSize, filteredEmployees.length);

  const handleAddEmployee = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const value = (name: string) => String(formData.get(name) ?? "").trim();
    const accountRoleValue = value("account_role");
    if (accountRoleValue !== "EMPLOYEE" && accountRoleValue !== "FINANCE") {
      setError("Choose an account role for the employee");
      return;
    }
    const accountRole: EmployeeAccountRole = accountRoleValue;
    const genderValue = value("gender");
    if (genderValue !== "MALE" && genderValue !== "FEMALE") {
      setError("Choose the employee's gender");
      return;
    }
    const gender: EmployeeGender = genderValue;
    const payload: EmployeeProvisionPayload = {
      full_name: value("full_name"),
      nickname: value("nickname"),
      residence_address: value("residence_address"),
      permanent_address: sameAddress ? value("residence_address") : value("permanent_address"),
      birth_place: value("birth_place"),
      birth_date: value("birth_date"),
      gender,
      religion: value("religion"),
      blood_type: value("blood_type"),
      nationality: value("nationality"),
      ktp: value("ktp"),
      phone: value("phone"),
      whatsapp: value("whatsapp"),
      email: value("email"),
      handphone: value("handphone"),
      division: value("division"),
      role: value("role"),
      account_role: accountRole,
      password: String(formData.get("password") ?? ""),
      custom_role_id: customRoleId ? Number(customRoleId) : undefined,
    };

    setIsSaving(true);
    setError("");
    setNotice("");
    try {
      const createdEmployee = await employeeService.provisionEmployee(payload);
      setIsAddModalOpen(false);
      setDepartment("All Departments");
      setSearch("");
      setCurrentPage(1);
      setNotice(
        `Employee account created. Login username: ${createdEmployee.employee_code}. Dashboard: ${accountRole === "FINANCE" ? "Finance + Employee" : "Employee"}. Use the password set by HR.`,
      );
      await fetchEmployees();
    } catch (saveError) {
      setError(getErrorMessage(saveError, "Could not create employee account"));
    } finally {
      setIsSaving(false);
    }
  };

  const handleStatusUpdate = async () => {
    if (!statusEmployee) return;

    setIsSaving(true);
    setError("");
    setNotice("");
    try {
      const updatedEmployee = await employeeService.updateStatus(
        statusEmployee.id,
        nextStatus,
      );
      setEmployees((current) =>
        current.map((employee) =>
          employee.id === updatedEmployee.id ? updatedEmployee : employee,
        ),
      );
      setStatusEmployee(null);
      setNotice(`Status updated for ${updatedEmployee.full_name}.`);
    } catch (saveError) {
      setError(getErrorMessage(saveError, "Could not update employee status"));
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteEmployee = async () => {
    if (!employeeToDelete) return;

    setIsSaving(true);
    setError("");
    setNotice("");
    try {
      await employeeService.deleteEmployee(employeeToDelete.id);
      setCurrentPage((page) =>
        Math.min(
          page,
          Math.max(1, Math.ceil((filteredEmployees.length - 1) / pageSize)),
        ),
      );
      setEmployeeToDelete(null);
      setNotice(`${employeeToDelete.full_name} was permanently deleted.`);
      await fetchEmployees();
    } catch (deleteError) {
      setError(getErrorMessage(deleteError, "Could not delete employee"));
    } finally {
      setIsSaving(false);
    }
  };

  const handleRefresh = () => {
    setDepartment("All Departments");
    setSearch("");
    setCurrentPage(1);
    setNotice("");
    void fetchEmployees();
  };

  const openStatusEditor = (employee: Employee) => {
    setStatusEmployee(employee);
    setNextStatus(employee.employment_status);
  };

  return (
    <div className="text-slate-900">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm text-slate-500">
            Human Resources <span className="mx-1">/</span>{" "}
            <span className="text-slate-700">Employee List</span>
          </p>
          <h1 className="mt-1 text-2xl font-semibold">Employee List</h1>
        </div>
        <p className="text-sm text-slate-500">
          Total:{" "}
          <span className="font-medium text-slate-700">
            {isLoading ? "..." : `${employees.length} Employees`}
          </span>
        </p>
      </div>

      <section
        aria-label="Employee summary"
        className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3"
      >
        <SummaryCard
          label="Total Employees"
          value={isLoading ? "..." : String(employees.length)}
          icon={<BriefcaseBusiness size={17} />}
          color="blue"
        />
        <SummaryCard
          label="Active"
          value={isLoading ? "..." : String(activeCount)}
          icon={<BadgeCheck size={17} />}
          color="green"
        />
        <SummaryCard
          label="On Leave / Resigned / Terminated"
          value={isLoading ? "..." : String(inactiveCount)}
          icon={<Clock3 size={17} />}
          color="amber"
        />
      </section>

      {error && (
        <p
          role="alert"
          className="mb-3 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          {error}
        </p>
      )}
      {notice && (
        <p
          role="status"
          className="mb-3 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800"
        >
          {notice}
        </p>
      )}

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-100 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div className="flex flex-col gap-2 sm:flex-row">
            <select
              aria-label="Filter by department"
              value={department}
              onChange={(event) => {
                setDepartment(event.target.value);
                setCurrentPage(1);
              }}
              className="h-11 rounded-lg border border-slate-200 bg-sky-700 px-3 text-sm font-medium text-white outline-none transition focus:ring-2 focus:ring-sky-200"
            >
              <option>All Departments</option>
              {departments.map((name) => (
                <option key={name} className="bg-white text-slate-800">
                  {name}
                </option>
              ))}
            </select>

            <label className="flex h-11 min-w-0 items-center gap-2 rounded-lg border border-slate-200 px-3 text-slate-500 focus-within:ring-2 focus-within:ring-sky-100 sm:w-64">
              <Search size={17} aria-hidden="true" />
              <input
                type="search"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Search employee, ID, or role..."
                className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-slate-400"
              />
            </label>
          </div>

          <div className="flex items-center gap-2 sm:justify-end">
            <button
              type="button"
              onClick={handleRefresh}
              disabled={isLoading}
              className="inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-medium text-slate-700 transition hover:bg-slate-100 disabled:opacity-50 sm:flex-none"
            >
              <RefreshCw size={16} className={isLoading ? "animate-spin" : ""} />
              Refresh
            </button>
            <button
              type="button"
              onClick={() => setIsAddModalOpen(true)}
              className="inline-flex h-11 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-sky-700 px-3 text-sm font-semibold text-white transition hover:bg-sky-800 sm:flex-none"
            >
              <Plus size={15} />
              Add Employee
            </button>
          </div>
        </div>

        <div className="hidden 2xl:block">
          <table className="w-full table-fixed text-left text-sm">
            <colgroup>
              <col className="w-[12%]" />
              <col className="w-[27%]" />
              <col className="w-[17%]" />
              <col className="w-[17%]" />
              <col className="w-[12%]" />
              <col className="w-[15%]" />
            </colgroup>
            <thead className="bg-slate-50 text-xs text-slate-500">
              <tr className="border-b border-slate-200">
                <th className="px-4 py-3 font-medium sm:px-5">ID</th>
                <th className="px-3 py-3 font-medium">Employee</th>
                <th className="px-3 py-3 font-medium">Department</th>
                <th className="px-3 py-3 font-medium">Role</th>
                <th className="px-3 py-3 font-medium">Status</th>
                <th className="px-4 py-3 text-center font-medium sm:px-5">
                  Action
                </th>
              </tr>
            </thead>
            <tbody>
              {visibleEmployees.map((employee) => (
                <tr
                  key={employee.id}
                  className="border-b border-slate-100 last:border-0 hover:bg-slate-50/70"
                >
                  <td className="break-words px-3 py-3.5 font-medium text-sky-700 sm:px-5">
                    {employee.employee_code}
                  </td>
                  <td className="px-3 py-2.5">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <Avatar employee={employee} />
                      <span className="min-w-0">
                        <span className="block break-words font-semibold text-slate-900">
                          {employee.full_name}
                        </span>
                        <span className="block break-all text-xs text-slate-500">
                          {employee.email}
                        </span>
                      </span>
                    </div>
                  </td>
                  <td className="break-words px-3 py-3.5 text-slate-700">
                    {employee.division}
                  </td>
                  <td className="break-words px-3 py-3.5 text-slate-600">
                    {employee.role}
                  </td>
                  <td className="px-3 py-3.5">
                    <StatusBadge status={employee.employment_status} />
                  </td>
                  <td className="px-4 py-3.5 sm:px-5">
                    <EmployeeActions
                      employee={employee}
                      onView={() => setSelectedEmployee(employee)}
                      onChangeStatus={() => openStatusEditor(employee)}
                      onDelete={() => {
                        setError("");
                        setEmployeeToDelete(employee);
                      }}
                    />
                  </td>
                </tr>
              ))}
              {!isLoading && visibleEmployees.length === 0 && (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-12 text-center text-sm text-slate-500"
                  >
                    {error
                      ? error
                      : "No employees found. Try another search or department."}
                  </td>
                </tr>
              )}
              {isLoading && (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-12 text-center text-sm text-slate-500"
                  >
                    Loading employee data...
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="space-y-3 p-3 2xl:hidden">
          {isLoading ? (
            <p className="px-3 py-10 text-center text-sm text-slate-500">
              Loading employee data...
            </p>
          ) : visibleEmployees.length > 0 ? (
            visibleEmployees.map((employee) => (
              <article
                key={employee.id}
                className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar employee={employee} large />
                    <div className="min-w-0">
                      <h2 className="truncate text-base font-semibold text-slate-900">
                        {employee.full_name}
                      </h2>
                      <p className="break-all text-sm text-slate-500">
                        {employee.email}
                      </p>
                    </div>
                  </div>
                  <StatusBadge status={employee.employment_status} />
                </div>

                <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-3">
                  <DetailItem label="Employee ID" value={employee.employee_code} />
                  <DetailItem label="Department" value={employee.division} />
                  <div className="col-span-2 min-w-0">
                    <dt className="text-sm text-slate-500">Role</dt>
                    <dd className="mt-0.5 break-words text-sm text-slate-800">
                      {employee.role}
                    </dd>
                  </div>
                </dl>

                <div className="mt-3 flex justify-end gap-2 border-t border-slate-100 pt-3">
                  <EmployeeActions
                    employee={employee}
                    onView={() => setSelectedEmployee(employee)}
                    onChangeStatus={() => openStatusEditor(employee)}
                    onDelete={() => {
                      setError("");
                      setEmployeeToDelete(employee);
                    }}
                    showLabels
                  />
                </div>
              </article>
            ))
          ) : (
            <p className="px-3 py-10 text-center text-sm text-slate-500">
              {error
                ? error
                : "No employees found. Try another search or department."}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-3 px-4 py-3 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <p>
            Showing {firstItem} to {lastItem} of {filteredEmployees.length}{" "}
            employees
          </p>
          <nav
            aria-label="Employee list pages"
            className="flex flex-wrap items-center justify-center gap-1 sm:justify-end"
          >
            <button
              type="button"
              disabled={currentPage === 1}
              onClick={() => setCurrentPage((page) => page - 1)}
              className="min-h-10 rounded-md border border-slate-200 px-3 py-1.5 disabled:cursor-not-allowed disabled:opacity-40 hover:bg-slate-50"
            >
              Prev
            </button>
            {Array.from({ length: totalPages }, (_, index) => index + 1).map(
              (page) => (
                <button
                  key={page}
                  type="button"
                  aria-current={page === currentPage ? "page" : undefined}
                  onClick={() => setCurrentPage(page)}
                  className={`min-h-10 min-w-9 rounded-md border px-2 py-1.5 ${
                    page === currentPage
                      ? "border-sky-700 bg-sky-700 font-semibold text-white"
                      : "border-slate-200 text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {page}
                </button>
              ),
            )}
            <button
              type="button"
              disabled={
                currentPage === totalPages || filteredEmployees.length === 0
              }
              onClick={() => setCurrentPage((page) => page + 1)}
              className="min-h-10 rounded-md border border-slate-200 px-3 py-1.5 disabled:cursor-not-allowed disabled:opacity-40 hover:bg-slate-50"
            >
              Next
            </button>
          </nav>
        </div>
      </section>

      {isAddModalOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/40 p-3 sm:p-4">
          <form
            onSubmit={handleAddEmployee}
            className="max-h-[94dvh] w-full max-w-3xl overflow-y-auto rounded-xl bg-white p-4 shadow-xl sm:p-6"
          >
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold">Add Employee</h2>
                <p className="mt-1 text-sm text-slate-500">
                  Complete the required employee profile and create a login.
                </p>
              </div>
              <button
                type="button"
                aria-label="Close form"
                onClick={() => setIsAddModalOpen(false)}
                className="rounded p-2 text-slate-500 hover:bg-slate-100"
              >
                <X size={20} />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-x-4 gap-y-3 sm:grid-cols-2">
              <FormField label="Full name" name="full_name" required />
              <FormField label="Nickname" name="nickname" />
              <FormField label="Email" name="email" type="email" required />
              <FormField
                label="Buat Password"
                name="password"
                type="password"
                minLength={8}
                required
              />
              <FormField label="Department / Division" name="division" required />
              <FormField label="Job title / Role" name="role" required />
              <SelectField
                label="Account access"
                name="account_role"
                options={[
                  { value: "EMPLOYEE", label: "Employee only" },
                  { value: "FINANCE", label: "Finance + Employee" },
                ]}
                required
              />
              <label className="text-xs font-semibold text-slate-700">
                Custom role (optional)
                <select
                  value={customRoleId}
                  onChange={(event) => setCustomRoleId(event.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-normal"
                >
                  <option value="">Gunakan role lama</option>
                  {customRoles.filter((role) => role.is_active).map((role) => (
                    <option key={role.id} value={role.id}>{role.name}</option>
                  ))}
                </select>
              </label>
              <p className="text-xs text-slate-500 sm:col-span-2">
                Login username uses the employee ID (EMP-xxxx), not the name or
                nickname. Finance access shows the Finance and Employee dashboard
                cards; the password is the one set by HR.
              </p>
              <FormField label="Place of birth (optional)" name="birth_place" />
              <FormField label="Date of birth (optional)" name="birth_date" type="date" />
              <SelectField
                label="Gender"
                name="gender"
                options={[
                  { value: "FEMALE", label: "Female" },
                  { value: "MALE", label: "Male" },
                ]}
                required
              />
              <SelectField
                label="Religion (optional)"
                name="religion"
                options={religionOptions.map((option) => ({
                  value: option,
                  label: option,
                }))}
              />
              <SelectField
                label="Blood type (optional)"
                name="blood_type"
                options={bloodTypeOptions}
              />
              <FormField label="Nationality (optional)" name="nationality" />
              <FormField label="KTP number (optional)" name="ktp" />
              <FormField label="Handphone" name="handphone" required />
              <FormField
                label="Current address (optional)"
                name="residence_address"
                multiline
              />
              <FormField
                label="Permanent address (optional)"
                name="permanent_address"
                multiline
              />
              <label className="flex items-center gap-2 text-xs text-slate-600 sm:col-span-2">
                <input
                  type="checkbox"
                  checked={sameAddress}
                  onChange={(event) => setSameAddress(event.target.checked)}
                />
                Alamat tetap sama dengan domisili
              </label>
            </div>

            <div className="mt-6 flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                disabled={isSaving}
                className="w-full rounded-lg border border-slate-200 px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 sm:w-auto"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="w-full rounded-lg bg-sky-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-sky-800 disabled:opacity-50 sm:w-auto"
              >
                {isSaving ? "Creating account..." : "Create Employee"}
              </button>
            </div>
          </form>
        </div>
      )}

      {statusEmployee && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/40 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="employee-status-title"
            className="max-h-[calc(100dvh-2rem)] w-full max-w-sm overflow-y-auto rounded-xl bg-white p-5 shadow-xl"
          >
            <div className="mb-4 flex items-start justify-between">
              <div>
                <h2 id="employee-status-title" className="text-lg font-semibold">
                  Change employee status
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  {statusEmployee.full_name} ({statusEmployee.employee_code})
                </p>
              </div>
              <button
                type="button"
                aria-label="Close status editor"
                onClick={() => setStatusEmployee(null)}
                className="rounded p-1 text-slate-500 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>
            <label className="block text-sm font-medium text-slate-700">
              Employment status
              <select
                value={nextStatus}
                onChange={(event) =>
                  setNextStatus(event.target.value as EmployeeStatus)
                }
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-sky-100"
              >
                {statusOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
            <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setStatusEmployee(null)}
                disabled={isSaving}
                className="w-full rounded-lg border border-slate-200 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 sm:w-auto"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleStatusUpdate}
                disabled={isSaving || nextStatus === statusEmployee.employment_status}
                className="w-full rounded-lg bg-sky-700 px-4 py-2 text-sm font-medium text-white hover:bg-sky-800 disabled:opacity-50 sm:w-auto"
              >
                {isSaving ? "Saving..." : "Save status"}
              </button>
            </div>
          </div>
        </div>
      )}

      {employeeToDelete && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/40 p-4">
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-employee-title"
            className="max-h-[calc(100dvh-2rem)] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-6 text-center shadow-2xl"
          >
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-rose-100 text-rose-600">
              <Trash2 size={24} />
            </div>
            <h2
              id="delete-employee-title"
              className="text-lg font-semibold text-slate-900"
            >
              Delete employee permanently?
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-500">
              This will delete{" "}
              <span className="font-medium text-slate-700">
                {employeeToDelete.full_name}
              </span>
              , their login account, and associated employment, attendance, and
              schedule records. This action cannot be undone.
            </p>
            {error && (
              <p
                role="alert"
                className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-left text-sm text-rose-700"
              >
                {error}
              </p>
            )}
            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-center sm:gap-3">
              <button
                type="button"
                onClick={() => setEmployeeToDelete(null)}
                disabled={isSaving}
                className="w-full rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 sm:w-auto"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteEmployee}
                disabled={isSaving}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-rose-700 disabled:opacity-50 sm:w-auto"
              >
                <Trash2 size={15} />
                {isSaving ? "Deleting..." : "Delete permanently"}
              </button>
            </div>
          </div>
        </div>
      )}

      {selectedEmployee && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/40 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="employee-details-title"
            className="max-h-[90dvh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white p-5 shadow-xl sm:p-6"
          >
            <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <Avatar employee={selectedEmployee} large />
                <div className="min-w-0">
                <h2 id="employee-details-title" className="text-lg font-semibold">
                  Employee Details
                </h2>
                <p className="text-sm text-slate-500">
                  {selectedEmployee.employee_code}
                </p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <StatusBadge status={selectedEmployee.employment_status} />
                <button
                  type="button"
                  aria-label="Close employee details"
                  onClick={() => setSelectedEmployee(null)}
                  className="rounded p-2 text-slate-500 hover:bg-slate-100"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            <div className="space-y-5">
              <DetailSection title="Work & account">
                <DetailItem
                  label="Employee ID / Username"
                  value={selectedEmployee.employee_code}
                />
                <DetailItem label="Department" value={selectedEmployee.division} />
                <DetailItem label="Job title / Role" value={selectedEmployee.role} />
                <DetailItem
                  label="Status"
                  value={statusLabels[selectedEmployee.employment_status]}
                />
              </DetailSection>

              <DetailSection title="Personal information">
                <DetailItem label="Full name" value={selectedEmployee.full_name} />
                <DetailItem label="Nickname" value={selectedEmployee.nickname} />
                <DetailItem label="Place of birth" value={selectedEmployee.birth_place} />
                <DetailItem label="Date of birth" value={selectedEmployee.birth_date} />
                <DetailItem
                  label="Gender"
                  value={
                    selectedEmployee.gender === "FEMALE"
                      ? "Female"
                      : selectedEmployee.gender === "MALE"
                        ? "Male"
                        : null
                  }
                />
                <DetailItem label="Religion" value={selectedEmployee.religion} />
                <DetailItem label="Blood type" value={selectedEmployee.blood_type} />
                <DetailItem label="Nationality" value={selectedEmployee.nationality} />
                <DetailItem label="KTP number" value={selectedEmployee.ktp} />
              </DetailSection>

              <DetailSection title="Contact & address">
                <DetailItem label="Email" value={selectedEmployee.email} />
                <DetailItem label="Handphone" value={selectedEmployee.handphone} />
                <DetailItem
                  label="Current address"
                  value={selectedEmployee.residence_address}
                />
                <DetailItem
                  label="Permanent address"
                  value={selectedEmployee.permanent_address}
                />
              </DetailSection>

              {(selectedEmployee.img_url ||
                selectedEmployee.signature_img_url) && (
                <DetailSection title="Profile assets">
                  <DetailItem label="Profile image URL" value={selectedEmployee.img_url} />
                  <DetailItem
                    label="Signature image URL"
                    value={selectedEmployee.signature_img_url}
                  />
                  <DetailItem
                    label="Signature scale"
                    value={selectedEmployee.signature_scale}
                  />
                </DetailSection>
              )}
            </div>

            <p className="mt-5 border-t border-slate-100 pt-4 text-xs text-slate-500">
              Password is not shown for security.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

function Avatar({ employee, large = false }: { employee: Employee; large?: boolean }) {
  const initials = employee.full_name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-full bg-sky-100 font-medium text-sky-700 ${
        large ? "h-10 w-10 text-sm" : "h-8 w-8 text-xs"
      }`}
    >
      {initials}
    </span>
  );
}

function EmployeeActions({
  employee,
  onView,
  onChangeStatus,
  onDelete,
  showLabels = false,
}: {
  employee: Employee;
  onView: () => void;
  onChangeStatus: () => void;
  onDelete: () => void;
  showLabels?: boolean;
}) {
  const canDelete =
    employee.employment_status === "RESIGNED" ||
    employee.employment_status === "TERMINATED";

  return (
    <div className={`flex items-center gap-2 ${showLabels ? "flex-wrap justify-end" : "justify-center"}`}>
      <button
        type="button"
        aria-label={`View ${employee.full_name}`}
        title="View employee"
        onClick={onView}
        className={`inline-flex min-h-10 items-center gap-2 rounded-lg text-sky-700 transition hover:bg-sky-50 ${
          showLabels ? "border border-slate-200 px-3 text-sm font-medium" : "p-2"
        }`}
      >
        <Eye size={16} />
        {showLabels && "View"}
      </button>
      <button
        type="button"
        aria-label={`Change status for ${employee.full_name}`}
        title="Change employee status"
        onClick={onChangeStatus}
        className={`inline-flex min-h-10 items-center gap-2 rounded-lg text-slate-700 transition hover:bg-slate-100 ${
          showLabels ? "border border-slate-200 px-3 text-sm font-medium" : "p-2"
        }`}
      >
        <Pencil size={16} />
        {showLabels && "Status"}
      </button>
      <button
        type="button"
        aria-label={`Delete ${employee.full_name}`}
        title={
          canDelete
            ? "Permanently delete employee"
            : "Set status to Resigned or Terminated before deleting"
        }
        onClick={onDelete}
        disabled={!canDelete}
        className={`inline-flex min-h-10 items-center gap-2 rounded-lg text-rose-600 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-40 ${
          showLabels ? "border border-slate-200 px-3 text-sm font-medium" : "p-2"
        }`}
      >
        <Trash2 size={16} />
        {showLabels && "Delete"}
      </button>
    </div>
  );
}

function DetailSection({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section>
      <h3 className="mb-2 border-b border-slate-100 pb-2 text-sm font-semibold text-slate-800">
        {title}
      </h3>
      <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">{children}</dl>
    </section>
  );
}

function DetailItem({
  label,
  value,
}: {
  label: string;
  value: string | number | null | undefined;
}) {
  return (
    <div className="min-w-0">
      <dt className="text-sm text-slate-500">{label}</dt>
      <dd className="mt-0.5 break-words text-sm font-medium text-slate-800">
        {value === null || value === undefined || value === "" ? "—" : value}
      </dd>
    </div>
  );
}

function SummaryCard({
  label,
  value,
  icon,
  color,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
  color: "blue" | "green" | "amber";
}) {
  const colors = {
    blue: "bg-sky-100 text-sky-700",
    green: "bg-green-100 text-green-700",
    amber: "bg-amber-100 text-amber-700",
  };

  return (
    <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3.5 shadow-sm">
      <div>
        <p className="text-sm text-slate-500">{label}</p>
        <p className="mt-0.5 text-2xl font-semibold text-slate-900">{value}</p>
      </div>
      <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${colors[color]}`}>
        {icon}
      </span>
    </div>
  );
}

function StatusBadge({ status }: { status: EmployeeStatus }) {
  const colors: Record<EmployeeStatus, string> = {
    ACTIVE: "bg-green-100 text-green-800",
    LEAVE: "bg-amber-100 text-amber-800",
    RESIGNED: "bg-slate-100 text-slate-700",
    TERMINATED: "bg-rose-100 text-rose-800",
  };

  return (
    <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${colors[status]}`}>
      {statusLabels[status]}
    </span>
  );
}

function FormField({
  label,
  name,
  type = "text",
  required = false,
  minLength,
  multiline = false,
}: {
  label: string;
  name: string;
  type?: string;
  required?: boolean;
  minLength?: number;
  multiline?: boolean;
}) {
  return (
    <label className="block text-sm text-slate-700">
      {label}
      {multiline ? (
        <textarea
          name={name}
          required={required}
          rows={2}
          className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-sky-100"
        />
      ) : (
        <input
          name={name}
          type={type}
          required={required}
          minLength={minLength}
          className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-sky-100"
        />
      )}
    </label>
  );
}

function SelectField({
  label,
  name,
  options,
  required = false,
}: {
  label: string;
  name: string;
  options: { value: string; label: string }[];
  required?: boolean;
}) {
  return (
    <label className="block text-sm text-slate-700">
      {label}
      <select
        name={name}
        required={required}
        defaultValue=""
        className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-sky-100"
      >
        <option value="" disabled>
          Select {label.toLowerCase()}
        </option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}
