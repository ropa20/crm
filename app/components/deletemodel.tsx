import React from 'react';

interface DeleteModalProps {
  show: boolean; // Ensure `show` is of boolean type
  onClose: () => void; // onClose is a function to close the modal
  onDelete: () => void; // onDelete is a function to confirm the deletion
}

const DeleteModal: React.FC<DeleteModalProps> = ({ show, onClose, onDelete }) => {
  if (!show) return null; // The modal won't render if `show` is false

  return (
    <div className="fixed inset-0 bg-gray-500 bg-opacity-50 flex items-center justify-center">
      <div className="bg-white rounded-lg p-6 w-96"> 
        <h2 className="text-lg font-semibold text-center mb-4">
          Are you sure you want to delete this?
        </h2>
        <div className="flex justify-between">
          <button
            className="bg-gray-200 text-gray-700 py-2 px-4 rounded-lg"
            onClick={onDelete}
          >
            Delete
          </button>
          <button
            className="bg-indigo-900 text-white py-2 px-4 rounded-lg"
            onClick={onClose}
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};

export default DeleteModal;
