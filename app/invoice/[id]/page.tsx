"use client";
import { usePermissions } from "@/app/contexts/permissionContext";
import { faEdit } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import axios from "axios";
import { useParams, useRouter } from "next/navigation";
import React, { useEffect, useState } from "react";
import Loader from "@/app/components/loader";

const InvoiceViewPage = () => {
  const router = useRouter();
  const { permissions } = usePermissions();
  const params = useParams();
  const { id } = params;  // id from URL params
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(false);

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
      router.push(`/invoice/add?id=${selectedItem._id}`);
    }
  };

  useEffect(() => {
    if (id && typeof id === "string") {
      fetchInvoice(id);  // Ensure the id is a string
    }
  }, [id]);

  if (loading) {
    return <Loader />;
  }

  if (!selectedItem) {
    return <div>Invoice not found.</div>;
  }

  // Calculate total amount and balance amount across all items
  const totalAmount = selectedItem.items.reduce((sum: number, item: any) => {
    return sum + (item.totalamount || 0);
  }, 0);

  const balanceAmount = selectedItem.items.reduce((sum: number, item: any) => {
    return sum + (item.balanceamount || 0);
  }, 0);

  // Convert total and balance amount to integers (removing decimals)
  const totalAmountFormatted = parseInt(totalAmount.toString(), 10);
  const balanceAmountFormatted = parseInt(balanceAmount.toString(), 10);

  return (
    <div className="container invoice-container p-5">
      <div className="flex justify-between mb-4">
        <button
          className="text-blue-500 underline hover:text-deepblue cursor-pointer"
          onClick={() => router.back()}
        >
          Back
        </button>
        <button
          className="text-blue-500 hover:text-deepblue cursor-pointer"
          onClick={handleEdit}
        >
          <FontAwesomeIcon icon={faEdit} />
        </button>
      </div>

      <div className="relative my-5">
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
              <span className="font-bold">Date:</span> {selectedItem.date}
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
              <th className="border border-gray-300 px-4 py-2">Qty</th>
              <th className="border border-gray-300 px-4 py-2">Paid Amount</th>
              <th className="border border-gray-300 px-4 py-2">GST %</th>
              <th className="border border-gray-300 px-4 py-2">Total Amount</th>
              <th className="border border-gray-300 px-4 py-2">Balance Amount</th>
            </tr>
          </thead>
          <tbody>
            {selectedItem.items.map((item: any, index: number) => (
              <tr key={index}>
                <td className="border border-gray-300 px-4 py-2">
                  {item.description}
                </td>
                <td className="border border-gray-300 px-4 py-2">
                  {item.quantity}
                </td>
                <td className="border border-gray-300 px-4 py-2">
                  {item.paidamount}/-
                </td>
                <td className="border border-gray-300 px-4 py-2">
                  {item.gst} %
                </td>
                <td className="border border-gray-300 px-4 py-2">
                  {item.totalamount}/-
                </td>
                <td className="border border-gray-300 px-4 py-2">
                  {item.balanceamount}/-
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mt-4 text-sm">
          <div className="border-t border-gray-300 pt-4">
            {/* Total Amount */}
            <p className="text-right font-bold">
              Total Amount: {totalAmountFormatted} /-
            </p>
            {/* Balance Amount */}
            <p className="text-right font-bold">
              Balance Amount: {balanceAmountFormatted} /-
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
    </div>
  );
};

export default InvoiceViewPage;
