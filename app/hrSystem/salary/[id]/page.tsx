"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import axios from "axios";
import Loader from "@/app/components/loader";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faDownload, faEdit, faPrint } from "@fortawesome/free-solid-svg-icons";
import { faWhatsapp } from "@fortawesome/free-brands-svg-icons";
import apiClient from "@/app/utils/apiClient";

const SalarySlipPage = () => {
  const router = useRouter();
  const params = useParams();
  const { id } = params;

  const [salary, setSalary] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [isGeneratingPDF, setIsGeneratingPDF] = useState<boolean>(false);
  const [userError, setUserError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);


  useEffect(() => {
    const fetchSalarySlip = async () => {
      setLoading(true);
      try {
        const response = await apiClient.get(`/api/salary?id=${id}`);
        setSalary(response.data);
        setSelectedItem(response.data);
      } catch (error) {
        console.error("Error fetching salary slip:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchSalarySlip();
  }, [id]);
  // Handle edit functionality
  const handleEdit = () => {
    if (selectedItem && selectedItem._id) {
      router.push(`/hrSystem/salary/add?id=${selectedItem._id}`);
    }
  };
  // Generate PDF
  const handlePdf = async () => {
    setIsGeneratingPDF(true);
    setUserError(null);
    try {
      // Fetch the salary data
      const response = await apiClient.get(`/api/salary?id=${selectedItem?._id}`);
      const salary = response.data;
  
      // Check for mandatory fields
      const mandatoryFields = [
        "employeeId",
        "employeeName",
        "gender",
        "dob",
        "doj",
        "designation",
        "department",
        "location",
        "bankName",
        "bankAccountNumber",
        "ifsc",
        "pan",
      ];

      const missingFields = mandatoryFields.filter(field => !salary[field]);
      if (missingFields.length > 0) {
        setUserError(`The following fields are mandatory: ${missingFields.join(', ')}`);
        setIsGeneratingPDF(false);
        return;
      }

      // Generate PDF by sending the salary data
      const res = await fetch("/api/salary/generate-pdf", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ content: JSON.stringify(salary) }),
      });
  
      if (res.ok) {
        const blob = await res.blob();
  
        // Create a download link for the PDF
        const link = document.createElement("a");
        link.href = URL.createObjectURL(blob);
        link.download = "salary.pdf";
        link.click();
        // const now = new Date();
        // const utcTime = now.getTime() + now.getTimezoneOffset() * 60000; // Convert to UTC
        // const istOffset = 5.5 * 60 * 60 * 1000; // IST Offset in milliseconds
        // const istTime = new Date(utcTime + istOffset);
        const istTime = new Date().toLocaleString("en-US", { timeZone: "Asia/Kolkata" });


        await apiClient.put(`/api/salary?id=${selectedItem?._id}`, {
          pdfDownloadedAt: istTime, // Set current time in ISO format
        });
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
      window.location.reload(); // Reload to reset the page state
    } else {
      console.error("Printable section not found.");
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
const handleWhatsapp = async () => {
  setLoading(true)
  try {
    // 1️⃣ Fetch the salary & generate PDF
    const salaryRes = await apiClient.get(`/api/salary?id=${id}`);
    const salary = salaryRes.data;
    const genRes = await fetch("/api/salary/generate-pdf", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: JSON.stringify(salary) }),
    });
    if (!genRes.ok) throw new Error("PDF generation failed");
    const blob = await genRes.blob();

    // 2️⃣ Create a File from Blob
    const file = new File([blob], "salary.pdf", { type: blob.type });

    // 3️⃣ Upload to S3 and get the uploaded URL directly (not via setState)
    let uploadedUrl = "";
    await handleFileUpload(
      file,
      file.name,
      (_field, url) => { uploadedUrl = url; }, // ← use a local variable
      "whatsappLinks"
    );

    if (!uploadedUrl) throw new Error("Upload failed");

    // 4️⃣ Format recipient number
    let toNumber = salary.phoneNumber || "";
    if (!toNumber) throw new Error("Invalid phone number");
    toNumber = toNumber.replace(/\D+/g, ''); // remove non-digits
    if (!toNumber.startsWith("+") && !toNumber.startsWith("00")) {
      toNumber = "91" + toNumber;
    }

    // 5️⃣ Build and open WhatsApp message
    const message = [
      `Hi ${salary.name || ""},`,
      "",
      `Here's your salary: ${uploadedUrl}`,
      "",
      "Thank you!",
    ].join("\n");

    const waUrl =
      "https://api.whatsapp.com/send" +
      `?phone=${encodeURIComponent(toNumber)}` +
      `&text=${encodeURIComponent(message)}`;

    window.open(waUrl, "_blank");
    setLoading(false)
  } catch (err: any) {
    console.error(err);
    setError(err.message || "Could not generate WhatsApp link.");
  }
};

  if (loading || !salary || isGeneratingPDF) {
    return <Loader />;
  }

  // Calculate totals
  const totalEarnings = [
    "basicSalary",
    "hra",
    "telephoneReimbursement",
    "bonus",
    "lta",
    "specialAllowancePetrolAllowance",
    "incentive",
  ].reduce((sum, field) => sum + (Number(salary[field]) || 0), 0);

  const totalDeductions = ["incomeTax", "providentFund", "professionalTax", "lop"].reduce (
    (sum, field) => sum + (Number(salary[field]) || 0),
    0
  );

  const netPayment = totalEarnings - totalDeductions;

  const fetchedSummary = salary.summary as {
    leavesTakenThisMonth: number;
    absentsThisMonth: number;
    entitlementThisMonth: number;
    carryoverFromPreviousMonths: number;
    year: string;
    month: string;
  } | undefined;

  const leavesTaken = fetchedSummary?.leavesTakenThisMonth ?? 0;
  const absents = fetchedSummary?.absentsThisMonth ?? 0;
  
  // 1️⃣ Compute overhead leaves = max(leavesTakenThisMonth – 1.5, 0)
  const overheadLeaves = Math.max(leavesTaken - 1.5, 0);

  // 2️⃣ Total LOP days = absents + overheadLeaves
  const totalLOPDays = absents + overheadLeaves;

  // 3️⃣ Days in month (derive from salary.salaryDate)
  let daysInMonth = 0;
  if (salary.salaryDate) {
    const dt = new Date(salary.salaryDate);
    daysInMonth = new Date(dt.getFullYear(), dt.getMonth() + 1, 0).getDate();
  }
  const perDaySalary = daysInMonth > 0 ? totalEarnings / daysInMonth : 0;

  // 6️⃣ LOP amount = perDaySalary × totalLOPDays
  const lopAmount = perDaySalary * totalLOPDays;
  return (
    <div className="container mt-10">
     <div className="flex justify-between mb-4">
        <Link
          className="text-blue-500 underline hover:text-deepblue cursor-pointer"
          href={'/hrSystem/salary'}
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
        <button
          className="text-green-500"
          onClick={handleWhatsapp}
          >
          <FontAwesomeIcon className="h-8 w-8 " icon={faWhatsapp} />
        </button>
      </div>  
      </div>
      {/* Display User Error */}
      {userError && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative" role="alert">
          <strong className="font-bold">Error:</strong>
          <span className="block sm:inline">{userError}</span>
        </div>
      )}
      {/* Watermark */}
      <div className="absolute inset-0 pointer-events-none opacity-20 flex justify-center items-center">
        <img
          src="/logo.png"
          alt="Watermark"
          className="w-4/6 h-auto max-w-full max-h-full object-contain transform -translate-y-1/2 absolute top-1/2"
        />
      </div>

      <div id="printable-section" className="space-y-6">
        {/* Header Section */}
        <div className="border-b-2 pb-4">
          <div className="text-center">
            {/* Logo */}
            <div className="flex flex-col justify-center items-center">
              <img src="/logo.png" alt="Logo" className="h-11" />
              <h1 className="text-md font-extrabold text-deepblue mt-2">
                EUROPASS IMMIGRATION PRIVATE LIMITED
              </h1>
            </div>
            {/* Address */}
            <div className="text-sm text-gray-800 mt-2">
              <p className="font-bold text-deepblue">
                Office No.606, 6th Floor, Verma Centre, Boring Rd, Crossing, Sri Krishna Puri, Patna, Bihar 800001
              </p>
            </div>
            {/* Payslip of the Month */}
            <div className="mt-4 text-sm font-bold text-deepblue">
            <p>
              PAYSLIP OF THE MONTH:{" "}
              <span className="font-bold text-deepblue">
                {salary?.salaryDate ? new Date(salary.salaryDate).toLocaleString('default', { month: 'long' }) : ''}
              </span>
            </p>
            </div>
          </div>
        </div>

        {/* Employee Details */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm text-gray-800">
          <div className="space-y-4">
            <div className="font-bold">Employee ID:</div>
            <div className="border px-4 py-2 rounded-md">{salary.employeeId}</div>

            <div className="font-bold">Gender:</div>
            <div className="border px-4 py-2 rounded-md">{salary.gender}</div>

            <div className="font-bold">D.O.B.:</div>
            <div className="border px-4 py-2 rounded-md">{(salary.dob)}</div>

            <div className="font-bold">D.O.J.:</div>
            <div className="border px-4 py-2 rounded-md">{(salary.doj)}</div>

            <div className="font-bold">Designation:</div>
            <div className="border px-4 py-2 rounded-md">{salary.designation}</div>

            <div className="font-bold">Department:</div>
            <div className="border px-4 py-2 rounded-md">{salary.department}</div>

            <div className="font-bold">Location:</div>
            <div className="border px-4 py-2 rounded-md">{salary.location}</div>

            <div className="font-bold">Loss of Pay (LOP):</div>
            <div className="border px-4 py-2 rounded-md">{salary.lop || 'Not Applicable'}</div>

            {fetchedSummary && (
              <div className="mt-4 p-4 border border-gray-200 rounded-md bg-gray-50">
                <h3 className="text-lg font-semibold text-gray-800 mb-2">LOP Calculation Details</h3>

                <div className="text-sm text-gray-700 space-y-1">
                  {/* 1. Leaves Taken → Overhead */}
                  <div>
                    <span className="font-medium">Leaves Taken This Month:</span>{" "}
                    {leavesTaken}{" "}
                  </div>
                  <div>
                    <span className="font-medium">Overhead Leaves (leavesTaken – 1.5):</span>{" "}
                    <span className="text-red-600">
                      {leavesTaken} – 1.5 = {leavesTaken - 1.5 < 0 ? 0 : (leavesTaken - 1.5).toFixed(2)}
                    </span>{" "}
                    → <span className="font-semibold">{overheadLeaves.toFixed(2)}</span>
                  </div>

                  {/* 2. Absents */}
                  <div>
                    <span className="font-medium">Absents This Month:</span>{" "}
                    {absents}{" "}
                  </div>

                  {/* 3. Total LOP days */}
                  <div>
                    <span className="font-medium">Total LOP Days (absents + overhead):</span>{" "}
                    {absents} + {overheadLeaves.toFixed(2)} ={" "}
                    <span className="font-semibold">
                      {totalLOPDays.toFixed(2)}
                    </span>
                  </div>

                  {/* 4. Days in month */}
                  <div>
                    <span className="font-medium">Days in {new Date(salary.salaryDate).toLocaleString('default',{ month: 'long'})} {new Date(salary.salaryDate).getFullYear()}:</span>{" "}
                    <span className="font-semibold">{daysInMonth}</span>
                  </div>

                  {/* 5. Total Earnings */}
                  <div>
                    <span className="font-medium">Total Earnings:</span>{" "}
                    <span className="font-semibold">{totalEarnings.toFixed(2)}</span>
                  </div>

                  {/* 6. Per-day Salary */}
                  <div>
                    <span className="font-medium">Per-day Salary (totalEarnings ÷ daysInMonth):</span>{" "}
                    {totalEarnings.toFixed(2)} ÷ {daysInMonth} ={" "}
                    <span className="font-semibold">{perDaySalary.toFixed(2)}</span>
                  </div>

                  {/* 7. LOP Amount */}
                  <div>
                    <span className="font-medium">LOP Amount (perDaySalary × totalLOPDays):</span>{" "}
                    {perDaySalary.toFixed(2)} × {totalLOPDays.toFixed(2)} ={" "}
                    <span className="font-semibold text-red-600">
                      {lopAmount.toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
          <div className="space-y-4">
            <div className="font-bold">Employee Name:</div>
            <div className="border px-4 py-2 rounded-md">{salary.employeeName}</div>

            <div className="font-bold">Bank Name:</div>
            <div className="border px-4 py-2 rounded-md">{salary.bankName}</div>

            <div className="font-bold">Bank Account Number:</div>
            <div className="border px-4 py-2 rounded-md">{salary.bankAccountNumber}</div>

            <div className="font-bold">IFSC:</div>
            <div className="border px-4 py-2 rounded-md">{salary.ifsc}</div>

            <div className="font-bold">PAN:</div>
            <div className="border px-4 py-2 rounded-md">{salary.pan}</div>
          </div>
        </div>

        {/* Earnings Table */}
        <div className="mt-5">
          <h2 className="font-bold text-lg mb-2">Earnings</h2>
          <table className="w-3/4 mx-auto table-auto border-collapse border border-deepblue rounded-md shadow-sm">
            <thead className="bg-gray-100">
              <tr>
                <th className="border bg-deepblue text-white px-3 py-1 text-left text-sm">Component</th>
                <th className="border bg-deepblue text-white px-3 py-1 text-left text-sm">Amount</th>
              </tr>
            </thead>
            <tbody>
              {[
                "basicSalary",
                "hra",
                "telephoneReimbursement",
                "bonus",
                "lta",
                "specialAllowancePetrolAllowance",
                "incentive",
              ].map((field) => (
                <tr key={field}>
                  <td className="border px-3 py-1 text-sm">
                    {field.replace(/([A-Z])/g, " $1").toUpperCase()}:
                  </td>
                  <td className="border px-3 py-1 text-sm">{salary[field] || ""}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td className="font-bold border px-3 py-1 text-sm">Total Earnings:</td>
                <td className="border px-3 py-1 text-sm">{totalEarnings.toFixed(2)}</td>
              </tr>
            </tfoot>
          </table>
        </div>

        {/* Deductions Table */}
        <div className="mt-6">
          <h2 className="font-bold text-lg mb-2">Deductions</h2>
          <table className="w-3/4 mx-auto table-auto border-collapse border border-deepblue rounded-md shadow-sm">
            <thead className="bg-gray-100">
              <tr>
                <th className="border bg-deepblue text-white px-3 py-1 text-left text-sm">Component</th>
                <th className="border bg-deepblue text-white px-3 py-1 text-left text-sm">Amount</th>
              </tr>
            </thead>
            <tbody>
              {["incomeTax", "providentFund", "professionalTax"].map((field) => (
                <tr key={field}>
                  <td className="border px-3 py-1 text-sm">
                    {field.replace(/([A-Z])/g, " $1").toUpperCase()}:
                  </td>
                  <td className="border px-3 py-1 text-sm">{salary[field] || ""}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td className="font-bold border px-3 py-1 text-sm">Total Deductions:</td>
                <td className="border px-3 py-1 text-sm">{totalDeductions.toFixed(2)}</td>
              </tr>
            </tfoot>
          </table>
        </div>

        {/* Net Payment */}
        <div className="mt-4">
          <h2 className="font-bold text-lg mb-2">Net Payment for the Month</h2>
          <div className="border px-4 py-2 rounded-md">{netPayment.toFixed(2)}</div>
        </div>

      </div>
    </div>
  );
};

export default SalarySlipPage;