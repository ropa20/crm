"use client";
import { usePermissions } from "@/app/contexts/permissionContext";
import { faDownload, faEdit, faPrint } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import axios from "axios";
import { useParams, useRouter } from "next/navigation";
import React, { useEffect, useState } from "react";
import Loader from "@/app/components/loader";
import Link from "next/link";
import { toDate, format, isToday, isPast, isValid } from "date-fns";
import { formatInTimeZone } from 'date-fns-tz';
import { isToday as isTodayDateFns } from 'date-fns';  // Import isToday from date-fns

const InvoiceViewPage = () => {
    const router = useRouter();
    const { permissions } = usePermissions();
    const params = useParams();
    const { id } = params; // id from URL params
    const [selectedItem, setSelectedItem] = useState<any>(null);
    const [loading, setLoading] = useState<boolean>(false);
    const [isGeneratingPDF, setIsGeneratingPDF] = useState<boolean>(false);
    const [userError, setUserError] = useState<string | null>(null);

    // Function to format date based on whether it's the date from 'date' or not
    const formatDate = (selectedDateString: string, createdAtString: string): string => {
    try {
        if (!selectedDateString) {
            console.log("dateString is empty or null");
            return 'N/A';
        }

        if (!createdAtString) {
            console.log("createdAtString is empty or null");
            return 'N/A';
        }

        const selectedDate = new Date(selectedDateString);
        const createdAt = new Date(createdAtString);

        if (!isValid(selectedDate)) {
            console.warn("Invalid date:", selectedDateString);
            return "Invalid Date";
        }

        if (!isValid(createdAt)) {
            console.warn("Invalid createdAt date:", createdAtString);
            return "Invalid Date";
        }

        const timezone = 'Asia/Kolkata';

        // Check if the selected date is today
        const isSelectedDateToday = isTodayDateFns(selectedDate);

        // Conditionally format with or without time
        const dateFormat = isSelectedDateToday ? 'dd/MM/yyyy hh:mm a' : 'dd/MM/yyyy';

        return formatInTimeZone(isSelectedDateToday ? createdAt : selectedDate, timezone, dateFormat, { timeZone: timezone });

    } catch (error) {
        console.error("Error formatting date:", error);
        return "Invalid Date";
    }
};

    // Fetch the invoice data from the server
    const fetchInvoice = async (id: string) => {
        setLoading(true);
        try {
            const response = await axios.get(`/api/invoice?id=${id}`);
            setSelectedItem(response.data);
        } catch (error) {
            console.error("Error fetching invoice:", error);
        } finally {
            setLoading(false);
        }
    };

    // Handle edit functionality
    const handleEdit = () => {
        if (selectedItem && selectedItem._id) {
            router.push(`/invoice/add?id=${id}`);
        }
    };
    // Generate PDF
    const handlePdf = async () => {
        setIsGeneratingPDF(true);
        setUserError(null);
        try {
            // Fetch the invoice data
            const response = await axios.get(`/api/invoice?id=${selectedItem?._id}`);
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
            } else {
                setUserError("Failed to generate PDF.");
            }
        } catch (err) {
            setUserError("An error occurred while generating the PDF.");
        } finally {
            setIsGeneratingPDF(false);
        }
    };
    // Handle print
    const handlePrint = () => {
        // Optional: Focus on the printable section by using CSS
        const printContents = document.getElementById("printable-section")?.innerHTML;
        const originalContents = document.body.innerHTML;

        if (printContents) {
            document.body.innerHTML = printContents;
            window.print();
            document.body.innerHTML = originalContents; // Restore the original content
           // window.location.reload(); // Removed reload to prevent flickering. State already updated.
        } else {
            console.error("Printable section not found.");
        }
    };

    useEffect(() => {
        if (id && typeof id === "string") {
            fetchInvoice(id); // Ensure the id is a string
        }
    }, [id]);

    if (loading || isGeneratingPDF) {
        return <Loader />;
    }

    if (!selectedItem) {
        return <div>Invoice not found.</div>;
    }

    // Function to safely parse numbers, returning 0 if parsing fails
    const safeParseNumber = (value: any): number => {
        const parsed = Number(value);
        return isNaN(parsed) ? 0 : parsed;
    };

    // Calculate the values with safe parsing
    const calculateInvoiceTotals = () => {
        let paidAmountTotal = 0;
        let balanceAmountTotal = 0;

        if (selectedItem.items && Array.isArray(selectedItem.items)) {
            for (const item of selectedItem.items) {
                const packageAmount = safeParseNumber(item.packageamount);
                const gstPercentage = safeParseNumber(item.gst);
                const gstAmount = (packageAmount * gstPercentage) / 100;
                const totalAmount = packageAmount + gstAmount;
                const paidAmount = safeParseNumber(item.paidamount);
                const balanceAmount = totalAmount - paidAmount;

                paidAmountTotal += paidAmount;
                balanceAmountTotal += balanceAmount;
            }
        }

        return {
            paidAmountTotal,
            balanceAmountTotal,
        };
    };

    const { paidAmountTotal, balanceAmountTotal } = calculateInvoiceTotals();

    return (
        <div className="container invoice-container p-5 my-10">
            <div className="flex justify-between mb-4">
                <Link
                    className="text-blue-500 underline hover:text-deepblue cursor-pointer"
                    href={"/invoice"}
                >
                    Back
                </Link>
                <div className="flex gap-5">
                    <button
                        className="text-blue-500 hover:text-deepblue cursor-pointer"
                        onClick={handleEdit}
                    >
                        <FontAwesomeIcon icon={faEdit} />
                    </button>
                    <button
                        className="text-blue-500 hover:text-deepblue cursor-pointer"
                        onClick={handlePdf}
                    >
                        <FontAwesomeIcon icon={faDownload} />
                    </button>
                    <button
                        className="text-blue-500 hover:text-deepblue cursor-pointer"
                        onClick={handlePrint}
                    >
                        <FontAwesomeIcon icon={faPrint} />
                    </button>
                </div>
            </div>

            <div id="printable-section" className="relative my-5">
                <div className="flex justify-between items-center border-b-2 border-gray-300 pb-4">
                    <div className="flex items-center justify-center w-full">
                        <img src="/logo.png" alt="Logo" className="h-8 mr-2" />
                        <h1 className="text-2xl font-bold text-deepblue">
                            EUROPASS IMMIGRATION(OPC) PRIVATE LIMITED
                        </h1>
                    </div>
                    <div className="text-right">
                        <p className="text-lg font-bold text-deepblue">Invoice</p>
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-4 py-4 text-sm text-gray-800">
                    <div>
                        <p>
                            <span className="font-bold">Bill to:</span> {selectedItem.to}
                        </p>
                        <p>
                            <span className="font-bold">Mobile Number:</span> {selectedItem.mobile}
                        </p>
                         <p>
                            <span className="font-bold">Date:</span> {selectedItem.date ? formatDate(selectedItem.date, selectedItem.createdAt) : 'N/A'}
                        </p>
                        <p>
                            <span className="font-bold">Invoice No.:</span>{" "}
                            {selectedItem.invoiceNumber}
                        </p>
                        <p>
                            <span className="font-bold">GST No.:</span>{" "}
                            {selectedItem.gstNumber}
                        </p>
                    </div>
                    <div className="text-right">
                        <p className="font-bold">From,</p>
                        <p>{selectedItem.from}</p>
                        <p>{selectedItem.address}</p>
                    </div>
                </div>

                <table className="w-full text-sm text-left text-gray-600 border-collapse border border-gray-200 mb-4">
                    <thead>
                        <tr className="bg-deepblue text-white">
                            <th className="border border-gray-300 px-4 py-2">Description</th>
                            <th className="border border-gray-300 px-4 py-2">Package Amount</th>
                            <th className="border border-gray-300 px-4 py-2">GST %</th>
                            <th className="border border-gray-300 px-4 py-2">Total Amount</th>
                            <th className="border border-gray-300 px-4 py-2">Paid Amount</th>
                            <th className="border border-gray-300 px-4 py-2">
                                Balance Amount
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        {selectedItem.items && Array.isArray(selectedItem.items) ? selectedItem.items.map((item: any, index: number) => {
                            const packageAmount = safeParseNumber(item.packageamount);
                            const gstPercentage = safeParseNumber(item.gst);
                            const gstAmount = (packageAmount * gstPercentage) / 100;
                            const totalAmount = packageAmount + gstAmount;
                            const paidAmount = safeParseNumber(item.paidamount);
                            const balanceAmount = totalAmount - paidAmount;

                            return (
                                <tr key={index}>
                                    <td className="border border-gray-300 px-4 py-2">
                                        {item.description}
                                    </td>
                                    <td className="border border-gray-300 px-4 py-2">
                                        {packageAmount.toFixed(2)}
                                    </td>
                                    <td className="border border-gray-300 px-4 py-2">
                                        {gstPercentage ? `${gstPercentage} %` : "NA"}
                                    </td>
                                    <td className="border border-gray-300 px-4 py-2">
                                        {totalAmount.toFixed(2)}/-
                                    </td>
                                    <td className="border border-gray-300 px-4 py-2">
                                        {paidAmount.toFixed(2)}/-
                                    </td>
                                    <td className="border border-gray-300 px-4 py-2">
                                        {balanceAmount.toFixed(2)}/-
                                    </td>
                                </tr>
                            );
                        }) : <tr><td colSpan={6}>No items found</td></tr>}
                    </tbody>
                </table>

                <div className="mt-4 text-sm">
                    <div className="border-t border-gray-300 pt-4">
                        {/* Total Amount */}
                        {/* <p className="text-right text-deepblue font-bold">
                Total Amount: {totalAmountFormatted} /-
              </p> */}
                        {/* Paid Amount */}
                        <p className="text-right text-deepblue font-bold">
                            Paid Amount: {paidAmountTotal.toFixed(2)} /-
                        </p>
                        {/* Balance Amount */}
                        <p className="text-right text-deepblue font-bold">
                            Balance Amount: {balanceAmountTotal.toFixed(2)} /-
                        </p>
                    </div>
                    <div className="mt-4">
                        <p className="font-bold">Thank you!</p>
                        <div className="mt-2">
                            <p className="font-bold">Payment Information:</p>
                            <p>
                                <span className="font-bold">Name:</span> {selectedItem.from}
                            </p>
                            <p>
                                <span className="font-bold">Bank:</span> {selectedItem.bank}
                            </p>
                            <p>
                                <span className="font-bold">A/c No:</span> {selectedItem.accNo}
                            </p>
                            <p>
                                <span className="font-bold">IFSC:</span> {selectedItem.ifsc}
                            </p>
                            <p>
                                <span className="font-bold">UPI Payment:</span>{" "}
                                {selectedItem.upi}
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Footer Section */}
            <footer className="mt-10 border-t border-gray-300 pt-4 text-sm text-gray-600 flex justify-center items-center gap-8">
                <p className="font-bold text-deepblue">www.europass.in</p>
                <p className="font-bold text-deepblue">Phone: +91 7667896481</p>
                <p className="font-bold text-deepblue">Email: info@europass.in</p>
            </footer>
        </div>
    );
};

export default InvoiceViewPage;