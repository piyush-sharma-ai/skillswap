import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../../lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center whitespace-nowrap font-semibold transition-all duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5546E8] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 cursor-pointer',
  {
    variants: {
      variant: {
        primary:
          'bg-[#5546E8] text-white hover:bg-[#4638D4] shadow-[0_1px_2px_rgba(85,70,232,0.35),inset_0_1px_0_rgba(255,255,255,0.16)] dark:bg-[#6255F0] dark:hover:bg-[#5546E8]',
        secondary:
          'bg-[#EEECFD] text-[#4335D6] hover:bg-[#E2DEFB] dark:bg-[#231F4E] dark:text-[#C5BFFB] dark:hover:bg-[#2D2863]',
        outline:
          'border border-[#E8EAF1] bg-white text-[#171827] hover:bg-[#F7F8FC] hover:border-[#D4D8E6] shadow-[0_1px_2px_rgba(23,24,39,0.03)] dark:border-[#24283B] dark:bg-[#121420] dark:text-[#F4F5FA] dark:hover:bg-[#191C2B]',
        ghost:
          'text-[#74778A] hover:bg-[#F1F3F9] hover:text-[#171827] dark:text-[#9498B0] dark:hover:bg-[#191C2B] dark:hover:text-[#F4F5FA]',
        danger:
          'bg-[#E11D48] text-white hover:bg-[#BE123C] shadow-[0_1px_2px_rgba(225,29,72,0.28)]',
        mint:
          'bg-[#10A37F] text-white hover:bg-[#0D8D6E] shadow-[0_1px_2px_rgba(16,163,127,0.3),inset_0_1px_0_rgba(255,255,255,0.16)]',
      },
      size: {
        sm: 'h-8 px-3 text-xs rounded-lg gap-1.5',
        md: 'h-9.5 px-4 text-xs sm:text-[13px] rounded-xl gap-2',
        lg: 'h-11 px-5 text-sm rounded-xl gap-2',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  }
);

export interface UiButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  fullWidth?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, UiButtonProps>(
  ({ className, variant, size, asChild = false, fullWidth = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp
        ref={ref}
        className={cn(
          buttonVariants({ variant, size }),
          fullWidth && 'w-full',
          className
        )}
        {...props}
      />
    );
  }
);
Button.displayName = 'Button';

export { Button, buttonVariants };
