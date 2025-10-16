"use client";
import Image from "next/image";
import React from "react";
import { FaEnvelope, FaLinkedin, FaMapMarkerAlt, FaPhoneAlt, FaGlobe } from "react-icons/fa";

interface TemplateOneProps {
  formData: any; // can type properly later
  selectedColor: string;
}

export default function TemplateOne({ formData, selectedColor }: TemplateOneProps) {
  if (!formData) {
    return <p className="text-center text-gray-500 mt-20">No CV data available</p>;
  }
console.log("Avatar URL:", formData.avatar);
  return (
  <div className="flex w-full min-h-screen bg-white shadow-lg font-sans">
  {/* Left Sidebar */}
  <div className="w-2/4 text-gray-800 p-6 flex flex-col items-center" style={{ backgroundColor: '#e0e0e0' }}>
    {/* Avatar */}
    
    <div className="w-32 h-32 rounded-full overflow-hidden border-4 border-white shadow mb-4">
      
      {formData.avatar ? (
        <Image
          src={formData.avatar}
          alt="Profile"
          width={128}
          height={128}
          className="w-full h-full object-cover"
          unoptimized
          crossOrigin="anonymous"
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center text-5xl bg-gray-700">
          👤
        </div>
      )}
    </div>

    {/* Name */}
    <h1 className="text-xl font-bold">{formData.firstName} {formData.lastName}</h1>

    {/* Contact */}
    <div className="w-full text-left text-sm space-y-2 break-words mt-3">
      <h2 className="text-lg font-bold mb-2 text-black">Contact</h2>
      {formData.address && (
        <p className="flex items-center gap-2">
          <FaMapMarkerAlt className="text-black" />
          {formData.address.city}, {formData.address.country}
        </p>
      )}
      <p className="flex items-center gap-2">
        <FaPhoneAlt className="text-black" />
        <a href={`tel:${formData.phone}`} className="text-black hover:underline">
          {formData.phone}
        </a>
      </p>
      {formData.website && (
        <p className="flex items-center gap-2">
          <FaGlobe className="text-black" />
          <a
            href={`https://${formData.website}`}
            className="text-black hover:underline"
            target="_blank"
            rel="noopener noreferrer"
          >
            {formData.website}
          </a>
        </p>
      )}
      {formData.linkedin && (
        <p className="flex items-center gap-2">
          <FaLinkedin className="text-black" />
          <a
            href={formData.linkedin}
            target="_blank"
            rel="noopener noreferrer"
            className="text-gray-800 hover:underline break-all"
          >
            {formData.linkedin}
          </a>
        </p>
      )}
      <p className="flex items-center gap-2">
        <FaEnvelope className="text-gray-800" />
        <a
          href={`mailto:${formData.email}`}
          className="text-gray-800 hover:underline break-all"
        >
          {formData.email}
        </a>
      </p>
    </div>

    {/* Skills */}
    {formData.skills?.length > 0 && (
      <div className="w-full text-sm space-y-1 mb-6 mt-6">
        <h2 className="text-lg font-bold mb-2 text-gray-800">Skills</h2>
        <ul className="list-disc pl-4">
          {formData.skills.map((skill: string, idx: number) => (
            <li key={idx}>{skill}</li>
          ))}
        </ul>
      </div>
    )}
  </div>

  {/* Right Column */}
  <div className="w-2/3 p-8 ttext-gray-800">
    {/* Profile */}
    {formData.about && (
      <div className="mb-6">
        <h2 className="text-lg font-bold mb-2 text-[#2f3e52]">Profile</h2>
        <p className="text-sm text-gray-700">{formData.about}</p>
      </div>
    )}

    {/* Work Experience */}
    {formData.workExperience?.length > 0 && (
      <div className="mb-6">
        <h2 className="text-lg font-bold mb-2 text-[#2f3e52]">Work Experience</h2>
        {formData.workExperience.map((work: any, idx: number) => (
          <div key={idx} className="mb-4">
            <p className="font-semibold text-gray-900">{work.position}</p>
            <p className="text-semibold text-gray-900">{work.company}</p>
            <p className="text-xs text-gray-500 mb-2">
              {work.startDate} – {work.endDate}
            </p>
            <ul className="list-disc list-inside space-y-1 text-sm text-gray-600">
              {work.description
                ?.split("•")
                .filter((item: string) => item.trim() !== "")
                .map((point: string, i: number) => (
                  <li key={i}>{point.trim()}</li>
                ))}
            </ul>
          </div>
        ))}
      </div>
    )}

    {/* Education */}
    {formData.education?.length > 0 && (
      <div className="mb-6">
        <h2 className="text-lg font-bold mb-2 text-[#2f3e52]">Education</h2>
        {formData.education.map((edu: any, idx: number) => (
          <div key={idx} className="mb-4">
            <p className="font-semibold text-gray-900 text-sm">{edu.degree}</p>
            <p className="text-sm text-gray-700">{edu.institution}</p>
            <p className="text-xs text-gray-500">
              {edu.startYear} – {edu.endYear}
            </p>
          </div>
        ))}
      </div>
    )}

    {/* Projects */}
    {formData.projects?.length > 0 && (
      <div className="mb-6">
        <h2 className="text-lg font-bold mb-2 text-[#2f3e52]">Projects</h2>
        {formData.projects.map((proj: any, idx: number) => (
          <div key={idx} className="mb-4">
            <p className="font-semibold text-gray-900 text-sm mb-1">{proj.title}</p>
            <ul className="list-disc list-inside text-sm text-gray-600 space-y-1">
              {proj.description
                ?.split("•")
                .map((point: string, i: number) =>
                  point.trim() ? <li key={i}>{point.trim()}</li> : null
                )}
            </ul>
          </div>
        ))}
      </div>
    )}
  </div>
</div>

  );
}
