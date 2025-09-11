"use client";
import { useEffect, useState } from "react";
import axios from "axios";
import { useParams, useRouter } from "next/navigation";
import Loader from "@/app/components/loader";

interface Application {
  _id: string;
  userId: string;
  serviceName: string;
  serviceId: string;
  formSubmitted: boolean;
  formData: Record<string, any> | null;
  formSchemaVersion: string | null;
  payment: {
    status: string;
    transactionId: string;
    amount: number;
    paidAt: string;
    merchantOrderId: string;
    phonepeOrderId: string;
  };
  status: string;
  metadata: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

export default function ApplicationView() {
  const { id } = useParams();
  const router = useRouter();
  const [application, setApplication] = useState<Application | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchApplication() {
      try {
        const res = await axios.get(`/api/application?id=${id}`);
        setApplication(res.data);
      } catch (error) {
        console.error("Error fetching application:", error);
      } finally {
        setLoading(false);
      }
    }
    if (id) fetchApplication();
  }, [id]);

  const handleEdit = (item: Application) => {
    router.push(`/leadSystem/application/${id}/edit`);
  };

  if (loading) {
    return (
      <div className="flex h-[80vh] w-full items-center justify-center">
        <Loader />
      </div>
    );
  }

  if (!application) {
    return <p className="text-center text-gray-600">No application found.</p>;
  }

  return (
    <div className="container mx-auto px-4 py-10">
      {/* Back and Edit Button */}
      <div className="flex justify-between mx-10">
        <button onClick={() => router.back()} className="mb-6 text-deepblue">
          ← Back
        </button>
        <button
          onClick={() => handleEdit(application)}
          className="mb-6 text-deepblue underline"
        >
          ✎ Edit
        </button>
      </div>

      {/* Header */}
      <h1 className="mb-8 text-4xl font-extrabold text-gray-900">
        Application Overview
      </h1>

      {/* Application Info */}
      <div className="mb-8 rounded-2xl border border-gray-200 bg-white shadow-xl p-6 hover:shadow-2xl transition">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-gray-800">
            {application.serviceName}
          </h2>
          <span
            className={`px-4 py-1.5 rounded-full text-sm font-semibold tracking-wide shadow-sm ${
              application.status === "SUBMITTED"
                ? "bg-green-500 text-white"
                : "bg-yellow-500 text-white"
            }`}
          >
            {application.status}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-3 gap-x-6 text-gray-700">
          <p>
            <span className="font-medium text-gray-900">Application ID:</span>{" "}
            {application._id}
          </p>
          <p>
            <span className="font-medium text-gray-900">User ID:</span>{" "}
            {application.userId}
          </p>
          <p>
            <span className="font-medium text-gray-900">Service ID:</span>{" "}
            {application.serviceId}
          </p>
          <p>
            <span className="font-medium text-gray-900">Form Submitted:</span>{" "}
            {application.formSubmitted ? "✅ Yes" : "❌ No"}
          </p>
          <p>
            <span className="font-medium text-gray-900">Created At:</span>{" "}
            {new Date(application.createdAt).toLocaleString()}
          </p>
          <p>
            <span className="font-medium text-gray-900">Updated At:</span>{" "}
            {new Date(application.updatedAt).toLocaleString()}
          </p>
        </div>
      </div>

      {/* Payment Details */}
      <div className="mb-8 rounded-2xl border border-gray-200 bg-gradient-to-r from-indigo-50 to-purple-50 shadow-xl p-6 hover:shadow-2xl transition">
        <h3 className="text-xl font-bold text-gray-800 mb-4 border-b pb-2">
          💳 Payment Details
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-3 gap-x-6 text-gray-700">
          <p>
            <span className="font-medium text-gray-900">Status:</span>{" "}
            {application.payment.status}
          </p>
          <p>
            <span className="font-medium text-gray-900">Amount:</span> ₹
            {application.payment.amount}
          </p>
          <p>
            <span className="font-medium text-gray-900">Transaction ID:</span>{" "}
            {application.payment.transactionId}
          </p>
          <p>
            <span className="font-medium text-gray-900">
              Merchant Order ID:
            </span>{" "}
            {application.payment.merchantOrderId}
          </p>
          <p>
            <span className="font-medium text-gray-900">PhonePe Order ID:</span>{" "}
            {application.payment.phonepeOrderId}
          </p>
          <p>
            <span className="font-medium text-gray-900">Paid At:</span>{" "}
            {new Date(application.payment.paidAt).toLocaleString()}
          </p>
        </div>
      </div>

      {/* Form Data */}
      <div className="rounded-2xl border border-gray-200 bg-white shadow-xl p-6 hover:shadow-2xl transition">
        <h3 className="text-xl font-bold text-gray-800 mb-4 border-b pb-2">
          📝 Form Data
        </h3>
        {application.formData ? (
          <div className="bg-gray-50 rounded-lg p-4 border border-gray-200 overflow-x-auto">
            <table className="min-w-full text-sm text-gray-700">
              <tbody>
                {Object.entries(application.formData).map(([key, value]) => (
                  <tr key={key} className="border-b hover:bg-gray-100">
                    <td className="py-2 pr-6 font-semibold text-gray-800">
                      {key}
                    </td>
                    <td className="py-2">
                      {typeof value === "object"
                        ? JSON.stringify(value, null, 2)
                        : String(value)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-gray-600 italic">No form data available</p>
        )}
      </div>
    </div>
  );
}
