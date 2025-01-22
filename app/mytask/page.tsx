"use client";
import { useEffect, useState } from "react";
import axios from "axios";
import Table from "../components/table";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faEye, faTrashCan } from "@fortawesome/free-solid-svg-icons";
import DeleteModal from "../components/deletemodel";
import RouteGuard from "../components/routegaurd";
import Loader from "../components/loader";
import StatusModal from "../components/statusModal";
import { useEmployeeContext } from "../contexts/employeeContext";
import RemarkModal from "../components/remarkModal";
const columns = [
  { header: "Task Name", accessor: "name", type: "text" },
  { header: "Assigned At", accessor: "employee.assignedAt", type: "dateTime" },
  { header: "Priority", accessor: "priority", type: "priority" },
  { header: "Status", accessor: "status", type: "status" },
  { header: "Comment", accessor: "comment", type: "comment" },
];

const MyTaskPage = () => {
  const router = useRouter();
  const { employeeId, fetchEmployeeId } = useEmployeeContext();
  
  const [tasks, setTasks] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [showModal, setShowModal] = useState<boolean>(false);
  const [showStatusModal, setShowStatusModal] = useState<boolean>(false);
  const [showRemarkModal, setShowRemarkModal] = useState<boolean>(false);

  const fetchTasks = async () => {
    if(employeeId)
    {
        setLoading(true);
        setError(null);
        try {
          const response = await axios.get(`/api/tasks?employeeId=${employeeId}`);
          setTasks(response.data?.tasks);
        } catch (err) {
          setError("Failed to load tasks.");
        } finally {
          setLoading(false);
        }
    }
  };

  useEffect(() => {
    fetchTasks();
  }, [employeeId]);

  useEffect(() => {
    fetchEmployeeId()
  }, []);

  const handleView = (item: any) => {
    router.push(`/mytask/${item._id}`);
  };
  const handleStatus = async (status: string) => {
    if (selectedItem) {
      const now = new Date();
      const istOffset = 5.5 * 60 * 60 * 1000; // IST offset in milliseconds (5 hours 30 minutes)
      const createdAt = new Date(now.getTime() + istOffset);
      const payload = {
        ...selectedItem,
        status: status,
        statusUpdatedAt: createdAt,
      };
      try {
        const response = await axios.put(
          `/api/tasks?id=${selectedItem._id}`,
          payload
        );
        if (response.status === 200) {
          fetchTasks()
          setShowStatusModal(false);
        }
      } catch (error) {
        console.error("Error updating status:", error);
      }
    }
  };
  const handleRemark = async (remark: string) => {
    if (selectedItem) {
      setLoading(true)
      const payload = { ...selectedItem, comment: remark };
      try {
        const response = await axios.put(
          `/api/tasks?id=${selectedItem._id}`,
          payload
        );
        if (response.status === 200) {
            fetchTasks();
            setShowRemarkModal(false);
            setLoading(false)
        }
      } catch (error) {
        console.error("Error updating status:", error);
        setLoading(false)
      }
    }
  };
  const handleDelete = async () => {
    if (selectedItem) {
      try {
        await axios.delete(`/api/tasks?id=${selectedItem._id}`);
        setTasks((prevTasks) =>
          prevTasks.filter((task) => task._id !== selectedItem._id)
        );
        setShowModal(false);
      } catch (error) {
        console.error("Error deleting task:", error);
        setError("Failed to delete task.");
      } finally {
        await fetchTasks();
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
  const openRemarkModal = (item: any) => {
    setSelectedItem(item);
    setShowRemarkModal(true);
  };
  const renderActions = (item: any) => (
    <>
      <button className="h-5 w-5" onClick={() => handleView(item)}>
        <FontAwesomeIcon icon={faEye} />
      </button>
      <button
        className="h-5 w-5 text-bloodred"
        onClick={() => openDeleteModal(item)}
      >
        <FontAwesomeIcon icon={faTrashCan} />
      </button>
    </>
  );

  if (loading) {
    return <Loader />;
  }

  return (
      <div className="container">
        <div className="flex items-center justify-between px-4 mt-10">
          <div className="text-3xl text-deepblue">My Tasks</div>
        </div>
        <div className="my-10 px-2">
          <Table
            data={tasks}
            //@ts-ignore
            columns={columns}
            actions={renderActions}
            handleView={handleView}
            onStatusChangeClick={openStatusModal}
            onRemarkChangeClick={openRemarkModal}
          />
        </div>
        <RemarkModal
          show={showRemarkModal}
          onClose={() => setShowRemarkModal(false)}
          onSave={handleRemark}
        />
        {/* Delete Modal */}
        <DeleteModal
          show={showModal}
          onClose={() => setShowModal(false)}
          onDelete={handleDelete}
        />
        <StatusModal
        show={showStatusModal}
        onClose={() => setShowStatusModal(false)}
        //@ts-ignore
        onStatusChange={handleStatus}
      />
      </div>
  );
};

export default MyTaskPage;
