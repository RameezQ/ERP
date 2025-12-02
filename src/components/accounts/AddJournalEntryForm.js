"use client";
import { useState } from "react";
import {
  Input,
  Select,
  SelectItem,
  Textarea,
  Button,
  Card,
  CardBody,
  Table,
  TableHeader,
  TableColumn,
  TableBody,
  TableRow,
  TableCell,
  Tooltip,
} from "@heroui/react";
import { Save, X, Plus, Trash2, Check, Badge, Edit2 } from "lucide-react";
import { ListLayout } from "@/components/layouts";
import { AddJournalEntriesMetaData } from "@/utils/metaData";
import { Formik, Form, Field } from "formik";
import * as Yup from "yup";

const referenceTypes = [
  { id: "invoice", name: "Invoice" },
  { id: "bill", name: "Bill" },
  { id: "payment", name: "Payment" },
  { id: "manual", name: "Manual Entry" },
];

const currencies = [
  { id: "USD", name: "US Dollar (USD)" },
  { id: "EUR", name: "Euro (EUR)" },
  { id: "GBP", name: "British Pound (GBP)" },
  { id: "INR", name: "Indian Rupee (INR)" },
  { id: "PKR", name: "Pakistani Rupee (PKR)" },
];

const statuses = [
  { id: "draft", name: "Draft" },
  { id: "posted", name: "Posted" },
];

// Sample accounts (you can fetch from API)
const accounts = [
  { id: "1000", name: "1000-Cash" },
  { id: "1100", name: "1100-Accounts Receivable" },
  { id: "1200", name: "1200-Inventory" },
  { id: "2000", name: "2000-Accounts Payable" },
  { id: "3000", name: "3000-Owner's Equity" },
  { id: "4000", name: "4000-Sales Revenue" },
  { id: "5000", name: "5000-Cost of Goods Sold" },
  { id: "6000", name: "6000-Operating Expenses" },
];

// Validation schema
const validationSchema = Yup.object({
  date: Yup.date().required("Date is required"),
  referenceType: Yup.string().required("Reference type is required"),
  referenceId: Yup.string().required("Reference ID is required"),
  currency: Yup.string().required("Currency is required"),
  memo: Yup.string().required("Memo is required"),
  status: Yup.string().required("Status is required"),
});

export default function AddJournalEntryForm({ onCancel, onSubmit }) {
  const [query, setQuery] = useState(0);
  const [lines, setLines] = useState([]);
  const [editingLineId, setEditingLineId] = useState(null);

  const handleRefresh = () => {
    setQuery((prev) => prev + 1);
  };

  const initialValues = {
    date: new Date().toISOString().split("T")[0],
    referenceType: "",
    referenceId: "",
    currency: "PKR",
    memo: "",
    customer: "",
    status: "draft",
  };

  // Add new line
  const addNewLine = () => {
    const newLine = {
      id: Date.now(),
      account: "",
      description: "",
      debit: "",
      credit: "",
      isEditing: true,
    };
    setLines([...lines, newLine]);
    setEditingLineId(newLine.id);
  };

  // Save line
  const saveLine = (lineId) => {
    setLines(
      lines.map((line) =>
        line.id === lineId ? { ...line, isEditing: false } : line
      )
    );
    setEditingLineId(null);
  };

  // Delete line
  const deleteLine = (lineId) => {
    setLines(lines.filter((line) => line.id !== lineId));
    if (editingLineId === lineId) {
      setEditingLineId(null);
    }
  };

  // Update line field
  const updateLineField = (lineId, field, value) => {
    setLines(
      lines.map((line) =>
        line.id === lineId ? { ...line, [field]: value } : line
      )
    );
  };

  // Calculate totals
  const totalDebit = lines.reduce(
    (sum, line) => sum + (parseFloat(line.debit) || 0),
    0
  );
  const totalCredit = lines.reduce(
    (sum, line) => sum + (parseFloat(line.credit) || 0),
    0
  );

  const handleSubmit = (values, { setSubmitting }) => {
    // Validate that debits equal credits
    if (totalDebit !== totalCredit) {
      alert("Total Debits must equal Total Credits!");
      setSubmitting(false);
      return;
    }

    if (lines.length === 0) {
      alert("Please add at least one journal entry line!");
      setSubmitting(false);
      return;
    }

    const journalEntry = {
      ...values,
      lines: lines.map(({ isEditing, ...line }) => line),
      totalDebit,
      totalCredit,
    };

    console.log("Journal Entry Data:", journalEntry);
    onSubmit(journalEntry);
    setSubmitting(false);
  };
  const startEditing = (lineId) => {
    setLines(
      lines.map((line) =>
        line.id === lineId ? { ...line, isEditing: true } : line
      )
    );
    setEditingLineId(lineId);
  };

  return (
    <>
      <ListLayout
        metaData={AddJournalEntriesMetaData}
        showBack={true}
        showHome={true}
        isRefresh={false}
        actions={<div className="flex gap-3"></div>}
      >
        <Card className="w-full p-4">
          <CardBody>
            <Formik
              initialValues={initialValues}
              validationSchema={validationSchema}
              onSubmit={handleSubmit}
            >
              {({ values, setFieldValue, isSubmitting, errors, touched }) => (
                <Form className="space-y-6">
                  {/* Header Information */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Date */}
                    <Field name="date">
                      {({ field }) => (
                        <Input
                          label="Date"
                          type="date"
                          isRequired
                          {...field}
                          variant="bordered"
                          isInvalid={touched.date && !!errors.date}
                          errorMessage={touched.date && errors.date}
                        />
                      )}
                    </Field>

                    {/* Reference Type */}
                    <Field name="referenceType">
                      {({ field }) => (
                        <Select
                          label="Reference Type"
                          isRequired
                          placeholder="Select reference type"
                          selectedKeys={
                            values.referenceType ? [values.referenceType] : []
                          }
                          onSelectionChange={(keys) =>
                            setFieldValue(
                              "referenceType",
                              Array.from(keys)[0] || ""
                            )
                          }
                          variant="bordered"
                          isInvalid={
                            touched.referenceType && !!errors.referenceType
                          }
                          errorMessage={
                            touched.referenceType && errors.referenceType
                          }
                        >
                          {referenceTypes.map((type) => (
                            <SelectItem key={type.id} value={type.id}>
                              {type.name}
                            </SelectItem>
                          ))}
                        </Select>
                      )}
                    </Field>

                    {/* Reference ID */}
                    <Field name="referenceId">
                      {({ field }) => (
                        <Input
                          label="Reference ID"
                          isRequired
                          placeholder="Enter reference ID (e.g., INV-001)"
                          {...field}
                          variant="bordered"
                          isInvalid={
                            touched.referenceId && !!errors.referenceId
                          }
                          errorMessage={
                            touched.referenceId && errors.referenceId
                          }
                        />
                      )}
                    </Field>

                    {/* Currency  */}
                    <Field name="currency">
                      {({ field }) => (
                        <Select
                          label="Currency"
                          isRequired
                          placeholder="Select currency"
                          selectedKeys={
                            values.currency ? [values.currency] : []
                          }
                          onSelectionChange={(keys) =>
                            setFieldValue(
                              "currency",
                              Array.from(keys)[4] || "PKR"
                            )
                          }
                          variant="bordered"
                          isInvalid={touched.currency && !!errors.currency}
                          errorMessage={touched.currency && errors.currency}
                        >
                          {currencies.map((curr) => (
                            <SelectItem key={curr.id} value={curr.id}>
                              {curr.name}
                            </SelectItem>
                          ))}
                        </Select>
                      )}
                    </Field>

                    {/* Customer (Optional) */}
                    <Field name="customer">
                      {({ field }) => (
                        <Input
                          label="Customer (Optional)"
                          placeholder="Enter customer name or leave blank"
                          {...field}
                          variant="bordered"
                        />
                      )}
                    </Field>

                    {/* Status */}
                    <Field name="status">
                      {({ field }) => (
                        <Select
                          label="Status"
                          selectedKeys={values.status ? [values.status] : []}
                          onSelectionChange={(keys) =>
                            setFieldValue(
                              "status",
                              Array.from(keys)[0] || "draft"
                            )
                          }
                          variant="bordered"
                          isInvalid={touched.status && !!errors.status}
                          errorMessage={touched.status && errors.status}
                        >
                          {statuses.map((status) => (
                            <SelectItem key={status.id} value={status.id}>
                              {status.name}
                            </SelectItem>
                          ))}
                        </Select>
                      )}
                    </Field>
                  </div>

                  {/* Memo */}
                  <Field name="memo">
                    {({ field }) => (
                      <Textarea
                        label="Memo / Description"
                        placeholder="Enter a description for this journal entry"
                        {...field}
                        variant="bordered"
                        minRows={3}
                        isInvalid={touched.memo && !!errors.memo}
                        errorMessage={touched.memo && errors.memo}
                      />
                    )}
                  </Field>

                  {/* Journal Entry Lines Table */}
                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <h3 className="text-lg font-semibold text-gray-800">
                        Journal Entry Lines
                      </h3>
                      <Button
                        color="primary"
                        size="sm"
                        startContent={<Plus className="w-4 h-4" />}
                        onPress={addNewLine}
                        isDisabled={editingLineId !== null}
                      >
                        Add New Line
                      </Button>
                    </div>

                    <div className="rounded-xl border border-gray-200 overflow-hidden shadow-lg">
                      <Table
                        aria-label="Journal entry lines table"
                        classNames={{
                          base: "max-w-full",
                          table: "min-w-full",
                          th: "bg-gray-50 text-gray-600 font-medium text-sm",
                          td: "py-3 ",
                          tr: "border-b border-gray-100 hover:bg-gray-50/50",
                          thead: "[&>tr]:first:rounded-t-lg",
                          tbody: "divide-y divide-gray-100",
                        }}
                      >
                        <TableHeader>
                          <TableColumn className="text-left">
                            ACCOUNT
                          </TableColumn>
                          <TableColumn className="text-left">
                            DESCRIPTION
                          </TableColumn>
                          <TableColumn className="text-center w-32">
                            DEBIT
                          </TableColumn>
                          <TableColumn className="text-center w-32">
                            CREDIT
                          </TableColumn>
                          <TableColumn className="text-center w-24">
                            ACTIONS
                          </TableColumn>
                        </TableHeader>
                        <TableBody
                          emptyContent={
                            <div className="py-8 text-center text-gray-500">
                              <p>
                                No lines added. Click{" "}
                                <span className="font-medium text-primary">
                                  Add New Line
                                </span>{" "}
                                to start.
                              </p>
                            </div>
                          }
                        >
                          {lines.map((line) => (
                            <TableRow key={line.id}>
                              {/* Account */}
                              <TableCell>
                                {line.isEditing ? (
                                  <Select
                                    placeholder="Select account"
                                    size="sm"
                                    variant="bordered"
                                    selectedKeys={
                                      line.account
                                        ? new Set([line.account])
                                        : new Set()
                                    }
                                    onSelectionChange={(keys) =>
                                      updateLineField(
                                        line.id,
                                        "account",
                                        Array.from(keys)[0] || ""
                                      )
                                    }
                                    className="w-full"
                                    classNames={{
                                      trigger: "min-h-10 py-1.5 ",
                                    }}
                                  >
                                    {accounts.map((acc) => (
                                      <SelectItem key={acc.id} value={acc.id}>
                                        {acc.name}
                                      </SelectItem>
                                    ))}
                                  </Select>
                                ) : (
                                  <span className="font-medium text-gray-800">
                                    {accounts.find((a) => a.id === line.account)
                                      ?.name ||
                                      line.account ||
                                      "—"}
                                  </span>
                                )}
                              </TableCell>

                              {/* Description */}
                              <TableCell>
                                {line.isEditing ? (
                                  <Input
                                    placeholder="Description"
                                    size="sm"
                                    variant="bordered"
                                    value={line.description}
                                    onChange={(e) =>
                                      updateLineField(
                                        line.id,
                                        "description",
                                        e.target.value
                                      )
                                    }
                                    classNames={{
                                      inputWrapper: "h-10 py-1.5 px-2",
                                    }}
                                  />
                                ) : (
                                  <span className="text-gray-700">
                                    {line.description || "—"}
                                  </span>
                                )}
                              </TableCell>

                              {/* Debit */}
                              <TableCell className="text-right">
                                {line.isEditing ? (
                                  <Input
                                    placeholder="0.00"
                                    size="sm"
                                    variant="bordered"
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    value={line.debit}
                                    onChange={(e) =>
                                      updateLineField(
                                        line.id,
                                        "debit",
                                        e.target.value
                                      )
                                    }
                                    classNames={{
                                      inputWrapper:
                                        "h-10 py-1.5 px-2 justify-end",
                                    }}
                                  />
                                ) : (
                                  <span className="font-mono text-gray-800">
                                    {line.debit
                                      ? parseFloat(line.debit).toFixed(2)
                                      : "0.00"}
                                  </span>
                                )}
                              </TableCell>

                              {/* Credit */}
                              <TableCell className="text-right">
                                {line.isEditing ? (
                                  <Input
                                    placeholder="0.00"
                                    size="sm"
                                    type="number"
                                    variant="bordered"
                                    step="0.01"
                                    min="0"
                                    value={line.credit}
                                    onChange={(e) =>
                                      updateLineField(
                                        line.id,
                                        "credit",
                                        e.target.value
                                      )
                                    }
                                    classNames={{
                                      inputWrapper:
                                        "h-10 py-1.5 px-2 justify-end",
                                    }}
                                  />
                                ) : (
                                  <span className="font-mono text-gray-800">
                                    {line.credit
                                      ? parseFloat(line.credit).toFixed(2)
                                      : "0.00"}
                                  </span>
                                )}
                              </TableCell>

                              {/* Actions */}
                              <TableCell className="text-center">
                                <div className="flex justify-center gap-1.5">
                                  {line.isEditing ? (
                                    <Button
                                      size="sm"
                                      color="success"
                                      variant="flat"
                                      isIconOnly
                                      onPress={() => saveLine(line.id)}
                                      aria-label="Save line"
                                    >
                                      <Check className="w-4 h-4" />
                                    </Button>
                                  ) : (
                                    <Button
                                      size="sm"
                                      color="default"
                                      variant="flat"
                                      isIconOnly
                                      onPress={() => startEditing(line.id)} // ✅ now defined
                                      aria-label="Edit line"
                                    >
                                      <Edit2 className="w-4 h-4" />
                                    </Button>
                                  )}
                                  <Button
                                    size="sm"
                                    color="danger"
                                    variant="flat"
                                    isIconOnly
                                    onPress={() => deleteLine(line.id)}
                                    aria-label="Delete line"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </Button>
                                </div>
                              </TableCell>
                            </TableRow>
                          ))}

                          {/* Totals Row */}
                          {lines.length > 0 && (
                            <TableRow className="bg-gray-50 font-semibold">
                              <TableCell
                                colSpan={2}
                                className="text-left py-3 px-4"
                              >
                                <span className="font-semibold text-gray-700">
                                  TOTALS:
                                </span>
                              </TableCell>
                              <TableCell className="text-center py-3 px-4">
                                <span
                                  className={`font-mono font-semibold ${
                                    totalDebit !== totalCredit
                                      ? "text-red-600"
                                      : "text-gray-900"
                                  }`}
                                >
                                  {totalDebit.toFixed(2)}
                                </span>
                              </TableCell>
                              <TableCell className="text-center py-3 px-4">
                                <span
                                  className={`font-mono font-semibold ${
                                    totalDebit !== totalCredit
                                      ? "text-red-600"
                                      : "text-gray-900"
                                  }`}
                                >
                                  {totalCredit.toFixed(2)}
                                </span>
                              </TableCell>
                              <TableCell className="text-center py-3 px-4">
                                {totalDebit !== totalCredit && (
                                  <Tooltip
                                    content="Debit and credit totals must be equal"
                                    color="danger"
                                  >
                                    <Badge
                                      color="danger"
                                      variant="flat"
                                      className="text-xs px-2 py-0.5"
                                    >
                                      Unbalanced
                                    </Badge>
                                  </Tooltip>
                                )}
                              </TableCell>
                            </TableRow>
                          )}
                        </TableBody>
                      </Table>
                      <div className=" px-6 py-4 w-full">
                        <Button
                          color="primary"
                          className="w-full"
                          size="sm"
                          startContent={<Plus className="w-4 h-4" />}
                          onPress={addNewLine}
                          isDisabled={editingLineId !== null}
                        >
                          Add New Line
                        </Button>
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex justify-end gap-3 pt-4 border-t">
                    <Button variant="flat" color="danger" onPress={onCancel}>
                      <X className="w-4 h-4 mr-2" />
                      Cancel
                    </Button>
                    <Button
                      color="primary"
                      type="submit"
                      isDisabled={isSubmitting || editingLineId !== null}
                      startContent={<Save className="w-4 h-4" />}
                    >
                      Save Journal Entry
                    </Button>
                  </div>
                </Form>
              )}
            </Formik>
          </CardBody>
        </Card>
      </ListLayout>
    </>
  );
}
