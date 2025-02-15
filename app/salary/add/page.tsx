"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import axios from "axios";
import { useForm, useFieldArray, Controller } from "react-hook-form";

import Loader from "@/app/components/loader";


interface SalarySlipFields {
  _id: any;
  employeeName: string;
  employeeId: string;
  gender: string;
  designation: string;
  dob: string;
  doj: string;
  department: string;
  location: string;
  lop:string;
  bankName: string;
  bankAccountNumber: string;
  ifsc:string;
  pan: string;
  basicSalary: string;
  hra: string;
  telephoneReimbursement: string;
  bonus: string;
  lta: string;
  specialAllowancePetrolAllowance: string;  
  incentive: string; 
  deductions: string;
  incomeTax: string;
  providentFund: string;
  professionalTax: string;
  netSalary: string;
  salaryDate: string;
}
interface Employee {
  bankField: any;
  earning: any;
  tax: any;
  basicField: any;
  _id: string;
  name: string;
  designation: string;
  bankName: string;
  bankAccountNumber: string;
  ifsc: string;
  pan: string;
}

const SalarySlipPage = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const id = searchParams.get("id");
  const [initialData, setInitialData] = useState<SalarySlipFields | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [employees, setEmployees] = useState<Employee[]>([]); // Store employees list
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);
  
  // React Hook Form setup without validation
  const { register, control, handleSubmit, reset, setValue, formState: { errors }, watch } = useForm<SalarySlipFields>({
    defaultValues: {
    },
  });
  const { fields, append, remove } = useFieldArray({
    control,
    name: "components",
  });

  useEffect(() => {
    const fetchEmployees = async () => {
      try {
        const response = await axios.get("/api/employees"); // Your employee API endpoint
        setEmployees(response.data); // Set the fetched employee data
      } catch (error) {
        console.error("Error fetching employees:", error);
      }
    };
    fetchEmployees();
  }, []);
  // Fetch initial data for editing an existing salary slip
  useEffect(() => {
    const fetchSalarySlipData = async () => {
      if (id) {
        setLoading(true);
        try {
          const response = await axios.get(`/api/salary?id=${id}`);
          const data = response?.data;
          setInitialData(data);
          setValue("employeeId", data?.employeeId);
          setValue("employeeName", data?.employeeName);
          setValue("dob", formatDate(data?.dob));
          setValue("gender", data?.gender);
          setValue("doj", formatDate(data?.doj));
          setValue("salaryDate", data?.salaryDate);
          setValue("lop", data?.lop);
          setValue("designation", data?.designation);
          setValue("bankName", data?.bankName);
          setValue("bankAccountNumber", data?.bankAccountNumber);
          setValue("ifsc", data?.ifsc);
          setValue("pan", data?.pan);
          setValue("department", data?.department);
          setValue("location", data?.location);
          setValue("basicSalary", data?.basicSalary);
          setValue("bonus", data?.bonus);
          setValue("hra", data?.hra);
          setValue("telephoneReimbursement", data?.telephoneReimbursement);
          setValue("lta", data?.lta);
          setValue("specialAllowancePetrolAllowance", data?.specialAllowancePetrolAllowance);
          setValue("incentive", data?.incentive);
          setValue("incomeTax", data?.incomeTax);
          setValue("providentFund", data?.providentFund);
          setValue("professionalTax", data?.professionalTax);
        } catch (error) {
          console.error("Error fetching salary slip data:", error);
        } finally {
          setLoading(false);
        }
      }
    };
    fetchSalarySlipData();
  }, [id]);

  const handleEmployeeChange = (employeeId: string) => {
    const employee = employees.find((emp) => emp._id === employeeId);
    if (employee) {
      setSelectedEmployee(employee);
      setValue("employeeId", employee.basicField?.empId || ""); // Assign empty string if undefined
            setValue("employeeName", employee.basicField?.name || "");
            setValue("designation", employee.basicField?.jobRole || "");
            setValue("gender", employee.basicField?.gender || "");
            setValue("dob", formatDate(employee.basicField?.dob));
            setValue("doj", formatDate(employee.basicField?.doj));
            setValue("bankName", employee.bankField?.bankName || "");
            setValue("bankAccountNumber", employee.bankField?.bankAccountNumber || "");
            setValue("ifsc", employee.bankField?.ifscCode || "");
            setValue("pan", employee.basicField?.pan || "");
            setValue("department", employee.basicField?.department || "");
            setValue("location", employee.basicField?.jobLocation || "");
            setValue("basicSalary", employee.earning?.basicSalary || "");
            setValue("bonus", employee.earning?.bonus || "");
            setValue("hra", employee.earning?.hra || "");
            setValue("telephoneReimbursement", employee.earning?.telephoneReimbursement || "");
            setValue("lta", employee.earning?.lta || "");
            setValue("specialAllowancePetrolAllowance", employee.earning?.specialAllowancePetrolAllowance || "");
            setValue("incentive", employee.earning?.incentive || "");
            setValue("incomeTax", employee.tax?.incomeTax || "");
            setValue("providentFund", employee.tax?.providentFund || "");
            setValue("professionalTax", employee.tax?.professionalTax || "");

        }
    };

      // Date formatting function - moved outside useEffect for reusability
      const formatDate = (dateString: string | undefined): string => {
        if (!dateString) return '';

        try {
            const date = new Date(dateString);
            const day = String(date.getDate()).padStart(2, '0');
            const month = String(date.getMonth() + 1).padStart(2, '0');
            const year = date.getFullYear();
            return `${day}/${month}/${year}`;
        } catch (error) {
            console.error("Invalid date format:", dateString);
            return ''; // Or handle invalid date as needed
        }
    };

    if (loading) {
        return < Loader / > ;
    }


    const salaryDate = watch("salaryDate"); // Watch the salaryDate field

    // Calculate Total Earnings, Total Deductions, and Net Salary
    const calculateTotalEarnings = () => {
        // Define the earnings fields explicitly
        const earningsFields: Array < keyof SalarySlipFields > = [
            "basicSalary",
            "hra",
            "telephoneReimbursement",
            "bonus",
            "lta",
            "specialAllowancePetrolAllowance",
            "incentive",
        ];

        return earningsFields.reduce((total, field) => {
            const value = watch(field) || 0;
            return total + Number(value);
        }, 0);
    };

    const calculateTotalDeductions = () => {
        // Define the deductions fields explicitly
        const deductionsFields: Array < keyof SalarySlipFields > = [
            "incomeTax",
            "providentFund",
            "professionalTax",
            "lop" //deducting lop
        ];

        return deductionsFields.reduce((total, field) => {
            const value = watch(field) || 0;
            return total + Number(value);
        }, 0);
    };

    const calculateNetSalary = () => {
        const totalEarnings = calculateTotalEarnings();
        const totalDeductions = calculateTotalDeductions();
        return (totalEarnings - totalDeductions);
    };

    // Form submit handler
    const handleFormSubmit = async (data: SalarySlipFields) => {
        try {

            const method = initialData ? "PUT" : "POST"; // Use PUT for editing and POST for adding
            const url = initialData ? `/api/salary?id=${id}` : "/api/salary";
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
                //@ts-ignore
                router.push(`/salary/${result?.id}`); // Redirect after successful submission 
            }
        } catch (error) {
            console.error("Error submitting form:", error);
        }
    };

    // Employee Dropdown for selecting by email
    const employeeEmailOptions = employees.map((employee) => ( <
        option key = {
            employee._id
        }
        value = {
            employee._id
        } > {
            employee.basicField?.email || "No Email"
        } </option>
        ));

        // Format the salary date into a readable "Month Year" format
        const formatSalaryDate = (dateString: string) => {
            if (!dateString) return "";
            const date = new Date(dateString);
            const month = date.toLocaleString('default', {
                month: 'long'
            });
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

        <div className="absolute inset-0 pointer-events-none opacity-20 flex justify-center items-center mt-34">
        <img
            src="/logo.png"
            alt="Watermark"
            className="w-4/6 h-auto sm:w-3/4 md:w-2/3 right-2 max-w-full max-h-full object-contain transform -translate-y-3/2 absolute top-1/2"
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
                    {salaryDate ? `(${formatSalaryDate(salaryDate)})` : "Select a Salary Date"}
                    </span>
                </p>
                </div>
            </div>

        {/* Employee Dropdown - Employee Details */}
        <div className="flex flex-col mt-2 border-deepblue">
            <p className="text-md font-bold text-deepblue">Employee Details</p>
            <div className="w-1/5">
                <select
                    id="employeeEmail"
                    onChange={(e) => handleEmployeeChange(e.target.value)}
                    className="w-full border px-3 py-2 rounded-md mt-2"
                >
                    <option value="">Select Employee by Email</option>
                    {employeeEmailOptions}
                </select>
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
            <label htmlFor="employeeId" className="font-bold">Employee ID:</label>
             <input
                 id="employeeId"
                 type="text"
                {...register("employeeId", { required: 'Employee ID is required' })} // Automatically populated via handleEmployeeChange
                 placeholder="Employee ID"
                  className="w-full border px-4 py-2 rounded-md mt-2"
                 readOnly
                />
               {errors.employeeId && (
                <span className="text-red-500">{errors.employeeId.message}</span>
               )}
            </div>
            <div>
                <label htmlFor="gender" className="font-bold">Gender:</label>
                <input
                  id="gender"
                  type="text"
                  {...register("gender", { required: 'Gender is required' })}
                  placeholder="Gender"
                  className="w-full border px-4 py-2 rounded-md mt-2"
                  readOnly
                />
                 {errors.gender && (
                <span className="text-red-500">{errors.gender.message}</span>
               )}
            </div>
            <div>
                <label htmlFor="dob" className="font-bold">D.O.B.:</label>
                <input
                  id="dob"
                  type="text"
                  {...register("dob", { required: 'Date of birth is required' })}
                  placeholder="DD:MM:YYYY"
                  className="w-full border px-4 py-2 rounded-md mt-2"
                  readOnly
                />
                 {errors.dob && (
                <span className="text-red-500">{errors.dob.message}</span>
               )}
            </div>
            <div>
                <label htmlFor="doj" className="font-bold">D.O.J.:</label>
                <input
                  id="doj"
                  type="text"
                  {...register("doj", { required: 'Date of joining is required' })}
                  placeholder="DD:MM:YYYY"
                  className="w-full border px-4 py-2 rounded-md mt-2"
                  readOnly
                />
               {errors.doj && (
                <span className="text-red-500">{errors.doj.message}</span>
               )}
            </div>
            <div>
                <label htmlFor="jobRole" className="font-bold">Designation:</label>
                <input
                  id="jobRole"
                  type="text"
                  {...register("designation", { required: 'Designation is required' })}
                  placeholder="Designation"
                  className="w-full border px-4 py-2 rounded-md mt-2"
                  readOnly
                />
                {errors.designation && (
                <span className="text-red-500">{errors.designation.message}</span>
               )}
            </div>
            <div>
                <label htmlFor="department" className="font-bold">Department:</label>
                <input
                  id="department"
                  type="text"
                  {...register("department", { required: 'Department is required' })}
                  placeholder="Department"
                  className="w-full border px-4 py-2 rounded-md mt-2"
                  readOnly
                />
                {errors.department && (
                <span className="text-red-500">{errors.department.message}</span>
               )}
            </div>
            <div>
                <label htmlFor="location" className="font-bold">Location:</label>
                <input
                  id="location"
                  type="text"
                  {...register("location", { required: 'Location is required' })}
                  placeholder="Location"
                  className="w-full border px-4 py-2 rounded-md mt-2"
                  readOnly
                />
                 {errors.location && (
                <span className="text-red-500">{errors.location.message}</span>
               )}
            </div>
            <div>
                <label htmlFor="lop" className="font-bold">Loss of pay ( LOP ) :
                </label>
                <input
                  id="lop"
                  type="text"
                  {...register("lop")}
                  placeholder="lop"
                  className="w-full border px-4 py-2 rounded-md mt-2"
                />
            </div>
            <div>
                <label htmlFor="salaryDate" className="font-bold">Salary Date:</label>
                <input
                  id="salaryDate"
                  type="date"
                  {...register("salaryDate",{ required: "salaryDate is required" })}
                  className="w-full border px-4 py-2 rounded-md mt-2"
                />
                       {errors.salaryDate && (
                <span className="text-red-500">{errors.salaryDate.message}</span>
              )}
            </div>
            </div>
            <div className="space-y-4">
            <div>
            <label htmlFor="employeeName" className="font-bold">Employee Name:</label>
              <input
                id="employeeName"
                type="text"
                {...register("employeeName", { required: 'Employee name is required' })}
                placeholder="Employee Name"
                className="w-full border px-4 py-2 rounded-md mt-2"
                readOnly
              />
                 {errors.employeeName && (
                <span className="text-red-500">{errors.employeeName.message}</span>
               )}
            </div>
      <div>
        <label htmlFor="bankName" className="font-bold">Bank Name:</label>
        <input
          id="bankName"
          type="text"
          {...register("bankName", { required: 'Bank name is required' })}
          placeholder="Bank Name"
          className="w-full border px-4 py-2 rounded-md mt-2"
          readOnly
        />
                {errors.bankName && (
                <span className="text-red-500">{errors.bankName.message}</span>
               )}
      </div>
      <div>
        <label htmlFor="bankAccountNumber" className="font-bold">Bank Account Number:</label>
        <input
          id="bankAccountNumber"
          type="number"
          {...register("bankAccountNumber", { required: 'Bank account number is required' })}
          placeholder="Bank Account Number"
          className="w-full border px-4 py-2 rounded-md mt-2"
          readOnly
        />
                      {errors.bankAccountNumber && (
                <span className="text-red-500">{errors.bankAccountNumber.message}</span>
               )}
      </div>
      <div>
        <label htmlFor="ifsc" className="font-bold">IFSC:</label>
        <input
          id="ifsc"
          type="text"
          {...register("ifsc", { required: 'IFSC code is required' })}
          placeholder="IFSC Code"
          className="w-full border px-4 py-2 rounded-md mt-2"
          readOnly
        />
                     {errors.ifsc && (
                <span className="text-red-500">{errors.ifsc.message}</span>
               )}
      </div>
      <div>
        <label htmlFor="PAN" className="font-bold">PAN:</label>
        <input
          id="PAN"
          type="text"
          {...register("pan", { required: 'PAN number is required' })}
          placeholder="PAN Number"
          className="w-full border px-4 py-2 rounded-md mt-2"
          readOnly
        />
                      {errors.pan && (
                <span className="text-red-500">{errors.pan.message}</span>
               )}
      </div>
        </div>
      </div>
    
      {/* Earnings Table */}
      <div className="mt-5">
        <h2 className="font-bold text-lg mb-2">Earnings</h2>
        <table className="w-3/4  left-4 mx-auto table-auto border-collapse border border-deepblue rounded-md shadow-sm">
          <thead className="bg-gray-100">
            <tr>
              <th className="border bg-deepblue text-white px-3 py-1 text-left text-sm">Component</th>
              <th className="border bg-deepblue text-white px-3 py-1 text-left text-sm">Amount</th>
            </tr>
          </thead>
          <tbody>
            {/* Earnings fields */}
            {["basicSalary", "hra", "telephoneReimbursement", "bonus", "lta", "specialAllowancePetrolAllowance", "incentive"].map((field) => (
        <tr key={field} className="hover:bg-gray-50 transition-colors">
          <td className="border px-3 py-1 text-sm">
            {field === "specialAllowancePetrolAllowance" ? "Special Allowance / Petrol Allowance" : field.replace(/([A-Z])/g, ' $1').toUpperCase()}:
          </td>
          <td className="border px-3 py-1 text-sm">
            <input
              id={field}
              type="text"
              {...register(field as keyof SalarySlipFields)}
              className="w-full border px-3 py-1 rounded-md text-sm"
            />
          </td>
        </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td className="font-bold border px-3 py-1 text-sm">Total Earnings:</td>
              <td className="border px-3 py-1 text-sm">
                <input
                  id="totalEarnings"
                  type="text"
                  value={calculateTotalEarnings()}
                  disabled
                  className="w-full border px-3 py-1 rounded-md bg-gray-100 text-sm"
                />
              </td>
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
            {/* Deductions fields */}
            {["incomeTax", "providentFund", "professionalTax"].map((field) => (
              <tr key={field} className="hover:bg-gray-50 transition-colors">
                <td className="border px-3 py-1 text-sm">{field.replace(/([A-Z])/g, ' $1').toUpperCase()}:</td>
                <td className="border px-3 py-1 text-sm">
                  <input
                    id={field}
                    type="text"
                    {...register(field as keyof SalarySlipFields)}
                    className="w-full border px-3 py-1 rounded-md"
                  />
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td className="font-bold border px-3 py-1 text-sm">Total Deductions:</td>
              <td className="border px-3 py-1 text-sm">
                <input
                  id="totalDeductions"
                  type="number"
                  value={calculateTotalDeductions()}
                  disabled
                  className="w-full border px-3 py-1 rounded-md bg-gray-100"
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