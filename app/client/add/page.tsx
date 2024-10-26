"use client";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import View from "@/app/components/view";
import axios from "axios";

const ContactViewPageContent = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const id = searchParams.get("id");
  const [contactData, setContactData] = useState(null);

  
  const contactFields: { label: string; value: string; type: "text" | "number" | "select" | "file" }[] = [
    { label: "Name", value: "name", type: "text" },
    { label: "Email", value: "email", type: "text" },
    { label: "Mobile", value: "phoneNumber", type: "text" },
    { label: "Action taken", value: "action", type: "text" },
  ];

  useEffect(() => {
    const fetchContactData = async () => {
      if (id) {
        try {
          const response = await axios.get(`/api/contact?id=${id}`);
          setContactData(response.data);
        } catch (error) {
          console.error("Error fetching contact data:", error);
        }
      }
    };
    fetchContactData();
  }, [id]);

  return (
    <div className="container">
      <button
        className="text-blue-500 underline hover:text-deepblue mb-4"
        onClick={() => router.push("/contact")}
      >
        Back to Contacts
      </button>
      {contactData ? (
        <View item={contactData} 
        fields={contactFields} />
      ) : (
        <div>Loading...</div>
      )}
    </div>
  );
};

const ContactViewPage = () => (
  <Suspense fallback={<div>Loading...</div>}>
    <ContactViewPageContent />
  </Suspense>
);

export default ContactViewPage;
