import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  Coins,
  User,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { CATEGORY_VISUALS } from '../../config/categoryMeta';
import { useApp } from '../../hooks/useApp';
import { validateBooking } from '../../services/bookingService';
import { getAvailableSlots } from '../../services/offerService';
import type { Booking, Offer } from '../../types';
import { isPromiseLike } from '../../utils/asyncAction';
import { formatDateOnly, formatTimeRange } from '../../utils/dateUtils';
import { Button } from '../common/Button';
import { Modal } from '../common/Modal';

interface BookingModalProps {
  offer: Offer | null;
  onClose: () => void;
}

export function BookingModal({ offer, onClose }: BookingModalProps) {
  const navigate = useNavigate();
  const { state, currentMember, walletSummary, bookSession } = useApp();

  const [selectedSlotId, setSelectedSlotId] = useState<string>('');
  const [confirmedBooking, setConfirmedBooking] = useState<Booking | null>(null);
  const [balanceAfterBooking, setBalanceAfterBooking] = useState<number | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const availableSlots = useMemo(() => {
    if (!offer) return [];
    return getAvailableSlots(state, offer.id);
  }, [state, offer]);

  const mentor = useMemo(() => {
    if (!offer) return undefined;
    return state.members.find((m) => m.id === offer.mentorId);
  }, [state.members, offer]);

  useEffect(() => {
    if (offer) {
      setConfirmedBooking(null);
      setBalanceAfterBooking(null);
      setErrorMessage(null);
      setSelectedSlotId(availableSlots[0]?.id ?? '');
    }
  }, [offer?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!offer || !mentor) return null;

  const visual = CATEGORY_VISUALS[offer.category];
  const CategoryIcon = visual.icon;

  const liveValidation = selectedSlotId
    ? validateBooking(state, currentMember.id, offer.id, selectedSlotId)
    : { success: false, message: 'Please select a time slot.' };

  const handleConfirm = () => {
    if (!selectedSlotId || isSubmitting) {
      if (!selectedSlotId) {
        setErrorMessage('Please select an available time slot.');
      }
      return;
    }

    const expectedBalance = walletSummary.balance - offer.creditCost;
    const outcome = bookSession(offer.id, selectedSlotId);

    const applyOutcome = (res: Awaited<typeof outcome>) => {
      if (!res.success || !res.data) {
        setErrorMessage(res.message);
        return;
      }
      setErrorMessage(null);
      setConfirmedBooking(res.data);
      setBalanceAfterBooking(expectedBalance);
    };

    if (isPromiseLike(outcome)) {
      setIsSubmitting(true);
      void outcome
        .then(applyOutcome)
        .finally(() => setIsSubmitting(false));
    } else {
      applyOutcome(outcome);
    }
  };

  if (confirmedBooking) {
    return (
      <Modal
        isOpen={Boolean(offer)}
        onClose={onClose}
        title="Booking Confirmed!"
        subtitle="Your seat is reserved and credits have been deducted."
      >
        <div className="rounded-xl border border-[#C5EBDF] bg-[#E8F7F2] p-4 dark:border-[#1B5244] dark:bg-[#103028]">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#10A37F] text-white">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#0B7D61] dark:text-[#6EE7C7]">
                Unique Booking ID
              </p>
              <p className="font-mono text-base font-bold text-[#171827] dark:text-[#F4F5FA]">
                {confirmedBooking.bookingCode ?? confirmedBooking.id}
              </p>
            </div>
          </div>
        </div>

        <dl className="mt-4 space-y-2.5 rounded-xl border border-[#E8EAF1] bg-[#F7F8FC] p-4 text-xs sm:text-[13px] dark:border-[#24283B] dark:bg-[#0F111A]">
          <div className="flex justify-between gap-4">
            <dt className="text-[#74778A] dark:text-[#9498B0]">Skill</dt>
            <dd className="text-right font-bold text-[#171827] dark:text-[#F4F5FA]">
              {offer.title}
            </dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-[#74778A] dark:text-[#9498B0]">Mentor</dt>
            <dd className="font-semibold text-[#171827] dark:text-[#F4F5FA]">
              {mentor.name}
            </dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-[#74778A] dark:text-[#9498B0]">Date</dt>
            <dd className="font-medium text-[#171827] dark:text-[#F4F5FA]">
              {formatDateOnly(confirmedBooking.startTime)}
            </dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-[#74778A] dark:text-[#9498B0]">Time</dt>
            <dd className="font-medium text-[#171827] tabular-nums dark:text-[#F4F5FA]">
              {formatTimeRange(confirmedBooking.startTime, confirmedBooking.endTime)}
            </dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-[#74778A] dark:text-[#9498B0]">Duration</dt>
            <dd className="font-medium text-[#171827] dark:text-[#F4F5FA]">
              {offer.duration} minutes
            </dd>
          </div>
          <div className="flex justify-between gap-4 border-t border-[#E8EAF1] pt-3 dark:border-[#24283B]">
            <dt className="text-[#74778A] dark:text-[#9498B0]">Credits Deducted</dt>
            <dd className="font-mono font-bold text-[#E11D48] tabular-nums dark:text-[#FDA4AF]">
              -{confirmedBooking.creditCost} credits
            </dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-[#74778A] dark:text-[#9498B0]">Updated Wallet Balance</dt>
            <dd className="font-mono font-bold text-[#10A37F] tabular-nums dark:text-[#34D399]">
              {balanceAfterBooking ?? walletSummary.balance} credits
            </dd>
          </div>
        </dl>

        <div className="mt-5 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={onClose}>
            Keep Exploring
          </Button>
          <Button
            variant="primary"
            onClick={() => {
              onClose();
              navigate('/sessions');
            }}
          >
            View in My Sessions
          </Button>
        </div>
      </Modal>
    );
  }

  return (
    <Modal
      isOpen={Boolean(offer)}
      onClose={onClose}
      title="Book Learning Session"
      subtitle="Select an open time slot over the next 7 days."
    >
      <div className="overflow-hidden rounded-xl border border-[#E8EAF1] bg-[#F7F8FC] dark:border-[#24283B] dark:bg-[#0F111A]">
        <div className={`h-1 w-full ${visual.accentBar}`} />
        <div className="p-4">
          <span
            className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-semibold ${visual.pill}`}
          >
            <CategoryIcon className={`h-3 w-3 ${visual.iconColor}`} />
            {offer.category} · {offer.level}
          </span>
          <h3 className="mt-2 text-[15px] font-bold text-[#171827] dark:text-[#F4F5FA]">
            {offer.title}
          </h3>
          <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#575B70] dark:text-[#9498B0]">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <User className="h-3.5 w-3.5 text-[#5546E8] dark:text-[#9D95F9]" />
              {mentor.name}
            </span>
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <Clock className="h-3.5 w-3.5 text-[#5546E8] dark:text-[#9D95F9]" />
              {offer.duration} mins
            </span>
            <span className="inline-flex items-center gap-1.5 font-bold text-[#5546E8] tabular-nums dark:text-[#A59FF8]">
              <Coins className="h-3.5 w-3.5" />
              {offer.creditCost} {offer.creditCost === 1 ? 'credit' : 'credits'}
            </span>
          </div>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between rounded-xl border border-[#E8EAF1] bg-white px-3.5 py-2.5 text-xs dark:border-[#24283B] dark:bg-[#191C2B]">
        <span className="text-[#74778A] dark:text-[#9498B0]">
          Current Balance ({currentMember.name})
        </span>
        <span className="font-mono font-bold text-[#171827] tabular-nums dark:text-[#F4F5FA]">
          {walletSummary.balance} credits
        </span>
      </div>

      <div className="mt-5">
        <p className="text-[11px] font-bold uppercase tracking-wider text-[#74778A] dark:text-[#9498B0]">
          Available Time Slots ({availableSlots.length})
        </p>

        {availableSlots.length === 0 ? (
          <p className="mt-3 rounded-xl border border-dashed border-[#D8DCE9] p-4 text-center text-xs text-[#74778A] dark:border-[#24283B]">
            No open future slots available for this offer.
          </p>
        ) : (
          <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {availableSlots.map((slot) => {
              const isSelected = slot.id === selectedSlotId;
              return (
                <button
                  key={slot.id}
                  type="button"
                  onClick={() => {
                    setSelectedSlotId(slot.id);
                    setErrorMessage(null);
                  }}
                  className={`flex flex-col items-start rounded-xl border p-3 text-left transition-all cursor-pointer ${
                    isSelected
                      ? 'border-[#5546E8] bg-[#EEECFD]/70 ring-2 ring-[#5546E8]/15 dark:border-[#5546E8] dark:bg-[#231F4E]/70'
                      : 'border-[#E8EAF1] bg-white hover:border-[#D4D8E6] hover:bg-[#F7F8FC] dark:border-[#24283B] dark:bg-[#191C2B] dark:hover:bg-[#212538]'
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#171827] dark:text-[#F4F5FA]">
                    <Calendar className="h-3.5 w-3.5 text-[#5546E8] dark:text-[#A59FF8]" />
                    {formatDateOnly(slot.startTime)}
                  </span>
                  <span className="mt-1 font-mono text-[11px] font-medium text-[#575B70] tabular-nums dark:text-[#9498B0]">
                    {formatTimeRange(slot.startTime, slot.endTime)}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {(errorMessage || (selectedSlotId && !liveValidation.success)) && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#FECDD3] bg-[#FFF1F2] p-3 text-xs font-semibold text-[#BE123C] dark:border-[#5E1D2F] dark:bg-[#3A1420] dark:text-[#FDA4AF]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#E11D48]" />
          <span>{errorMessage ?? liveValidation.message}</span>
        </div>
      )}

      <div className="mt-6 flex items-center justify-end gap-2.5 border-t border-[#E8EAF1] pt-4 dark:border-[#24283B]">
        <Button variant="outline" onClick={onClose} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button
          variant="primary"
          disabled={availableSlots.length === 0 || !selectedSlotId || isSubmitting}
          onClick={handleConfirm}
        >
          {isSubmitting
            ? 'Booking...'
            : `Confirm Booking (${offer.creditCost} ${offer.creditCost === 1 ? 'credit' : 'credits'})`}
        </Button>
      </div>
    </Modal>
  );
}
