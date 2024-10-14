import React, { useState } from 'react';

const AddEdit = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    mobile: '',
    pan: '',
    aadhar: '',
    address: '',
    gender: '',
    username: '',
    password: '',
    position: '',
    adharDocument: null,
  });

  const handleChange = (e: any) => {
    const { name, value, files } = e.target;
    if (name === 'adharDocument') {
      setFormData({ ...formData, [name]: files[0] });
    } else {
      setFormData({ ...formData, [name]: value });
    }
  };

  const handleSubmit = (e: any) => {
    e.preventDefault();
    // Handle form submission
    console.log(formData);
  };

  return (
    <div className="bg-basicwhite min-h-screen"> 
      <div className="container mx-auto my-10 p-6 border rounded-lg bg-basicwhite mr-20">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex items-center space-x-4">
            <img
              src="/path/to/default/image.jpg" 
              alt="Profile"
              className="w-48 h-48 rounded-full border border-gray-300"
            />
            <div className="flex flex-col">
              <h2 className="text-2xl font-semibold mb-1 text-deepblue">Ropa Roy</h2>
              <h2 className="text-xl font-semibold text-gray-300">Developer</h2>
            </div>
          </div>
          <hr className="border-t border-gray-300 my-4" />
          {/* Other form fields */}
          <div className="flex space-x-4">
            <div className="flex flex-col flex-1">
              <label htmlFor="email" className="mb-1 font-semibold text-deepblue">Email</label>
              <input
                type="email"
                id="email"
                name="email"
                placeholder="Email"
                value={formData.email}
                onChange={handleChange}
                className="border rounded px-4 py-2 text-deepblue"
                required
              />
            </div>
            <div className="flex flex-col flex-1">
              <label htmlFor="mobile" className="mb-1 font-semibold text-deepblue">Mobile</label>
              <input
                type="tel"
                id="mobile"
                name="mobile"
                placeholder="Mobile"
                value={formData.mobile}
                onChange={handleChange}
                className="border rounded px-4 py-2 text-deepblue"
                required
              />
            </div>
            <div className="flex flex-col flex-1">
              <label htmlFor="pan" className="mb-1 font-semibold text-deepblue">PAN Card Number</label>
              <input
                type="text"
                id="pan"
                name="pan"
                placeholder="PAN Card Number"
                value={formData.pan}
                onChange={handleChange}
                className="border rounded px-4 py-2 text-deepblue"
                required
              />
            </div>
          </div>

          <div className="flex space-x-4">
            <div className="flex flex-col flex-1">
              <label htmlFor="aadhar" className="mb-1 font-semibold text-deepblue">Aadhar Card Number</label>
              <input
                type="text"
                id="aadhar"
                name="aadhar"
                placeholder="Aadhar Card Number"
                value={formData.aadhar}
                onChange={handleChange}
                className="border rounded px-4 py-2 text-deepblue"
                required
              />
            </div>
            <div className="flex flex-col flex-1">
              <label htmlFor="address" className="mb-1 font-semibold text-deepblue">Address</label>
              <textarea
                id="address"
                name="address"
                placeholder="Address"
                value={formData.address}
                onChange={handleChange}
                className="border rounded px-4 py-2 text-deepblue"
                required
              />
            </div>
            <div className="flex flex-col flex-1">
              <label htmlFor="gender" className="mb-1 font-semibold text-deepblue">Gender</label>
              <select
                id="gender"
                name="gender"
                value={formData.gender}
                onChange={handleChange}
                className="border rounded px-4 py-2 text-deepblue"
                required
              >
                <option value="">Select Gender</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </div>
          </div>

          <div className="flex space-x-4">
            <div className="flex flex-col flex-1">
              <label htmlFor="username" className="mb-1 font-semibold text-deepblue">Username</label>
              <input
                type="text"
                id="username"
                name="username"
                placeholder="Username"
                value={formData.username}
                onChange={handleChange}
                className="border rounded px-4 py-2 text-deepblue"
                required
              />
            </div>

            <div className="flex flex-col flex-1">
              <label htmlFor="password" className="mb-1 font-semibold text-deepblue">Password</label>
              <input
                type="password"
                id="password"
                name="password"
                placeholder="Password"
                value={formData.password}
                onChange={handleChange}
                className="border rounded px-4 py-2 text-deepblue"
                required
              />
            </div>
          </div>

          <div>
            <label className="block mb-2 text-deepblue">Aadhar Document (PDF, JPG, PNG, Max 1 MB):</label>
            <input
              type="file"
              name="adharDocument"
              onChange={handleChange}
              accept=".pdf, .jpg, .jpeg, .png"
              className="border rounded px-4 py-2 w-2/4 text-deepblue"
              required
            />
          </div>

          <div className="flex justify-center">
            <button
              type="submit"
              className="bg-deepblue text-white rounded-lg px-12 py-2 font-bold"
            >
              Add
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddEdit;
