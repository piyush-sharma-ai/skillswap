import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from '../../App';
import { ROLL_NUMBER } from '../../config/appConfig';

describe('SkillSwap Application UI', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.pushState({}, '', '/');
  });

  it('renders landing dashboard with hero headline, roll number, and member switcher', () => {
    render(<App />);

    expect(screen.getByText('Your Skills Are Worth Something.')).toBeInTheDocument();
    expect(screen.getAllByText(new RegExp(ROLL_NUMBER)).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Piyush Sharma/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Rahul Sharma/i).length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: /Explore Skills/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Become a Mentor/i })).toBeInTheDocument();
  });

  it('supports switching demo members, browsing marketplace, and booking a session end-to-end', () => {
    render(<App />);

    // Navigate to Marketplace via Hero CTA
    fireEvent.click(screen.getByRole('button', { name: /Explore Skills/i }));
    expect(screen.getByPlaceholderText(/Search by skill title or mentor name/i)).toBeInTheDocument();

    // Verify all 14 seeded offers are visible initially
    expect(screen.getByText(/of 14 peer skill offers/i)).toBeInTheDocument();

    // Verify Fully Booked card exists and its button is disabled
    const fullyBookedBtns = screen.getAllByRole('button', { name: 'Fully Booked' });
    expect(fullyBookedBtns.length).toBeGreaterThan(0);
    expect(fullyBookedBtns[0]).toBeDisabled();

    // Search for "React + TypeScript" (Priya, 3 credits)
    fireEvent.change(screen.getByPlaceholderText(/Search by skill title or mentor name/i), {
      target: { value: 'React + TypeScript' },
    });
    expect(screen.getByText('React + TypeScript Component Architecture')).toBeInTheDocument();

    // Book session
    fireEvent.click(screen.getByRole('button', { name: 'Book Session' }));
    expect(screen.getByText('Book Learning Session')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Confirm Booking \(3 credits\)/i }));

    // Confirmation screen should appear with unique booking ID & updated balance 7
    expect(screen.getByText('Booking Confirmed!')).toBeInTheDocument();
    expect(screen.getByText('7 credits')).toBeInTheDocument();

    // Switch member via Header dropdown to Priya Verma
    const switcher = screen.getByLabelText('Active demo member');
    fireEvent.change(switcher, { target: { value: 'mem-priya' } });
    // Priya still has 10 credits (mentor does not earn at booking time)
    expect(screen.getByTitle('View Credit Wallet')).toHaveTextContent('10');
  });

  it('verifies wallet refund count accuracy and prevents cancelling started sessions in My Sessions', () => {
    render(<App />);

    // Check Wallet for Rahul: 0 refunds initially
    fireEvent.click(screen.getByTitle('View Credit Wallet'));
    expect(screen.getByText(/Refunds \(0 txns\)/i)).toBeInTheDocument();
    expect(screen.getByText(/Ledger Reconciled \(10 \+ 0 = 10\)/i)).toBeInTheDocument();

    // Switch to Arjun Singh who has BK-SEED01 (started 2h ago)
    const switcher = screen.getByLabelText('Active demo member');
    fireEvent.change(switcher, { target: { value: 'mem-arjun' } });

    // Navigate to My Sessions
    fireEvent.click(screen.getAllByText('My Sessions')[0]);
    expect(screen.getByText('Booked (Started)')).toBeInTheDocument();
    expect(screen.getByText('Awaiting mentor completion')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Cancel Session/i })).not.toBeInTheDocument();
  });

  it('supports Marketplace category, level, and sort controls plus Mentor Desk completion & offer creation', () => {
    render(<App />);

    // Marketplace filters
    fireEvent.click(screen.getByRole('button', { name: /Explore Skills/i }));
    fireEvent.change(screen.getByLabelText('Filter by category'), {
      target: { value: 'Mathematics' },
    });
    expect(
      screen.getByText(
        (_, el) => el?.tagName === 'SPAN' && /Showing 2 of 14 peer skill offers/i.test(el.textContent ?? '')
      )
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Filter by skill level'), {
      target: { value: 'Intermediate' },
    });
    expect(
      screen.getByText(
        (_, el) => el?.tagName === 'SPAN' && /Showing 1 of 14 peer skill offers/i.test(el.textContent ?? '')
      )
    ).toBeInTheDocument();
    expect(screen.getByText('Linear Algebra Visualized for ML')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Reset' }));
    expect(
      screen.getByText(
        (_, el) => el?.tagName === 'SPAN' && /Showing 14 of 14 peer skill offers/i.test(el.textContent ?? '')
      )
    ).toBeInTheDocument();

    // Navigate to Mentor Desk as Rahul Sharma
    fireEvent.click(screen.getAllByText('Mentor Desk')[0]);
    expect(screen.getByText('Incoming Bookings (2)')).toBeInTheDocument();

    // Complete BK-SEED01 (started 2h ago) -> +3 credits -> Rahul balance becomes 13
    const completeBtns = screen.getAllByRole('button', { name: /Mark Completed/i });
    fireEvent.click(completeBtns[0]);
    expect(screen.getByTitle('View Credit Wallet')).toHaveTextContent('13');

    // Create a new skill offer
    fireEvent.change(screen.getByLabelText(/Skill Title/i), {
      target: { value: 'TypeScript Generics Workshop' },
    });
    fireEvent.change(screen.getByLabelText(/Short Description/i), {
      target: { value: 'Master conditional types, mapped types, and strict inference.' },
    });
    fireEvent.click(screen.getByRole('button', { name: '+1 day' }));
    fireEvent.click(screen.getByRole('button', { name: /Publish Skill Offer/i }));

    expect(screen.getByText('TypeScript Generics Workshop')).toBeInTheDocument();
  });
});
