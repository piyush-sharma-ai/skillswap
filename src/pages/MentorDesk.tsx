import { CreateOfferForm } from '../components/mentor/CreateOfferForm';
import { IncomingBookings } from '../components/mentor/IncomingBookings';
import { MyOffers } from '../components/mentor/MyOffers';

export function MentorDesk() {
  return (
    <div className="space-y-6">
      <CreateOfferForm />
      <IncomingBookings />
      <MyOffers />
    </div>
  );
}
