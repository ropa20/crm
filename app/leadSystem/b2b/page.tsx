"use client";
import React, { useState, useEffect, Suspense } from "react";
import Table from "../../components/table";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faTrashCan, faHome } from "@fortawesome/free-solid-svg-icons";
import DeleteModal from "../../components/deletemodel";
import RouteGuard from "../../components/routegaurd";
import { checkButtonVisibility } from "../../utils/helperFunc";
import { usePermissions } from "../../contexts/permissionContext";
import Loader from "../../components/loader";
import Pagination from "../../components/pagination";
import { usePersistentPage } from "../../hooks/usePersistentPage";
// import apiClient from "../../utils/apiClient"; // Remove apiClient import

const columns = [
  { header: "Business Name", accessor: "basic.institutionName" },
  { header: "Contact Person", accessor: "basic.contactPersonName" },
  { header: "Industry", accessor: "basic.businessType" },
  { header: "Phone", accessor: "basic.phoneNumber" },
  { header: "Email", accessor: "basic.emailAddress" },
];

const B2BBusinessPageContent = () => {
  const router = useRouter();
  const { permissions } = usePermissions();

  // Use our custom hook to persist tab state and page state
  const { currentPage, changePage } = usePersistentPage(1);

  const [businesses, setBusinesses] = useState<any[]>([]); // Empty initial array
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [showModal, setShowModal] = useState<boolean>(false);
  const [pageLimit, setPageLimit] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [filteredBusinesses, setFilteredBusinesses] = useState<any[]>([]);

  const handleSearch = (query: string) => {
    setSearchQuery(query);
  };

  useEffect(() => {
  const fetchBusinesses = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/business");
      const data = await res.json();
      setBusinesses(data);
    } catch (err) {
      setError("Failed to fetch businesses");
    } finally {
      setLoading(false);
    }
  };
  fetchBusinesses();
  }, []);

  const handleView = (item: any) => {
    setSelectedItem(item);
    router.push(`/leadSystem/b2b/${item._id}`);
  };

  const handleDelete = async () => {
    if (selectedItem) {
      try {
        await fetch(`/api/business?id=${selectedItem._id}`, {
          method: "DELETE",
        });
        setBusinesses((prev) =>
          prev.filter((business) => business._id !== selectedItem._id)
        );
        setShowModal(false);
      } catch (err) {
        setError("Failed to delete business");
      }
    }
  };

  const handlePageChange = (page: number) => {
    if (page !== currentPage) {
      changePage(page);
    }
  };

  const openDeleteModal = (item: any) => {
    setSelectedItem(item);
    setShowModal(true);
  };

  const renderActions = (item: any) => (
    <>
      {checkButtonVisibility(permissions, "business", "delete") && (
        <button
          className="h-5 w-5 text-bloodred"
          onClick={() => openDeleteModal(item)}
        >
          <FontAwesomeIcon icon={faTrashCan} />
        </button>
      )}
    </>
  );

  if (loading) {
    return <Loader />;
  }

  const startIndex = (currentPage - 1) * pageLimit;
  const endIndex = startIndex + pageLimit;
  const currentBusinesses = filteredBusinesses.slice(startIndex, endIndex);

  return (
    <RouteGuard requiredPermission="business">
      <div className="container">
        <div className="flex items-center justify-between px-4 mt-10">
          <div className="md:text-3xl text-lg text-deepblue">
            B2B
          </div>
          <div className="flex items-center w-full justify-end pr-2 md:pr-4">
            {checkButtonVisibility(permissions, "b2b", "add") && (
              <Link
                href={`/leadSystem/b2b/add`} // Update the link to the correct path
                className="ml-2 md:ml-4 bg-gradient-to-r from-blue-900 to-deepblue hover:bg-gradient-to-r hover:from-green-900 hover:to-parrotgreen text-white px-2 py-1 md:px-6 md:py-4 rounded-lg md:rounded-xl text-sm md:text-base transition duration-200"
              >
                + Add Business
              </Link>
            )}
          </div>
        </div>
        {/* Search */}
        <div className="my-2 flex gap-1 mx-2">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => handleSearch(e.target.value)}
            placeholder="Search by name or email"
            className="border p-1 w-full lg:w-1/3 w-2/3 rounded-lg"
          />
        </div>
        <div className="my-8 px-2">
          <Table
            data={businesses}
            columns={columns}
            actions={renderActions}
            handleView={handleView}
            pagination="manual"
            itemsPerPage={pageLimit}
            db={currentPage - 1}
          />
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={handlePageChange}
            onPageLimitChange={(limit) => {
              setPageLimit(limit);
              changePage(1);
            }}
            pageLimit={pageLimit}
          />
        </div>
        <DeleteModal
          show={showModal}
          onClose={() => setShowModal(false)}
          onDelete={handleDelete}
        />
      </div>
    </RouteGuard>
  );
};

const B2BBusinessPage = () => {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <B2BBusinessPageContent />
    </Suspense>
  );
};

export default B2BBusinessPage;