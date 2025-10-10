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
    <div className="flex w-full min-h-screen bg-white shadow-lg">
      {/* Left Sidebar */}
      <div
        className="w-2/4 text-white p-6 flex flex-col items-center"
        style={{ backgroundColor: selectedColor }}
      >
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
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-5xl bg-gray-700">
              👤
            </div>
          )}
        </div>

        {/* Name */}
        <h1 className="text-xl font-bold">
          {formData.firstName} {formData.lastName}
        </h1>

        {/* Contact */}
        <div className="w-full text-left text-sm space-y-2 break-words mt-3">
          <h2 className="text-lg font-bold mb-2 text-white">Contact</h2>
          {formData.address && (
            <p className="flex items-center gap-2">
              <FaMapMarkerAlt className="text-white" />
              {formData.address.city}, {formData.address.country}
            </p>
          )}
          {formData.phone && (
            <p className="flex items-center gap-2">
              <FaPhoneAlt className="text-white" />
              <a href={`tel:${formData.phone}`} className="text-white hover:underline">
                {formData.phone}
              </a>
            </p>
          )}
          {formData.website && (
            <p className="flex items-center gap-2">
              <FaGlobe className="text-white" />
              <a
                href={`https://${formData.website}`}
                className="text-white hover:underline"
                target="_blank"
                rel="noopener noreferrer"
              >
                {formData.website}
              </a>
            </p>
          )}
          {formData.linkedin && (
            <p className="flex items-center gap-2">
              <FaLinkedin className="text-white" />
              <a
                href={formData.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="text-white hover:underline break-all"
              >
                {formData.linkedin}
              </a>
            </p>
          )}
          {formData.email && (
            <p className="flex items-center gap-2">
              <FaEnvelope className="text-white" />
              <a
                href={`mailto:${formData.email}`}
                className="text-white hover:underline break-all"
              >
                {formData.email}
              </a>
            </p>
          )}
        </div>

        {/* Skills */}
        {Array.isArray(formData.skills) && formData.skills.length > 0 && (
          <div className="w-full text-sm space-y-1 mb-6 mt-6">
            <h2 className="text-lg font-bold mb-2 text-white">Skills</h2>
            <ul className="list-disc pl-4">
              {formData.skills.map((skill: string, idx: number) => (
                <li key={idx}>{skill}</li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Right Column */}
      <div className="w-2/3 p-8">
        {/* Profile */}
        {formData.about && (
          <div className="mb-6">
            <h2 className="text-lg font-bold mb-2" style={{ color: selectedColor }}>
              Profile
            </h2>
            <p className="text-sm text-gray-700">{formData.about}</p>
          </div>
        )}

        {/* Work Experience */}
        {Array.isArray(formData.workExperience) && formData.workExperience.length > 0 && (
          <div className="mb-6">
            <h2 className="text-lg font-bold mb-2" style={{ color: selectedColor }}>
              Work Experience
            </h2>
            {formData.workExperience.map((work: any, idx: number) => (
              <div key={idx} className="mb-4">
                <p className="font-semibold text-gray-900">{work.position}</p>
                <p className="text-semibold text-gray-900">{work.company}</p>
                <p className="text-xs text-gray-500 mb-2">
                  {work.startDate} – {work.endDate}
                </p>
                {work.description && (
                  <ul className="list-disc list-inside space-y-1 text-sm text-gray-600">
                    {work.description
                      .split("•")
                      .filter((item: string) => item.trim() !== "")
                      .map((point: string, i: number) => (
                        <li key={i}>{point.trim()}</li>
                      ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Education */}
        {Array.isArray(formData.education) && formData.education.length > 0 && (
          <div className="mb-6">
            <h2 className="text-lg font-bold mb-2" style={{ color: selectedColor }}>
              Education
            </h2>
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
        {Array.isArray(formData.projects) && formData.projects.length > 0 && (
          <div className="mb-6">
            <h2 className="text-lg font-bold mb-2" style={{ color: selectedColor }}>
              Projects
            </h2>
            {formData.projects.map((proj: any, idx: number) => (
              <div key={idx} className="mb-4">
                <p className="font-semibold text-gray-900 text-sm mb-1">{proj.title}</p>
                {proj.description && (
                  <ul className="list-disc list-inside text-sm text-gray-600 space-y-1">
                    {proj.description
                      .split("•")
                      .filter((point: string) => point.trim() !== "")
                      .map((point: string, i: number) => (
                        <li key={i}>{point.trim()}</li>
                      ))}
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
