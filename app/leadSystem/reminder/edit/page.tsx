// components/ReminderEditPage.tsx
"use client";

import React, { useEffect, useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import AddEdit from "@/app/components/addedit";
import apiClient from "@/app/utils/apiClient";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";

// Validation schema including hidden fields
const reminderSchema = yup.object().shape({
  message: yup.string().required("Message is required"),
  time: yup.string().required("Time is required"),
  notified: yup.boolean().required(),
  type: yup.string().required(),
  targetId: yup.string().required(),
});

type ReminderForm = yup.InferType<typeof reminderSchema>;

// Only UI-rendered fields
const fields = [
  { label: "Message", name: "message", type: "textarea", placeholder: "Reminder message", required: true },
  { label: "Time", name: "time", type: "datetime-local", required: true },
  { label: "Notified", name: "notified", type: "checkbox" },
];

const ReminderEditPageContent: React.FC = () => {
  const params = useSearchParams();
  const id = params.get("id");
  const router = useRouter();

  const [initialData, setInitialData] = useState<ReminderForm | null>(null);
  const [hiddenFields, setHiddenFields] = useState<{ type: string; targetId: string }>({ type: "", targetId: "" });
  const [loading, setLoading] = useState(true);

  const {
    register,
    handleSubmit,
    reset,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<ReminderForm>({
    resolver: yupResolver(reminderSchema),
    defaultValues: {} as ReminderForm,
  });

  // Fetch existing reminder
  useEffect(() => {
    if (!id) {
      setLoading(false);
      return;
    }
    apiClient.get("/api/reminders/get", { params: { id } })
      .then(res => {
        const r = res.data.reminder;
        if (r) {
          const data: ReminderForm = {
            message: r.message,
            time: r.time.slice(0, 16),
            notified: r.notified,
            type: r.type,
            targetId: r.targetId,
          };
          setInitialData(data);
          setHiddenFields({ type: r.type, targetId: r.targetId });
          reset(data);
        }
      })
      .finally(() => setLoading(false));
  }, [id, reset]);

  // Handle save
  const onSubmit = async (formData: Omit<ReminderForm, 'type' | 'targetId'>) => {
    if (!id) return;
    const payload: ReminderForm = {
      ...formData,
      type: hiddenFields.type,
      targetId: hiddenFields.targetId,
    };
    try {
      await apiClient.put(`/api/reminders?id=${id}`, payload);
      router.push(`/leadSystem//reminder/${id}`);
    } catch (e) {
      console.error(e);
    }
  };

  if (loading) return <p>Loading...</p>;

  return (
    <div className="container mx-auto p-6">
      <button className="underline text-blue-500 mb-4" onClick={() => router.back()}>Cancel</button>
      <AddEdit
        fields={fields}
        initialData={initialData}
        register={register}
        errors={errors}
        //@ts-ignore
        onSubmit={onSubmit}
        isSubmitting={isSubmitting}
        submitLabel="Save Changes"
      />
    </div>
  );
};

export default function ReminderEditPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <ReminderEditPageContent />
    </Suspense>
  );
}
