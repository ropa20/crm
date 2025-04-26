"use client";

import React, { useState, ChangeEvent, FormEvent } from 'react';
import { NextPage } from 'next';

// Types
interface Step {
  id: string;
  name: string;
  status: 'Pending' | 'In Progress' | 'Completed';
  fileUrl?: string;
}
interface Application {
  id: string;
  name: string;
  steps: Step[];
}
const statusColors = {
  Pending: 'bg-bloodred',
  'In Progress': 'bg-orange-500',
  Completed: 'bg-parrotgreen',
};
const dummyData: Application[] = [
  {
    id: '1745672605580',
    name: 'Onboarding process',
    steps: [
      {
        id: '1745672617429',
        name: 'Account Creation',
        status: 'Completed',
        fileUrl: '',
      },
      {
        id: '1745672630123',
        name: 'Verify Email',
        status: 'Completed',
        fileUrl: '',
      },
      {
        id: '1745672640365',
        name: 'Profile Setup',
        status: 'In Progress',
        fileUrl: '',
      },
      {
        id: '1745672650687',
        name: 'Introductory Call',
        status: 'Pending',
        fileUrl: '',
      },
    ],
  },
  {
    id: '1745672749090',
    name: 'Exam Evaluation',
    steps: [
      {
        id: '1745672760000',
        name: 'Submit Answers',
        status: 'Pending',
        fileUrl: '',
      },
      {
        id: '1745672770000',
        name: 'Initial Review',
        status: 'Pending',
        fileUrl: '',
      },
    ],
  },
  {
    id: '1745672800000',
    name: 'Document Submission',
    steps: [
      {
        id: '1745672810000',
        name: 'Upload Passport',
        status: 'Completed',
        fileUrl: '',
      },
      {
        id: '1745672820000',
        name: 'Upload Photo',
        status: 'Completed',
        fileUrl: '',
      },
      {
        id: '1745672830000',
        name: 'Pay Fees',
        status: 'In Progress',
        fileUrl: '',
      },
    ],
  },
];
  
const ProcessPage: NextPage = () => {
  const [applications, setApplications] = useState<Application[]>(dummyData);
  const [appName, setAppName] = useState('');

  const addApplication = () => {
    if (!appName.trim()) return;
    setApplications(prev => [
      ...prev,
      { id: Date.now().toString(), name: appName.trim(), steps: [] }
    ]);
    setAppName('');
  };

  const addStep = (
    appId: string,
    stepName: string,
    status: Step['status'],
    file?: File
  ) => {
    const fileUrl = file ? URL.createObjectURL(file) : undefined;
    setApplications(prev => prev.map(app => {
      if (app.id !== appId) return app;
      return {
        ...app,
        steps: [
          ...app.steps,
          { id: Date.now().toString(), name: stepName, status, fileUrl }
        ]
      };
    }));
  };
console.log(applications);

  return (
    <div className="container bg-gray-100 p-4">
      <h1 className="md:text-2xl font-semibold text-center mb-4 border-deepblue border-2 text-deepblue p-2 rounded-lg">Application Management for Ropa Roy</h1>
      <div className="w-full md:w-1/2 flex mb-6 space-x-2">
        <input
          className="flex-1 px-2 py-1 border rounded focus:outline-none text-sm"
          placeholder="New Application"
          value={appName}
          onChange={e => setAppName(e.target.value)}
        />
        <button
          className="bg-gradient-to-r from-blue-900 to-deepblue text-white px-2 lg:px-6 py-2 lg:py-2 rounded-lg hover:bg-parrotgreen transition"
          onClick={addApplication}
        >Add</button>
      </div>

      <div className="space-y-6">
        {applications?.length > 0 ? applications.map(app => (
          <section key={app.id} className="bg-white rounded p-4 shadow">
            <h2 className="text-lg font-medium mb-2 truncate">{app.name}</h2>
            <div className="overflow-x-auto py-2">
              <div className="flex items-start space-x-4">
                {app.steps.map((step, idx) => (
                  <div key={step.id} className="flex-shrink-0 w-20 text-center">
                    <div className="relative mx-auto">
                      <div className={`${statusColors[step.status]} w-8 h-8 rounded-full flex items-center justify-center`}> 
                        {step.fileUrl ? (
                          <img src={step.fileUrl} alt="step" className="w-7 h-7 rounded-full object-cover" />
                        ) : (
                          <span className="text-white text-xs">{idx + 1}</span>
                        )}
                      </div>
                      {idx < app.steps.length - 1 && (
                        <div className="absolute top-3.5 right-[-40px] w-20 h-px bg-gray-300"></div>
                      )}
                    </div>
                    <div className="mt-1 text-xs font-medium truncate">{step.name}</div>
                  </div>
                ))}
                {app.steps.length === 0 && (
                  <div className="text-gray-500 py-2 text-xs">No steps yet</div>
                )}
              </div>
            </div>

            {/* Step Form */}
            <StepForm onAdd={(name, status, file) => addStep(app.id, name, status, file)} />
          </section>
        )) : 
        <div className="rounded-lg shadow-lg max-w-xl mx-auto">
            <img src="/nodata.jpg" className="w-full h-92 object-contain" alt="No Data" />
        </div>}
      </div>
    </div>
  );
};

// Compact StepForm
interface StepFormProps {
  onAdd: (name: string, status: Step['status'], file?: File) => void;
}
const StepForm: React.FC<StepFormProps> = ({ onAdd }) => {
  const [name, setName] = useState('');
  const [status, setStatus] = useState<Step['status']>('Pending');
  const [file, setFile] = useState<File>();

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onAdd(name.trim(), status, file);
    setName(''); setStatus('Pending'); setFile(undefined);
  };

  return (
    <form onSubmit={handleSubmit} className="mt-4 grid grid-cols-3 gap-2 text-sm">
      <input
        className="col-span-2 px-2 py-1 border rounded focus:outline-none"
        placeholder="Step"
        value={name}
        onChange={e => setName(e.target.value)}
      />
      <select
        className="px-2 py-1 border rounded focus:outline-none"
        value={status}
        onChange={e => setStatus(e.target.value as Step['status'])}
      >
        <option>Pending</option>
        <option>In Progress</option>
        <option>Completed</option>
      </select>
      <input
        type="file"
        accept="image/*,.pdf"
        className="col-span-2 text-xs"
        onChange={(e: ChangeEvent<HTMLInputElement>) => {
          if (e.target.files?.[0]) setFile(e.target.files[0]);
        }}
      />
      <button type="submit" className="px-2 py-1 bg-deepblue text-white rounded hover:bg-naranga transition text-xs">
        + Step
      </button>
    </form>
  );
};

export default ProcessPage;
