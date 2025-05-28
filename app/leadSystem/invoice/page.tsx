"use client";
import { usePermissions } from "@/app/contexts/permissionContext";
import { faDownload, faTrashCan, faTimesCircle } from "@fortawesome/free-solid-svg-icons";
import { faWhatsapp } from "@fortawesome/free-brands-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useRouter } from "next/navigation";
import React, { useEffect, useState, useCallback, Suspense } from "react";
import Table from "../../components/table";
import Link from "next/link";
import DeleteModal from "../../components/deletemodel";
import RouteGuard from "../../components/routegaurd";
import { checkButtonVisibility } from "../../utils/helperFunc";
import Pagination from "../../components/pagination";
import { usePersistentPage } from "../../hooks/usePersistentPage";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";  // Import DatePicker CSS
import apiClient from "../../utils/apiClient";
import axios from "axios";
import Loader from "../../components/loader";
import SearchableSelect from "@/app/components/searchableSelect";
import usePersistentState from "@/app/hooks/usePersistentState";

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

const MY_WHATSAPP_NUMBER = "7667896481"; // hard-coded “from” number
const PREWRITTEN_MESSAGE = `Hello! This is a message from ${MY_WHATSAPP_NUMBER}. How can I help you today?`;

const InvoiceContentPage = () => {
  const router = useRouter();
  const { permissions } = usePermissions();
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [dateRange, setDateRange] = useState<[Date | null, Date | null]>([null, null]); // State for date range
  const [startDate, endDate] = dateRange;

  const [invoiceForFilter, setInvoiceForFilter] = useState<string>("");
  const [countryApplyingForFilter, setCountryApplyingForFilter] = useState<string>("");
  const [saleEmp, setSaleEmp] = useState<string>("");

  const [invoices, setInvoices] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [userError, setUserError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState<boolean>(false);
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [isGeneratingPDF, setIsGeneratingPDF] = useState<boolean>(false);
  const [employeeData, setEmployeeData] = useState<any[]>([]);
  const [selectedEmployee, setSelectedEmployee] = usePersistentState("invoice-filter-employee",  "");

  const { currentPage, changePage } = usePersistentPage(1);
  const [pageLimit, setPageLimit] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [url, setUrl] = useState("");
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

  const fetchInvoices = useCallback(async () => {
    try {
      setLoading(true);
      let apiUrl = `/api/invoice?page=${currentPage}&limit=${pageLimit}`;
      if (searchQuery) {
        apiUrl += `&search=${searchQuery}`;
      }

      // Conditionally add dateRange as a JSON string
      if (startDate && endDate) {
        const dateRangeObj = {
          startDate: startDate.toISOString(),
          endDate: endDate.toISOString()
        };
        apiUrl += `&dateRange=${JSON.stringify(dateRangeObj)}`;
      }

      if (invoiceForFilter) {
        apiUrl += `&invoiceFor=${invoiceForFilter}`;
      }
      if (countryApplyingForFilter) {
        apiUrl += `&countryApplyingFor=${countryApplyingForFilter}`;
      }
      if (selectedEmployee) {
        apiUrl += `&saleEmp=${selectedEmployee}`;
      }
      const response = await apiClient.get(apiUrl);
      if (response.data && Array.isArray(response.data.invoices)) {

        // Calculate totals for each invoice
        const processedInvoices = response.data.invoices.map((invoice: any) => {
          let paidAmount = 0;
          let balanceAmount = 0;
          let totalAmount = 0; // Initialize totalAmount

          if (invoice.items && Array.isArray(invoice.items)) {
            invoice.items.forEach((item: any) => {
              const packageAmount = Number(item.packageamount) || 0;
              const gstPercentage = Number(item.gst) || 0;
              const gstAmount = (packageAmount * gstPercentage) / 100;
              const itemTotalAmount = packageAmount + gstAmount;
              const itemPaidAmount = Number(item.paidamount) || 0;
              const itemBalanceAmount = itemTotalAmount - itemPaidAmount;

              paidAmount += itemPaidAmount;
              balanceAmount += itemBalanceAmount;
              totalAmount += itemTotalAmount; // Accumulate totalAmount
            });
          }
          return {
            ...invoice,
            totalAmount: totalAmount.toFixed(2), // Add totalAmount to the invoice
            paidAmount: paidAmount.toFixed(2),
            balanceAmount: balanceAmount.toFixed(2),
          };
        });

        setInvoices(processedInvoices);

      } else {
        console.warn("Unexpected data format from API:", response.data);
        setInvoices([]);
      }
      setTotalPages(response.data.totalPages);
    } catch (err) {
      setError("Failed to load invoices.");
      console.error("Error fetching invoices:", err);
    } finally {
      setLoading(false);
    }
  }, [currentPage, pageLimit, searchQuery, startDate, endDate, invoiceForFilter, countryApplyingForFilter, selectedEmployee]);

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      fetchInvoices();
    }, 300);
    return () => clearTimeout(timeoutId);
  }, [fetchInvoices, searchQuery, startDate, endDate, invoiceForFilter, countryApplyingForFilter, selectedEmployee]);

const fetchEmployees = async () => {
  setLoading(true);
  try {
    const response = await apiClient.get("/api/employees?status=ACTIVE");
    // Transform data into label and value format
    const employeesData = response.data.map((employee: any) => {
      if (!employee.basicField?.email || !employee._id) {
        console.warn("Skipping employee with missing data:", employee);
        return null;
      }
      return {
        label: employee.basicField.email,
        value: employee.basicField._id,
      };
    }).filter(Boolean); // Remove null entries

    setEmployeeData(employeesData);
  } catch (err) {
    console.error("Failed to load.");
  } finally {
    setLoading(false);
  }
};
  useEffect(() => {
    fetchEmployees();
  },[]);
  const handleDelete = async () => {
    if (selectedItem) {
      try {
        await apiClient.delete(`/api/invoice?id=${selectedItem._id}`);
        setInvoices((prevInvoices) =>
          prevInvoices.filter((invoice) => invoice._id !== selectedItem._id)
        );
        setShowModal(false);
      } catch (err) {
        setError("Failed to delete invoice.");
      }
    }
  };
  const handleFileUpload = async (
    file: File,
    name: string,
    setFieldValue: (f: string, v: any) => void,
    folderNameFromConfig?: string
  ) => {
    setLoading(true);
    const folder = folderNameFromConfig || name.split(".").pop();
    try {
      const { uploadURL, fileURL } = (await apiClient.post(
        "/api/auth/sign_s3",
        { fileName: file.name, fileType: file.type, folderName: folder }
      )).data;
      await fetch(uploadURL, { method: "PUT", body: file });
      setFieldValue(name, fileURL);
    } catch {
      alert("Upload failed");
    } finally {
      setLoading(false);
    }
  };

  const handlePdf = async (item: any) => {
    setIsGeneratingPDF(true);
    setUserError(null);
    setSelectedItem(item);

    if (selectedItem) {
      const now = new Date();
      const istOffset = 5.5 * 60 * 60 * 1000; // IST offset in milliseconds (5 hours 30 minutes)
      const createdAt = new Date(now.getTime() + istOffset);

      try {
        const response = await apiClient.get(`/api/invoice?id=${item?._id}`);
        const invoice = response.data;

        const res = await fetch("/api/invoice/generate-pdf", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ content: JSON.stringify(invoice) }),
        });

        if (res.ok) {
          const blob = await res.blob();
          const link = document.createElement("a");
          link.href = URL.createObjectURL(blob);
          link.download = "invoice.pdf";
          link.click();
          const file = new File([blob], "invoice.pdf", { type: blob.type });

          // now you can call your existing upload helper
          await handleFileUpload(
            file,
            "invoice.pdf",        // this becomes file.name in your helper
            (field, url) => { /* … whatever you do with the returned URL … */ },
            "whatsappLinks"       // or whichever S3 folder you want
          );
          // Update the `pdfDownloadedAt` property in the database
          await apiClient.put(`/api/invoice?id=${item?._id}`, {
            pdfDownloadedAt: createdAt,
            date: createdAt // Also update the main 'date' field to be the download date
          });
        } else {
          setUserError("Failed to generate PDF.");
        }
      } catch (err) {
        setUserError("An error occurred while generating the PDF.");
      } finally {
        setIsGeneratingPDF(false);
        await fetchInvoices(); // Refetch to reflect the updated date

      }
    }
  };

  const handleSearch = (searchString: string) => {
    setSearchQuery(searchString);
    changePage(1);
  };

  const handleDateRangeChange = (dates: [Date | null, Date | null]) => {
    setDateRange(dates);
    changePage(1); // Reset to page 1 after date change
  };

  const handleInvoiceForChange = (filterString: string) => {
    setInvoiceForFilter(filterString);
    changePage(1);
  };

  const handleCountryApplyingForChange = (filterString: string) => {
    setCountryApplyingForFilter(filterString);
    changePage(1);
  };

  const handleInvoiceForSaleEmp = (filterString: string) => {
    setSaleEmp(filterString);
    changePage(1);
  };
// wherever you have your button handler:
const handleWhatsapp = async (item: any) => {
  setLoading(true);
  try {
    const toNumberRaw = item.mobile || "";
    let toNumber = toNumberRaw.replace(/\D+/g, "");
    if (!toNumber.startsWith("00") && !toNumber.startsWith("+")) {
      toNumber = "91" + toNumber;        // add country code if needed
    }

    const res = await fetch("/api/invoice/send-whatsapp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        invoiceId: item._id,
        toNumber,
        customerName: item.to,
      }),
    });

    const json = await res.json();
    if (!res.ok) throw new Error(json.error || "Failed to send via WhatsApp");

    alert("Invoice sent successfully via WhatsApp!");
  } catch (err: any) {
    console.error(err);
    alert(err.message || "Could not send invoice");
  } finally {
    setLoading(false);
  }
};

  
  const clearInvoiceForFilter = () => {
    setInvoiceForFilter("");
    changePage(1);
  };

  const clearCountryApplyingForFilter = () => {
    setCountryApplyingForFilter("");
    changePage(1);
  };

  const clearSaleEmpFilter = () => {
    setSaleEmp("");
    changePage(1);
  };
  const openDeleteModal = (item: any) => {
    setSelectedItem(item);
    setShowModal(true);
  };

  const renderActions = (item: any) => (
    <>
      <button className="h-5 w-5 text-deepblue" onClick={() => handlePdf(item)}>
        <FontAwesomeIcon icon={faDownload} />
      </button>
      <button
        className="h-8 w-8 text-green-500"
        onClick={() => handleWhatsapp(item)}
      >
        <FontAwesomeIcon icon={faWhatsapp} />
      </button>
      {checkButtonVisibility(permissions, "invoice", "delete") && (
        <button
          className="h-5 w-5 text-bloodred"
          onClick={() => openDeleteModal(item)}
        >
          <FontAwesomeIcon icon={faTrashCan} />
        </button>
      )}
    </>
  );

  const handlePageChange = (page: number) => {
    changePage(page);
  };

  const handlePageLimitChange = (limit: number) => {
    setPageLimit(limit);
    changePage(1);
  };
  if (loading && !searchQuery) return <Loader />;

  return (
    <RouteGuard requiredPermission="invoice">
      <div className="relative mt-16 mb-8 w-[80%] mx-auto px-4">
        <div className="flex items-center justify-between px-4 mt-10">
          <div className="text-3xl text-deepblue">Invoices</div>
          <div className="flex items-center w-full justify-end pr-4">
            {checkButtonVisibility(permissions, "invoice", "add") && (
              <Link
                href={`/leadSystem/invoice/add`}
                className="ml-2 md:ml-4 bg-gradient-to-r from-blue-900 to-deepblue hover:bg-gradient-to-r hover:from-green-900 hover:to-parrotgreen text-white px-2 py-1 md:px-6 md:py-4 rounded-lg md:rounded-xl text-sm md:text-base transition duration-200"
              >
                + Add Invoice
              </Link>
            )}
          </div>
        </div>
        <div className="my-4 flex gap-1">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => handleSearch(e.target.value)}
            placeholder="Search by name or email"
            className="border p-2 w-full lg:w-1/4 rounded-lg"
          />

          {/* Date Range Picker */}
          <DatePicker
            selectsRange={true}
            startDate={startDate}
            endDate={endDate}
            onChange={(update: [Date | null, Date | null]) => {
              handleDateRangeChange(update);
            }}
            isClearable={true}
            placeholderText="Select Date Range"
            className="border p-2 w-full lg:w-42 rounded-lg" // Adjust width as needed
          />

          <div className="relative w-full lg:w-1/6">
            <select
              value={invoiceForFilter}
              onChange={(e) => handleInvoiceForChange(e.target.value)}
              className="border p-2 h-11 w-full rounded-lg appearance-none"
            >
              {lookingForOptions.map((option) => (
                <option key={option} value={option}>
                  {option || "Looking For"}
                </option>
              ))}
            </select>
            {invoiceForFilter && (
              <button
                onClick={clearInvoiceForFilter}
                className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-700 focus:outline-none"
              >
                <FontAwesomeIcon icon={faTimesCircle} />
              </button>
            )}
          </div>
          <div className="relative w-full md:w-1/6">
            <div className="relative w-full">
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

          <div className="relative w-full lg:w-1/6">
            <select
              value={countryApplyingForFilter}
              onChange={(e) => handleCountryApplyingForChange(e.target.value)}
              className="border p-2 h-11 w-full rounded-lg appearance-none"
            >
              {CountryApplyingfor.map((option) => (
                <option key={option} value={option}>
                  {option || "Country Applying For"}
                </option>
              ))}
            </select>
            {countryApplyingForFilter && (
              <button
                onClick={clearCountryApplyingForFilter}
                className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-700 focus:outline-none"
              >
                <FontAwesomeIcon icon={faTimesCircle} />
              </button>
            )}
          </div>
        </div>

        {userError && <div className="text-red-500 my-4">{userError}</div>}

        <div className="my-10 px-2">
          <Table
            data={invoices}
            //@ts-ignore
            columns={columns}
            actions={renderActions}
            handleView={(item) => router.push(`/leadSystem/invoice/${item._id}`)}
            pagination="manual"
            itemsPerPage={pageLimit}
            db={currentPage - 1}

          />
        </div>

        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={handlePageChange}
          onPageLimitChange={handlePageLimitChange}
          pageLimit={pageLimit}
        />

        <DeleteModal
          show={showModal}
          onClose={() => setShowModal(false)}
          onDelete={handleDelete}
        />
      </div>
    </RouteGuard>
  );
};
const InvoicePage = () => {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <InvoiceContentPage />
    </Suspense>
  );
};
export default InvoicePage;