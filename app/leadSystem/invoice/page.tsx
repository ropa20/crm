"use client";
import React, { Suspense, useEffect, useState, useCallback } from "react";
import { usePermissions } from "@/app/contexts/permissionContext";
import { faDownload, faTrashCan, faTimesCircle } from "@fortawesome/free-solid-svg-icons";
import { faWhatsapp } from "@fortawesome/free-brands-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useRouter } from "next/navigation";
import RouteGuard from "../../components/routegaurd";
import Table from "../../components/table";
import DeleteModal from "../../components/deletemodel";
import Pagination from "../../components/pagination";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import apiClient from "../../utils/apiClient";
import Loader from "../../components/loader";
import SearchableSelect from "@/app/components/searchableSelect";
import usePersistentState from "@/app/hooks/usePersistentState";
import { usePersistentPage } from "@/app/hooks/usePersistentPage";
import { checkButtonVisibility } from "@/app/utils/helperFunc";

const columns = [
  { header: "Bill to", accessor: "to", type: "text" },
  { header: "Mobile", accessor: "mobile", type: "text" },
  { header: "Date", accessor: "date", type: "date" },
  { header: "Invoice no.", accessor: "invoiceNumber", type: "text" },
  { header: "Download At", accessor: "pdfDownloadedAt", type: "dateTime" },
  { header: "Total Amount", accessor: "totalAmount", type: "number" },
  { header: "Paid Amount", accessor: "paidAmount", type: "number" },
  { header: "Balance Amount", accessor: "balanceAmount", type: "number" },
];

// Dropdown options
const lookingForOptions = [
  "",
  "BACHELORS",
  "MASTERS",
  "MBA",
  "MBBS",
  "MEDICAL",
  "SPOKEN ENGLISH",
  "IELTS COURSE",
  "TESTAS COURSE",
  "GERMAN LANGUAGE COURSE",
  "WORKING VISA",
  "REGISTRATION",
  "OTHERS",
];
const CountryApplyingfor = [
  "",
  "INDIA",
  "USA",
  "CANADA",
  "UK",
  "FINLAND",
  "MALTA",
  "LUXEMBOURG",
  "CHINA",
  "NEPAL",
  "BANGLADESH",
  "NEW ZEALAND",
  "SINGAPORE",
  "SWEDEN",
  "GERMANY",
  "GEORGIA",
  "AUSTRIA",
  "RUSSIA",
  "ITALY",
];

const InvoiceContentPage = () => {
  const router = useRouter();
  const { permissions } = usePermissions();

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [dateRange, setDateRange] = useState<[Date | null, Date | null]>([null, null]);
  const [invoiceForFilter, setInvoiceForFilter] = useState("");
  const [countryApplyingForFilter, setCountryApplyingForFilter] = useState("");
  const [selectedEmployee, setSelectedEmployee] = usePersistentState("invoice-filter-employee", "");

  // Data & UI state
  const [invoices, setInvoices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [userError, setUserError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [selectedItem, setSelectedItem] = useState<any>(null);

  // Pagination
  const { currentPage, changePage } = usePersistentPage(1);
  const [pageLimit, setPageLimit] = useState(10);
  const [totalPages, setTotalPages] = useState(1);

  // Employee filter options
  const [employeeData, setEmployeeData] = useState<{ label: string; value: string }[]>([]);
  useEffect(() => {
    const fetchEmployees = async () => {
      try {
        const res = await apiClient.get("/api/employees?status=ACTIVE");
        const opts = res.data
          .filter((e: any) => e._id && e.basicField?.email)
          .map((e: any) => ({ label: e.basicField.email, value: e.basicField.email }));
        setEmployeeData(opts);
      } catch (e) {
        console.error("Failed to load employees", e);
      }
    };
    fetchEmployees();
  }, []);

  // Fetch invoices
  const fetchInvoices = useCallback(async () => {
    setLoading(true);
    try {
      let apiUrl = `/api/invoice?page=${currentPage}&limit=${pageLimit}`;
      if (searchQuery) apiUrl += `&search=${encodeURIComponent(searchQuery)}`;
      const [startDate, endDate] = dateRange;
      if (startDate && endDate) {
        apiUrl += `&dateRange=${encodeURIComponent(JSON.stringify({ startDate: startDate.toISOString(), endDate: endDate.toISOString() }))}`;
      }
      if (invoiceForFilter) apiUrl += `&invoiceFor=${encodeURIComponent(invoiceForFilter)}`;
      if (countryApplyingForFilter) apiUrl += `&countryApplyingFor=${encodeURIComponent(countryApplyingForFilter)}`;
      if (selectedEmployee) apiUrl += `&saleEmp=${encodeURIComponent(selectedEmployee)}`;

      const res = await apiClient.get(apiUrl);
      const { invoices: invs, totalPages: tp } = res.data;
      setInvoices(invs || []);
      setTotalPages(tp || 1);
    } catch (e) {
      console.error("Error fetching invoices", e);
    } finally {
      setLoading(false);
    }
  }, [currentPage, pageLimit, searchQuery, dateRange, invoiceForFilter, countryApplyingForFilter, selectedEmployee]);

  useEffect(() => {
    const timer = setTimeout(() => fetchInvoices(), 300);
    return () => clearTimeout(timer);
  }, [fetchInvoices]);

  // PDF handler
  const handlePdf = async (item: any) => {
    setLoading(true);
    try {
      const resInv = await apiClient.get(`/api/invoice?id=${item._id}`);
      const invoice = resInv.data;
      const pdfRes = await fetch("/api/invoice/generate-pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: JSON.stringify(invoice) }),
      });
      if (!pdfRes.ok) throw new Error("PDF generation failed");
      const blob = await pdfRes.blob();
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = "invoice.pdf";
      link.click();
      // Update download timestamp
      const now = new Date(new Date().getTime() + 5.5 * 3600000).toISOString();
      await apiClient.put(`/api/invoice?id=${item._id}`, { pdfDownloadedAt: now, date: now });
      fetchInvoices();
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // WhatsApp handler
  const handleWhatsapp = async (item: any) => {
    setLoading(true);
    try {
      let toNumber = (item.mobile || "").replace(/\D+/g, "");
      if (!toNumber.startsWith("+")) toNumber = "+91" + toNumber;
      const res = await fetch("/api/invoice/send-whatsapp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ invoiceId: item._id, toNumber, customerName: item.to }),
      });
      if (!res.ok) throw new Error("WhatsApp send failed");
      alert("Sent via WhatsApp");
    } catch (err: any) {
      console.error(err);
      alert(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Delete handler
  const handleDelete = async () => {
    if (!selectedItem) return;
    setLoading(true);
    try {
      await apiClient.delete(`/api/invoice?id=${selectedItem._id}`);
      setInvoices(prev => prev.filter(inv => inv._id !== selectedItem._id));
      setShowModal(false);
    } catch {
      setUserError("Failed to delete invoice.");
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <Loader />;

  return (
    <RouteGuard requiredPermission="invoice">
      <div className="container mx-auto p-6">
        <div className="flex justify-between mb-4">
          <h1 className="text-3xl">Invoices</h1>
          {checkButtonVisibility(permissions, "invoice", "add") && (
            <button onClick={() => router.push('/leadSystem/invoice/add')} className="btn-primary">
              + Add Invoice
            </button>
          )}
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-2 mb-4">
          <input
            type="text"
            value={searchQuery}
            placeholder="Search by name or invoice#"
            onChange={e => { setSearchQuery(e.target.value); changePage(1); }}
            className="border p-2 rounded"
          />
          <DatePicker
            selectsRange
            startDate={dateRange[0]}
            endDate={dateRange[1]}
            onChange={(d) => { setDateRange(d as [Date|null,Date|null]); changePage(1); }}
            isClearable
            placeholderText="Date Range"
            className="border p-2 rounded"
          />
          <select
            value={invoiceForFilter}
            onChange={e => { setInvoiceForFilter(e.target.value); changePage(1); }}
            className="border p-2 rounded"
          >
            {lookingForOptions.map(opt => (
              <option key={opt} value={opt}>{opt || "Invoice For"}</option>
            ))}
          </select>
          <select
            value={countryApplyingForFilter}
            onChange={e => { setCountryApplyingForFilter(e.target.value); changePage(1); }}
            className="border p-2 rounded"
          >
            {CountryApplyingfor.map(opt => (
              <option key={opt} value={opt}>{opt || "Country"}</option>
            ))}
          </select>
          <div className="relative w-full md:w-1/6">
            <SearchableSelect
              options={employeeData}
              //@ts-ignore
              value={selectedEmployee} onChange={setSelectedEmployee}
              placeholder="Select Employee"
            />
              {selectedEmployee && (
                <button
                  className="absolute right-1 top-3 text-gray-500 hover:text-red-500 text-xs"
                  //@ts-ignore
                  onClick={() => setSelectedEmployee("")}
                >
                  ✕
                </button>
              )}
          </div>
        </div>

        {/* Table */}
        <Table
          data={invoices}
          //@ts-ignore
          columns={columns}
          actions={item => (
            <>
              <button onClick={() => handlePdf(item)}><FontAwesomeIcon icon={faDownload} /></button>
              <button onClick={() => handleWhatsapp(item)}><FontAwesomeIcon icon={faWhatsapp} /></button>
              {checkButtonVisibility(permissions, "invoice", "delete") && (
                <button onClick={() => { setSelectedItem(item); setShowModal(true); }}>
                  <FontAwesomeIcon icon={faTrashCan} />
                </button>
              )}
            </>
          )}
          handleView={item => router.push(`/leadSystem/invoice/${item._id}`)}
          pagination="manual"
          itemsPerPage={pageLimit}
          db={currentPage - 1}
        />

        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={changePage}
          onPageLimitChange={lim => { setPageLimit(lim); changePage(1); }}
        />

        <DeleteModal show={showModal} onClose={() => setShowModal(false)} onDelete={handleDelete} />
      </div>
    </RouteGuard>
  );
};

const InvoicePage = () => (
  <Suspense fallback={<Loader />}>
    <InvoiceContentPage />
  </Suspense>
);

export default InvoicePage;
