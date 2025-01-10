"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import axios from "axios";
import { useForm, useFieldArray, Controller } from "react-hook-form";

import Loader from "@/app/components/loader";

// Define the type for Salary fields
interface SalaryComponent {
  name: string;
  amount: string;
}

interface SalarySlipFields {
  _id: any;
  employeeName: string;
  employeeId: number;
  designation: string;
  department: string;
  location: string;
  LOP:number;
  bankName: string;
  bankAccountNumber: number;
  IFSC:string;
  PAN: string;
  basicSalary: number;
  hra: number;
  telephoneReimbursement: number;
  bonus: number;
  lta: number;

  specialAllowances: number;
  deductions: number;
  incomeTax: number;
  providentFund: number;
  professionalTax: number;
  netSalary: number;
  salaryDate: string;
  components: SalaryComponent[];
}

const SalarySlipPage = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const id = searchParams.get("id");
  const [initialData, setInitialData] = useState<SalarySlipFields | null>(null);
  const [loading, setLoading] = useState<boolean>(false);

  // React Hook Form setup without validation
  const { register, control, handleSubmit, reset, setValue, formState: { errors }, watch } = useForm<SalarySlipFields>({
    defaultValues: {
      components: [{ name: "", amount: "" }],
    },
  });
  const { fields, append, remove } = useFieldArray({
    control,
    name: "components",
  });

  // Fetch initial data for editing an existing salary slip
  useEffect(() => {
    const fetchSalarySlipData = async () => {
      if (id) {
        setLoading(true);
        try {
          const response = await axios.get(`/api/salarySlip?id=${id}`);
          const data = response.data;
          setInitialData(data);
          reset({
            ...data, // Populate form with initial data if editing
            components: data.components || [{ name: "", amount: "" }],
          });
        } catch (error) {
          console.error("Error fetching salary slip data:", error);
        } finally {
          setLoading(false);
        }
      }
    };
    fetchSalarySlipData();
  }, [id, reset]);

  if (loading) {
    return <Loader />;
  }

  const salaryDate = watch("salaryDate"); // Watch the salaryDate field

  // Calculate Total Earnings, Total Deductions, and Net Salary
  const calculateTotalEarnings = () => {
    // Define the earnings fields explicitly
    const earningsFields: Array<keyof SalarySlipFields> = [
      "basicSalary",
      "hra",
      "telephoneReimbursement",
      "bonus",
      "lta",
      "specialAllowances"
    ];
  
    return earningsFields.reduce((total, field) => {
      const value = watch(field) || 0;
      return total + Number(value);
    }, 0);
  };
  
  const calculateTotalDeductions = () => {
    // Define the deductions fields explicitly
    const deductionsFields: Array<keyof SalarySlipFields> = [
      "incomeTax",
      "providentFund",
      "professionalTax"
    ];
  
    return deductionsFields.reduce((total, field) => {
      const value = watch(field) || 0;
      return total + Number(value);
    }, 0);
  };

  const calculateNetSalary = () => {
    const totalEarnings = calculateTotalEarnings();
    const totalDeductions = calculateTotalDeductions();
    return totalEarnings - totalDeductions;
  };

  // Form submit handler
  const handleFormSubmit = async (data: SalarySlipFields) => {
    try {
      // Validate if all components have necessary fields filled
      const hasEmptyFields = data.components.some(
        (item) => !item.name.trim() || !item.amount
      );

      if (hasEmptyFields) {
        alert("Please fill all fields in the components list before submitting.");
        return;
      }

      // Remove _id if it's an update (PUT request)
      if (id) {
        delete data._id;
      }

      const method = initialData ? "PUT" : "POST"; // Use PUT for editing and POST for adding
      const url = initialData ? `/api/salarySlip?id=${id}` : "/api/salarySlip";
      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      });

      if (response.ok) {
        const result = await response.json();
        console.log("Salary Slip Data Submitted Successfully:", result);
        router.push("/salarySlips"); // Redirect after successful submission
      } else {
        const errorData = await response.json();
        console.error("Error submitting form:", errorData.error);
      }
    } catch (error) {
      console.error("Error submitting form:", error);
    }
  };

  // Format the salary date into a readable "Month Year" format
  const formatDate = (dateString: string) => {
    if (!dateString) return "";
    const date = new Date(dateString);
    const month = date.toLocaleString('default', { month: 'long' });
    const year = date.getFullYear();
    return `${month} ${year}`;
  };

  return (
    <div className="container">
      <button
        className="text-blue-500 underline hover:text-deepblue mb-4 cursor-pointer"
        onClick={() => router.back()}
      >
        Back
      </button>
      <div className="absolute inset-0 pointer-events-none opacity-10 flex justify-center items-center mt-24">
  <img
    src="/logo.png"
    alt="Watermark"
    className="w-2/6 h-auto max-w-full max-h-full object-contain"  // Watermark size at 50% width
  />
</div>

      <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-6">
        {/* Salary Slip Header */}
        <div className="border-b-2 pb-4">
          <div className="text-center">
            {/* Logo and Company Name */}
            <div className="flex flex-col justify-center items-center">
              <img src="/logo.png" alt="Logo" className="h-11 ml-1" />
              <h1 className="text-md font-extrabold text-deepblue mt-2">
                EUROPASS IMMIGRATION (OPC) PRIVATE LIMITED
              </h1>
            </div>
            
            {/* Address Section */}
            <div className="text-sm text-gray-800 mt-2">
              <p className="font-bold text-deepblue">
                Office No.606, 6th Floor, Verma Centre, Boring Rd, Crossing, Sri Krishna Puri, Patna, Bihar 800001
              </p>  
            </div>

            {/* Payslip of the Month */}
            <div className="mt-4 text-sm font-bold text-deepblue">
              <p>
                PAYSLIP OF THE MONTH{" "}
                <span className="font-normal text-deepblue font-bold">
                  {salaryDate ? `(${formatDate(salaryDate)})` : "Select a Salary Date"}
                </span>
              </p>
            </div>
          </div>
          {/* Salary Slip Heading */}
          <div className="flex justify-end mt-4">
            <p className="text-md font-bold text-deepblue">Salary Slip</p>
          </div>
        </div>

        {/* Employee Details */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm text-gray-800">
      <div className="space-y-4">
    <div>
      <label htmlFor="employeeName" className="font-bold">Employee Name:</label>
      <input
        id="employeeName"
        type="text"
        {...register("employeeName")}
        placeholder="Employee Name"
        className="w-full border px-4 py-2 rounded-md mt-2"
      />
    </div>
    <div>
      <label htmlFor="designation" className="font-bold">Designation:</label>
      <input
        id="designation"
        type="text"
        {...register("designation")}
        placeholder="Designation"
        className="w-full border px-4 py-2 rounded-md mt-2"
      />
    </div>
    <div>
      <label htmlFor="department" className="font-bold">Department:</label>
      <input
        id="department"
        type="text"
        {...register("department")}
        placeholder="Department"
        className="w-full border px-4 py-2 rounded-md mt-2"
      />
    </div>
    <div>
      <label htmlFor="location" className="font-bold">Location:</label>
      <input
        id="location"
        type="text"
        {...register("location")}
        placeholder="Location"
        className="w-full border px-4 py-2 rounded-md mt-2"
      />
    </div>
    <div>
      <label htmlFor="LOP" className="font-bold">LOP:</label>
      <input
        id="LOP"
        type="number"
        {...register("LOP")}
        placeholder="LOP"
        className="w-full border px-4 py-2 rounded-md mt-2"
      />
    </div>
    <div>
      <label htmlFor="salaryDate" className="font-bold">Salary Date:</label>
      <input
        id="salaryDate"
        type="date"
        {...register("salaryDate")}
        className="w-full border px-4 py-2 rounded-md mt-2"
      />
    </div>
  </div>

  
  <div className="space-y-4">
    <div>
      <label htmlFor="employeeId" className="font-bold">Employee ID:</label>
      <input
        id="employeeId"
        type="number"
        {...register("employeeId")}
        placeholder="Employee ID"
        className="w-full border px-4 py-2 rounded-md mt-2"
      />
    </div>
    <div>
      <label htmlFor="bankName" className="font-bold">Bank Name:</label>
      <input
        id="bankName"
        type="text"
        {...register("bankName")}
        placeholder="Bank Name"
        className="w-full border px-4 py-2 rounded-md mt-2"
      />
    </div>
    <div>
      <label htmlFor="bankAccountNumber" className="font-bold">Bank Account Number:</label>
      <input
        id="bankAccountNumber"
        type="number"
        {...register("bankAccountNumber")}
        placeholder="Bank Account Number"
        className="w-full border px-4 py-2 rounded-md mt-2"
      />
    </div>
    <div>
      <label htmlFor="ifsc" className="font-bold">IFSC:</label>
      <input
        id="ifsc"
        type="text"
        {...register("IFSC")}
        placeholder="IFSC Code"
        className="w-full border px-4 py-2 rounded-md mt-2"
      />
    </div>
    <div>
      <label htmlFor="PAN" className="font-bold">PAN:</label>
      <input
        id="PAN"
        type="text"
        {...register("PAN")}
        placeholder="PAN Number"
        className="w-full border px-4 py-2 rounded-md mt-2"
      />
    </div>
  </div>
</div>

      

        {/* Earnings Table */}
        <div className="mt-6">
          <h2 className="font-bold text-lg mb-2">Earnings</h2>
          <table className="w-full max-w-full mx-auto table-auto border-collapse border border-deepblue rounded-md shadow-sm">
            <thead className="bg-gray-100">
              <tr>
                <th className="border bg-deepblue text-white px-4 py-3 text-left text-sm">Component</th>
                <th className="border bg-deepblue text-white px-4 py-3 text-left text-sm">Amount</th>
              </tr>
            </thead>
            <tbody>
              {/* Earnings fields */}
              {["basicSalary", "hra", "telephoneReimbursement", "bonus", "lta", "specialAllowances"].map((field) => (
                <tr key={field} className="hover:bg-gray-50">
                  <td className="border px-4 py-3 text-sm">{field.replace(/([A-Z])/g, ' $1').toUpperCase()}:</td>
                  <td className="border px-4 py-3 text-sm">
                    <input
                      id={field}
                      type="number"
                      {...register(field as keyof SalarySlipFields)}
                      className="w-full border px-3 py-2 rounded-md text-sm"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td className="font-bold border px-4 py-3 text-sm">Total Earnings:</td>
                <td className="border px-4 py-3 text-sm">
                  <input
                    id="totalEarnings"
                    type="number"
                    value={calculateTotalEarnings()}
                    disabled
                    className="w-full border px-3 py-2 rounded-md bg-gray-100 text-sm"
                  />
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        {/* Deductions Table */}
        <div className="mt-6">
          <h2 className="font-bold text-lg mb-2">Deductions</h2>
          <table className="w-full max-w-full mx-auto table-auto border-collapse border border-deepblue rounded-md shadow-sm">
            <thead className="bg-gray-100">
              <tr>
                <th className="border bg-deepblue text-white px-4 py-2 text-left">Component</th>
                <th className="border bg-deepblue text-white px-4 py-2 text-left">Amount</th>
              </tr>
            </thead>
            <tbody>
              {/* Deductions fields */}
              {["incomeTax", "providentFund", "professionalTax"].map((field) => (
                <tr key={field} className="hover:bg-gray-50">
                  <td className="border px-4 py-2">{field.replace(/([A-Z])/g, ' $1').toUpperCase()}:</td>
                  <td className="border px-4 py-2">
                    <input
                      id={field}
                      type="number"
                      {...register(field as keyof SalarySlipFields)}
                      className="w-full border px-4 py-2 rounded-md"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td className="font-bold border px-4 py-2">Total Deductions:</td>
                <td className="border px-4 py-2">
                  <input
                    id="totalDeductions"
                    type="number"
                    value={calculateTotalDeductions()}
                    disabled
                    className="w-full border px-4 py-2 rounded-md bg-gray-100"
                  />
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        {/* Net Salary Calculation */}
        <div className="mt-4">
          <div className="font-bold text-lg mb-2">Net Payment For the month</div>
          <div className="border px-4 py-2 rounded-md">
            <input
              id="netSalary"
              type="number"
              value={calculateNetSalary()}
              disabled
              className="w-full border px-3 py-2 rounded-md bg-gray-100 text-sm"
            />
          </div>
        </div>

        {/* Submit Button */}
        <div className="mt-8 text-right">
          <button
            type="submit"
            className="ml-2 md:ml-4 bg-gradient-to-r from-blue-900 to-deepblue hover:bg-gradient-to-r hover:from-green-900 hover:to-parrotgreen text-white px-2 py-1 md:px-6 md:py-4 rounded-lg md:rounded-xl text-sm md:text-base transition duration-200"
          >
            Submit Salary Slip
          </button>
        </div>
        <div className="mt-10 text-center text-sm text-gray-600">
        <hr className="border-t-2 border-gray-300 w-1/2 mx-auto mb-4" />
        <p className="italic">This is a system-generated payslip and does not require a signature.</p>
        </div>
      </form>
    </div>
  );
};

const SalarySlipAddPage = () => {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <SalarySlipPage />
    </Suspense>
  );
};

export default SalarySlipAddPage;
