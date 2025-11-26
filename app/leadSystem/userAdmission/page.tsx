"use client";
import { useEffect, useState } from "react";
import axios from "axios";
import Table from "../../components/table";
import { useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faDatabase,
  faEdit,
  faEye,
  faTrashCan,
  faEnvelopeCircleCheck,
} from "@fortawesome/free-solid-svg-icons";
import DeleteModal from "../../components/deletemodel";
import RouteGuard from "../../components/routegaurd";
import { checkButtonVisibility } from "../../utils/helperFunc";
import { usePermissions } from "../../contexts/permissionContext";
import EmployeeListModal from "../../components/employeeModal";
import Loader from "../../components/loader";
import TaskModal from "../../components/createTaskModal";
import RemarkModal from "../../components/remarkModal";
import { useEmployeeContext } from "../../contexts/employeeContext";
import Pagination from "../../components/pagination";
import apiClient from "../../utils/apiClient";

// Email Templates
import { welcomeEmail } from "@/app/email/welcomeEmail";
import { courseLaunchTemplate } from "@/app/email/courseLaunchTemplate";
import { referralInvitationTemplate } from "@/app/email/referralInvitationTemplate";

import { newsletterOfferTemplate } from "@/app/email/newsletterOfferTemplate";
import {abandonedEnrollmentTemplate} from "@/app/email/abandonedEnrollmentTemplate";
import {reengagementTemplate} from "@/app/email/reengagementTemplate";
import {promotionalCampaignTemplate} from "@/app/email/promotionalCampaignTemplate";

const statuses = ["DONE", "PENDING", "PROGRESS"];

const options = [
  { value: "USER", label: "USERS" },
  { value: "ADMISSION", label: "ADMISSION ENQUIRIES" },
];

interface UserItem {
  _id: string;
  name: string;
  desc: string;
  priority: string;
  createdAt: string;
  status: string;
  employee?: {
    id: string;
    name?: string;
  };
  remark: any;
}

const UserPage = () => {
  const router = useRouter();
  const { permissions } = usePermissions();
  const { employeeId, employeeName, employeeEmail } = useEmployeeContext();
  const { role, resetPermissions, fetchPermissions, email } = usePermissions();

  const [user, setUser] = useState<UserItem[]>([]);
  const [userName, setUserName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [debounceTimeout, setDebounceTimeout] = useState<NodeJS.Timeout | null>(
    null
  );

  const [employees, setEmployees] = useState<any[]>([]);
  const [selectedEmployee, setSelectedEmployee] = useState();

  const [currentPage, setCurrentPage] = useState(1);
  const [pageLimit, setPageLimit] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [selectedStatus, setSelectedStatus] = useState("");

  // ⭐ NEW: Marketing email modal states
  const [showMarketingModal, setShowMarketingModal] = useState(false);
  const [selectedMarketingUser, setSelectedMarketingUser] = useState<any>(null);
  const [selectedTemplate, setSelectedTemplate] = useState("courseLaunch");

  useEffect(() => {
    fetchUser();
    fetchEmployees();
  }, []);

  useEffect(() => {
    fetchUser();
  }, [selectedStatus]);

  useEffect(() => {
    fetchUser(1, "", selectedEmployee);
  }, [selectedEmployee]);

  useEffect(() => {
    fetchUser(currentPage, "", selectedEmployee);
  }, [pageLimit]);

  const fetchEmployees = async () => {
    setLoading(true);
    try {
      const response = await apiClient.get(`/api/employees`);
      if (!response.data || !Array.isArray(response.data)) {
        throw new Error("Unexpected API response format");
      }

      const employeesData = response.data
        .map((employee: any) => {
          if (!employee.basicField?.email || !employee._id) return null;
          return {
            label: employee.basicField.email,
            value: employee._id,
          };
        })
        .filter(Boolean);

      setEmployees(employeesData);
    } catch (error: any) {
      setError(error.message || "Failed to fetch employees.");
    } finally {
      setLoading(false);
    }
  };

  const columns = [
    { header: "Name", accessor: "name", type: "text" },
    { header: "Mobile", accessor: "phoneNumber", type: "text" },
    { header: "Email", accessor: "email", type: "text" },
  ];

  const fetchUser = async (page = 1, search = "", empId = "") => {
    setLoading(true);
    try {
      const response = await apiClient.get(
        `/api/users?search=${search}&employeeId=${empId}&page=${page}&limit=${pageLimit}&status=${selectedStatus}`
      );
      setUser(response.data?.users);
      setTotalPages(response.data?.totalPages);
    } catch (err) {
      setError("Failed to load user.");
    } finally {
      setLoading(false);
    }
  };

  const handleSendEmail = async (item: any) => {
    try {
      setLoading(true);
      await apiClient.post("/api/email", {
        userId: item._id,
        subject: "Welcome to Our Platform!",
        html: welcomeEmail(item.name),
      });

      alert(`Welcome Email sent to: ${item.email}`);
    } catch (error) {
      alert("Failed to send welcome email");
    } finally {
      setLoading(false);
    }
  };

  // ⭐ UPDATED: SEND MARKETING EMAIL
  const sendMarketingEmail = async () => {
    if (!selectedMarketingUser) return;

    try {
      setLoading(true);
      let htmlTemplate = "";

      switch (selectedTemplate) {
        case "courseLaunch":
          htmlTemplate = courseLaunchTemplate(selectedMarketingUser.name);
          break;
        case "referralInvite":
          htmlTemplate = referralInvitationTemplate(selectedMarketingUser.name);
          break;
        case "newsletter":
          htmlTemplate = newsletterOfferTemplate(selectedMarketingUser.name);
          break;
        case "abandonedCart":
          htmlTemplate = abandonedEnrollmentTemplate(selectedMarketingUser.name);
          break;
        case "reengagement":
          htmlTemplate = reengagementTemplate(selectedMarketingUser.name);
          break;
        case "promoCampaign":
          htmlTemplate = promotionalCampaignTemplate(selectedMarketingUser.name);
          break;
        default:
          break;
      }

      await apiClient.post("/api/email", {
        userId: selectedMarketingUser._id,
        subject: "Special Offer Just for You!",
        html: htmlTemplate,
      });

      alert(`Marketing email sent to: ${selectedMarketingUser.email}`);
      setShowMarketingModal(false);
    } catch (e) {
      alert("Failed to send marketing email");
    } finally {
      setLoading(false);
    }
  };

  const actions = (item: any) => (
    <div className="flex gap-2">
      <button
        className="h-5 w-5 text-blue-600"
        onClick={() => handleSendEmail(item)}
      >
        <FontAwesomeIcon icon={faEdit} />
      </button>

      <button
        className="h-5 w-5 text-green-700"
        onClick={() => {
          setSelectedMarketingUser(item);
          setShowMarketingModal(true);
        }}
        title="Send Marketing Email"
      >
        <FontAwesomeIcon icon={faEnvelopeCircleCheck} />
      </button>

      {checkButtonVisibility(permissions, "userAdmission", "delete") && (
        <button
          className="h-5 w-5 text-bloodred"
          onClick={() => openDeleteModal(item)}
        >
          <FontAwesomeIcon icon={faTrashCan} />
        </button>
      )}
    </div>
  );

  const handleSearch = (query: string) => {
    setSearchQuery(query);

    if (debounceTimeout) clearTimeout(debounceTimeout);

    const timeoutId = setTimeout(() => {
      fetchUser(1, query, selectedEmployee);
    }, 500);

    setDebounceTimeout(timeoutId);
  };

  const openDeleteModal = (item: any) => {
    setSelectedItem(item);
    setShowDeleteModal(true);
  };

  if (loading && !searchQuery) return <Loader />;

  return (
    <RouteGuard requiredPermission="userAdmission">
      <div className="container">
        <div className="flex items-center justify-between px-4 mt-10">
          <h1 className="md:text-3xl text-lg text-deepblue">
            Users & Admission Enquiries
          </h1>
        </div>

        <div className="my-4 flex gap-1 mx-2">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => handleSearch(e.target.value)}
            placeholder="Search by name"
            className="border p-2 w-full lg:w-1/2 rounded-lg"
          />
        </div>

        <div className="my-5 px-2">
          <Table
            data={user}
            //@ts-ignore
            columns={columns}
            itemsPerPage={pageLimit}
            pagination="manual"
            actions={actions}
          />
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
            pageLimit={pageLimit}
            onPageLimitChange={(limit) => setPageLimit(limit)}
          />
        </div>

        <DeleteModal
          show={showDeleteModal}
          onClose={() => setShowDeleteModal(false)}
          onDelete={() => {}}
        />

        {/* ⭐ UPDATED MARKETING EMAIL MODAL */}
        {showMarketingModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center">
            <div className="bg-white p-6 rounded-lg w-[400px]">
              <h2 className="text-xl font-bold mb-4">Send Marketing Email</h2>

              <label className="font-semibold">Choose Template:</label>
              <select
                className="border rounded-lg p-2 w-full mt-2"
                value={selectedTemplate}
                onChange={(e) => setSelectedTemplate(e.target.value)}
              >
                <option value="courseLaunch">Course Launch Announcement</option>
                <option value="referralInvite">
                  Referral / Affiliate Invitation
                </option>

                {/* ⭐ NEW OPTIONS */}
                <option value="newsletter">Newsletter / Offers</option>
                <option value="abandonedCart">
                  Abandoned Cart / Enrollment
                </option>
                <option value="reengagement">Re-engagement (Inactive Users)</option>
                <option value="promoCampaign">
                  Promotional Campaigns (Black Friday etc.)
                </option>
              </select>

              <div className="flex justify-end mt-5 gap-3">
                <button
                  className="px-4 py-2 bg-gray-400 rounded-lg"
                  onClick={() => setShowMarketingModal(false)}
                >
                  Cancel
                </button>
                <button
                  className="px-4 py-2 bg-deepblue text-white rounded-lg"
                  onClick={sendMarketingEmail}
                >
                  Send
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </RouteGuard>
  );
};

export default UserPage;


