"use client";
import React, { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import apiClient from '@/app/utils/apiClient';

interface LeaveEntry {
  date: string;
  type: string;
}
interface LeaveRecord {
  _id: string;
  employee: { id: string; name: string };
  month: { year: string; month: string };
  leaves: LeaveEntry[];
  remark?: string;
}

export default function LeaveViewPage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const employeeId = params.id;

  const currentYear = new Date().getFullYear().toString();
  const selectedYearParam = searchParams.get('year') || currentYear;

  const [allYears, setAllYears] = useState<string[]>([]);
  const [records, setRecords] = useState<LeaveRecord[]>([]);
  const [employeeName, setEmployeeName] = useState<string>('');
  const [loading, setLoading] = useState(true);

  // Fetch available years and employee name
  useEffect(() => {
    async function fetchYears() {
      try {
        const res = await apiClient.get<LeaveRecord[]>(`/api/leaves?employeeId=${employeeId}`);
        const data = res.data;
        const years = Array.from(new Set(data.map(r => r.month.year)));
        years.sort((a, b) => Number(b) - Number(a));
        setAllYears(years);
        if (data.length > 0) {
          setEmployeeName(data[0].employee.name);
        }
      } catch (e) {
        console.error(e);
      }
    }
    fetchYears();
  }, [employeeId]);

  // Fetch records for selected year
  useEffect(() => {
    setLoading(true);
    async function fetchRecords() {
      try {
        const year = selectedYearParam;
        const res = await apiClient.get<LeaveRecord[]>(
          `/api/leaves?employeeId=${employeeId}&year=${year}`
        );
        setRecords(res.data);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    }
    fetchRecords();
  }, [employeeId, selectedYearParam]);

  const onYearChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const year = e.target.value;
    router.push(`/leave/${employeeId}?year=${year}`);
  };

  // compute summary for year
  const allowed = 18;
  let taken = 0;
  records.forEach(rec => {
    rec.leaves.forEach(l => {
      if (l.type === 'Full Day') taken += 1;
      else if (l.type === 'Half Day') taken += 0.5;
    });
  });
  const remaining = Math.max(0, allowed - taken);

  if (loading) return <div>Loading...</div>;

  return (
    <div className="container mx-auto p-6 bg-white rounded shadow">
      <button onClick={() => router.back()} className="underline mb-4">← Back</button>
      <h1 className="text-2xl font-semibold mb-4">Leave History for {employeeName}</h1>
      <div className='bg-white p-5 rounded-lg'>
      {/* Year Selector */}
      <div className="mb-6">
        <label className="mr-2 font-medium">Select Year:</label>
        <select value={selectedYearParam} onChange={onYearChange} className="border p-2 rounded">
          {allYears.map(y => (
            <option key={y} value={y}>{y}</option>
          ))}
        </select>
      </div>

      {/* Summary */}
      <section className="mb-6 p-4 bg-gray-100 rounded">
        <h2 className="text-lg font-medium mb-2">Summary ({selectedYearParam})</h2>
        <p>Allowed Leaves: {allowed} days</p>
        <p>Taken Leaves: {taken} days</p>
        <p>Remaining Leaves: {remaining} days</p>
      </section>

      {/* Monthly Breakdown */}
      {records.length === 0 ? (
        <p>No leave records for {selectedYearParam}.</p>
      ) : (
        <div className="space-y-4">
          {records.map(rec => (
            <div key={rec._id} className="p-4 border rounded">
              <div className="flex justify-between items-center">
                <h3 className="font-medium">{rec.month.month} {rec.month.year}</h3>
                <button
                  onClick={() => router.push(`/hrSystem/leave/add?id=${rec._id}`)}
                  className="text-blue-600 underline"
                >
                  Edit
                </button>
              </div>
              <ul className="list-disc list-inside mt-2">
                {rec.leaves.map((l, idx) => (
                  <li key={idx}>
                    {new Date(l.date).toLocaleDateString()}: {l.type}
                  </li>
                ))}
              </ul>
              {rec.remark && <p className="mt-2"><span className="font-semibold">Remark:</span> {rec.remark}</p>}
            </div>
          ))}
        </div>
      )}
      </div>
    </div>
  );
}
