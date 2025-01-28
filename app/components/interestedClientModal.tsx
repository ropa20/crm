import React from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faEye, faEdit } from "@fortawesome/free-solid-svg-icons";
import View from "./view";
import AddEdit from "./addedit";
import Pagination from "./pagination";
import Table from "./table";

// Define types for props
interface InterestedClientsModalProps {
  isVisible: boolean;
  onClose: () => void;
  searchQuery: string;
  onSearch: (query: string) => void;
  data: any[];
  selectedItem: any | null;
  setSelectedItem: (item: any | null) => void;
  setCurrentPage: (item: any | null) => void;
  setPageLimit: (item: any | null) => void;
  isEditing: boolean;
  onEditToggle: (isEditing: boolean) => void;
  initialData: any;
  contactFields: { label: string; value: string }[];
  contactFieldsEdit: { label: string; value: string }[];
  onSubmit: (data: any) => void;
  onPageChange: (page: number) => void;
  onPageLimitChange?: (page: number) => void;
  currentPage: number;
  totalPages: number;
  pageLimit: number;
  columns?: any[]
}

const InterestedClientsModal: React.FC<InterestedClientsModalProps> = ({
  isVisible,
  onClose,
  searchQuery,
  onSearch,
  data,
  selectedItem,
  setSelectedItem,
  setCurrentPage,
  setPageLimit,
  isEditing,
  onEditToggle,
  initialData,
  contactFields,
  contactFieldsEdit,
  onSubmit,
  onPageChange,
  currentPage,
  totalPages,
  pageLimit,
  columns
}) => {
  if (!isVisible) return null;

  const columnsFields = [
    { header: "Name", accessor: "name", type: "text" },
    { header: "Mobile", accessor: "phoneNumber", type: "text" },
    { header: "Status", accessor: "status", type: "text" },
    { header: "Employee", accessor: "employee.name", type: "text" },
    { header: "Transferred to", accessor: "transferTo.name", type: "text" },
    { header: "Transferred From", accessor: "transferFrom.name", type: "text" },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
      <div className="bg-white w-4/5 max-w-5xl p-8 rounded-lg shadow-2xl">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-deepblue">
            {selectedItem ? "View Student" : "Students Table"}
          </h2>
          <button
           onClick={() => {
            if (!selectedItem && !isEditing) {
              onClose(); // Go back to the table view
            } else if (selectedItem && !isEditing) {
              setSelectedItem(null); // Reset selectedItem to null
            } else {
              onEditToggle(false); // Close modal entirely when isEditing is true
            }
          }}          
            className="text-bloodred hover:text-red-700 transition"
          >
            {!selectedItem && !isEditing ? "Close" : "Back"}
          </button>
        </div>

        {!selectedItem && (
          <div>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearch(e.target.value)}
              placeholder="Search by name"
              className="border p-2 w-full lg:w-1/2 rounded-lg"
            />
            <div className="h-[400px] overflow-y-auto my-4">
              <Table
                data={data}
                //@ts-ignore
                columns={columns || columnsFields}
                actions={(item) => (
                  <button
                    className="h-5 w-5 text-purple-500"
                    onClick={() => setSelectedItem(item)}
                  >
                    <FontAwesomeIcon icon={faEye} />
                  </button>
                )}
                pagination="manual"
                itemsPerPage={pageLimit}
              />
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={onPageChange}
                onPageLimitChange={(limit) => {
                  setPageLimit(limit);
                  setCurrentPage(1); // Reset to first page when limit changes
                }}
                pageLimit={pageLimit}
              />
            </div>
          </div>
        )}

        {selectedItem && !isEditing && (
          <div>
            <h3 className="text-xl font-semibold">
              Details for {initialData?.name}
            </h3>
            <FontAwesomeIcon
              icon={faEdit}
              className="mt-4 bg-deepblue text-white px-4 py-2 rounded-lg float-right"
              onClick={() => onEditToggle(true)} // Toggle to AddEdit component
            />
            <View item={initialData} fields={contactFields} />
          </div>
        )}

        {isEditing && (
          <AddEdit
            //@ts-ignore
            fields={contactFieldsEdit}
            initialData={initialData}
            onSubmit={onSubmit}
          />
        )}
      </div>
    </div>
  );
};

export default InterestedClientsModal;
