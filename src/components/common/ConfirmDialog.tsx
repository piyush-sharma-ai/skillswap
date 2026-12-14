import React, { useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { isPromiseLike } from '../../utils/asyncAction';
import { Button } from './Button';
import { Modal } from './Modal';

interface ConfirmDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => unknown;
  title: string;
  description: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'danger' | 'primary';
}

export function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Keep It',
  variant = 'danger',
}: ConfirmDialogProps) {
  const [isConfirming, setIsConfirming] = useState(false);

  const handleConfirm = () => {
    if (isConfirming) return;
    const outcome = onConfirm();
    if (isPromiseLike(outcome)) {
      setIsConfirming(true);
      void outcome
        .finally(() => {
          setIsConfirming(false);
          onClose();
        });
    } else {
      onClose();
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} maxWidthClass="max-w-md">
      <div className="flex items-start gap-3.5">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#FDE5B8] bg-[#FEF6E6] text-[#D97706] dark:border-[#5D4116] dark:bg-[#36260E] dark:text-[#FBBF24]">
          <AlertTriangle className="h-5 w-5" />
        </div>
        <div className="text-xs sm:text-[13px] leading-relaxed text-[#575B70] dark:text-[#9498B0]">
          {description}
        </div>
      </div>
      <div className="mt-6 flex items-center justify-end gap-2.5 border-t border-[#E8EAF1] pt-4 dark:border-[#24283B]">
        <Button variant="outline" onClick={onClose} disabled={isConfirming}>
          {cancelLabel}
        </Button>
        <Button
          variant={variant}
          disabled={isConfirming}
          onClick={handleConfirm}
        >
          {isConfirming ? 'Processing...' : confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}
