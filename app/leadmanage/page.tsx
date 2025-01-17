"use client";
import { useEffect, useState } from "react";
import axios from "axios";
import Papa from "papaparse";
import * as XLSX from "xlsx";
import { useParams, useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faEye,
  faPhone,
  faTrashCan,
  faDownload,
} from "@fortawesome/free-solid-svg-icons";
import { useEmployeeContext } from "@/app/contexts/employeeContext";
import Loader from "@/app/components/loader";
import Link from "next/link";
import { checkButtonVisibility } from "@/app/utils/helperFunc";
import { usePermissions } from "@/app/contexts/permissionContext";
import Table from "../components/table";
import DeleteModal from "../components/deletemodel";
import EmployeeListModal from "../components/employeeModal";
const columns = [
  { header: "Employee Name", accessor: "by.employeeName", type: "text" },
];

const leadsPage = () => {
  const router = useRouter();
  const [contacts, setContacts] = useState<any[]>([]);
  const [leads, setleads] = useState<any>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedItem, setSelectedItem] = useState<any>(null);

  const fetchStudentleadsbyleadsId = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await axios.get(
        `/api/leads`
      );
      setContacts(response?.data);
    } catch (err) {
      setError("Failed to load student leads.");
    } finally {
      setLoading(false);
    }
  }; 

  useEffect(() => {
    fetchStudentleadsbyleadsId();
  }, []);

  const handleView = (item: any) => {
    router.push(`/leadmanage/${item?.by?.employeeId}`);
  };
  const renderActions = (item: any) => (
    <>
      <button className="h-5 w-5" onClick={() => handleView(item)}>
        <FontAwesomeIcon icon={faEye} />
      </button>
    </>
  );
     
  if (loading) {
    return <Loader />;
  }
  return (
    <div className="container">
      <div className="flex items-center justify-between px-4 mt-10">
        <div className="lg:text-3xl text-deepblue w-full">Ground Leads Management</div>
      </div>
      <div className="my-10">
        <Table
          data={contacts}
          //@ts-ignore
          columns={columns}
          actions={renderActions}
          handleView={handleView}
        />
      </div>
    </div>
  );
};

export default leadsPage;
