import { useState } from 'react';
import { AlertCircle, CalendarPlus, Plus, Sparkles, Trash2 } from 'lucide-react';
import {
  CATEGORIES,
  MAX_CREDIT_COST,
  MIN_CREDIT_COST,
  SESSION_DURATIONS,
  SKILL_LEVELS,
} from '../../config/appConfig';
import { useApp } from '../../hooks/useApp';
import type { SessionDuration, SkillCategory, SkillLevel } from '../../types';
import { isPromiseLike } from '../../utils/asyncAction';
import { formatDateTime, toLocalDateTimeInputValue } from '../../utils/dateUtils';
import { Button } from '../common/Button';

export function CreateOfferForm() {
  const { publishOffer } = useApp();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<SkillCategory>('Programming');
  const [level, setLevel] = useState<SkillLevel>('Beginner');
  const [duration, setDuration] = useState<SessionDuration>(60);
  const [creditCost, setCreditCost] = useState<number>(3);
  const [slotInput, setSlotInput] = useState<string>(() => {
    const d = new Date(Date.now() + 24 * 60 * 60 * 1000);
    d.setMinutes(0, 0, 0);
    return toLocalDateTimeInputValue(d);
  });
  const [slotStartTimes, setSlotStartTimes] = useState<string[]>([]);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleAddSlot = (isoToAdd?: string) => {
    setFormError(null);
    const raw = isoToAdd ?? slotInput;
    if (!raw) {
      setFormError('Please select a date and time for the slot.');
      return;
    }
    const parsed = new Date(raw);
    if (Number.isNaN(parsed.getTime())) {
      setFormError('Invalid date/time format.');
      return;
    }
    if (parsed.getTime() <= Date.now()) {
      setFormError('Time slots must be scheduled in the future.');
      return;
    }
    const iso = parsed.toISOString();
    if (slotStartTimes.includes(iso)) {
      setFormError('This time slot is already added.');
      return;
    }
    setSlotStartTimes((prev) =>
      [...prev, iso].sort((a, b) => new Date(a).getTime() - new Date(b).getTime())
    );
  };

  const addQuickPreset = (hoursFromNow: number) => {
    const d = new Date(Date.now() + hoursFromNow * 60 * 60 * 1000);
    d.setSeconds(0, 0);
    handleAddSlot(d.toISOString());
  };

  const removeSlot = (iso: string) => {
    setSlotStartTimes((prev) => prev.filter((s) => s !== iso));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setFormError(null);

    const outcome = publishOffer({
      title,
      description,
      category,
      level,
      duration,
      creditCost,
      slotStartTimes,
    });

    const applyOutcome = (res: Awaited<typeof outcome>) => {
      if (!res.success) {
        setFormError(res.message);
        return;
      }
      setTitle('');
      setDescription('');
      setCategory('Programming');
      setLevel('Beginner');
      setDuration(60);
      setCreditCost(3);
      setSlotStartTimes([]);
    };

    if (isPromiseLike(outcome)) {
      setIsSubmitting(true);
      void outcome.then(applyOutcome).finally(() => setIsSubmitting(false));
    } else {
      applyOutcome(outcome);
    }
  };

  return (
    <section className="surface-card rounded-2xl p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E8EAF1] pb-4 dark:border-[#24283B]">
        <div>
          <h2 className="text-sm sm:text-base font-bold text-[#171827] dark:text-[#F4F5FA]">
            Create a Skill Offer
          </h2>
          <p className="mt-0.5 text-xs text-[#74778A] dark:text-[#9498B0]">
            Share your expertise with peers and earn time credits after each completed session.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#DCD7FA] bg-[#EEECFD] px-2.5 py-1 text-[11px] font-semibold text-[#4335D6] dark:border-[#37307A] dark:bg-[#231F4E] dark:text-[#C5BFFB]">
          <Sparkles className="h-3 w-3" />
          Earn 1–5 credits / session
        </span>
      </div>

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label
              htmlFor="offer-title"
              className="block text-xs font-semibold text-[#171827] dark:text-[#F4F5FA]"
            >
              Skill Title *
            </label>
            <input
              id="offer-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. FastAPI Microservices Crash Course"
              className="mt-1.5 h-10 w-full rounded-xl border border-[#E8EAF1] bg-[#F7F8FC] px-3 text-sm text-[#171827] placeholder:text-[#9498B0] transition-colors focus:border-[#5546E8] focus:bg-white focus:outline-none dark:border-[#24283B] dark:bg-[#191C2B] dark:text-[#F4F5FA]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="offer-category"
                className="block text-xs font-semibold text-[#171827] dark:text-[#F4F5FA]"
              >
                Category *
              </label>
              <select
                id="offer-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as SkillCategory)}
                className="mt-1.5 h-10 w-full rounded-xl border border-[#E8EAF1] bg-[#F7F8FC] px-2.5 text-sm font-medium text-[#171827] transition-colors focus:border-[#5546E8] focus:bg-white focus:outline-none dark:border-[#24283B] dark:bg-[#191C2B] dark:text-[#F4F5FA] cursor-pointer"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="offer-level"
                className="block text-xs font-semibold text-[#171827] dark:text-[#F4F5FA]"
              >
                Skill Level *
              </label>
              <select
                id="offer-level"
                value={level}
                onChange={(e) => setLevel(e.target.value as SkillLevel)}
                className="mt-1.5 h-10 w-full rounded-xl border border-[#E8EAF1] bg-[#F7F8FC] px-2.5 text-sm font-medium text-[#171827] transition-colors focus:border-[#5546E8] focus:bg-white focus:outline-none dark:border-[#24283B] dark:bg-[#191C2B] dark:text-[#F4F5FA] cursor-pointer"
              >
                {SKILL_LEVELS.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div>
          <label
            htmlFor="offer-description"
            className="block text-xs font-semibold text-[#171827] dark:text-[#F4F5FA]"
          >
            Short Description *
          </label>
          <textarea
            id="offer-description"
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe what learners will practice and walk away with..."
            className="mt-1.5 w-full rounded-xl border border-[#E8EAF1] bg-[#F7F8FC] p-3 text-sm text-[#171827] placeholder:text-[#9498B0] transition-colors focus:border-[#5546E8] focus:bg-white focus:outline-none dark:border-[#24283B] dark:bg-[#191C2B] dark:text-[#F4F5FA]"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <span className="block text-xs font-semibold text-[#171827] dark:text-[#F4F5FA]">
              Session Duration *
            </span>
            <div className="mt-1.5 grid grid-cols-2 gap-2">
              {SESSION_DURATIONS.map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => setDuration(mins)}
                  className={`h-10 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                    duration === mins
                      ? 'border-[#5546E8] bg-[#EEECFD] text-[#4335D6] dark:border-[#5546E8] dark:bg-[#231F4E] dark:text-[#C5BFFB]'
                      : 'border-[#E8EAF1] bg-white text-[#575B70] hover:bg-[#F7F8FC] dark:border-[#24283B] dark:bg-[#191C2B] dark:text-[#9498B0]'
                  }`}
                >
                  {mins} minutes
                </button>
              ))}
            </div>
          </div>

          <div>
            <label
              htmlFor="offer-credits"
              className="block text-xs font-semibold text-[#171827] dark:text-[#F4F5FA]"
            >
              Credit Cost ({MIN_CREDIT_COST}–{MAX_CREDIT_COST} credits) *
            </label>
            <div className="mt-1.5 grid grid-cols-5 gap-1.5">
              {[1, 2, 3, 4, 5].map((cost) => (
                <button
                  key={cost}
                  type="button"
                  onClick={() => setCreditCost(cost)}
                  className={`h-10 rounded-xl border font-mono text-xs font-bold transition-all tabular-nums cursor-pointer ${
                    creditCost === cost
                      ? 'border-[#5546E8] bg-[#5546E8] text-white shadow-xs'
                      : 'border-[#E8EAF1] bg-white text-[#171827] hover:bg-[#F7F8FC] dark:border-[#24283B] dark:bg-[#191C2B] dark:text-[#F4F5FA]'
                  }`}
                >
                  {cost}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-[#E8EAF1] bg-[#F7F8FC] p-4 dark:border-[#24283B] dark:bg-[#0F111A]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="offer-slot-input"
              className="text-xs font-semibold text-[#171827] dark:text-[#F4F5FA]"
            >
              Available Future Time Slots *
            </label>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => addQuickPreset(3)}
                className="rounded-lg border border-[#E8EAF1] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#575B70] transition-colors hover:border-[#5546E8]/40 hover:text-[#5546E8] dark:border-[#24283B] dark:bg-[#121420] dark:text-[#9498B0] cursor-pointer"
              >
                +3 hrs
              </button>
              <button
                type="button"
                onClick={() => addQuickPreset(24)}
                className="rounded-lg border border-[#E8EAF1] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#575B70] transition-colors hover:border-[#5546E8]/40 hover:text-[#5546E8] dark:border-[#24283B] dark:bg-[#121420] dark:text-[#9498B0] cursor-pointer"
              >
                +1 day
              </button>
              <button
                type="button"
                onClick={() => addQuickPreset(48)}
                className="rounded-lg border border-[#E8EAF1] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#575B70] transition-colors hover:border-[#5546E8]/40 hover:text-[#5546E8] dark:border-[#24283B] dark:bg-[#121420] dark:text-[#9498B0] cursor-pointer"
              >
                +2 days
              </button>
            </div>
          </div>

          <div className="mt-2.5 flex flex-col gap-2 sm:flex-row">
            <input
              id="offer-slot-input"
              type="datetime-local"
              value={slotInput}
              onChange={(e) => setSlotInput(e.target.value)}
              className="h-10 flex-1 rounded-xl border border-[#E8EAF1] bg-white px-3 text-xs font-medium text-[#171827] focus:border-[#5546E8] focus:outline-none dark:border-[#24283B] dark:bg-[#121420] dark:text-[#F4F5FA]"
            />
            <Button type="button" variant="secondary" onClick={() => handleAddSlot()}>
              <Plus className="h-4 w-4" />
              Add Time Slot
            </Button>
          </div>

          {slotStartTimes.length > 0 ? (
            <div className="mt-3 flex flex-wrap gap-2">
              {slotStartTimes.map((iso) => (
                <span
                  key={iso}
                  className="inline-flex items-center gap-2 rounded-xl border border-[#DCD7FA] bg-white px-3 py-1.5 text-xs font-semibold text-[#171827] dark:border-[#37307A] dark:bg-[#121420] dark:text-[#F4F5FA]"
                >
                  <CalendarPlus className="h-3.5 w-3.5 text-[#5546E8] dark:text-[#9D95F9]" />
                  {formatDateTime(iso)}
                  <button
                    type="button"
                    onClick={() => removeSlot(iso)}
                    aria-label="Remove slot"
                    className="text-[#9498B0] hover:text-[#E11D48] cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </span>
              ))}
            </div>
          ) : (
            <p className="mt-2.5 text-xs text-[#74778A] dark:text-[#9498B0]">
              No slots added yet. Add at least one future time slot to publish.
            </p>
          )}
        </div>

        {formError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-[#FECDD3] bg-[#FFF1F2] p-3 text-xs font-semibold text-[#BE123C] dark:border-[#5E1D2F] dark:bg-[#3A1420] dark:text-[#FDA4AF]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#E11D48]" />
            <span>{formError}</span>
          </div>
        )}

        <div className="flex justify-end pt-1">
          <Button type="submit" variant="primary" disabled={isSubmitting}>
            {isSubmitting ? 'Publishing...' : 'Publish Skill Offer'}
          </Button>
        </div>
      </form>
    </section>
  );
}
