import { useEffect, useState } from 'react';
import { Star } from 'lucide-react';
import type { ActionResult, OfferRating } from '../../types';
import { isPromiseLike, type MaybePromise } from '../../utils/asyncAction';
import { Button } from '../common/Button';
import { Modal } from '../common/Modal';

interface RatingModalProps {
  isOpen: boolean;
  onClose: () => void;
  skillTitle: string;
  mentorName: string;
  onSubmit: (score: number, comment: string) => MaybePromise<ActionResult<OfferRating> | void>;
}

export function RatingModal({
  isOpen,
  onClose,
  skillTitle,
  mentorName,
  onSubmit,
}: RatingModalProps) {
  const [score, setScore] = useState<number>(5);
  const [hovered, setHovered] = useState<number>(0);
  const [comment, setComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setScore(5);
      setHovered(0);
      setComment('');
      setIsSubmitting(false);
    }
  }, [isOpen]);

  const activeStar = hovered || score;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    const outcome = onSubmit(score, comment);

    const finalize = (res?: ActionResult<OfferRating> | void) => {
      if (res && !res.success) return;
      setComment('');
      setScore(5);
      onClose();
    };

    if (isPromiseLike(outcome)) {
      setIsSubmitting(true);
      void outcome.then(finalize).finally(() => setIsSubmitting(false));
    } else {
      finalize(outcome);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Rate Your Mentor"
      subtitle={`How was "${skillTitle}" with ${mentorName}?`}
      maxWidthClass="max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="rounded-xl border border-[#E8EAF1] bg-[#F7F8FC] p-4 dark:border-[#24283B] dark:bg-[#0F111A]">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#74778A] dark:text-[#9498B0]">
            Select Rating (1 to 5 stars)
          </p>
          <div className="mt-2.5 flex items-center gap-1.5">
            {[1, 2, 3, 4, 5].map((value) => (
              <button
                key={value}
                type="button"
                onMouseEnter={() => setHovered(value)}
                onMouseLeave={() => setHovered(0)}
                onClick={() => setScore(value)}
                aria-label={`Rate ${value} star${value > 1 ? 's' : ''}`}
                className="rounded-xl p-1.5 transition-transform hover:scale-110 cursor-pointer"
              >
                <Star
                  className={`h-7.5 w-7.5 transition-colors ${
                    value <= activeStar
                      ? 'fill-[#F59E0B] text-[#F59E0B]'
                      : 'text-[#D4D8E6] dark:text-[#2E334D]'
                  }`}
                />
              </button>
            ))}
            <span className="ml-2 rounded-lg bg-white px-2.5 py-1 font-mono text-xs font-bold text-[#171827] ring-1 ring-[#E8EAF1] tabular-nums dark:bg-[#121420] dark:text-[#F4F5FA] dark:ring-[#24283B]">
              {score} / 5
            </span>
          </div>
        </div>

        <div>
          <label
            htmlFor="rating-comment"
            className="block text-[11px] font-bold uppercase tracking-wider text-[#74778A] dark:text-[#9498B0]"
          >
            Short Note (Optional)
          </label>
          <textarea
            id="rating-comment"
            rows={3}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Share what helped you most in this session..."
            className="mt-2 w-full rounded-xl border border-[#E8EAF1] bg-[#F7F8FC] p-3 text-sm text-[#171827] placeholder:text-[#9498B0] transition-colors focus:border-[#5546E8] focus:bg-white focus:outline-none dark:border-[#24283B] dark:bg-[#191C2B] dark:text-[#F4F5FA]"
          />
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-[#E8EAF1] pt-4 dark:border-[#24283B]">
          <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={isSubmitting}>
            {isSubmitting ? 'Submitting...' : 'Submit Rating'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
