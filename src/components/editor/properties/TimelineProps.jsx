import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { useLang } from "@/lib/i18n/LanguageContext";
import { TIMELINE_UNITS, formatTimelineDate, parseTimelineDate } from "@/lib/editor/dataModel";
import { uid } from "@/lib/editor/model";
import {
  ColorField,
  PanelSection,
  Segmented,
  SelectField,
  SmallButton,
  TextField,
  ToggleRow,
} from "../controls";

const DEFAULT_COLORS = ["#2475ED", "#12CBE8", "#28C98B", "#FACC35", "#8B5CF6", "#FB923C", "#EC65B4"];

export default function TimelineProps({ el, onChange }) {
  const { tx } = useLang();
  const L = (fr, en) => tx({ fr, en });
  const timeline = el.timeline || {};
  const events = Array.isArray(timeline.events) ? timeline.events : [];
  const categories = Array.isArray(timeline.categories) ? timeline.categories : [];
  const patch = (next) => onChange({ timeline: { ...timeline, ...next } });
  const [selected, setSelected] = useState(0);

  const updateEvent = (index, next) =>
    patch({ events: events.map((event, i) => (i === index ? { ...event, ...next } : event)) });

  const current = events[selected];

  return (
    <>
      <PanelSection title={L("Frise chronologique", "Timeline")}>
        <TextField label={L("Titre", "Title")} value={timeline.title || ""} onChange={(value) => patch({ title: value })} />
        <div>
          <p className="mb-1 text-[10px] font-medium text-muted-foreground">{L("Orientation", "Orientation")}</p>
          <Segmented
            value={timeline.orientation || "horizontal"}
            onChange={(value) => patch({ orientation: value })}
            options={[
              { value: "horizontal", label: L("Horizontale", "Horizontal") },
              { value: "vertical", label: L("Verticale", "Vertical") },
            ]}
          />
        </div>
        <div>
          <p className="mb-1 text-[10px] font-medium text-muted-foreground">{L("Positionnement", "Placement")}</p>
          <Segmented
            value={timeline.scale || "proportional"}
            onChange={(value) => patch({ scale: value })}
            options={[
              { value: "proportional", label: L("Proportionnel", "Proportional") },
              { value: "free", label: L("Libre", "Free") },
            ]}
          />
        </div>
        <SelectField
          label={L("Échelle", "Scale")}
          value={timeline.unit || "auto"}
          options={TIMELINE_UNITS.map((unit) => ({ value: unit.value, label: L(unit.fr, unit.en) }))}
          onChange={(value) => patch({ unit: value })}
        />
        <ColorField
          label={L("Couleur de l'axe", "Axis color")}
          value={timeline.lineColor || "#2475ED"}
          onChange={(value) => patch({ lineColor: value })}
        />
        <ToggleRow
          label={L("Afficher les descriptions", "Show descriptions")}
          checked={Boolean(timeline.showDescriptions)}
          onChange={(value) => patch({ showDescriptions: value })}
        />
        <ToggleRow
          label={L("Apparition progressive", "Progressive reveal")}
          checked={Boolean(timeline.animate)}
          onChange={(value) => patch({ animate: value })}
        />
      </PanelSection>

      <PanelSection title={L("Catégories", "Categories")}>
        <div className="space-y-1">
          {categories.map((category, index) => (
            <div key={category.id || index} className="flex items-center gap-1">
              <input
                type="color"
                value={category.color || DEFAULT_COLORS[index % DEFAULT_COLORS.length]}
                onChange={(event) =>
                  patch({
                    categories: categories.map((item, i) => (i === index ? { ...item, color: event.target.value } : item)),
                  })
                }
                className="h-6 w-6 shrink-0 cursor-pointer rounded border border-border bg-transparent"
                aria-label={L("Couleur de la catégorie", "Category color")}
              />
              <input
                value={category.label || ""}
                onChange={(event) =>
                  patch({
                    categories: categories.map((item, i) => (i === index ? { ...item, label: event.target.value } : item)),
                  })
                }
                className="min-w-0 flex-1 rounded border border-border bg-background px-1.5 py-1 text-[11px]"
                placeholder={L("Nom de la catégorie", "Category name")}
              />
              <button
                type="button"
                onClick={() => patch({ categories: categories.filter((_, i) => i !== index) })}
                className="rounded p-1 text-muted-foreground hover:text-destructive"
                aria-label={L("Supprimer la catégorie", "Delete category")}
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </div>
          ))}
          <SmallButton
            icon={Plus}
            variant="outline"
            className="w-full"
            onClick={() =>
              patch({
                categories: [
                  ...categories,
                  {
                    id: uid(),
                    label: `${L("Catégorie", "Category")} ${categories.length + 1}`,
                    color: DEFAULT_COLORS[categories.length % DEFAULT_COLORS.length],
                  },
                ],
              })
            }
          >
            {L("Catégorie", "Category")}
          </SmallButton>
        </div>
      </PanelSection>

      <PanelSection title={L("Événements", "Events")}>
        <div className="space-y-1">
          {events.map((event, index) => {
            const parsed = parseTimelineDate(event.start ?? event.year ?? "");
            const active = selected === index;
            return (
              <div
                key={event.id || index}
                className={`rounded-md border p-1.5 ${active ? "border-primary bg-primary/5" : "border-border"}`}
              >
                <div className="flex items-center gap-1">
                  <input
                    value={event.start ?? event.year ?? ""}
                    onChange={(input) => updateEvent(index, { start: input.target.value, year: undefined })}
                    onFocus={() => setSelected(index)}
                    className={`w-16 rounded border px-1 py-1 text-[11px] font-semibold ${
                      parsed.error ? "border-destructive bg-destructive/10 text-destructive" : "border-border bg-background"
                    }`}
                    placeholder="1789"
                    aria-label={L("Date de début", "Start date")}
                    title={parsed.error ? L("Date non reconnue", "Unrecognised date") : formatTimelineDate(parsed.value)}
                  />
                  <input
                    value={event.label || ""}
                    onChange={(input) => updateEvent(index, { label: input.target.value })}
                    onFocus={() => setSelected(index)}
                    className="min-w-0 flex-1 rounded border border-border bg-background px-1.5 py-1 text-[11px]"
                    placeholder={L("Événement", "Event")}
                    aria-label={L("Libellé de l'événement", "Event label")}
                  />
                  <button
                    type="button"
                    onClick={() => patch({ events: events.filter((_, i) => i !== index) })}
                    className="rounded p-1 text-muted-foreground hover:text-destructive"
                    aria-label={L("Supprimer l'événement", "Delete event")}
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
                {active ? (
                  <div className="mt-1.5 space-y-1.5">
                    <div className="grid grid-cols-2 gap-1">
                      <input
                        value={event.end || ""}
                        onChange={(input) => updateEvent(index, { end: input.target.value })}
                        className="h-6 rounded border border-border bg-background px-1 text-[10.5px]"
                        placeholder={L("Fin (période)", "End (period)")}
                        aria-label={L("Date de fin", "End date")}
                      />
                      <select
                        value={event.categoryId || ""}
                        onChange={(input) => updateEvent(index, { categoryId: input.target.value })}
                        className="h-6 rounded border border-border bg-background px-1 text-[10.5px]"
                        aria-label={L("Catégorie", "Category")}
                      >
                        <option value="">{L("Sans catégorie", "No category")}</option>
                        {categories.map((category) => (
                          <option key={category.id} value={category.id}>
                            {category.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <textarea
                      value={event.description || ""}
                      onChange={(input) => updateEvent(index, { description: input.target.value })}
                      rows={2}
                      className="w-full resize-none rounded border border-border bg-background px-1.5 py-1 text-[10.5px]"
                      placeholder={L("Description, image, lien…", "Description, image, link…")}
                      aria-label={L("Description", "Description")}
                    />
                    <input
                      value={event.image || ""}
                      onChange={(input) => updateEvent(index, { image: input.target.value })}
                      className="h-6 w-full rounded border border-border bg-background px-1 text-[10.5px]"
                      placeholder={L("Image (URL)", "Image (URL)")}
                      aria-label={L("Image", "Image")}
                    />
                  </div>
                ) : null}
              </div>
            );
          })}
          <SmallButton
            icon={Plus}
            variant="outline"
            className="w-full"
            onClick={() =>
              patch({
                events: [
                  ...events,
                  { id: uid(), start: "", label: L("Nouvel événement", "New event"), description: "" },
                ],
              })
            }
          >
            {L("Événement", "Event")}
          </SmallButton>
        </div>
        <p className="text-[9.5px] leading-snug text-muted-foreground">
          {L(
            "Dates acceptées : 1789, 1789-07-14, 500 av. J.-C. ou -500. Deux événements à la même date sont décalés automatiquement.",
            "Accepted dates: 1789, 1789-07-14, 500 BC or -500. Two events on the same date are offset automatically.",
          )}
        </p>
        {current?.image ? (
          <p className="text-[9.5px] text-muted-foreground">
            {L("Image enregistrée pour cet événement.", "Image saved for this event.")}
          </p>
        ) : null}
      </PanelSection>
    </>
  );
}