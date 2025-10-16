"use client";
import Image from "next/image";
import React from "react";
import {
  FaEnvelope,
  FaLinkedin,
  FaMapMarkerAlt,
  FaPhoneAlt,
  FaGlobe,
} from "react-icons/fa";

interface TemplateTwoProps {
  formData: any; // you can type it properly
  selectedColor: string;
}

export default function TemplateTwo({ formData, selectedColor }: TemplateTwoProps) {
  if (!formData) {
    return <p className="text-center text-gray-500 mt-20">No CV data available</p>;
  }

  return (
 <div className="flex w-full min-h-screen bg-white shadow-lg font-sans">
  {/* Left Sidebar */}
  <div className="w-2/4 text-white p-6 flex flex-col items-center" style={{ backgroundColor: '#1b232e' }}>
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
    <p className="text-sm text-blue-400">{formData.jobTitle}</p>

    {/* Contact */}
    <div className="w-full text-left text-sm space-y-2 break-words mt-6">
      <h2 className="text-md font-bold mb-2">CONTACT</h2>
      {formData.phone && (
        <p className="flex items-center gap-2">
          <FaPhoneAlt className="text-white" />
          <a href={`tel:${formData.phone}`} className="text-white hover:underline">{formData.phone}</a>
        </p>
      )}
      {formData.email && (
        <p className="flex items-center gap-2">
          <FaEnvelope className="text-white" />
          <a href={`mailto:${formData.email}`} className="text-white hover:underline">{formData.email}</a>
        </p>
      )}
      {formData.address && (
        <p className="flex items-center gap-2">
          <FaMapMarkerAlt className="text-white" />
          {formData.address.city}, {formData.address.country}
        </p>
      )}
      {formData.website && (
        <p className="flex items-center gap-2">
          <FaGlobe className="text-white" />
          <a href={`https://${formData.website}`} target="_blank" rel="noopener noreferrer" className="text-white hover:underline">
            {formData.website}
          </a>
        </p>
      )}
      {formData.linkedin && (
        <p className="flex items-center gap-2">
          <FaLinkedin className="text-white" />
          <a href={formData.linkedin} target="_blank" rel="noopener noreferrer" className="text-white hover:underline break-all">
            {formData.linkedin}
          </a>
        </p>
      )}
    </div>

    {/* Skills */}
    {Array.isArray(formData.skills) && formData.skills.length > 0 && (
      <div className="w-full text-sm space-y-1 mb-6 mt-6">
        <h2 className="text-md font-bold mb-2">SKILLS</h2>
        <ul className="list-disc pl-4">
          {formData.skills.map((skill: string, idx: number) => (
            <li key={idx}>{skill}</li>
          ))}
        </ul>
      </div>
    )}

    {/* Languages */}
    {formData.languages && formData.languages.length > 0 && (
      <div className="w-full text-sm mb-6">
        <h2 className="text-md font-bold mb-2">LANGUAGES</h2>
        <ul className="list-disc pl-4">
          {formData.languages.map((lang: any, idx: number) => (
            <li key={idx}>{lang.name}: {lang.proficiency}</li>
          ))}
        </ul>
      </div>
    )}

    {/* Hobbies */}
    {formData.hobbies && formData.hobbies.length > 0 && (
      <div className="w-full text-sm mb-6">
        <h2 className="text-md font-bold mb-2">HOBBIES</h2>
        <ul className="list-disc pl-4">
          {formData.hobbies.map((hobby: string, idx: number) => (
            <li key={idx}>{hobby}</li>
          ))}
        </ul>
      </div>
    )}
  </div>

  {/* Right Column */}
  <div className="w-2/3 p-8 text-black">
    {/* Profile */}
    {formData.about && (
      <div className="mb-6">
        <h2 className="text-lg font-bold mb-2">PROFILE</h2>
        <p className="text-sm text-gray-800">{formData.about}</p>
      </div>
    )}

    {/* Work Experience */}
    {Array.isArray(formData.workExperience) && formData.workExperience.length > 0 && (
      <div className="mb-6">
        <h2 className="text-lg font-bold mb-2">WORK EXPERIENCE</h2>
        {formData.workExperience.map((work: any, idx: number) => (
          <div key={idx} className="mb-4">
            <p className="font-bold text-black">{work.position}</p>
            <p className="text-sm text-gray-800">{work.company}</p>
            <p className="text-xs text-gray-600 mb-2">{work.startDate} – {work.endDate}</p>
            {work.description && (
              <ul className="list-disc list-inside space-y-1 text-sm text-gray-700">
                {work.description.split("•").map((point: string, i: number) =>
                  point.trim() ? <li key={i}>{point.trim()}</li> : null
                )}
              </ul>
            )}
          </div>
        ))}
      </div>
    )}

    {/* Education */}
    {Array.isArray(formData.education) && formData.education.length > 0 && (
      <div className="mb-6">
        <h2 className="text-lg font-bold mb-2">EDUCATION</h2>
        {formData.education.map((edu: any, idx: number) => (
          <div key={idx} className="mb-4">
            <p className="font-bold text-black text-sm">{edu.degree}</p>
            <p className="text-sm text-gray-800">{edu.institution}</p>
            <p className="text-xs text-gray-600">{edu.startYear} – {edu.endYear}</p>
          </div>
        ))}
      </div>
    )}

    {/* Projects */}
    {Array.isArray(formData.projects) && formData.projects.length > 0 && (
      <div className="mb-6">
        <h2 className="text-lg font-bold mb-2">PROJECTS</h2>
        {formData.projects.map((proj: any, idx: number) => (
          <div key={idx} className="mb-4">
            <p className="font-semibold text-black text-sm mb-1">{proj.title}</p>
            {proj.description && (
              <ul className="list-disc list-inside text-sm text-gray-700 space-y-1">
                {proj.description.split("•").map((point: string, i: number) =>
                  point.trim() ? <li key={i}>{point.trim()}</li> : null
                )}
              </ul>
            )}
          </div>
        ))}
      </div>
    )}
  </div>
</div>

  );
}
