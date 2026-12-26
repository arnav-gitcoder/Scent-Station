// Timings come from the three-phase rollout plan in the project report.
// These are proposals. No partner has signed up and no machine is installed.

// id: [button label, what is on offer, how the note describes them]
export const AUDIENCES = {
  venue: ['Venue partners', 'You bring a busy spot and a power socket. The plan is to bring the machine, the refills and the upkeep, and share the revenue.', 'a venue partner'],
  brand: ['Fragrance brands', 'Let people wear your scent before they buy the bottle. Take a slot in the machine, or make a limited edition.', 'a fragrance brand'],
  business: ['Businesses', 'Keep guests, teams and customers fresh. Rent a machine for a day, or put your message on its screen.', 'a business'],
  investor: ['Investors', 'One machine can earn in several ways: sprays, full bottles, brand slots, screen time and rentals. Ask for the plan behind the pilot.', 'an investor'],
};

const PILOT = 'the pilot, months 1 to 4', GROW = 'months 5 to 12', SPREAD = 'months 13 to 24';

export const OPPORTUNITIES = [
  {
    id: 'mall', title: 'Mall partnerships', for: ['venue', 'investor'], when: PILOT,
    text: 'A compact, lit machine for an atrium or a washroom corridor, where people pass all day.',
  },
  {
    id: 'gym', title: 'Gym installations', for: ['venue', 'investor'], when: GROW,
    text: 'Between the shower and the door. Members leave fresh, with no bottle rolling around the gym bag.',
  },
  {
    id: 'campus', title: 'College campus installations', for: ['venue', 'investor'], when: PILOT,
    text: 'For libraries, hostels and student centres. Early lectures, late labs and no time to go back to the room.',
  },
  {
    id: 'event', title: 'Wedding and event rentals', for: ['venue', 'business', 'investor'], when: SPREAD,
    text: 'Bring a machine in for the day. Guests freshen up between the ceremony and the dance floor.',
  },
  {
    id: 'collab', title: 'Fragrance brand collaborations', for: ['brand', 'investor'], when: GROW,
    text: 'Make a limited scent that people can only try at the machine.',
  },
  {
    id: 'listing', title: 'Product listing partnerships', for: ['brand', 'investor'], when: SPREAD,
    text: 'Your perfume in one of twelve slots, with its notes on the touchscreen and the full bottle one tap away.',
  },
  {
    id: 'ads', title: 'Advertising opportunities', for: ['business', 'brand', 'investor'], when: SPREAD,
    text: 'The touchscreen rests between customers. Your message can play there, right where people stop.',
  },
];
