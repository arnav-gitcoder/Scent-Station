// Sample locations for the prototype. No machine is installed at any of them.
export const KINDS = {
  mall: 'Shopping malls', campus: 'College campuses', gym: 'Gyms', wedding: 'Wedding venues',
  metro: 'Metro stations', airport: 'Airports', office: 'Corporate parks',
};
export const STATUS = {
  open: ['Available', 'All 12 scents loaded'], low: ['Running low', '3 scents need a refill'], service: ['Being serviced', 'Back within the hour'],
};
export const CITIES = {
  'Delhi NCR': [28.61, 77.21], Mumbai: [19.08, 72.88], Bengaluru: [12.97, 77.59], Pune: [18.52, 73.86],
  Chandigarh: [30.73, 76.78], Patiala: [30.34, 76.39], Ahmedabad: [23.02, 72.57],
};
// name, kind, city, area (also the directions query), status, hours
export const STATIONS = [
  ['Atrium mall, ground floor', 'mall', 'Delhi NCR', 'Saket, New Delhi', 'open', '10 am to 10 pm'],
  ['Metro interchange, gate 3', 'metro', 'Delhi NCR', 'Rajiv Chowk, New Delhi', 'open', '5:30 am to 11:30 pm'],
  ['Corporate park, tower B lobby', 'office', 'Delhi NCR', 'Cyber City, Gurugram', 'low', '8 am to 9 pm'],
  ['Domestic departures, near gate 12', 'airport', 'Mumbai', 'Santacruz East, Mumbai', 'open', 'Open 24 hours'],
  ['Seafront banquet hall', 'wedding', 'Mumbai', 'Worli, Mumbai', 'service', 'On event days'],
  ['Tech park, food court', 'office', 'Bengaluru', 'Whitefield, Bengaluru', 'open', '7 am to 11 pm'],
  ['Strength club, locker area', 'gym', 'Bengaluru', 'Indiranagar, Bengaluru', 'open', '5 am to 11 pm'],
  ['Riverside mall, level 1', 'mall', 'Pune', 'Viman Nagar, Pune', 'low', '10 am to 10 pm'],
  ['Student centre', 'campus', 'Pune', 'Shivajinagar, Pune', 'open', '8 am to 10 pm'],
  ['City centre plaza', 'mall', 'Chandigarh', 'Sector 17, Chandigarh', 'open', '10 am to 10 pm'],
  ['Fitness studio, reception', 'gym', 'Chandigarh', 'Sector 26, Chandigarh', 'open', '5:30 am to 10:30 pm'],
  ['University library block', 'campus', 'Patiala', 'Bhadson Road, Patiala', 'open', '8 am to 11 pm'],
  ['Garden wedding resort', 'wedding', 'Patiala', 'Sirhind Road, Patiala', 'low', 'On event days'],
  ['Metro station, concourse', 'metro', 'Ahmedabad', 'Vastrapur, Ahmedabad', 'open', '6 am to 10 pm'],
].map(([name, kind, city, area, status, hours], i) => ({ id: 's' + i, name, kind, city, area, status, hours }));
