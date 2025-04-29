"use client";

import React, { useState, useEffect, ChangeEvent, FormEvent, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import axios from 'axios';
import ApplicationCard from '@/app/components/ApplicationCard';

interface Step {
  id: string;
  name: string;
  status: 'Pending' | 'In Progress' | 'Completed';
  fileUrl?: any;
}
interface Application {
  id: string;
  name: string;
  steps: Step[];
}

type Editing = { appId: string; stepId: string } | null;

const dummyData: Application[] = [
  {
    id: 'app_001',
    name: 'Onboarding Process',
    steps: [
      {
        id: 'step_001',
        name: 'Account Creation',
        status: 'Completed',
        fileUrl: 'https://example.com/uploads/account_confirmation.pdf'
      },
      {
        id: 'step_002',
        name: 'Email Verification',
        status: 'Completed',
        fileUrl: null
      },
      {
        id: 'step_003',
        name: 'Profile Setup',
        status: 'In Progress',
        fileUrl: 'https://example.com/uploads/profile_photo.jpg'
      },
      {
        id: 'step_004',
        name: 'Introductory Call',
        status: 'Pending',
        fileUrl: null
      }
    ]
  },
  {
    id: 'app_002',
    name: 'Exam Evaluation',
    steps: [
      {
        id: 'step_005',
        name: 'Submit Answers',
        status: 'Pending',
        fileUrl: 'https://example.com/uploads/answersheet.pdf'
      },
      {
        id: 'step_006',
        name: 'Initial Review',
        status: 'Pending',
        fileUrl: null
      },
      {
        id: 'step_007',
        name: 'Final Feedback',
        status: 'Pending',
        fileUrl: null
      }
    ]
  },
  {
    id: 'app_003',
    name: 'Document Submission',
    steps: [
      {
        id: 'step_008',
        name: 'Upload Passport',
        status: 'Completed',
        fileUrl: 'https://example.com/uploads/passport_scan.pdf'
      },
      {
        id: 'step_009',
        name: 'Upload Photo',
        status: 'Completed',
        fileUrl: 'https://example.com/uploads/photo.jpg'
      },
      {
        id: 'step_010',
        name: 'Pay Fees',
        status: 'In Progress',
        fileUrl: null
      }
    ]
  }
];

const  ApplicationPageContent = () => {
  const params = useSearchParams();
  const userId = params.get('id');
  const router = useRouter();

  const [user, setUser] = useState<any>(null);
  const [applications, setApplications] = useState<Application[]>(dummyData);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Editing>(null);

  const [newStepName, setNewStepName] = useState('');
  const [newStepStatus, setNewStepStatus] = useState<Step['status']>('Pending');
  const [newFile, setNewFile] = useState<File | null>(null);
  const [newAppName, setNewAppName] = useState('');
  
  const handleAddApplication = async () => {
    if (!newAppName.trim()) return;
    if (!userId) {
      alert("Missing userId");
      return;
    }
  
    try {
      const { data: newApp } = await axios.post<Application>(
        `/api/users/${userId}/application`,
        { name: newAppName }
      );
      setApplications(apps => [...apps, newApp]);
      setNewAppName('');
    } catch (err) {
      console.error("Add application failed:", err);
      alert('Failed to add application');
    }
  };
  const handleDeleteApplication = async (appId: string) => {
    try {
      await axios.delete(`/api/users/${userId}/application/${appId}`);
      setApplications(prev => prev.filter(app => app.id !== appId));
    } catch (err) {
      console.error(err);
      alert("Failed to delete application");
    }
  };  
  useEffect(() => {
    if (!userId) return;
    const fetchData = async () => {
      try {
        const response = await axios.get(`/api/users?id=${userId}`);
        setUser(response.data);
        setApplications(response?.data?.applications);
      } catch (error) {
        console.error("Error fetching user data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [userId]);
// Create a new step under an application
const handleAddStep = async (appId: string) => {
  if (!newStepName.trim()) return;

  const payload = {
    name: newStepName,
    status: newStepStatus,
    // fileUrl: newFileUrl || null, // your generated S3 URL
  };

  try {
    const { data: newStep } = await axios.post<Step>(
      `/api/users/${userId}/application/${appId}/step`,
      payload
    );

    setApplications(apps =>
      apps.map(a =>
        a.id === appId ? { ...a, steps: [...a.steps, newStep] } : a
      )
    );

    // reset form
    setNewStepName('');
    setNewStepStatus('Pending');
    // setNewFileUrl(null); 
  } catch (err) {
    console.error(err);
    alert('Failed to add step');
  }
};

// Update an existing step
const handleSaveEdit = async (appId: string, stepId: string) => {
  const app = applications.find(a => a.id === appId);
  const step = app?.steps.find(s => s.id === stepId);
  if (!step) return;

  // Build JSON payload
  const payload = {
    name: step.name,
    status: step.status,
    fileUrl: step.fileUrl || null,  // your S3 URL
  };

  try {
    const { data: updatedStep } = await axios.put<Step>(
      `/api/users/${userId}/application/${appId}/step/${stepId}`,
      payload,
      { headers: { 'Content-Type': 'application/json' } }
    );

    setApplications(apps =>
      apps.map(a =>
        a.id === appId
          ? { ...a, steps: a.steps.map(s => (s.id === stepId ? updatedStep : s)) }
          : a
      )
    );

    setEditing(null);
    setNewFile(null);
  } catch (err) {
    console.error(err);
    alert('Failed to save edit');
  }
};

// Delete a step
const handleDeleteStep = async (appId: string, stepId: string) => {
  if (!confirm('Are you sure you want to delete this step?')) return;

  try {
    await axios.delete(`/api/users/${userId}/application/${appId}/step/${stepId}`);

    setApplications(apps =>
      apps.map(a =>
        a.id === appId
          ? { ...a, steps: a.steps.filter(s => s.id !== stepId) }
          : a
      )
    );
  } catch (err) {
    console.error(err);
    alert('Delete failed');
  }
};
const handleFileUpload = async (
  file: File,
  fieldName: string,
  setFieldValue: (field: string, value: any) => void,
  folderNameFromConfig?: string, // added folder
) => {
  setLoading(true); // Activate loading state
 const folderName = folderNameFromConfig ? folderNameFromConfig : fieldName.split(".").pop();// Extract the folder name from fieldName
  try {
      const response = await axios.post("/api/auth/sign_s3", {
          fileName: file.name,
          fileType: file.type,
          folderName: "user", // send folder name to backend
      });
        const { uploadURL, fileURL } = response.data;

      await fetch(uploadURL, {
          method: "PUT",
         body: file
      })
      setFieldValue(fieldName, fileURL);
  } catch (error) {
      console.error("Error uploading file:", error);
      alert("File upload failed. Please try again.");
  } finally {
      setLoading(false); // Deactivate loading state
  }
};
  const handleCancelEdit = () => {
    setEditing(null);
    setNewFile(null);
  };

  if (loading) return <div className="container p-4 text-center">Loading...</div>;
  if (error) return <div className="container p-4 text-red-500 text-center">{error}</div>;

  return (
    <div className="container mx-auto p-4 space-y-8">
      <button
          className="text-blue-500 underline hover:text-deepblue cursor-pointer"
          onClick={() => router.back()}
        >
          Back
      </button>
      <div className='w-1/3 bg-white pr-5 pl-1 py-2 rounded-full flex items-center gap-2'>
        <img className='h-10 w-10 border-2 border-deepblue rounded-full' src = {user?.profileImage}/>
        <h1 className='font-bold'>{user?.name} ~ {user?.phoneNumber}</h1>
      </div>
      {/* Add Application Form */}
      <div className="flex items-center space-x-2 mb-4">
        <input
          type="text"
          className="flex-1 border rounded px-3 py-1 text-sm"
          placeholder="New Application Name"
          value={newAppName}
          onChange={e => setNewAppName(e.target.value)}
        />
        <button
          onClick={handleAddApplication}
          className="bg-deepblue text-white px-4 py-1 rounded hover:bg-parrotgreen"
        >
          + Add Application
        </button>
      </div>
      {applications?.map(app => (
        <ApplicationCard
          key={app.id}
          application={app}
          editing={editing}
          onSetEditing={setEditing}
          onSaveEdit={handleSaveEdit}
          onCancelEdit={handleCancelEdit}
          onDeleteStep={handleDeleteStep}
          onAddStep={handleAddStep}
          newStepName={newStepName}
          setNewStepName={setNewStepName}
          newStepStatus={newStepStatus}
          setNewStepStatus={setNewStepStatus}
          newFile={newFile}
          setNewFile={setNewFile}
          setApplications={setApplications}
          //@ts-ignore
          handleImage={handleFileUpload}
          onDeleteApplication={handleDeleteApplication}
        />
      ))}
    </div>
  );
}
const ApplicationPage = () => {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <ApplicationPageContent />
    </Suspense>
  );
};
export default ApplicationPage;