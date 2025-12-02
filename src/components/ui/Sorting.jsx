// components/ui/SortableTableHeader.jsx
import { ArrowDownUp } from "lucide-react";

/**
 * A reusable table header component for sorting.
 *
 * @param {object} props
 * @param {string} props.label - The text to display in the header.
 * @param {string} props.columnKey - The key corresponding to the data column for sorting.
 * @param {string} props.sortBy - The currently selected sort column.
 * @param {string} props.sortOrder - The current sort order ('asc' or 'desc').
 * @param {function(string): void} props.handleSort - The function to call when the header is clicked.
 * @returns {JSX.Element}
 */
export default function Sorting({
  label,
  columnKey,
  sortBy,
  sortOrder,
  handleSort,
}) {
  const isCurrentSort = sortBy === columnKey;

  return (
    <div
      className="cursor-pointer"
      onClick={() => handleSort(columnKey)}>
      <div className="flex items-center gap-2">
        <span>{label}</span>
        <ArrowDownUp
          className={`size-3 ${
            isCurrentSort ? "text-primary-600" : "text-gray-400"
          }`}
        />
      </div>
    </div>
  );
}
