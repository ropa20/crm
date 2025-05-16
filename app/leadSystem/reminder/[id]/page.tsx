// @ts-nocheck

"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import axios from "axios";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faPhone, faEdit } from "@fortawesome/free-solid-svg-icons";
import { formatDateTime } from "@/app/utils/helperFunc";
import CallModal from "@/app/components/callModal";
import apiClient from "@/app/utils/apiClient";

const LeadViewPage = () => {
  const params = useParams();
  const router = useRouter();
  const { id } = params;
  
  const [lead, setLead] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showCallModal, setShowCallModal] = useState<boolean>(false);

  const fetchLead = async () => {
    try {
      const response = await apiClient.get(`/api/leads/student-leads?id=${id}`);
      if (response.data) {
        setLead(response.data);
      } else {
        setError("Lead not found");
      }
    } catch (err) {
      setError("Error fetching lead");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!id) return;
    fetchLead();
  }, [id]);

  const handleCalling = async () => {
    if (lead) {
      const now = new Date();
      const istDate = new Date(now.getTime() + 5.5 * 60 * 60 * 1000);
      const updatedCalledAt = Array.isArray(lead.calledAt)
        ? [istDate.toISOString(),...lead.calledAt]
        : [istDate.toISOString()];
      const payload = {
        ...lead,
        calledAt: updatedCalledAt,
      };
      try {
        const response = await apiClient.put(
          `/api/leads/student-leads?id=${lead._id}`,
          payload
        );
        const phoneNumber = lead.phoneNumber;
        console.log("Dialing:", phoneNumber);
        window.open(`tel:${phoneNumber}`);
        if (response.status === 200) {
          fetchLead()
        }
      } catch (error) {
        console.error("Error updating status:", error);
      }
    }
  };
  const openCallModal = () => {
    setShowCallModal(true);
  };
  if (loading) return <p className="text-gray-500 text-center text-lg">Loading...</p>;
  if (error) return <p className="text-red-500 text-center text-lg">{error}</p>;

  return (
    <div className="container mx-auto p-8">
        <button
            className="text-blue-500 underline hover:text-deepblue cursor-pointer"
            onClick={() => {
            router.push("/leadSystem/reminder");
            }}
        >
            Back
        </button>
      <div className="bg-white shadow-lg rounded-lg p-6 mt-10">
        <div className="flex float-right justify-between items-center">
          <button 
            className="p-2 px-4 bg-deepblue text-white rounded-lg hover:bg-green-700 transition"
            onClick={() => router.push(`/leadSystem/reminder/edit?id=${id}`)}
          >
            <FontAwesomeIcon icon={faEdit} className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-10 space-y-2">
          <p className="text-lg"><strong>Name:</strong> {lead?.name}</p>
          <p><strong>Email:</strong> {lead?.email || "N/A"}</p>
          <p><strong>Phone:</strong> {lead?.phoneNumber || "N/A"}</p>
          <p><strong>Looking for:</strong> {lead?.course || "N/A"}</p>
          <p><strong>Status:</strong> {lead?.status || "N/A"}</p>
          <p><strong>Category:</strong> {lead?.leadCategory}</p>
          <p><strong>Address:</strong> {lead?.address || "N/A"}</p>
          <p>
            <strong>Assigned To:</strong> {lead?.to?.name || "N/A"} 
            <span className="text-sm text-gray-500">
              {lead?.to?.assignedAt ? ` (Assigned At: ${formatDateTime(lead.to.assignedAt)})` : "N/A"}
            </span>
          </p>
          {lead?.calledAt && (
            <p className="text-green-600 text-sm">
              Last Called: {formatDateTime(lead?.calledAt?.[0])}
            </p>
          )}
        </div>
        <h3 className="text-xl font-semibold mt-6">Call History</h3>
        {(lead?.calledAt?.length === 0 || !lead?.calledAt) ? (
          <p className="text-gray-500">No call history found.</p>
        ) : (
          <ul className="mt-2">
            {lead?.calledAt?.map((call, index) => (
              <li key={index} className="p-1">
                Call {index + 1}. : <span className="font-medium">{formatDateTime(call)}</span>
              </li>
            ))}
          </ul>
        )}
        <h3 className="text-xl font-semibold mt-6">Remarks</h3>
        {(lead?.reminders?.length === 0 || !lead?.remark) ? (
          <p className="text-gray-500">No remarks found.</p>
        ) : (
          <ul className="mt-2">
            {lead?.remark?.map((remark, index) => (
              <li key={index} className="p-1">
                Remark {index + 1}. : <span className="font-medium">{remark}</span>
              </li>
            ))}
          </ul>
        )}
        <button 
          className="mt-4 w-full bg-green-600 text-white py-2 rounded-lg flex items-center justify-center gap-2 hover:bg-green-700 transition"
          onClick={openCallModal}
        >
          <FontAwesomeIcon icon={faPhone} />
          Call Now
        </button>

        <h3 className="text-xl font-semibold mt-6">Reminders</h3>
        {lead?.reminders?.length === 0 ? (
          <p className="text-gray-500">No reminders found.</p>
        ) : (
          <ul className="mt-2 space-y-2">
            {lead?.reminders?.map((reminder) => (
              <li key={reminder._id} className="p-4 border rounded-lg bg-gray-50">
                <p className="font-medium">{reminder.message}</p>
                <p className="text-sm text-gray-600">
                  Time: {(() => {
                        const [datePart, timePart] = reminder.time.split("T");
                        const formattedDate = datePart.split("-").reverse().join("-");
                        return `${formattedDate}, ${timePart}`;
                      })()}
                </p>
                <p
                  className={`text-sm font-semibold ${
                    reminder.notified ? "text-green-600" : "text-yellow-600"
                  }`}
                >
                  {reminder.notified ? "Notified" : "Pending"}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
        <CallModal
          show={showCallModal}
          onClose={() => setShowCallModal(false)}
          onCall={handleCalling}
          contact={lead}
        />
    </div>
  );
};

export default LeadViewPage;
