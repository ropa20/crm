import React, { ChangeEvent } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faEdit, faTrash, faTimes, faPlus, faUpload, faCheckCircle } from '@fortawesome/free-solid-svg-icons';

// Types
export interface Step {
  id: string;
  name: string;
  status: 'Pending' | 'In Progress' | 'Completed';
  fileUrl?: string;
}
export interface Application {
  id: string;
  name: string;
  steps: Step[];
}
export type Editing = { appId: string; stepId: string } | null;

const statusColors = {
  Pending: 'bg-bloodred',
  'In Progress': 'bg-orange-500',
  Completed: 'bg-parrotgreen',
};

interface AppCardProps {
  application: Application;
  editing: Editing;
  onSetEditing: React.Dispatch<React.SetStateAction<Editing>>;
  onSaveEdit: (appId: string, stepId: string) => void;
  onCancelEdit: () => void;
  onDeleteStep: (appId: string, stepId: string) => void;
  onAddStep: (appId: string) => void;
  handleImage: (appId: string, stepId: string, file: File) => void;
  newStepName: string;
  setNewStepName: React.Dispatch<React.SetStateAction<string>>;
  newStepStatus: Step['status'];
  setNewStepStatus: React.Dispatch<React.SetStateAction<Step['status']>>;
  newFile: File | null;
  setNewFile: React.Dispatch<React.SetStateAction<File | null>>;
  setApplications: React.Dispatch<React.SetStateAction<Application[]>>;
  onDeleteApplication: (appId: string) => void;
}

const ApplicationCard: React.FC<AppCardProps> = ({
  application: app,
  editing,
  onSetEditing,
  onSaveEdit,
  onCancelEdit,
  onDeleteStep,
  onAddStep,
  handleImage,
  newStepName,
  setNewStepName,
  newStepStatus,
  setNewStepStatus,
  newFile,
  setNewFile,
  setApplications,
  onDeleteApplication
}) => (
  <div className="bg-white p-4 rounded shadow">
    {/* Header with exit edit mode option */}
    <div className="flex justify-between items-center mb-4">
      <div className='w-full flex justify-between'>
        <h2 className="text-lg font-semibold">{app.name}</h2>
        <button
          onClick={() => onDeleteApplication(app.id)}
          className="bg-red-200 p-2 rounded-lg text-red-600 hover:text-red-800 ml-2"
          title="Delete Application"
        >
          Delete
        </button>
      </div>
    </div>
    {/* Steps timeline */}
    <div className="relative pl-6">
      {app.steps.map((step, idx) => (
        <div key={step.id} className="flex items-center relative mb-8 last:mb-0">
          {/* Connector line */}
          {idx < app.steps.length - 1 && (
            <div className="absolute left-4 top-8 h-full w-px bg-gray-300"></div>
          )}
          {/* Circle node */}
          <div className="w-8 h-8 rounded-full bg-deepblue text-white flex items-center justify-center text-sm font-bold z-10">
            {idx + 1}
          </div>

          {/* Step content */}
          <div className="ml-4 flex-1 grid grid-cols-[1fr_80px_100px_80px_80px] items-center gap-2">
            {/* Name */}
            <div>
              {editing?.appId === app.id && editing?.stepId === step.id ? (
                <input
                  className="w-full border rounded px-2 py-1 text-sm"
                  value={step.name}
                  onChange={e => setApplications(prev => prev.map(a => a.id === app.id ? ({
                    ...a,
                    steps: a.steps.map(s => s.id === step.id ? { ...s, name: e.target.value } : s)
                  }) : a))}
                />
              ) : (
                <span className="text-sm font-medium">{step.name}</span>
              )}
            </div>
            {/* Status */}
            <div>
              {editing?.appId === app.id && editing?.stepId === step.id ? (
                <select
                  className="border rounded px-2 py-1 text-sm"
                  value={step.status}
                  onChange={e => setApplications(prev => prev.map(a => a.id === app.id ? ({
                    ...a,
                    steps: a.steps.map(s => s.id === step.id ? { ...s, status: e.target.value as Step['status'] } : s)
                  }) : a))}
                >
                  <option>Pending</option>
                  <option>In Progress</option>
                  <option>Completed</option>
                </select>
              ) : (
                <span className={`px-2 py-1 rounded text-xs text-white ${statusColors[step.status]}`}>{step.status}</span>
              )}
            </div>
            {/* File/Image with upload UI */}
            <div className="w-24 h-16 flex items-center justify-center">
              {editing?.appId === app.id && editing?.stepId === step.id ? (
                <div className="flex flex-col items-center space-y-1">
                  <label className="cursor-pointer flex items-center space-x-1 text-blue-600">
                    <FontAwesomeIcon icon={faUpload} />
                    <span className="text-xs">Choose</span>
                    <input
                      type="file"
                      className="sr-only"
                      onChange={e => {
                        const file = e.target.files?.[0];
                        if (file) setNewFile(file);
                      }}
                    />
                  </label>
                  {newFile && (
                    <button
                      onClick={() => handleImage(app.id, step.id, newFile)}
                      className="text-green-600 text-xs flex items-center space-x-1"
                    >
                      <FontAwesomeIcon icon={faCheckCircle} />
                      <span>Upload</span>
                    </button>
                  )}
                </div>
              ) : step.fileUrl ? (
                <div className="relative">
                  <img src={step.fileUrl} className="w-24 h-16 object-cover rounded" />
                  <FontAwesomeIcon icon={faCheckCircle} className="absolute -top-1 -right-1 text-green-500 bg-white rounded-full" />
                </div>
              ) : (
                <div className="text-xs text-gray-500">No File</div>
              )}
            </div>
            {/* Actions */}
            <div className="flex space-x-2 justify-end">
              {editing?.appId === app.id && editing?.stepId === step.id ? (
                <>
                  <button onClick={() => onSaveEdit(app.id, step.id)} className="text-blue-600">
                    <FontAwesomeIcon icon={faEdit} />
                  </button>
                  <button onClick={onCancelEdit} className="text-gray-600">
                    <FontAwesomeIcon icon={faTimes} />
                  </button>
                </>
              ) : (
                <>
                  <button onClick={() => onSetEditing({ appId: app.id, stepId: step.id })} className="text-green-600">
                    <FontAwesomeIcon icon={faEdit} />
                  </button>
                  <button onClick={() => onDeleteStep(app.id, step.id)} className="text-red-600">
                    <FontAwesomeIcon icon={faTrash} />
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      ))}
      {app.steps.length === 0 && <div className="text-gray-500 text-sm ml-8">No steps defined</div>}
    </div>

    {/* Add New Step */}
    <div className="mt-4 border-t pt-4 ml-8">
      <div className="grid grid-cols-[1fr_100px_100px_80px] gap-2 items-center">
        <input
          className="border rounded px-2 py-1 text-sm"
          placeholder="New Step Name"
          value={newStepName}
          onChange={e => setNewStepName(e.target.value)}
        />
        <select
          className="border rounded px-2 py-1 text-sm"
          value={newStepStatus}
          onChange={e => setNewStepStatus(e.target.value as Step['status'])}
        >
          <option>Pending</option>
          <option>In Progress</option>
          <option>Completed</option>
        </select>
        <label className="cursor-pointer flex items-center space-x-1 text-deepblue">
          <FontAwesomeIcon icon={faUpload} />
          <span className="text-xs">Choose</span>
          <input
            type="file"
            className="sr-only"
            onChange={e => e.target.files?.[0] && setNewFile(e.target.files[0])}
          />
        </label>
        <button
          onClick={() => onAddStep(app.id)}
          className="bg-deepblue text-white px-3 py-1 rounded text-sm flex items-center justify-center space-x-1"
        >
          <FontAwesomeIcon icon={faPlus} />
          <span>Add</span>
        </button>
      </div>
    </div>
  </div>
);
export default ApplicationCard;
