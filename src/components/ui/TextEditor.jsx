// components/ui/TextEditor.jsx
"use client";

import { useEffect, useRef } from "react";
import { useQuill } from "react-quilljs";
import BlotFormatter from "quill-blot-formatter";
import "quill/dist/quill.snow.css";

const TextEditor = ({ value = "", onChange, placeholder, className }) => {
  const { quill, quillRef } = useQuill({
    theme: "snow",
    modules: {
      toolbar: [
        [{ header: [1, 2, 3, false] }],
        ["bold", "italic", "underline", "strike"],
        [{ list: "ordered" }, { list: "bullet" }],
        ["link", "image"],
        ["clean"],
      ],
    },
    placeholder,
  });

  const isInternalUpdate = useRef(false);

  // Register BlotFormatter globally (only once on client)
  if (typeof window !== "undefined") {
    const Quill = window.Quill;
    if (Quill && !Quill.imports["modules/blotFormatter"]) {
      Quill.register("modules/blotFormatter", BlotFormatter);
    }
  }

  // Sync external `value` → Quill (e.g., from Formik reset or initial load)
  useEffect(() => {
    if (quill && !isInternalUpdate.current) {
      const html = quill.root.innerHTML;
      if (html !== value) {
        quill.root.innerHTML = value || "";
      }
    }
    isInternalUpdate.current = false;
  }, [quill, value]);

  // Handle editor changes → notify parent (Formik)
  useEffect(() => {
    if (quill) {
      const handleChange = () => {
        isInternalUpdate.current = true;
        const html = quill.root.innerHTML;
        const isEmpty = html === "<p><br></p>" || html === "";
        onChange?.(isEmpty ? "" : html);
      };

      quill.on("text-change", handleChange);

      return () => {
        quill.off("text-change", handleChange);
      };
    }
  }, [quill, onChange]);

  return (
    <div className={className}>
      <div ref={quillRef} />
    </div>
  );
};

export default TextEditor;
