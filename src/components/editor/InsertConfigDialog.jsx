import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useLang } from "@/lib/i18n/LanguageContext";

const inputClass =
  "h-9 w-full rounded-md border border-border bg-background px-2.5 text-[12px] text-foreground outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/15";

/** Configuration d'un élément avant son insertion (les réglages fins restent dans le panneau Propriétés). */
export default function InsertConfigDialog({ item, onClose, onInsert }) {
  const { lang } = useLang();
  const L = (fr, en) => (lang === "en" ? en : fr);
  const fields = item.fields || [];
  const [values, setValues] = useState(() =>
    Object.fromEntries(fields.map((field) => [field.key, field.default ?? ""])),
  );

  const setValue = (key, value) => setValues((current) => ({ ...current, [key]: value }));

  return (
    <Dialog open onOpenChange={(value) => !value && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="text-[14px] font-bold">{L(item.fr, item.en)}</DialogTitle>
        </DialogHeader>
        <div className="space-y-2.5">
          {fields.map((field) => (
            <div key={field.key}>
              <label className="mb-1 block text-[11px] font-medium text-muted-foreground" htmlFor={`insert-${field.key}`}>
                {L(field.fr, field.en)}
              </label>
              {field.type === "select" ? (
                <select
                  id={`insert-${field.key}`}
                  value={values[field.key]}
                  onChange={(event) => setValue(field.key, event.target.value)}
                  className={inputClass}
                >
                  {field.options.map((option) => (
                    <option key={option.value} value={option.value}>
                      {L(option.fr, option.en)}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  id={`insert-${field.key}`}
                  type={field.type === "number" ? "number" : "text"}
                  min={field.min}
                  max={field.max}
                  value={values[field.key]}
                  onChange={(event) => setValue(field.key, event.target.value)}
                  className={inputClass}
                />
              )}
            </div>
          ))}
        </div>
        <div className="mt-4 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-md border border-border px-3 text-[12px] font-semibold transition-colors hover:bg-muted"
          >
            {L("Annuler", "Cancel")}
          </button>
          <button
            type="button"
            onClick={() => {
              onInsert(item.build(values));
              onClose();
            }}
            className="h-9 rounded-md bg-primary px-3.5 text-[12px] font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
          >
            {L("Insérer", "Insert")}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}