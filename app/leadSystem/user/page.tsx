"use client";

import React, { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import apiClient from "@/app/utils/apiClient";
import Pagination from "@/app/components/pagination";
import {
  Search,
  Filter,
  User,
  Mail,
  Phone,
  ExternalLink,
  Calendar,
  CreditCard,
  FileText,
  ShoppingCart,
  Loader2,
  AlertCircle,
  Clock,
  Trash2,
  PhoneCallIcon,
} from "lucide-react";

export default function UsersPage() {
  const router = useRouter();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageLimit, setPageLimit] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // ---------------- FETCH ----------------
  const fetchUsers = useCallback(
    async (page = 1, searchQuery = search, selectedFilter = filter) => {
      try {
        setLoading(true);
        const res = await apiClient.get(
          `/api/users?page=${page}&limit=${pageLimit}&search=${encodeURIComponent(searchQuery)}&filter=${encodeURIComponent(selectedFilter)}`,
        );
        setUsers(res.data?.users || []);
        setTotalPages(res.data?.totalPages || 1);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    },
    [pageLimit, search, filter],
  );
  const handleDelete = async (e: React.MouseEvent, userId: string) => {
    e.stopPropagation(); // 🔥 prevent row click navigation

    const confirmDelete = window.confirm(
      "Are you sure you want to delete this user?",
    );
    if (!confirmDelete) return;

    try {
      setDeletingId(userId);

      await apiClient.delete(`/api/users?id=${userId}`);

      // ✅ Optimistic update (instant UI)
      setUsers((prev) => prev.filter((u) => u._id !== userId));
    } catch (err) {
      console.error(err);
      alert("Failed to delete user");
    } finally {
      setDeletingId(null);
    }
  };
  // ---------------- EFFECTS ----------------
  useEffect(() => {
    const timeout = setTimeout(() => {
      setCurrentPage(1);
      fetchUsers(1);
    }, 400);
    return () => clearTimeout(timeout);
  }, [search, filter, fetchUsers]);

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    fetchUsers(page);
  };

  return (
    <div className="container">
      {/* --- HEADER --- */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight my-2">
            User Management
          </h1>
          <p className="text-sm text-slate-500 font-medium my-2">
            Monitor leads, orders, and application activity.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="bg-white px-4 py-2 rounded-lg border border-slate-200 shadow-sm text-sm font-bold text-slate-700">
            Total Users :{" "}
            <span className="text-blue-600">{users.length * totalPages}</span>
          </div>
        </div>
      </div>

      {/* --- FILTERS BAR --- */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <div className="md:col-span-8 relative">
          <Search
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            size={18}
          />
          <input
            type="text"
            placeholder="Search by name, email, or phone..."
            className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="md:col-span-4 relative">
          <Filter
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            size={18}
          />
          <select
            className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm font-semibold text-slate-700 outline-none appearance-none cursor-pointer"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="">All Users</option>
            <option value="applications">Active Applications</option>
            <option value="paid">Paid Customers</option>
            <option value="pending">Pending Payments</option>
            <option value="carts">Abandoned Carts</option>
          </select>
        </div>
      </div>

      {/* --- USERS TABLE --- */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 space-y-4">
            <Loader2 className="animate-spin text-blue-600" size={40} />
            <p className="text-slate-500 font-medium text-sm">
              Syncing user data...
            </p>
          </div>
        ) : users.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/50 border-b border-slate-100">
                  <th className="px-6 py-4 text-[11px] font-black text-slate-400 uppercase tracking-wider">
                    User Details
                  </th>
                  <th className="px-6 py-4 text-[11px] font-black text-slate-400 uppercase tracking-wider text-center">
                    Activity Status
                  </th>
                  <th className="px-6 py-4 text-[11px] font-black text-slate-400 uppercase tracking-wider">
                    Metric Summary
                  </th>
                  <th className="px-6 py-4 text-[11px] font-black text-slate-400 uppercase tracking-wider text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {users.map((user) => (
                  <tr
                    key={user._id}
                    onClick={() => router.push(`/leadSystem/user/${user._id}`)}
                    className="hover:bg-blue-50/30 transition-colors cursor-pointer group"
                  >
                    <td className="px-6 py-5">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-100 flex items-center justify-center text-blue-600 font-bold shadow-sm">
                          {user.name?.[0] || <User size={18} />}
                        </div>
                        <div className="space-y-0.5">
                          <p className="font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
                            {user.name || "Unnamed User"}
                          </p>
                          <p className="text-xs text-slate-500 flex items-center gap-1">
                            <PhoneCallIcon size={12} /> {user.phoneNumber}
                          </p>
                          <p className="text-xs text-slate-500 flex items-center gap-1">
                            <Mail size={12} /> {user.email || "N/A"}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-6 py-5">
                      <div className="flex items-center gap-2">
                        <MetricIcon
                          icon={<FileText size={14} />}
                          value={user.applicationsCount}
                          color="blue"
                          label="Apps"
                        />
                        <MetricIcon
                          icon={<CreditCard size={14} />}
                          value={user.paidOrdersCount}
                          color="emerald"
                          label="Paid"
                        />
                        <MetricIcon
                          icon={<Clock size={14} />}
                          value={user.pendingOrdersCount}
                          color="amber"
                          label="Pending"
                        />
                        <MetricIcon
                          icon={<ShoppingCart size={14} />}
                          value={user.abandonedCartsCount}
                          color="slate"
                          label="Carts"
                        />
                      </div>
                    </td>
                    <td className="px-6 py-5 text-right">
                      <div className="flex justify-end gap-2">
                        {/* VIEW */}
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            router.push(`/leadSystem/user/${user._id}`);
                          }}
                          className="p-2 text-slate-300 hover:text-blue-600 hover:bg-blue-100 rounded-lg transition-all"
                        >
                          <ExternalLink size={18} />
                        </button>

                        {/* DELETE */}
                        <button
                          onClick={(e) => handleDelete(e, user._id)}
                          disabled={deletingId === user._id}
                          className="p-2 text-slate-300 hover:text-red-600 hover:bg-red-100 rounded-lg transition-all disabled:opacity-50"
                        >
                          {deletingId === user._id ? (
                            <Loader2 className="animate-spin" size={16} />
                          ) : (
                            <Trash2 size={18} />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="py-20 flex flex-col items-center justify-center text-slate-400 space-y-2">
            <AlertCircle size={48} className="text-slate-200" />
            <p className="font-medium">
              No users found matching your criteria.
            </p>
          </div>
        )}
      </div>

      {/* --- FOOTER / PAGINATION --- */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={handlePageChange}
          onPageLimitChange={(limit) => {
            setPageLimit(limit);
            setCurrentPage(1);
          }}
          pageLimit={pageLimit}
        />
      </div>
    </div>
  );
}

// ---------------- HELPER COMPONENTS ----------------

function MetricIcon({
  icon,
  value,
  color,
  label,
}: {
  icon: React.ReactNode;
  value?: number;
  color: string;
  label: string;
}) {
  const colors: Record<string, string> = {
    blue: "bg-blue-50 text-blue-600 border-blue-100",
    emerald: "bg-emerald-50 text-emerald-600 border-emerald-100",
    amber: "bg-amber-50 text-amber-600 border-amber-100",
    slate: "bg-slate-50 text-slate-500 border-slate-200",
  };

  return (
    <div
      className={`flex items-center gap-1.5 px-2 py-1 rounded-md border ${colors[color]} min-w-[55px] justify-center shadow-sm`}
      title={label}
    >
      {icon}
      <span className="text-xs font-black">{value || 0}</span>
    </div>
  );
}
