"use client";
import React, { useEffect, useState } from "react";
import Table from "@/app/components/table";
import DeleteModal from "@/app/components/deletemodel";
import RouteGuard from "@/app/components/routegaurd";
import Loader from "@/app/components/loader";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { faTrashCan } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import apiClient from "@/app/utils/apiClient";

const columns = [
  { header: "Student", accessor: "student.name" },
  { header: "Batch",   accessor: "batch.name"   },
  { header: "Amount",  accessor: "amount"       },
  { header: "Date",    accessor: "date"         },
];

export default function FeesPage() {
  const router = useRouter();
  const [rows, setRows]       = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [delShow, setDelShow] = useState(false);
  const [sel, setSel]         = useState<any>(null);

  const fetchAll = async () => {
    setLoading(true);
    const res = await apiClient.get("/api/fees");
    setRows(res.data);
    setLoading(false);
  };

  useEffect(() => { fetchAll(); }, []);

  const onView   = (r:any) => router.push(`/coachingSystem/fee/${r._id}`);
  const onEdit   = (r:any) => router.push(`/coachingSystem/fee/${r._id}/edit`);
  const onDelete = async () => {
    await apiClient.delete(`/api/fees?id=${sel._id}`);
    setDelShow(false);
    fetchAll();
  };

  const renderActions = (r:any) => (
    <div className="flex gap-2">
      <button onClick={()=>onView(r)} className="text-blue-500">View</button>
      <button onClick={()=>onEdit(r)} className="text-green-500">Edit</button>
      <button onClick={()=>{ setSel(r); setDelShow(true); }} className="text-red-600">
        <FontAwesomeIcon icon={faTrashCan}/>
      </button>
    </div>
  );

  if (loading) return <Loader />;
  return (
    <RouteGuard requiredPermission="fees">
      <div className="container mx-auto p-4">
        <div className="flex justify-between mb-4">
          <h1 className="text-2xl font-bold">Fees</h1>
          <Link
            href="/coachingSystem/fees/add"
            className="bg-blue-700 text-white px-4 py-2 rounded"
          >+ Add Fee</Link>
        </div>
        <Table data={rows} columns={columns} actions={renderActions} />
        <DeleteModal
          show={delShow}
          onClose={()=>setDelShow(false)}
          onDelete={onDelete}
        />
      </div>
    </RouteGuard>
  );
}
