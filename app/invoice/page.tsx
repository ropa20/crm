"use client";
import { useEffect, useState } from "react";
import axios from "axios";
import Table from "../components/table";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faDownload, faTrashCan } from "@fortawesome/free-solid-svg-icons";
import DeleteModal from "../components/deletemodel";
import Loader from "../components/loader";
import RouteGuard from "../components/routegaurd";
import { checkButtonVisibility } from "../utils/helperFunc";
import { usePermissions } from "../contexts/permissionContext";

const columns = [
  { header: "Bill to", accessor: "to", type: "text" },
  { header: "Date", accessor: "date", type: "date" },
  { header: "Invoice no.", accessor: "invoiceNumber", type: "text" },
  { header: "Download At", accessor: "pdfDownloadedAt", type: "dateTime" },
];

const InvoicePage = () => {
  const router = useRouter(); 
  const { permissions } = usePermissions();
   
  const [invoices, setInvoices] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [userError, setUserError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState<boolean>(false);
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [isGeneratingPDF, setIsGeneratingPDF] = useState<boolean>(false);

  // Fetch invoices
  const fetchInvoices = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await axios.get("/api/invoice");
      setInvoices(response.data);
    } catch (err) {
      setError("Failed to load invoices.");
    } finally {
      setLoading(false);
    }
  };

  // Initial fetch
  useEffect(() => {
    fetchInvoices();
  }, []);

  // Delete invoice
  const handleDelete = async () => {
    if (selectedItem) {
      try {
        await axios.delete(`/api/invoice?id=${selectedItem._id}`);
        setInvoices((prev) =>
          prev.filter((invoice) => invoice._id !== selectedItem._id)
        );
        setShowModal(false);
      } catch (err) {
        setError("Failed to delete invoice.");
      } finally {
        fetchInvoices();
      }
    }
  };

  // Generate PDF
  const handlePdf = async (item: any) => {
    setIsGeneratingPDF(true);
    setUserError(null);
    setSelectedItem(item);

    try {
      // Fetch the invoice data
      const response = await axios.get(`/api/invoice?id=${item?._id}`);
      const invoice = response.data;
  
      // Generate PDF by sending the invoice data
      const res = await fetch("/api/invoice/generate-pdf", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ content: JSON.stringify(invoice) }),
      });
  
      if (res.ok) {
        const blob = await res.blob();
  
        // Create a download link for the PDF
        const link = document.createElement("a");
        link.href = URL.createObjectURL(blob);
        link.download = "invoice.pdf";
        link.click();
        const now = new Date();
        const istOffset = 5.5 * 60 * 60 * 1000; 
        const createdAt = new Date(now.getTime() + istOffset);
        await axios.put(`/api/invoice?id=${item?._id}`, {
          pdfDownloadedAt: createdAt, // Set current time in ISO format
        });
      } else {
        setUserError("Failed to generate PDF.");
      }
    } catch (err) {
      setUserError("An error occurred while generating the PDF.");
    } finally {
      setIsGeneratingPDF(false);
      fetchInvoices()
    }
  };
  
  // Open delete modal
  const openDeleteModal = (item: any) => {
    setSelectedItem(item);
    setShowModal(true);
  };

  const renderActions = (item: any) => (
    <>
      <button
        className="h-5 w-5 text-deepblue"
        onClick={() => handlePdf(item)}
      >
        <FontAwesomeIcon icon={faDownload} />
      </button>
      {checkButtonVisibility(permissions, "invoice", "delete") && ( 
        <button
        className="h-5 w-5 text-bloodred"
        onClick={() => openDeleteModal(item)}
      >
        <FontAwesomeIcon icon={faTrashCan} />
      </button>)}
    </>
  );

  if (loading || isGeneratingPDF) return <Loader />;

  return (
    <RouteGuard requiredPermission="invoice">
    <div className="container">
      <div className="flex items-center justify-between px-4 mt-10">
        <div className="text-3xl text-deepblue">Invoices</div>
        <div className="flex items-center w-full justify-end pr-4">
          {checkButtonVisibility(permissions, "invoice", "add") && ( 
          <Link
            href={`/invoice/add`}
            className="ml-2 md:ml-4 bg-gradient-to-r from-blue-900 to-deepblue hover:bg-gradient-to-r hover:from-green-900 hover:to-parrotgreen text-white px-2 py-1 md:px-6 md:py-4 rounded-lg md:rounded-xl text-sm md:text-base transition duration-200"
          >
            + Add Invoice
          </Link>)}
        </div>
      </div>

      {userError && <div className="text-red-500 my-4">{userError}</div>}

      <div className="my-10 px-2">
        <Table
          data={invoices}
          //@ts-ignore
          columns={columns}
          actions={renderActions}
          handleView={(item) => router.push(`/invoice/${item._id}`)}
        />
      </div>

      <DeleteModal
        show={showModal}
        onClose={() => setShowModal(false)}
        onDelete={handleDelete}
      />
    </div>
    </RouteGuard>
  );
};

export default InvoicePage;
