"use client";
import { useEffect, useState, useCallback } from "react";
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
import Pagination from "../components/pagination";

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

    const [currentPage, setCurrentPage] = useState(1);
    const [pageLimit, setPageLimit] = useState(10);
    const [totalPages, setTotalPages] = useState(1);
    const [date, setDate] = useState<string>("");

    const fetchInvoices = useCallback(async (date? : string) => {
        setLoading(true);
        setError(null);
        try {
            const response = await axios.get(`/api/invoice?page=${currentPage}&limit=${pageLimit}&date=${date}`);
            if (response.data && Array.isArray(response.data.invoices)) {
                setInvoices(response.data.invoices);
            } else {
                console.warn("Unexpected data format from API:", response.data);
                setInvoices([]); // Ensure invoices is an empty array
            }
            setTotalPages(response.data.totalPages);
        } catch (err) {
            setError("Failed to load invoices.");
            console.error("Error fetching invoices:", err);
        } finally {
            setLoading(false);
        }
    }, [currentPage, pageLimit]);

    useEffect(() => {
        console.log(date);
        
        fetchInvoices(date);
    }, [fetchInvoices, date]);

    const handleDelete = async () => {
        if (selectedItem) {
            try {
                await axios.delete(`/api/invoice?id=${selectedItem._id}`);
                setInvoices(prevInvoices => prevInvoices.filter(invoice => invoice._id !== selectedItem._id));
                setShowModal(false);
                await fetchInvoices();  // Refresh invoices after deletion
            } catch (err) {
                setError("Failed to delete invoice.");
            }
        }
    };

    const handlePdf = async (item: any) => {
        setIsGeneratingPDF(true);
        setUserError(null);
        setSelectedItem(item);

        try {
            const response = await axios.get(`/api/invoice?id=${item?._id}`);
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
                await axios.put(`/api/invoice?id=${item?._id}`, { pdfDownloadedAt: new Date().toISOString() });
            } else {
                setUserError("Failed to generate PDF.");
            }
        } catch (err) {
            setUserError("An error occurred while generating the PDF.");
        } finally {
            setIsGeneratingPDF(false);
            await fetchInvoices(); // Refresh invoices after PDF generation
        }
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
            {checkButtonVisibility(permissions, "invoice", "delete") && (
                <button className="h-5 w-5 text-bloodred" onClick={() => openDeleteModal(item)}>
                    <FontAwesomeIcon icon={faTrashCan} />
                </button>
            )}
        </>
    );

    const handlePageChange = (page: number) => {
        setCurrentPage(page);
    };

    const handlePageLimitChange = (limit: number) => {
        setPageLimit(limit);
        setCurrentPage(1);
    };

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
                            </Link>
                        )}
                    </div>
                </div>

                {userError && <div className="text-red-500 my-4">{userError}</div>}
                <div className="relative w-full max-w-xs">
                    <input
                        type="date"
                        value={date}
                        onChange={(e) => setDate(e.target.value)}
                        className="w-full px-3 py-2 pr-12 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                    />
                    {date && (
                        <button
                        onClick={() => setDate("")}
                        className="absolute top-1/2 right-5 transform -translate-y-1/2 text-gray-500 hover:text-gray-700"
                        type="button"
                        >
                        &times;
                        </button>
                    )}
                    </div>

                <div className="my-5 px-2">
                    <Table
                        data={invoices}
                        //@ts-ignore
                        columns={columns}
                        actions={renderActions}
                        handleView={(item) => router.push(`/invoice/${item._id}`)}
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

export default InvoicePage;