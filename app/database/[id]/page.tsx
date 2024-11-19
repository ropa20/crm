"use client";
import { useEffect, useState } from "react";
import axios from "axios";
import Papa from "papaparse"; // CSV parsing library
import * as XLSX from "xlsx"; // XLSX parsing library
import Table from "../../components/table";
import { useParams, useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faEye, faPhone, faTrashCan } from "@fortawesome/free-solid-svg-icons";
import DeleteModal from "../../components/deletemodel";
import CallModal from "@/app/components/callModal";
import DbStatusModal from "@/app/components/dbStatusModal";
import CourseModal from "@/app/components/courseModal";
import RemarkModal from "@/app/components/remarkModal";

const columns = [
  { header: "Name", accessor: "name", type: "text" },
  { header: "Mobile", accessor: "phoneNumber", type: "text" },
  // { header: "Email", accessor: "email", type: "text" },
  { header: "State", accessor: "state", type: "text" },
  { header: "Date", accessor: "date", type: "text" },
  { header: "Time", accessor: "time", type: "text" },
  { header: "Status", accessor: "status", type: "status" },
  { header: "Looking for", accessor: "course", type: "course" },
  { header: "Remark", accessor: "remark", type: "remark" },
];

const DatabasePage = () => {
  const router = useRouter();
  const params = useParams();
  const { id } = params;

  const [contacts, setContacts] = useState<any[]>([]);
  const [database, setDatabase] = useState<any>([]);
  const [filteredContacts, setFilteredContacts] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState<string>("");

  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [showModal, setShowModal] = useState<boolean>(false);
  const [showStatusModal, setShowStatusModal] = useState<boolean>(false);
  const [showCallModal, setShowCallModal] = useState<boolean>(false);
  const [showCourseModal, setShowCourseModal] = useState<boolean>(false);
  const [showRemarkModal, setShowRemarkModal] = useState<boolean>(false);

  const fetchStudentDatabasebyDatabaseId = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await axios.get(
        `/api/database/student-database?databaseId=${id}`
      );
      setContacts(response?.data);
      setFilteredContacts(response?.data);
      console.log(response?.data);
    } catch (err) {
      setError("Failed to load student database.");
    } finally {
      setLoading(false);
    }
  };
  const handleSearch = (query: string) => {
    setSearchQuery(query);
    const lowerCaseQuery = query.toLowerCase();
    console.log(contacts);

    const filtered = contacts.filter(
      (contact) =>
        contact.name?.toLowerCase().includes(lowerCaseQuery) ||
        contact.phoneNumber
          ?.toString()
          .toLowerCase()
          .includes(lowerCaseQuery) ||
        contact.email?.toLowerCase().includes(lowerCaseQuery)
    );
    setFilteredContacts(filtered);
  };
  useEffect(() => {
    fetchStudentDatabasebyDatabaseId();
  }, []);

  const fetchDatabase = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await axios.get(`/api/database?id=${id}`);
      setDatabase(response?.data);
      console.log("database", response?.data);
    } catch (err) {
      setError("Failed to load student database.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (id) {
      fetchDatabase();
    }
  }, [id]);

  const handleDelete = async () => {
    if (selectedItem) {
      try {
        await axios.delete(
          `/api/database/student-database?id=${selectedItem._id}`
        );
        setContacts((prevContacts) =>
          prevContacts.filter((contact) => contact._id !== selectedItem._id)
        );
        setShowModal(false);
      } catch (error) {
        console.error("Error deleting student data:", error);
        setError("Failed to delete student data.");
      } finally {
        await fetchStudentDatabasebyDatabaseId();
      }
    }
  };
  const handleCalling = async () => {
    if (selectedItem) {
      // Replace this with your own calling logic (e.g., integration with an API or dialer)
      const phoneNumber = selectedItem.phoneNumber;
      console.log("Dialing:", phoneNumber);
      // Example: open a phone dialer (only works for devices with phone capabilities)
      window.open(`tel:${phoneNumber}`);
    }
  };

  const handleStatus = async (status: string) => {
    if (selectedItem) {
      const payload = { ...selectedItem, status: status };
      try {
        const response = await axios.put(
          `/api/database/student-database?id=${selectedItem._id}`,
          payload
        );
        if (response.status === 200) {
          fetchStudentDatabasebyDatabaseId();
          setShowStatusModal(false);
        }
      } catch (error) {
        console.error("Error updating status:", error);
      }
    }
  };
  const handleCourse = async (course: string) => {
    if (selectedItem) {
      const payload = { ...selectedItem, course: course };
      try {
        const response = await axios.put(
          `/api/database/student-database?id=${selectedItem._id}`,
          payload
        );
        if (response.status === 200) {
          fetchStudentDatabasebyDatabaseId();
          setShowCourseModal(false);
        }
      } catch (error) {
        console.error("Error updating status:", error);
      }
    }
  };
  const handleRemark = async (remark: string) => {
    console.log("in");

    if (selectedItem) {
      const payload = { ...selectedItem, remark: remark };
      try {
        const response = await axios.put(
          `/api/database/student-database?id=${selectedItem._id}`,
          payload
        );
        if (response.status === 200) {
          fetchStudentDatabasebyDatabaseId();
          setShowRemarkModal(false);
        }
      } catch (error) {
        console.error("Error updating status:", error);
      }
    }
  };

  const openDeleteModal = (item: any) => {
    setSelectedItem(item);
    setShowModal(true);
  };

  const openStatusModal = (item: any) => {
    setSelectedItem(item);
    setShowStatusModal(true);
  };
  const openCourseModal = (item: any) => {
    setSelectedItem(item);
    setShowCourseModal(true);
  };
  const openRemarkModal = (item: any) => {
    console.log("remark modal");
    setSelectedItem(item);
    setShowRemarkModal(true);
  };
  const openCallModal = (item: any) => {
    setSelectedItem(item);
    setShowCallModal(true);
  };
  const handleView = (item: any) => {
    router.push(`/database/${id}/${item._id}`);
  };

  const renderActions = (item: any) => (
    <>
      <button className="h-4 w-4" onClick={() => openCallModal(item)}>
        <FontAwesomeIcon icon={faPhone} />
      </button>
      {/* <button className="h-5 w-5" onClick={() => handleView(item)}>
        <FontAwesomeIcon icon={faEye} />
      </button> */}
      <button className="h-4 w-4" onClick={() => openDeleteModal(item)}>
        <FontAwesomeIcon icon={faTrashCan} />
      </button>
    </>
  );

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Check if the file is a CSV or Excel file
      if (file.name.endsWith(".csv")) {
        Papa.parse(file, {
          header: true,
          complete: (results: any) => {
            const importedData = results.data;
            importContacts(importedData);
          },
          error: (error: any) => {
            console.error("Error parsing CSV file:", error);
          },
        });
      } else if (file.name.endsWith(".xlsx")) {
        const reader = new FileReader();
        reader.onload = (event: any) => {
          const data = event.target.result;
          const workbook = XLSX.read(data, { type: "binary" });

          // Assuming you want to parse the first sheet
          const sheet = workbook.Sheets[workbook.SheetNames[0]];
          const sheetData = XLSX.utils.sheet_to_json(sheet);

          importContacts(sheetData);
        };
        reader.readAsBinaryString(file);
      }
    }
  };

  const importContacts = async (data: any[]) => {
    try {
      // Send the array with the id in the request
      await axios.post(`/api/database/student-database/import?id=${id}`, data);
      fetchStudentDatabasebyDatabaseId(); // Refresh data after import
    } catch (error) {
      console.error("Error importing contacts:", error);
      alert(
        "Missing required headers: name, email, phoneNumber, state, date, time"
      );
    }
  };

  if (loading) {
    return <div>Loading contacts...</div>;
  }

  return (
    <div className="container">
      <button
        className="text-blue-500 underline hover:text-deepblue"
        onClick={() => router.back()}
      >
        Back
      </button>
      <div className="flex items-center justify-between px-4 mt-10">
        <div className="lg:text-3xl text-deepblue">{database?.name}</div>
        <div className="flex items-center w-full justify-end pr-4">
          <label className="ml-4 bg-deepblue text-white p-2 lg:px-6 lg:py-4 rounded-xl hover:bg-parrotgreen cursor-pointer">
            + Import
            <input
              type="file"
              accept=".csv,.xlsx"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>
        </div>
      </div>
      <div className="my-4">
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => handleSearch(e.target.value)}
          placeholder="Search by name, phone, or email"
          className="border p-2 w-full lg:w-1/3 rounded-lg"
        />
      </div>
      <div className="my-10 px-2">
        <Table
          data={filteredContacts}
          //@ts-ignore
          columns={columns}
          actions={renderActions}
          onStatusChangeClick={openStatusModal}
          onCourseChangeClick={openCourseModal}
          onRemarkChangeClick={openRemarkModal}
          handleView={handleView}
        />
      </div>

      {/* Delete Modal */}
      <DeleteModal
        show={showModal}
        onClose={() => setShowModal(false)}
        onDelete={handleDelete}
      />
      <CourseModal
        show={showCourseModal}
        onClose={() => setShowCourseModal(false)}
        //@ts-ignore
        onCourseChange={handleCourse}
      />
      <DbStatusModal
        show={showStatusModal}
        onClose={() => setShowStatusModal(false)}
        //@ts-ignore
        onStatusChange={handleStatus}
      />
      <RemarkModal
        show={showRemarkModal}
        onClose={() => setShowRemarkModal(false)}
        onSave={handleRemark}
      />
      <CallModal
        show={showCallModal}
        onClose={() => setShowCallModal(false)}
        onCall={handleCalling}
        contact={selectedItem}
      />
    </div>
  );
};

export default DatabasePage;
