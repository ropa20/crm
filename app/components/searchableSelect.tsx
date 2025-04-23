"use client";
import React, { useState, useEffect, useRef } from "react";

interface Option {
  label: string;
  value: string;
}

type RawOption = Option | string;

interface SearchableSelectProps {
  options: RawOption[];
  value: string;
  onChange: (value: string) => void;
  onDelete?: (value: string) => void; // Optional delete handler
  placeholder?: string;
  className?: string;
}

const SearchableSelect: React.FC<SearchableSelectProps> = ({
  options,
  value,
  onChange,
  onDelete,
  placeholder = "Select...",
  className = "",
}) => {
  const [search, setSearch] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  const normalized = React.useMemo<Option[]>(() => {
    return options.map(opt =>
      typeof opt === "string" ? { label: opt, value: opt } : opt
    );
  }, [options]);

  const filteredOptions = normalized.filter(opt =>
    opt.label.toLowerCase().includes(search.toLowerCase())
  );

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className={`relative w-full ${className}`} ref={wrapperRef}>
      <input
        type="text"
        className="w-full border border-gray-300 rounded-lg px-2 py-1 mt-1 text-xs md:text-sm focus:ring focus:ring-deepblue focus:outline-none"
        placeholder={placeholder}
        value={
          !isOpen && value
            ? normalized.find(opt => opt.value === value)?.label || ""
            : search
        }
        onChange={e => {
          setSearch(e.target.value);
          setIsOpen(true);
        }}
        onFocus={() => setIsOpen(true)}
      />

      {isOpen && (
        <ul className="absolute z-10 w-full bg-white shadow-md mt-1 max-h-48 overflow-y-auto rounded-md border border-gray-200 text-sm">
          {filteredOptions.length > 0 ? (
            filteredOptions.map(opt => (
              <li
                key={opt.value}
                className="flex justify-between items-center px-3 py-2 hover:bg-deepblue hover:text-white cursor-pointer text-xs md:text-sm"
              >
                <span
                  onClick={() => {
                    onChange(opt.value);
                    setSearch("");
                    setIsOpen(false);
                  }}
                  className="flex-1"
                >
                  {opt.label}
                </span>
                {onDelete && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDelete(opt.value);
                    }}
                    className="ml-2 text-red-500 hover:text-red-700"
                  >
                    ✕
                  </button>
                )}
              </li>
            ))
          ) : (
            <li className="px-3 py-2 text-gray-500 text-xs md:text-sm">
              No results found
            </li>
          )}
        </ul>
      )}
    </div>
  );
};

export default SearchableSelect;
