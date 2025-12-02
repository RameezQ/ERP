"use client";
import React, { useState } from "react";
import { useFormik } from "formik";
import { Form } from "@heroui/react";
import PrimaryButton from "@/components/ui/PrimaryButton";
import SecButton from "@/components/ui/SecButton";
import FileUpload from "@/components/ui/FileUpload";
import SignatureUpload from "@/components/hr/employees/SignatureUpload";

const DocUpload = ({
  title,
  goNext,
  isLoading,
  goBack,
  setFormData,
  editingId,
  formData,
  onSaveAndClose,
}) => {
  const [sigMode, setSigMode] = useState("draw"); // 'draw' | 'upload'
  const formik = useFormik({
    initialValues: {
      documentFile: null,
      avatar: {},
      signature: formData?.signature || null,
    },

    onSubmit: (values) => {
      setFormData((prev) => ({
        ...prev,
        ...values,
      }));
      goNext?.(values);
    },
  });
  console.log("DocUpload formik.values:", formData);
  return (
    <div>
      {title === "Document Upload" && (
        <Form
          className="grid grid-cols-1 md:grid-cols-2 gap-4"
          onSubmit={formik.handleSubmit}
          encType="multipart/form-data"
        >
          <div className="md:col-span-1">
            <FileUpload
              accept="image/*"
              label="Upload Photo"
              folderName="avatars"
              initialValues={formData?.avatar ? [formData.avatar] : []}
              maxFiles={1}
              updateFiles={(files) => {
                formik.setFieldValue(
                  "avatar",
                  files?.[0]?.url ? files?.[0] : null
                );
              }}
            />
          </div>
          <div className="md:col-span-1">
            <FileUpload
              accept=".pdf"
              label="Upload Resume"
              folderName="documents"
              maxFiles={1}
              initialValues={
                Array.isArray(formData?.documentFile)
                  ? formData.documentFile
                  : formData?.documentFile
                  ? [formData.documentFile]
                  : []
              }
              updateFiles={(files) => {
                formik.setFieldValue("documentFile", files || null);
              }}
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-sm font-medium mb-2">Signature</label>
            <div className="flex gap-2 mb-3">
              <button
                type="button"
                onClick={() => setSigMode("draw")}
                className={`px-3 py-1 rounded border ${
                  sigMode === "draw"
                    ? "bg-primary text-primary-foreground"
                    : "bg-default-50 hover:bg-default-100"
                }`}
              >
                Draw on Canvas
              </button>
              <button
                type="button"
                onClick={() => setSigMode("upload")}
                className={`px-3 py-1 rounded border ${
                  sigMode === "upload"
                    ? "bg-primary text-primary-foreground"
                    : "bg-default-50 hover:bg-default-100"
                }`}
              >
                Upload Image
              </button>
            </div>
            {sigMode === "draw" ? (
              <SignatureUpload
                value={formik.values.signature}
                onChange={(sigUrl) =>
                  formik.setFieldValue("signature", sigUrl || "")
                }
              />
            ) : (
              <FileUpload
                accept="image/*"
                label="Upload Signature Image"
                folderName="signatures"
                maxFiles={1}
                showList={true}
                initialValues={[]}
                updateFiles={(files) =>
                  formik.setFieldValue("signature", files[0]?.url || "")
                }
              />
            )}
          </div>
          {(() => {
            const sig = formik.values.signature;
            const src =
              typeof sig === "string" ? sig : sig?.url || sig?.dataUrl;
            return !!src;
          })() ? (
            <div className="mt-3">
              <div className="text-sm text-default-500 mb-1">Saved preview</div>
              <img
                src={(() => {
                  const sig = formik.values.signature;
                  return typeof sig === "string"
                    ? sig
                    : sig?.url || sig?.dataUrl;
                })()}
                alt="Signature preview"
                className="max-h-28 border rounded"
              />
            </div>
          ) : null}

          <div className="md:col-span-2 flex justify-between mt-4">
            <SecButton color="primary" onClick={goBack}>
              Back
            </SecButton>
            <div className="flex items-center gap-2">
              {editingId && (
                <PrimaryButton
                  type="button"
                  disabled={isLoading}
                  onClick={async () => {
                    const errs = await formik.validateForm();
                    const hasErrors = Object.keys(errs || {}).length > 0;
                    if (hasErrors) {
                      formik.setTouched(
                        Object.fromEntries(
                          Object.keys(errs).map((k) => [k, true])
                        )
                      );
                      return;
                    }
                    onSaveAndClose &&
                      onSaveAndClose({
                        documentFile: formik.values.documentFile,
                        avatar: formik.values.avatar,
                        signature: formik.values.signature,
                      });
                  }}
                >
                  Save
                </PrimaryButton>
              )}
              <PrimaryButton
                color="primary"
                type="submit"
                isLoading={isLoading}
              >
                Next
              </PrimaryButton>
            </div>
          </div>
        </Form>
      )}
    </div>
  );
};

export default DocUpload;
