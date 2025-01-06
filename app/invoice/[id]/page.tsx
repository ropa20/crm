"use client";
import { usePermissions } from "@/app/contexts/permissionContext";
import { faEdit } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import axios from "axios";
import { useParams, useRouter } from "next/navigation";
import React, {useEffect, useState} from "react";

const InvoiceViewPage = () =>{
  const router = useRouter();
  const { permissions } = usePermissions();
  const params = useParams();
  const { id } = params;
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true); // Loading state

  const fetchInvoice = async (id: any) => {
    try {
      const response = await axios.get(`/api/invoice?id=${id}`);
      setSelectedItem(response.data);
    } catch (error) {
      console.error("Error fetching formatdata:", error);
    } finally {
      setLoading(false);
    }
  };
  const handleEdit = () => {
    router.push(`/invoice/add?id=${selectedItem._id}`);
  };
  useEffect(() => {
    if (id) {
      fetchInvoice(id);
    }
  }, [id]);
    return(
      <div className="container">
      <div className="flex justify-between">
        <button
          className="text-blue-500 underline hover:text-deepblue cursor-pointer"
          onClick={() => {
            router.back();
          }}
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
    
      {/* Watermark image */}
      <div className="absolute inset-0 pointer-events-none opacity-10 flex justify-center items-center">
        <img
          src="/logo.png"
          alt="Watermark"
          className="w-2/4 mr-2 h-auto max-w-full max-h-full object-contain"
        />
      </div>
    
      <div className="relative z-10 my-5">
        <div className="flex justify-between items-center border-b-2 border-gray-300 pb-4">
          {/* Centered Header */}
          <div className="flex items-center justify-center w-full">
            <img
              src="/logo.png"
              alt="Logo"
              className="h-8 mr-2" // Adjust logo size as needed
            />
            <h1 className="text-2xl font-bold text-deepblue">EUROPASS IMMIGRATION(OPC) PRIVATE LIMITED</h1>
          </div>
          <div className="text-right">
            <p className="text-lg font-bold text-deepblue">Invoice</p>
          </div>
        </div>
    
        {/* Invoice Details */}
        <div className="grid grid-cols-2 gap-4 py-4 text-sm text-gray-800">
          <div>
            <p>
              <span className="font-bold">Bill to:</span> {selectedItem?.to}
            </p>
            <p>
              <span className="font-bold">Date:</span> {selectedItem?.date}
            </p>
            <p>
              <span className="font-bold">Invoice No.:</span> {selectedItem?.invoiceNumber}
            </p>
            <p>
              <span className="font-bold">GST No.:</span> 10AAHCE6130D1ZD
            </p>
          </div>
          <div className="text-right">
            <p className="font-bold">From,</p>
            <p>Europass Immigration</p>
            <p>Office No. 606, 6th Floor, Verma Centre,</p>
            <p>Boring Rd. Crossing, Sri Krishna Puri,</p>
            <p>Patna, Bihar 800001</p>
          </div>
        </div>
    
        {/* Table */}
        <table className="w-full text-sm text-left text-gray-600 border-collapse border border-gray-200">
          <thead>
            <tr className="bg-deepblue text-white">
              <th className="border border-gray-300 px-4 py-2">Description</th>
              <th className="border border-gray-300 px-4 py-2">Qty</th>
              <th className="border border-gray-300 px-4 py-2">Price</th>
              <th className="border border-gray-300 px-4 py-2">GST</th>
              <th className="border border-gray-300 px-4 py-2">Total</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="border border-gray-300 px-4 py-2">
                {selectedItem?.description}
              </td>
              <td className="border border-gray-300 px-4 py-2">{selectedItem?.quantity}</td>
              <td className="border border-gray-300 px-4 py-2">{selectedItem?.price}/-</td>
              <td className="border border-gray-300 px-4 py-2">{selectedItem?.gst}/-</td>
              <td className="border border-gray-300 px-4 py-2">{selectedItem?.price + selectedItem?.gst}/-</td>
            </tr>
          </tbody>
        </table>
    
        {/* Footer */}
        <div className="mt-4 text-sm">
          <div className="border-t border-gray-300 pt-4">
            <p className="text-right font-bold">Balance Amount: {selectedItem?.price + selectedItem?.gst}/-</p>
          </div>
          <div className="mt-4">
            <p className="font-bold">Thank you!</p>
            <div className="mt-2">
              <p className="font-bold">Payment Information:</p>
              <p>
                <span className="font-bold">Name:</span> Europass Immigration
              </p>
              <p>
                <span className="font-bold">Bank:</span> IDFC
              </p>
              <p>
                <span className="font-bold">A/c No:</span> 10145373869
              </p>
              <p>
                <span className="font-bold">IFSC:</span> IDFB0060282
              </p>
              <p>
                <span className="font-bold">UPI Payment:</span> 7488369925@paytm
              </p>
            </div>
          </div>
        </div>
        <div className="absolute bottom-4 right-10  transform rotate-12">
      <img
        src="/logo.png"
        alt="Stamp Logo"
        className="h-24 w-auto"
      />
    </div>
      </div>
    </div>
    

    )
}
export default InvoiceViewPage;