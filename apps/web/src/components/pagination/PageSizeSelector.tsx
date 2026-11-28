
interface PageSizeSelectorProps {
  value: number;
  onChange: (value: number) => void;
  options?: number[];
}

export default function PageSizeSelector({
  value,
  onChange,
  options = [5, 10, 20, 50],
}: PageSizeSelectorProps) {
  return (
    <div className="flex items-center gap-2">
      <label
        htmlFor="page-size"
        className="whitespace-nowrap text-sm text-text-secondary"
      >
        Rows per page
      </label>

      <select
        id="page-size"
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="rounded-lg border border-border bg-surface px-3 py-2 text-sm font-medium text-text outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </div>
  );
}
