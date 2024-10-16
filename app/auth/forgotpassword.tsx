import React from 'react';

const ForgotPassword = () => {
  return (
    <div className="flex h-screen">
      {/* Left Section with Logo */}
      <div className="w-1/2 bg-deepblue flex items-center justify-center">
        <img 
          src="https://europassimmigration.s3.amazonaws.com/europass.logo.png"
          alt="Europass Immigration" 
          className="w-3/4"
        />
      </div>

      {/* Right Section with Form */}
      <div className="w-1/2 flex items-center justify-center">
        <div className="w-3/4">
          <h2 className="text-3xl font-bold text-deepblue">Admin Forgot Password</h2>
          <p className="text-sm text-deepblue mt-4">
            Please enter your email address below to receive a password reset link.
          </p>

          <div className="mt-8">
            {/* Email Input */}
            <div className="mb-6">
              <label className="block text-sm font-bold text-deepblue" htmlFor="email">
                Email
              </label>
              <input
                type="email"
                id="email"
                className="mt-1 p-3 block w-full border border-gray-300 rounded-lg focus:ring-deepblue focus:border-deepblue"
                placeholder="Enter your email"
              />
            </div>

            {/* Submit Button */}
            <button
              className="w-full bg-deepblue text-white py-3 rounded-full hover:bg-opacity-90 transition duration-300"
             
            >
              Send Reset Link
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;
