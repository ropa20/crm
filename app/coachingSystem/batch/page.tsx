"use client";
import { useEffect, useState } from "react";
import Table from "../../components/table";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faTrashCan,
  faEnvelopeCircleCheck,
} from "@fortawesome/free-solid-svg-icons";
import DeleteModal from "../../components/deletemodel";
import RouteGuard from "../../components/routegaurd";
import { checkButtonVisibility } from "../../utils/helperFunc";
import { usePermissions } from "../../contexts/permissionContext";
import Loader from "../../components/loader";
import apiClient from "../../utils/apiClient";

import { welcomeEmail } from "@/app/email/welcomeEmail";
import { courseLaunchTemplate } from "@/app/email/courseLaunchTemplate";
import { referralInvitationTemplate } from "@/app/email/referralInvitationTemplate";
import { newsletterOfferTemplate } from "@/app/email/newsletterOfferTemplate";
import { abandonedEnrollmentTemplate } from "@/app/email/abandonedEnrollmentTemplate";
import { reengagementTemplate } from "@/app/email/reengagementTemplate";
import { promotionalCampaignTemplate } from "@/app/email/promotionalCampaignTemplate";

const columns = [
  { header: "Batch Name", accessor: "name" },
  { header: "Class Type", accessor: "classType" },
  { header: "Capacity", accessor: "capacity" },
];

const BatchPage = () => {
  const router = useRouter();
  const { permissions } = usePermissions();

  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [showModal, setShowModal] = useState<boolean>(false);

  // email state
  const [selectedTemplate, setSelectedTemplate] = useState<string>("courseLaunch");
  const [selectedBatches, setSelectedBatches] = useState<string[]>([]);
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [sending, setSending] = useState(false);

  const fetchBatches = async () => {
    setLoading(true);
    try {
      const response = await apiClient.get("/api/batch");
      setData(response.data);
    } catch (error) {
      console.error("Error fetching batch:", error);
      setError("Failed to load batch.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBatches();
  }, []);

  const handleView = (item: any) => {
    router.push(`/coachingSystem/batch/${item._id}`);
  };

  const handleDelete = async () => {
    if (selectedItem) {
      try {
        await apiClient.delete(`/api/batch?id=${selectedItem._id}`);// Make DELETE request with ID
        setData((prev) => prev.filter((item) => item._id !== selectedItem._id));// Remove from state
        setShowModal(false);// Close modal
      } catch (error) {
        console.error("Error deleting batch:", error);
      }
    }
  };

  const openDeleteModal = (item: any) => {
    setSelectedItem(item);// Set the selected visit for deletion
    setShowModal(true);// Show modal
  };

  const pickTemplateHtml = (templateKey: string, batchName: string) => {
    const name = batchName || "Student";
    switch (templateKey) {
      case "welcome":
        return welcomeEmail(name);
      case "courseLaunch":
        return courseLaunchTemplate(name);
      case "referralInvite":
        return referralInvitationTemplate(name);
      case "newsletter":
        return newsletterOfferTemplate(name);
      case "abandonedCart":
        return abandonedEnrollmentTemplate(name);
      case "reengagement":
        return reengagementTemplate(name);
      case "promoCampaign":
        return promotionalCampaignTemplate(name);
      default:
        return newsletterOfferTemplate(name);
    }
  };

  // single batch -> all its students
  const handleSendEmail = async (batch: any) => {
    try {
      setSending(true);
      const html = pickTemplateHtml(selectedTemplate, batch.name);

      await apiClient.post("/api/email", {
        batchId: batch._id, // backend will find students with this batchId in their batches.id
        subject: `Update for batch ${batch.name}`,
        html,
      });

      alert(`Email triggered for batch ${batch.name}`);
    } catch (err: any) {
      console.error("Batch email failed:", err);
      alert(err.response?.data?.error || "Failed to send batch email");
    } finally {
      setSending(false);
    }
  };

  // bulk selection helpers
  const toggleSelectBatch = (id: string) => {
    setSelectedBatches((prev) =>
      prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]
    );
  };

  const selectAllOnPage = () => {
    const idsOnPage = data.map((b) => b._id);
    setSelectedBatches(idsOnPage);
  };

  const clearAllSelection = () => setSelectedBatches([]);

  const isAllSelectedOnPage = () =>
    data.length > 0 && data.every((b) => selectedBatches.includes(b._id));

  // bulk email to selected batches
  const sendBulkEmails = async () => {
    if (!selectedBatches.length) {
      alert("Select at least one batch.");
      return;
    }

    try {
      setSending(true);

      const sendPromises = selectedBatches.map(async (batchId) => {
        try {
          const res = await apiClient.get(`/api/batch?id=${batchId}`);
          const batch = res.data?.batch || res.data;

          const html = pickTemplateHtml(selectedTemplate, batch?.name || "Student");

          await apiClient.post("/api/email", {
            batchId,
            subject: `Update for batch ${batch?.name || ""}`,
            html,
          });

          return { batchId, status: "fulfilled" };
        } catch (e: any) {
          return { batchId, status: "rejected", error: e?.message || String(e) };
        }
      });

      const results = await Promise.all(sendPromises);
      const succeeded = results.filter((r: any) => r.status === "fulfilled");
      const failed = results.filter((r: any) => r.status === "rejected");

      alert(
        `Bulk email complete — succeeded: ${succeeded.length}, failed: ${failed.length}`
      );
      if (failed.length) console.error("Bulk batch failures:", failed);

      setShowBulkModal(false);
      setSelectedBatches([]);
    } catch (err) {
      console.error("Bulk batch send error:", err);
      alert("Bulk send failed.");
    } finally {
      setSending(false);
    }
  };

  const renderActions = (item: any) => (
    <div className="flex items-center gap-2">
      {/* checkbox for bulk */}
      <input
        type="checkbox"
        className="h-4 w-4"
        checked={selectedBatches.includes(item._id)}
        onChange={() => toggleSelectBatch(item._id)}
        title="Select batch for bulk email"
      />
      {/* send email */}
      <button
        className="h-5 w-5 text-deepblue"
        onClick={() => handleSendEmail(item)}
        title="Send email to this batch"
      >
        <FontAwesomeIcon icon={faEnvelopeCircleCheck} />
      </button>
      {/* delete */}
      {checkButtonVisibility(permissions, "batch", "delete") && (
        <button
          className="h-5 w-5 text-bloodred"
          onClick={() => openDeleteModal(item)}
        >
          <FontAwesomeIcon icon={faTrashCan} />
        </button>
      )}
    </div>
  );

  if (loading && !data.length) return <Loader />;

  return (
    <RouteGuard requiredPermission="batch">
      <div className="container">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between px-4 mt-10 gap-4">
          <div className="md:text-3xl text-lg text-deepblue">Batch</div>

          <div className="flex flex-wrap items-center gap-3 w-full md:w-auto justify-end pr-2 md:pr-4">
            {/* template selector */}
            <select
              className="border rounded-lg p-2 text-xs md:text-sm"
              value={selectedTemplate}
              onChange={(e) => setSelectedTemplate(e.target.value)}
            >
              <option value="courseLaunch">Course Launch</option>
              <option value="welcome">Welcome Email</option>
              <option value="referralInvite">Referral Invite</option>
              <option value="newsletter">Newsletter / Offers</option>
              <option value="abandonedCart">Abandoned Enrollment</option>
              <option value="reengagement">Re-engagement</option>
              <option value="promoCampaign">Promotional Campaign</option>
            </select>

            {/* select all */}
            <label className="flex items-center gap-1 text-xs md:text-sm">
              <input
                type="checkbox"
                className="h-4 w-4"
                checked={isAllSelectedOnPage()}
                onChange={() =>
                  isAllSelectedOnPage() ? clearAllSelection() : selectAllOnPage()
                }
              />
              <span>Select all (page)</span>
            </label>

            {/* bulk button */}
            <button
              onClick={() => setShowBulkModal(true)}
              disabled={!selectedBatches.length}
              className={`px-3 py-2 rounded-lg text-white text-xs md:text-sm ${
                !selectedBatches.length
                  ? "bg-gray-400 cursor-not-allowed"
                  : "bg-deepblue hover:bg-naranga"
              }`}
            >
              Bulk Email ({selectedBatches.length})
            </button>

            {/* add batch */}
            {checkButtonVisibility(permissions, "batch", "add") && (
              <Link
                href={`/coachingSystem/batch/add`}
                className="ml-2 md:ml-4 bg-gradient-to-r from-blue-900 to-deepblue hover:bg-gradient-to-r hover:from-green-900 hover:to-parrotgreen text-white px-2 py-1 md:px-6 md:py-3 rounded-lg md:rounded-xl text-sm md:text-base transition duration-200"
              >
                + Add Batch
              </Link>
            )}
          </div>
        </div>

        {error && (
          <p className="text-red-600 text-sm mt-4 px-4">{error}</p>
        )}

        <div className="my-10 px-2">
          <Table
            data={data}
            columns={columns}
            actions={renderActions}
            handleView={handleView}
          />
        </div>

        <DeleteModal
          show={showModal}
          onClose={() => setShowModal(false)}
          onDelete={handleDelete}
        />

        {/* bulk modal */}
        {showBulkModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white p-6 rounded-xl w-full max-w-md">
              <h2 className="text-lg font-bold text-deepblue mb-3">
                Send Bulk Email to Batches
              </h2>
              <p className="text-sm text-gray-700 mb-4">
                Selected batches:{" "}
                <strong className="text-deepblue">
                  {selectedBatches.length}
                </strong>
              </p>
              <p className="text-xs text-gray-600 mb-6">
                Template: <strong>{selectedTemplate}</strong>
              </p>

              <div className="flex justify-end gap-3">
                <button
                  onClick={() => setShowBulkModal(false)}
                  className="px-4 py-2 border rounded-lg text-xs md:text-sm"
                >
                  Cancel
                </button>
                <button
                  onClick={sendBulkEmails}
                  disabled={sending}
                  className="px-4 py-2 bg-deepblue text-white rounded-lg text-xs md:text-sm disabled:opacity-50"
                >
                  {sending ? "Sending..." : "Send Emails"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </RouteGuard>
  );
};

export default BatchPage;
