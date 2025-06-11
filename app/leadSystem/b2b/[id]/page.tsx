// app/leadSystem/b2b/[id]/page.tsx
"use client";
import React, { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import apiClient from "@/app/utils/apiClient";
import Loader from "@/app/components/loader";
import View from "@/app/components/view";
import { checkButtonVisibility } from "@/app/utils/helperFunc";
import { usePermissions } from "@/app/contexts/permissionContext";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faEdit } from "@fortawesome/free-solid-svg-icons";

interface BusinessData {
  _id: string;
  basic: Record<string, any>;
  address?: Record<string, any>;
  details?: Record<string, any>;
  paymentInfo?: Record<string, any>;
  documentation?: Record<string, any>;
  remark?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

const BusinessViewPage: React.FC = () => {
  const { id } = useParams();
  const router = useRouter();
  const { permissions } = usePermissions();
  
  const [selectedItem, setSelectedItem] = useState<BusinessData | null>(null);
  const [loading, setLoading] = useState(true);

  const businessFields = [
    { label: "Business Type", value: "basic.businessType" },
    { label: "Institution Name", value: "basic.institutionName" },
    { label: "Contact Person", value: "basic.contactPersonName" },
    { label: "Designation", value: "basic.designation" },
    { label: "Email", value: "basic.emailAddress" },
    { label: "Phone Number", value: "basic.phoneNumber" },
    { label: "Alternate Phone", value: "basic.alternatePhoneNumber" },
    { label: "Website", value: "basic.website" },
    { label: "Country", value: "address.country" },
    { label: "State", value: "address.state" },
    { label: "City", value: "address.city" },
    { label: "Pincode", value: "address.pincode" },
    { label: "Full Address", value: "address.fullAddress" },
    { label: "Google Map Link", value: "address.googleMapLink" },
    { label: "Nature of Partnership", value: "details.natureOfPartnership" },
    { label: "Services Agreed", value: "details.servicesAgreedUpon" },
    { label: "Start Date", value: "details.agreementStartDate", type: "date" },
    { label: "End Date", value: "details.agreementEndDate", type: "date" },
    { label: "Status", value: "details.partnershipStatus" },
    { label: "Commission Type", value: "paymentInfo.commissionType" },
    { label: "Commission Rate", value: "paymentInfo.commissionRateOrAmount" },
    { label: "Payment Terms", value: "paymentInfo.paymentTerms" },
    { label: "Bank Name", value: "paymentInfo.bankName" },
    { label: "Account Holder", value: "paymentInfo.accountHolderName" },
    { label: "Account Number", value: "paymentInfo.accountNumber" },
    { label: "IFSC Code", value: "paymentInfo.ifscCode" },
    { label: "UPI ID", value: "paymentInfo.upiId" },
    { label: "MOU/Agreement", value: "documentation.mouAgreement", type: "file" },
    { label: "ID Proof", value: "documentation.idProof", type: "file" },
    { label: "Partner Logo", value: "documentation.partnerLogo", type: "file" },
    { label: "Relationship Manager", value: "remarks.relationshipManager" },
    { label: "Last Interaction", value: "remarks.dateOfLastInteraction", type: "date" },
    { label: "Next Follow-up", value: "remarks.nextFollowUpDate", type: "date" },
    { label: "Remarks", value: "remarks.remarksOrNotes" },
    { label: "Reminders", value: "remarks.reminders", type: "array" },
  ];

  const fetchBusiness = async (id: string) => {
    setLoading(true);
    try {
      const response = await apiClient.get(`/api/business?id=${id}`);
      setSelectedItem(response.data);
    } catch (error) {
      console.error("Error fetching business:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (id) fetchBusiness(id as string);
  }, [id]);

  const handleEdit = () => {
    if (!selectedItem) return;
    setLoading(true);
    router.push(`/leadSystem/b2b/add?id=${selectedItem._id}`);
    setLoading(false);
  };
  if (loading) return <Loader />;

  return (
    <div className="container">
      <div className="flex justify-between">
        <button
          className="text-blue-500 underline hover:text-deepblue cursor-pointer mb-4"
          onClick={() => router.push("/leadSystem/b2b")}
        >
          Back
        </button>
        {checkButtonVisibility(permissions, "b2b", "edit") && (
          <button
            onClick={handleEdit}
            className="text-deepblue px-4 py-2 rounded hover:bg-blue-800 mt-4 underline"
          >
            Edit <FontAwesomeIcon icon={faEdit}/>
          </button>
        )}
      </div>

      {selectedItem ? (
        //@ts-ignore
        <View item={selectedItem} fields={businessFields} />
      ) : (
        <p>No business record found</p>
      )}
    </div>
  );
};

export default BusinessViewPage;
