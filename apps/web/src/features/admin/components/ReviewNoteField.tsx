import FormField from "../../../components/ui/FormField";

interface ReviewNoteFieldProps {
  value: string;
  onChange: (value: string) => void;
}

export default function ReviewNoteField({ value, onChange }: ReviewNoteFieldProps) {
  return (
    <FormField label="Review note" name="review-note">
      <textarea
        id="review-note"
        aria-describedby="review-note-hint"
        rows={4}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Explain your decision or describe the changes needed."
        className="w-full resize-y rounded-xl border border-border bg-surface px-4 py-3.5 text-sm text-text outline-none transition placeholder:text-text-secondary/70 hover:border-primary/40 focus:border-primary focus:ring-4 focus:ring-primary/10"
      />
      <p id="review-note-hint" className="text-xs text-text-secondary">
        Required when rejecting or requesting changes.
      </p>
    </FormField>
  );
}
