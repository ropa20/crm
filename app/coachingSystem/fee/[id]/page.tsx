"use client";
import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Loader from "@/app/components/loader";
import apiClient from "@/app/utils/apiClient";
import { faEdit } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

export default function FeeView() {
  const { id } = useParams();
  const router = useRouter();
  const [fee, setFee] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    apiClient.get(`/api/fees?id=${id}`)
      .then(r=>setFee(r.data))
      .finally(()=>setLoading(false));
  }, [id]);

  if (loading) return <Loader />;
  if (!fee) return <p className="p-6">Not found.</p>;

  return (
    <div className="container mx-auto p-6 bg-white rounded shadow space-y-4">
      <div className="flex justify-between">
        <button onClick={()=>router.back()} className="underline">← Back</button>
        <button onClick={()=>router.push(`/coachingSystem/fees/${id}/edit`)} className="text-blue-600">
          <FontAwesomeIcon icon={faEdit}/> Edit
        </button>
      </div>
      <h1 className="text-2xl font-bold">Fee Details</h1>
      <p><strong>Student:</strong> {fee.student?.name}</p>
      <p><strong>Batch:</strong>   {fee.batch?.name}</p>
      <p><strong>Amount:</strong>  ₹{fee.amount}</p>
      <p><strong>Date:</strong>    {new Date(fee.date).toLocaleDateString()}</p>
      <p><strong>Description:</strong> {fee.description||"—"}</p>
    </div>
  );
}
