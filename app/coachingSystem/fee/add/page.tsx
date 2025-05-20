"use client";
import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import apiClient from "@/app/utils/apiClient";

type Student = { _id:string; name:string };
type Batch   = { _id:string; name:string };

interface FormValues {
  studentId: string;
  batchId:   string;
  amount:    number;
  date:      string;
  description?: string;
}

export default function FeeAddPage() {
  const router = useRouter();
  const { register, handleSubmit, formState:{ errors } } = useForm<FormValues>();
  const [sts, setSts] = useState<Student[]>([]);
  const [bts, setBts] = useState<Batch[]>([]);

  useEffect(() => {
    apiClient.get("/api/students").then(r=>setSts(r.data));
    apiClient.get("/api/batch"   ).then(r=>setBts(r.data));
  }, []);

  const onSubmit = async (d:FormValues) => {
    await apiClient.post("/api/fees", {
      student: { id: d.studentId },
      batch:   { id: d.batchId   },
      amount:  d.amount,
      date:    d.date,
      description: d.description
    });
    router.push("/coachingSystem/fee");
  };

  return (
    <div className="container mx-auto p-6 bg-white rounded shadow">
      <button onClick={()=>router.back()} className="underline mb-4">← Back</button>
      <h1 className="text-2xl mb-4">Add Fee</h1>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 bg-[white p-5 rounded-lg">
        <div>
          <label>Student</label>
          <select {...register("studentId",{ required:"Required" })} className="w-full border p-2 rounded">
            <option value="">Select</option>
            {sts.map(s=>(
              <option key={s._id} value={s._id}>{s.name}</option>
            ))}
          </select>
          {!!errors.studentId && <p className="text-red-600">{errors.studentId.message}</p>}
        </div>
        <div>
          <label>Batch</label>
          <select {...register("batchId",{ required:"Required" })} className="w-full border p-2 rounded">
            <option value="">Select</option>
            {bts.map(b=>(
              <option key={b._id} value={b._id}>{b.name}</option>
            ))}
          </select>
          {!!errors.batchId && <p className="text-red-600">{errors.batchId.message}</p>}
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label>Amount</label>
            <input type="number" step="0.01" {...register("amount",{ required:"Required" })} className="w-full border p-2 rounded"/>
            {!!errors.amount && <p className="text-red-600">{errors.amount.message}</p>}
          </div>
          <div>
            <label>Date</label>
            <input type="date" {...register("date",{ required:"Required" })} className="w-full border p-2 rounded"/>
            {!!errors.date && <p className="text-red-600">{errors.date.message}</p>}
          </div>
        </div>
        <div>
          <label>Description</label>
          <textarea {...register("description")} className="w-full border p-2 rounded"/>
        </div>
        <button className="bg-blue-700 text-white px-4 py-2 rounded">Save</button>
      </form>
    </div>
  );
}
