"use client";
import View from "@/app/components/view";
import { useParams } from "next/navigation";
import React, {useEffect} from "react";


const fields = [
    {
        label: "To",
        value: "to"
    },
    {
        label:"Date",
        value:"date",
    },
    {
        label:"Invoice number",
        value:"invoiceNumber",

    },
    {
        label:"Description",
        value:"description"
    },
    {
        label:"Quantity",
        value:"quantity",
    },
    {
        label:"Gst",
        value:"gst",
    },
    
]

const InvoiceViewPage = () =>{
    return(
        <div className="relative max-w-3xl mx-auto p-6 bg-gradient-to-br from-blue-50 via-deepblue-50 to-blue-100 shadow-md overflow-hidden">
        <div className="absolute inset-0 pointer-events-none opacity-10 flex justify-center items-center">
          <img
            src="/logo.png" 
            alt="Watermark"
            className="w-3/4 h-auto"
          />
        </div>
        <div className="relative z-10">
          <div className="flex justify-between items-center border-b-2 border-gray-300 pb-4">
            <div>
              <h1 className="text-2xl font-bold text-deepblue">
                EUROPASS IMMIGRATION
              </h1>
            </div>
            <div className="text-right">
              <p className="text-lg font-bold text-deepblue">Invoice</p>
            </div>
          </div>         
          <div className="flex justify-start mt-6">
      <img
        src="/europass.logo.png" 
        alt="Small Logo"
        className="h-8 w-auto"
      />
    </div>
      
          {/* Invoice Details */}
          <div className="grid grid-cols-2 gap-4 py-4 text-sm text-gray-800">
            <div>
              <p>
                <span className="font-bold">Bill to:</span> Swati Singh
              </p>
              <p>
                <span className="font-bold">Date:</span> 28/12/2024
              </p>
              <p>
                <span className="font-bold">Invoice No.:</span> Swa242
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
              <tr className="bg-blue-200 text-gray-800">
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
                  375€ + 18% GST
                </td>
                <td className="border border-gray-300 px-4 py-2">1</td>
                <td className="border border-gray-300 px-4 py-2">33,388/-</td>
                <td className="border border-gray-300 px-4 py-2">6,010/-</td>
                <td className="border border-gray-300 px-4 py-2">39,398/-</td>
              </tr>
            </tbody>
          </table>
      
          {/* Footer */}
          <div className="mt-4 text-sm">
            <div className="border-t border-gray-300 pt-4">
              <p className="text-right font-bold">Balance Amount: NIL/-</p>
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
                  <span className="font-bold">UPI Payment:</span>{" "}
                  7488369925@paytm
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

    )
}
export default InvoiceViewPage;