import React, { forwardRef } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { Button, Card } from '../ui';

/** Add/edit form card used by every Settings tab. */
export const FormCard = forwardRef<
  HTMLFormElement,
  {
    title: string;
    isEditing: boolean;
    submitLabel: string;
    onSubmit: (e: React.FormEvent) => void;
    onCancel: () => void;
    children: React.ReactNode;
  }
>(({ title, isEditing, submitLabel, onSubmit, onCancel, children }, ref) => (
  <Card>
    <form ref={ref} onSubmit={onSubmit} className="scroll-mt-4">
      <div className="border-b border-slate-200 px-5 py-3">
        <h2 className="text-base font-semibold text-slate-900">{title}</h2>
      </div>
      <div className="grid grid-cols-1 gap-4 p-5 md:grid-cols-2 xl:grid-cols-3">{children}</div>
      <div className="flex gap-2 border-t border-slate-200 px-5 py-3">
        <Button type="submit" variant="primary">
          {submitLabel}
        </Button>
        {isEditing && (
          <Button variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
        )}
      </div>
    </form>
  </Card>
));
FormCard.displayName = 'FormCard';

/** Edit / Delete buttons for a table row. */
export const RowActions: React.FC<{ label: string; onEdit: () => void; onDelete: () => void }> = ({
  label,
  onEdit,
  onDelete,
}) => (
  <div className="flex justify-end gap-2">
    <Button size="sm" icon={<Pencil className="h-4 w-4" />} onClick={onEdit} aria-label={`Edit ${label}`}>
      Edit
    </Button>
    <Button
      size="sm"
      variant="danger"
      icon={<Trash2 className="h-4 w-4" />}
      onClick={onDelete}
      aria-label={`Delete ${label}`}
    >
      Delete
    </Button>
  </div>
);

/** Scrolls the form into view when a row's Edit button is pressed. */
export function scrollToForm(ref: React.RefObject<HTMLFormElement | null>) {
  ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
