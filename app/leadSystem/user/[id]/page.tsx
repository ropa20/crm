"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import apiClient from "@/app/utils/apiClient";
import {
  User,
  Mail,
  Phone,
  Calendar,
  Shield,
  Hash,
  ChevronDown,
  ChevronUp,
  CreditCard,
  ShoppingCart,
  FileText,
  Clock,
  ArrowLeft,
  Edit,
} from "lucide-react";

export default function UserDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const [data, setData] = useState<any>(null);
  const [tab, setTab] = useState("applications");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await apiClient.get(`/api/users/${id}/summary`);
        setData(res.data);
      } catch (err) {
        console.error("Fetch error", err);
      } finally {
        setLoading(false);
      }
    };
    if (id) fetchData();
  }, [id]);

  if (loading)
    return (
      <div className="p-10 flex justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  if (!data)
    return (
      <div className="p-10 text-center text-slate-500">
        User records not found.
      </div>
    );

  const { user, applications, paidOrders, pendingOrders, carts } = data;

  return (
    <div className="container">
      {/* --- BREADCRUMB & ACTIONS --- */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => router.back()}
          className="flex items-center text-slate-500 hover:text-slate-800 transition-colors text-sm font-medium"
        >
          <ArrowLeft size={16} className="mr-2 my-5" /> Back to Users
        </button>
        <button
          title="Edit"
          onClick={(e) => {
            e.stopPropagation();
            router.push(`/leadSystem/user/${user._id}/edit`);
          }}
          className=""
        >
          <Edit size={18} />
        </button>
      </div>

      {/* --- USER HEADER CARD --- */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 lg:p-8">
        <div className="flex flex-col md:flex-row md:items-center gap-6">
          <div className="h-20 w-20 bg-blue-100 text-blue-600 rounded-2xl flex items-center justify-center">
            <User size={40} />
          </div>
          <div className="flex-1 space-y-1">
            <h1 className="text-2xl font-bold text-slate-900">
              {user.name || "Anonymous User"}
            </h1>
            <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-500">
              <span className="flex items-center gap-1.5">
                <Hash size={14} /> {user._id}
              </span>
              <span className="flex items-center gap-1.5">
                <Shield size={14} /> {user.role || "customer"}
              </span>
              <span className="flex items-center gap-1.5">
                <Calendar size={14} /> Joined{" "}
                {new Date(user.createdAt).toLocaleDateString()}
              </span>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-2 border-l pl-6 border-slate-100">
            <span className="flex items-center gap-2 text-sm font-medium text-slate-700">
              <Phone size={14} className="text-slate-400" />{" "}
              {user.phoneNumber || "No Phone"}
            </span>
            <span className="flex items-center gap-2 text-sm font-medium text-slate-700">
              <Mail size={14} className="text-slate-400" />{" "}
              {user.email || "No Email"}
            </span>
          </div>
        </div>
      </div>

      {/* --- TAB NAVIGATION --- */}
      <div className="flex border-b border-slate-200 gap-8 overflow-x-auto scrollbar-hide my-5">
        <TabItem
          active={tab === "applications"}
          onClick={() => setTab("applications")}
          icon={<FileText size={18} />}
          label="Applications"
          count={applications.length}
        />
        <TabItem
          active={tab === "paid"}
          onClick={() => setTab("paid")}
          icon={<CreditCard size={18} />}
          label="Paid Orders"
          count={paidOrders.length}
        />
        <TabItem
          active={tab === "pending"}
          onClick={() => setTab("pending")}
          icon={<Clock size={18} />}
          label="Pending"
          count={pendingOrders.length}
        />
        <TabItem
          active={tab === "carts"}
          onClick={() => setTab("carts")}
          icon={<ShoppingCart size={18} />}
          label="Carts"
          count={carts.length}
        />
      </div>

      {/* --- CONTENT AREA --- */}
      <div className="space-y-4">
        {tab === "applications" &&
          applications.map((app: any) => (
            <ExpandableCard
              key={app._id}
              title={`App: ${app.productId || "Service"} `}
              badge={app.status}
            >
              <div className="grid grid-cols-2 md:grid-cols-4 gap-6 p-2">
                {app?.metadata && app?.metadata?.slotDisplay && (
                  <Mini
                    label="Selected Slot"
                    value={app.metadata.slotDisplay}
                  />
                )}
                <Mini label="Instance" value={`#${app.instance}`} />
                <Mini label="Opened" value={app.isOpened ? "Yes" : "No"} />
                <Mini label="Last Updated" value={formatDate(app.updatedAt)} />
              </div>

              <div className="mt-6 space-y-4">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                  Form Submissions
                </h4>
                <div className="bg-slate-50 rounded-xl p-4 grid grid-cols-1 md:grid-cols-2 gap-4 border border-slate-100">
                  {app.data ? (
                    Object.entries(app.data).map(([key, val]: any) => (
                      <Mini
                        key={key}
                        label={key.replace(/([A-Z])/g, " $1").trim()}
                        value={String(val)}
                      />
                    ))
                  ) : (
                    <p className="text-sm text-slate-400 italic">
                      No data submitted yet
                    </p>
                  )}
                </div>
              </div>
            </ExpandableCard>
          ))}
        {tab === "paid" &&
          paidOrders.map((order: any) => (
            <ExpandableCard
              key={order._id}
              title={`Order #${order._id.slice(-6)}`}
              badge={order.status}
            >
              <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-6">
                <Mini
                  label="Amount Paid"
                  value={`₹${order.totalAmount}`}
                  bold
                />
                <Mini
                  label="Transaction ID"
                  value={order.payment?.merchantOrderId}
                />
                <Mini label="Date" value={formatDate(order.createdAt)} />
              </div>
              <div className="border-t pt-4">
                <p className="text-xs font-bold text-slate-400 uppercase mb-3">
                  Line Items
                </p>
                {order.items.map((item: any, i: number) => (
                  <div
                    key={i}
                    className="flex justify-between items-center py-2 text-sm border-b border-slate-50 last:border-0"
                  >
                    <span className="font-medium text-slate-700">
                      {item.title}
                      <span className="text-slate-400 ml-2">
                        x{item.quantity}
                      </span>
                    </span>
                    {item?.metadata?.slotDisplay}
                    <span className="font-mono text-slate-600">
                      ₹{item.price}
                    </span>
                  </div>
                ))}
              </div>
            </ExpandableCard>
          ))}
        {tab === "pending" &&
          pendingOrders.map((order: any) => (
            <ExpandableCard
              key={order._id}
              title={`Order #${order._id.slice(-6)}`}
              badge={order.status}
            >
              <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-6">
                <Mini
                  label="Pending Amount"
                  value={`₹${order.totalAmount}`}
                  bold
                />
                <Mini label="Date" value={formatDate(order.createdAt)} />
              </div>
              <div className="border-t pt-4">
                <p className="text-xs font-bold text-slate-400 uppercase mb-3">
                  Line Items
                </p>
                {order.items.map((item: any, i: number) => (
                  <div
                    key={i}
                    className="flex justify-between items-center py-2 text-sm border-b border-slate-50 last:border-0"
                  >
                    <span className="font-medium text-slate-700">
                      {item.title}{" "}
                      <span className="text-slate-400 ml-2">
                        x{item.quantity}
                      </span>
                    </span>
                    <span className="font-mono text-slate-600">
                      ₹{item.price}
                    </span>
                  </div>
                ))}
              </div>
            </ExpandableCard>
          ))}
        {tab === "carts" &&
          carts.map((order: any) => {
            const totalAmount = order.items.reduce(
              (sum: number, item: any) =>
                sum + item.price * (item.quantity || 1),
              0,
            );

            return (
              <ExpandableCard
                key={order._id}
                title={`Order #${order._id.slice(-6)}`}
                badge={order.status}
              >
                <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-6">
                  <Mini label="Total amount" value={`₹${totalAmount}`} bold />
                  <Mini label="Date" value={formatDate(order.createdAt)} />
                </div>

                <div className="border-t pt-4">
                  <p className="text-xs font-bold text-slate-400 uppercase mb-3">
                    Line Items
                  </p>

                  {order.items.map((item: any, i: number) => (
                    <div
                      key={i}
                      className="flex justify-between items-center py-2 text-sm border-b border-slate-50 last:border-0"
                    >
                      <span className="font-medium text-slate-700">
                        {item.title}
                        <span className="text-slate-400 ml-2">
                          x{item.quantity}
                        </span>
                      </span>

                      <span className="font-mono text-slate-600">
                        ₹{item.price}
                      </span>
                    </div>
                  ))}
                </div>
              </ExpandableCard>
            );
          })}
      </div>
    </div>
  );
}

/* ================= REUSABLE UI COMPONENTS ================= */

const TabItem = ({ active, onClick, icon, label, count }: any) => (
  <button
    onClick={onClick}
    className={`flex items-center gap-2 pb-4 px-1 text-sm font-semibold transition-all border-b-2 whitespace-nowrap ${
      active
        ? "border-blue-600 text-blue-600"
        : "border-transparent text-slate-400 hover:text-slate-600"
    }`}
  >
    {icon} {label}
    <span
      className={`text-[10px] px-1.5 py-0.5 rounded-full ${active ? "bg-blue-100" : "bg-slate-100 text-slate-500"}`}
    >
      {count}
    </span>
  </button>
);

const ExpandableCard = ({ title, children, badge }: any) => {
  const [open, setOpen] = useState(false);
  const statusColor =
    badge === "completed" || badge === "PAID"
      ? "bg-emerald-50 text-emerald-600 border-emerald-100"
      : "bg-amber-50 text-amber-600 border-amber-100";

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-shadow">
      <div
        className="p-4 flex items-center justify-between cursor-pointer select-none"
        onClick={() => setOpen(!open)}
      >
        <div className="flex items-center gap-4">
          <div className="p-2 bg-slate-50 rounded-lg text-slate-400">
            {open ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
          </div>
          <h3 className="font-bold text-slate-800">{title}</h3>
          {badge && (
            <span
              className={`text-[10px] font-black uppercase tracking-widest px-2.5 py-1 rounded-full border ${statusColor}`}
            >
              {badge}
            </span>
          )}
        </div>
      </div>
      {open && (
        <div className="p-6 border-t border-slate-100 bg-white">{children}</div>
      )}
    </div>
  );
};

const Mini = ({ label, value, bold }: any) => (
  <div className="space-y-1">
    <p className="text-[11px] font-bold text-slate-400 uppercase tracking-tight">
      {label}
    </p>
    <p
      className={`text-sm break-all ${bold ? "font-bold text-slate-900" : "font-medium text-slate-700"}`}
    >
      {value || "—"}
    </p>
  </div>
);

const formatDate = (d: string) => {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};
