"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import axiosInstance from "@/lib/axios";
import { PurchaseOrder } from "@/types/purchaseOrder";

interface PODetailItem {
  billed_amount?: number | string;
}

interface PODetail {
  id: number;
  number: string;
  partner?: { id: number; name: string } | null;
  contact?: { id: number; name: string } | null;
  quotation?: {
    id: number;
    total_amount?: number | string;
    summary?: string;
    items?: PODetailItem[];
  } | null;
}

export default function InvoiceFormPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const invoiceId = searchParams.get("id");
  const isEditMode = Boolean(invoiceId);

  const [loading, setLoading] = useState(false);
  const [pageLoading, setPageLoading] = useState(false);
  const [poLoading, setPoLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>([]);
  const [selectedPODetail, setSelectedPODetail] = useState<PODetail | null>(null);

  const [formData, setFormData] = useState({
    number: "",
    period: "",
    due_date: "",
    billed_amount: "",
    total_amount: "",
    notes: "",
    vat: "0.00",
    pph: "0.00",
    overheads: "0.00",
    discount: "0.00",
    grand_total: "",
    payment_details: "",
    agreement_letter: "",
    contact_name: "",
    partner_name: "",
    purchase_order_id: "",
  });

  useEffect(() => {
    const fetchPurchaseOrders = async () => {
      setPoLoading(true);
      try {
        const response = await axiosInstance.get("/api/purchase-orders");
        const list =
          response.data?.data?.list ||
          response.data?.data ||
          response.data ||
          [];
        setPurchaseOrders(Array.isArray(list) ? list : []);
      } catch (error) {
        console.error("Error fetching purchase orders:", error);
      } finally {
        setPoLoading(false);
      }
    };

    fetchPurchaseOrders();
  }, []);

  useEffect(() => {
    if (!invoiceId) return;

    const fetchInvoiceDetail = async () => {
      setPageLoading(true);
      try {
        const response = await axiosInstance.get(`/api/invoices/${invoiceId}`);
        const data = response.data?.data;
        if (!data) return;

        setFormData({
          number: data.number || "",
          period: data.period || "",
          due_date: data.due_date || "",
          billed_amount: data.billed_amount?.toString() || "",
          total_amount: data.total_amount?.toString() || "",
          notes: data.notes || "",
          vat: data.vat?.toString() || "0.00",
          pph: data.pph?.toString() || "0.00",
          overheads: data.overheads?.toString() || "0.00",
          discount: data.discount?.toString() || "0.00",
          grand_total: data.grand_total?.toString() || "",
          payment_details: data.payment_details || "",
          agreement_letter: data.agreement_letter || "",
          contact_name: data.contact?.name || "",
          partner_name: data.partner?.name || "",
          purchase_order_id: data.purchase_order?.id?.toString() || "",
        });
      } catch (error) {
        console.error("Error fetching invoice:", error);
        setErrorMsg("Gagal memuat detail invoice.");
      } finally {
        setPageLoading(false);
      }
    };

    fetchInvoiceDetail();
  }, [invoiceId]);

  useEffect(() => {
    const poId = formData.purchase_order_id;
    if (!poId) {
      setSelectedPODetail(null);
      return;
    }

    const fetchPODetail = async () => {
      try {
        const response = await axiosInstance.get(`/api/purchase-orders/${poId}`);
        const detail: PODetail = response.data?.data || response.data;
        setSelectedPODetail(detail);

        if (!isEditMode && detail) {
          const totalAmount = Number(detail.quotation?.total_amount ?? 0) || 0;
          const items = detail.quotation?.items ?? [];
          const billedAmount = items.reduce(
            (sum, item) => sum + (Number(item.billed_amount ?? 0) || 0),
            0
          );

          setFormData((prev) => ({
            ...prev,
            partner_name: detail.partner?.name || "-",
            contact_name: detail.contact?.name || "-",
            total_amount: totalAmount.toFixed(2),
            billed_amount: billedAmount.toFixed(2),
          }));
        }
      } catch (error) {
        console.error("Error fetching PO detail:", error);
      }
    };

    fetchPODetail();
  }, [formData.purchase_order_id, isEditMode]);

  const computedAmounts = useMemo(() => {
    const baseTotal =
      Number(
        selectedPODetail?.quotation?.total_amount ?? formData.total_amount ?? 0
      ) || 0;
    const vat = baseTotal * 0.11;
    const pph = baseTotal * 0.025;
    const overheads = Number(formData.overheads || 0) || 0;
    const discount = Number(formData.discount || 0) || 0;
    const grandTotal = baseTotal + vat + overheads - discount - pph;

    return {
      vat: vat.toFixed(2),
      pph: pph.toFixed(2),
      grand_total: grandTotal.toFixed(2),
    };
  }, [
    selectedPODetail,
    formData.total_amount,
    formData.overheads,
    formData.discount,
  ]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!isEditMode && !formData.purchase_order_id) {
      setErrorMsg("Purchase Order wajib dipilih terlebih dahulu.");
      return;
    }

    setLoading(true);

    try {
      const payload = {
        period: formData.period,
        due_date: formData.due_date,
        notes: formData.notes,
        overheads: String(Number(formData.overheads || 0)),
        discount: String(Number(formData.discount || 0)),
        payment_details: formData.payment_details,
        agreement_letter: formData.agreement_letter,
        ...(formData.purchase_order_id
          ? { purchase_order_id: parseInt(formData.purchase_order_id, 10) }
          : {}),
      };

      if (isEditMode) {
        await axiosInstance.put(`/api/invoices/${invoiceId}`, payload);
        alert("Invoice updated successfully!");
        router.push("/finance/invoice");
      } else {
        const res = await axiosInstance.post("/api/invoices/create", payload);
        if (res.data?.code && res.data.code >= 400) {
          throw new Error(res.data.message || "Failed to create invoice");
        }
        alert("Invoice created successfully!");
        router.push("/finance/invoice");
      }
    } catch (error: unknown) {
      console.error("Error:", error);
      const errObj = error as {
        response?: { data?: { detail?: string; message?: string } };
        message?: string;
      };
      const message =
        errObj.response?.data?.message ||
        errObj.response?.data?.detail ||
        errObj.message ||
        "An error occurred";
      setErrorMsg(message);
      alert(
        `Failed to ${isEditMode ? "update" : "create"} invoice: ${message}`
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="mb-4 sm:mb-6">
        <h1 className="text-xl font-semibold mt-1 text-black sm:text-2xl">
          {isEditMode ? "Edit Invoice" : "Invoice Form"}
        </h1>
        <p className="text-sm text-slate-400">
          <Link href="/finance/invoice" className="text-blue-600 hover:underline">
            Invoice
          </Link>
          {" / "}
          <span className="text-slate-600">
            {isEditMode ? formData.number || `#${invoiceId}` : "New"}
          </span>
        </p>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="bg-white rounded-xl shadow-lg text-black">
          <div className="p-3 sm:p-5 lg:p-6">
            {pageLoading ? (
              <p className="text-sm text-slate-400">Loading invoice data...</p>
            ) : (
              <>
                {errorMsg && (
                  <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700">
                    {errorMsg}
                  </div>
                )}

                {!isEditMode && !poLoading && purchaseOrders.length === 0 && (
                  <div className="mb-4 p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-800">
                    Belum ada Purchase Order di database. Invoice wajib terhubung ke Purchase Order yang memiliki Quotation &amp; Item.{" "}
                    <Link
                      href="/finance/purchase/purchase-form"
                      className="font-semibold underline text-sky-700"
                    >
                      Buat Purchase Order terlebih dahulu
                    </Link>
                    .
                  </div>
                )}

                <div className="mb-8">
                  <div className="flex flex-col items-stretch gap-1 mb-4 sm:flex-row sm:items-center sm:gap-4">
                    <label className="w-full text-xs font-semibold text-black sm:w-32 sm:flex-shrink-0">
                      Number
                    </label>
                    <input
                      type="text"
                      value={isEditMode ? formData.number : "(Auto-generated)"}
                      disabled
                      className="flex-1 h-10 px-4 border bg-gray-100 border-gray-300 rounded-lg text-gray-500 italic cursor-not-allowed"
                    />
                  </div>

                  <div className="flex flex-col items-stretch gap-1 mb-4 sm:flex-row sm:items-center sm:gap-4">
                    <label className="w-full text-xs font-semibold text-black sm:w-32 sm:flex-shrink-0">
                      Purchase Order <span className="text-red-500">*</span>
                    </label>
                    <select
                      name="purchase_order_id"
                      value={formData.purchase_order_id}
                      onChange={handleChange}
                      required
                      disabled={isEditMode || poLoading}
                      className="flex-1 h-10 px-4 border border-gray-300 rounded-lg text-black bg-white focus:outline-none focus:border-blue-500 disabled:bg-gray-100"
                    >
                      <option value="">
                        {poLoading
                          ? "Loading Purchase Orders..."
                          : "Select Purchase Order"}
                      </option>
                      {purchaseOrders.map((po) => (
                        <option key={po.id} value={po.id}>
                          {po.number} — {po.partner?.name || "Unknown Partner"}
                          {po.quotation?.summary ? ` (${po.quotation.summary})` : ""}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-col items-stretch gap-1 mb-4 sm:flex-row sm:items-center sm:gap-4">
                    <label className="w-full text-xs font-semibold text-black sm:w-32 sm:flex-shrink-0">
                      Partner
                    </label>
                    <input
                      type="text"
                      value={formData.partner_name || "-"}
                      disabled
                      className="flex-1 h-10 px-4 border bg-gray-100 border-gray-300 rounded-lg text-gray-600 cursor-not-allowed"
                    />
                  </div>

                  <div className="flex flex-col items-stretch gap-1 mb-4 sm:flex-row sm:items-center sm:gap-4">
                    <label className="w-full text-xs font-semibold text-black sm:w-32 sm:flex-shrink-0">
                      Contact
                    </label>
                    <input
                      type="text"
                      value={formData.contact_name || "-"}
                      disabled
                      className="flex-1 h-10 px-4 border bg-gray-100 border-gray-300 rounded-lg text-gray-600 cursor-not-allowed"
                    />
                  </div>

                  <div className="flex flex-col items-stretch gap-1 mb-4 sm:flex-row sm:items-center sm:gap-4">
                    <label className="w-full text-xs font-semibold text-black sm:w-32 sm:flex-shrink-0">
                      Period <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="date"
                      name="period"
                      value={formData.period}
                      onChange={handleChange}
                      required
                      className="flex-1 h-10 px-4 border border-gray-300 rounded-lg text-black focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  <div className="flex flex-col items-stretch gap-1 mb-4 sm:flex-row sm:items-center sm:gap-4">
                    <label className="w-full text-xs font-semibold text-black sm:w-32 sm:flex-shrink-0">
                      Due Date <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="date"
                      name="due_date"
                      value={formData.due_date}
                      onChange={handleChange}
                      required
                      className="flex-1 h-10 px-4 border border-gray-300 rounded-lg text-black focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  <div className="flex flex-col items-stretch gap-1 mb-4 sm:flex-row sm:items-center sm:gap-4">
                    <label className="w-full text-xs font-semibold text-black sm:w-32 sm:flex-shrink-0">
                      Billed Amount
                    </label>
                    <input
                      type="text"
                      value={formData.billed_amount || "0.00"}
                      disabled
                      className="flex-1 h-10 px-4 border bg-gray-100 border-gray-300 rounded-lg text-gray-600 cursor-not-allowed"
                    />
                  </div>

                  <div className="flex flex-col items-stretch gap-1 mb-4 sm:flex-row sm:items-center sm:gap-4">
                    <label className="w-full text-xs font-semibold text-black sm:w-32 sm:flex-shrink-0">
                      Total Amount
                    </label>
                    <input
                      type="text"
                      value={formData.total_amount || "0.00"}
                      disabled
                      className="flex-1 h-10 px-4 border bg-gray-100 border-gray-300 rounded-lg text-gray-600 cursor-not-allowed"
                    />
                  </div>

                  <div className="flex flex-col items-stretch gap-1 mb-4 sm:flex-row sm:items-center sm:gap-4">
                    <label className="w-full text-xs font-semibold text-black sm:w-32 sm:flex-shrink-0">
                      VAT (11%)
                    </label>
                    <input
                      type="text"
                      value={computedAmounts.vat}
                      disabled
                      className="flex-1 h-10 px-4 border bg-gray-100 border-gray-300 rounded-lg text-gray-600 cursor-not-allowed"
                    />
                  </div>

                  <div className="flex flex-col items-stretch gap-1 mb-4 sm:flex-row sm:items-center sm:gap-4">
                    <label className="w-full text-xs font-semibold text-black sm:w-32 sm:flex-shrink-0">
                      PPH (2.5%)
                    </label>
                    <input
                      type="text"
                      value={computedAmounts.pph}
                      disabled
                      className="flex-1 h-10 px-4 border bg-gray-100 border-gray-300 rounded-lg text-gray-600 cursor-not-allowed"
                    />
                  </div>

                  <div className="flex flex-col items-stretch gap-1 mb-4 sm:flex-row sm:items-center sm:gap-4">
                    <label className="w-full text-xs font-semibold text-black sm:w-32 sm:flex-shrink-0">
                      Overheads
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      name="overheads"
                      value={formData.overheads}
                      onChange={handleChange}
                      className="flex-1 h-10 px-4 border border-gray-300 rounded-lg text-black focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  <div className="flex flex-col items-stretch gap-1 mb-4 sm:flex-row sm:items-center sm:gap-4">
                    <label className="w-full text-xs font-semibold text-black sm:w-32 sm:flex-shrink-0">
                      Discount
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      name="discount"
                      value={formData.discount}
                      onChange={handleChange}
                      className="flex-1 h-10 px-4 border border-gray-300 rounded-lg text-black focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  <div className="flex flex-col items-stretch gap-1 mb-4 sm:flex-row sm:items-center sm:gap-4">
                    <label className="w-full text-xs font-semibold text-black sm:w-32 sm:flex-shrink-0">
                      Grand Total
                    </label>
                    <input
                      type="text"
                      value={computedAmounts.grand_total}
                      disabled
                      className="flex-1 h-10 px-4 border bg-gray-100 border-gray-300 rounded-lg text-gray-700 font-semibold cursor-not-allowed"
                    />
                  </div>

                  <div className="flex flex-col items-stretch gap-1 mb-4 sm:flex-row sm:items-center sm:gap-4">
                    <label className="w-full text-xs font-semibold text-black sm:w-32 sm:flex-shrink-0">
                      Payment Details <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      name="payment_details"
                      value={formData.payment_details}
                      onChange={handleChange}
                      required
                      placeholder="Contoh: Bank Mandiri 1234567890 a.n PT ..."
                      className="flex-1 h-10 px-4 border border-gray-300 rounded-lg text-black focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  <div className="flex flex-col items-stretch gap-1 mb-4 sm:flex-row sm:items-center sm:gap-4">
                    <label className="w-full text-xs font-semibold text-black sm:w-32 sm:flex-shrink-0">
                      Agreement Letter <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      name="agreement_letter"
                      value={formData.agreement_letter}
                      onChange={handleChange}
                      required
                      placeholder="Link atau nomor surat perjanjian"
                      className="flex-1 h-10 px-4 border border-gray-300 rounded-lg text-black focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  <div className="flex flex-col items-stretch gap-1 mb-4 sm:flex-row sm:items-center sm:gap-4">
                    <label className="w-full text-xs font-semibold text-black sm:w-32 sm:flex-shrink-0">
                      Notes
                    </label>
                    <input
                      type="text"
                      name="notes"
                      value={formData.notes}
                      onChange={handleChange}
                      className="flex-1 h-10 px-4 border border-gray-300 rounded-lg text-black focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-end">
                  <Link href="/finance/invoice" className="w-full sm:w-auto">
                    <button
                      type="button"
                      className="min-h-10 w-full rounded bg-gray-500 px-3 py-1 text-xs text-white hover:bg-gray-600 sm:w-auto"
                    >
                      Cancel
                    </button>
                  </Link>
                  <button
                    type="submit"
                    disabled={loading}
                    className="min-h-10 w-full rounded bg-green-500 px-3 py-1 text-xs text-white hover:bg-green-600 disabled:bg-gray-400 sm:w-auto"
                  >
                    {loading ? "Submitting..." : isEditMode ? "Update" : "Submit"}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </form>
    </div>
  );
}
