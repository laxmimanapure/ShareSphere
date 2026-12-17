import bcrypt from 'bcryptjs';
import { connectDB, disconnectDB } from '../config/db.js';
import { User } from '../models/User.js';
import { Resource } from '../models/Resource.js';
import { BorrowRequest } from '../models/BorrowRequest.js';
import { RequestEvent } from '../models/RequestEvent.js';
import { Rating } from '../models/Rating.js';
import { addDaysLocal, getTodayLocal } from '../utils/dates.js';

export async function seedDatabase(dbName = 'sharesphere') {
  await connectDB(dbName);

  await Promise.all([
    Rating.deleteMany({}),
    RequestEvent.deleteMany({}),
    BorrowRequest.deleteMany({}),
    Resource.deleteMany({}),
    User.deleteMany({}),
  ]);

  const passwordHash = await bcrypt.hash('demo1234', 10);

  const usersData = [
    {
      name: 'Aisha Khan',
      email: 'aisha@sharesphere.demo',
      passwordHash,
      community: 'North Campus Hostel',
      location: 'Block B, Room 204',
      bio: 'Final-year design student. Always happy to share study gear and lend out art & event supplies.',
    },
    {
      name: 'Rahul Verma',
      email: 'rahul@sharesphere.demo',
      passwordHash,
      community: 'Greenpark Residency',
      location: 'Tower 3, Flat 501',
      bio: 'Photography enthusiast and weekend DIYer. Happy to lend camera gear and tools to trusted neighbours.',
    },
    {
      name: 'Meera Nair',
      email: 'meera@sharesphere.demo',
      passwordHash,
      community: 'Maplewood Apartments',
      location: 'Wing A, Flat 402',
      bio: 'Home baker and avid reader. Sharing kitchen appliances and books with the block.',
    },
    {
      name: 'Arjun Patel',
      email: 'arjun@sharesphere.demo',
      passwordHash,
      community: 'Engineering Quad',
      location: 'Hostel 4, Room 118',
      bio: 'Robotics club lead. Got power tools, soldering gear, and electronics to spare.',
    },
    {
      name: 'Priya Sharma',
      email: 'priya@sharesphere.demo',
      passwordHash,
      community: 'Lakeview Enclave',
      location: 'Lane 2, House 14',
      bio: 'Outdoor runner and home cook. Sharing camping gear and kitchen gadgets.',
    },
    {
      name: 'Kabir Singh',
      email: 'kabir@sharesphere.demo',
      passwordHash,
      community: 'South Hostel',
      location: 'Wing C, Room 309',
      bio: 'MBA student & badminton player. Always up for a match or a board game night.',
    },
    {
      name: 'Neha Gupta',
      email: 'neha@sharesphere.demo',
      passwordHash,
      community: 'Oakridge Heights',
      location: 'Block D, Flat 12',
      bio: 'Event coordinator who loves hosting. Sharing decor, lights, and formal wear.',
    },
    {
      name: 'Rohan Das',
      email: 'rohan@sharesphere.demo',
      passwordHash,
      community: 'Central Library Flats',
      location: 'Building 2, Flat 108',
      bio: 'Data science grad student. Sharing textbooks, calculators, and cycling gear.',
    },
  ];

  const users = await User.insertMany(usersData);
  const [aisha, rahul, meera, arjun, priya, kabir, neha, rohan] = users;

  const itemsData = [
    {
      ownerId: rahul._id,
      title: 'Canon EOS 1500D DSLR Camera',
      description: '24.1MP DSLR with 18-55mm kit lens, 32GB SD card, and padded carry bag. Ideal for campus fests, portraits, and weekend trips.',
      category: 'Electronics',
      condition: 'Like New',
      tags: ['camera', 'dslr', 'photography', 'canon'],
      estimatedValue: 38000,
      maxDays: 5,
      pickupLocation: 'Greenpark Tower 3 Lobby',
      state: 'ACTIVE',
    },
    {
      ownerId: rahul._id,
      title: 'Anker Nebula Portable Projector',
      description: 'Compact 720p smart mini projector with HDMI & USB-C. Great for hostel movie nights or club presentations.',
      category: 'Electronics',
      condition: 'Good',
      tags: ['projector', 'movie', 'presentation', 'hdmi'],
      estimatedValue: 24000,
      maxDays: 4,
      pickupLocation: 'Greenpark Tower 3 Lobby',
      state: 'ACTIVE',
    },
    {
      ownerId: arjun._id,
      title: 'Bosch Cordless Drill & Bit Set',
      description: '18V cordless drill driver with 25-piece wood/masonry bit set and charger. Perfect for assembling furniture or hanging shelves.',
      category: 'Tools',
      condition: 'Good',
      tags: ['drill', 'bosch', 'diy', 'furniture'],
      estimatedValue: 6500,
      maxDays: 4,
      pickupLocation: 'Engineering Quad Hostel 4',
      state: 'ACTIVE',
    },
    {
      ownerId: arjun._id,
      title: 'Digital Multimeter & Soldering Kit',
      description: 'Temperature-controlled soldering iron, stand, solder wire, and digital multimeter for electronics prototyping.',
      category: 'Tools',
      condition: 'Like New',
      tags: ['soldering', 'multimeter', 'electronics', 'lab'],
      estimatedValue: 2200,
      maxDays: 7,
      pickupLocation: 'Engineering Quad Hostel 4',
      state: 'ACTIVE',
    },
    {
      ownerId: aisha._id,
      title: 'Wacom Intuos Drawing Tablet',
      description: 'Medium Bluetooth pen tablet with spare nibs. Works seamlessly with Photoshop, Illustrator, and Figma.',
      category: 'Electronics',
      condition: 'Like New',
      tags: ['wacom', 'drawing', 'design', 'tablet'],
      estimatedValue: 9500,
      maxDays: 7,
      pickupLocation: 'North Campus Block B Gate',
      state: 'ACTIVE',
    },
    {
      ownerId: aisha._id,
      title: 'Architecture & Design Sketching Kit',
      description: 'A3 cutting mat, T-square, Copic markers, and drafting compass set in a hard portfolio case.',
      category: 'Books & Study',
      condition: 'Good',
      tags: ['sketching', 'drafting', 'art', 'design'],
      estimatedValue: 3400,
      maxDays: 10,
      pickupLocation: 'North Campus Block B Gate',
      state: 'ACTIVE',
    },
    {
      ownerId: meera._id,
      title: 'Philips Digital Air Fryer (4.1L)',
      description: 'Easy-to-clean rapid air fryer for quick snacks, roasted veggies, and meal prep.',
      category: 'Kitchen',
      condition: 'Like New',
      tags: ['airfryer', 'kitchen', 'cooking', 'snacks'],
      estimatedValue: 8200,
      maxDays: 5,
      pickupLocation: 'Maplewood Wing A Reception',
      state: 'ACTIVE',
    },
    {
      ownerId: meera._id,
      title: 'Hand Mixer & Baking Tin Set',
      description: '300W electric hand mixer with 8-inch springform cake pan and silicone spatulas.',
      category: 'Kitchen',
      condition: 'Good',
      tags: ['baking', 'mixer', 'cake', 'kitchen'],
      estimatedValue: 2800,
      maxDays: 4,
      pickupLocation: 'Maplewood Wing A Reception',
      state: 'ACTIVE',
    },
    {
      ownerId: priya._id,
      title: 'Quechua 3-Person Camping Tent',
      description: 'Waterproof pop-up trekking tent with stakes and carry bag. Sets up in under 5 minutes.',
      category: 'Sports',
      condition: 'Good',
      tags: ['tent', 'camping', 'trekking', 'outdoors'],
      estimatedValue: 7500,
      maxDays: 6,
      pickupLocation: 'Lakeview Lane 2 Gate',
      state: 'ACTIVE',
    },
    {
      ownerId: priya._id,
      title: 'Garmin Forerunner Running Watch',
      description: 'GPS running smartwatch with heart-rate tracking. Great for testing before buying or race weekend.',
      category: 'Sports',
      condition: 'Like New',
      tags: ['running', 'gps', 'fitness', 'watch'],
      estimatedValue: 18500,
      maxDays: 7,
      pickupLocation: 'Lakeview Lane 2 Gate',
      state: 'ACTIVE',
    },
    {
      ownerId: kabir._id,
      title: 'Yonex Badminton Rackets (Pair + Shuttle)',
      description: 'Two lightweight graphite Yonex rackets with a tube of feather shuttles in a zip cover.',
      category: 'Sports',
      condition: 'Good',
      tags: ['badminton', 'yonex', 'racket', 'sports'],
      estimatedValue: 4200,
      maxDays: 5,
      pickupLocation: 'South Hostel Wing C',
      state: 'ACTIVE',
    },
    {
      ownerId: kabir._id,
      title: 'Catan + Codenames Board Game Bundle',
      description: 'Complete Settlers of Catan and Codenames sets with all cards and tokens intact. Perfect for weekend game nights.',
      category: 'Event & Party',
      condition: 'Like New',
      tags: ['boardgame', 'catan', 'party', 'weekend'],
      estimatedValue: 3600,
      maxDays: 4,
      pickupLocation: 'South Hostel Wing C',
      state: 'ACTIVE',
    },
    {
      ownerId: neha._id,
      title: 'JBL PartyBox Portable Speaker',
      description: '100W Bluetooth party speaker with dynamic light ring and mic input. 12-hour battery life.',
      category: 'Event & Party',
      condition: 'Like New',
      tags: ['speaker', 'jbl', 'music', 'party'],
      estimatedValue: 22000,
      maxDays: 3,
      pickupLocation: 'Oakridge Block D Lobby',
      state: 'ACTIVE',
    },
    {
      ownerId: neha._id,
      title: 'Warm Fairy Lights & Photo Backdrop Stand',
      description: '20m warm white curtain fairy lights plus collapsible 7ft backdrop stand for birthdays or farewells.',
      category: 'Event & Party',
      condition: 'Good',
      tags: ['lights', 'decor', 'backdrop', 'birthday'],
      estimatedValue: 3200,
      maxDays: 4,
      pickupLocation: 'Oakridge Block D Lobby',
      state: 'ACTIVE',
    },
    {
      ownerId: neha._id,
      title: 'Tailored Navy Formal Blazer (Size M/38)',
      description: 'Crisp navy wool-blend blazer, dry-cleaned and ready for placement interviews or formal dinners.',
      category: 'Clothing',
      condition: 'Like New',
      tags: ['blazer', 'formal', 'interview', 'suit'],
      estimatedValue: 5500,
      maxDays: 4,
      pickupLocation: 'Oakridge Block D Lobby',
      state: 'ACTIVE',
    },
    {
      ownerId: rohan._id,
      title: 'CLRS Algorithms & System Design Books',
      description: 'Introduction to Algorithms (4th Ed) + Designing Data-Intensive Applications. Clean, no highlights.',
      category: 'Books & Study',
      condition: 'Like New',
      tags: ['algorithms', 'books', 'cs', 'interview'],
      estimatedValue: 2900,
      maxDays: 14,
      pickupLocation: 'Central Library Flats 108',
      state: 'ACTIVE',
    },
    {
      ownerId: rohan._id,
      title: 'Casio fx-991EX Scientific Calculator',
      description: 'ClassWiz scientific calculator allowed in university exams. Solar + battery powered.',
      category: 'Books & Study',
      condition: 'Good',
      tags: ['calculator', 'exam', 'casio', 'math'],
      estimatedValue: 1300,
      maxDays: 10,
      pickupLocation: 'Central Library Flats 108',
      state: 'ACTIVE',
    },
    {
      ownerId: rohan._id,
      title: '6-Step Aluminium Folding Ladder',
      description: 'Sturdy lightweight step ladder with anti-slip feet for changing bulbs, curtains, or painting.',
      category: 'Tools',
      condition: 'Good',
      tags: ['ladder', 'home', 'maintenance', 'tools'],
      estimatedValue: 3800,
      maxDays: 3,
      pickupLocation: 'Central Library Flats 108',
      state: 'ACTIVE',
    },
    {
      ownerId: priya._id,
      title: 'Samsonite Cabin Hardshell Suitcase (55cm)',
      description: '4-wheel spinner cabin luggage with TSA lock. Ideal for short conferences or weekend flights.',
      category: 'Other',
      condition: 'Like New',
      tags: ['luggage', 'suitcase', 'travel', 'cabin'],
      estimatedValue: 7800,
      maxDays: 7,
      pickupLocation: 'Lakeview Lane 2 Gate',
      state: 'ACTIVE',
    },
    {
      ownerId: meera._id,
      title: 'Burr Coffee Grinder',
      description: 'Stainless steel conical burr grinder with 18 grind settings. Currently paused for burr cleaning.',
      category: 'Kitchen',
      condition: 'Fair',
      tags: ['coffee', 'grinder', 'espresso', 'kitchen'],
      estimatedValue: 4500,
      maxDays: 5,
      pickupLocation: 'Maplewood Wing A Reception',
      state: 'PAUSED',
    },
  ];

  const items = await Resource.insertMany(itemsData);
  const [
    dslr,
    projector,
    drill,
    soldering,
    wacom,
    sketchKit,
    airFryer,
    handMixer,
    tent,
    garmin,
    badminton,
    boardGames,
    speaker,
    fairyLights,
    blazer,
    clrsBooks,
    calculator,
    ladder,
    suitcase,
  ] = items;

  const today = getTodayLocal();
  const now = new Date();

  async function createReturnedLoan({
    resource,
    borrower,
    owner,
    startOffset,
    dueOffset,
    returnedOffset,
    raterToOwner,
    raterToBorrower,
    message,
  }) {
    const startDate = addDaysLocal(today, startOffset);
    const dueDate = addDaysLocal(today, dueOffset);
    const [y, m, d] = addDaysLocal(today, returnedOffset).split('-').map(Number);
    const returnDateObj = new Date(y, m - 1, d, 16, 0, 0);

    const req = await BorrowRequest.create({
      resourceId: resource._id,
      ownerId: owner._id,
      borrowerId: borrower._id,
      startDate,
      dueDate,
      message,
      status: 'RETURNED',
      decisionNote: 'Happy to lend!',
      decidedAt: new Date(returnDateObj.getTime() - 3 * 86400000),
      returnMarkedAt: returnDateObj,
      returnedAt: returnDateObj,
    });

    await RequestEvent.insertMany([
      { requestId: req._id, actorId: borrower._id, status: 'PENDING', note: message },
      { requestId: req._id, actorId: owner._id, status: 'APPROVED', note: 'Happy to lend!' },
      { requestId: req._id, actorId: borrower._id, status: 'RETURN_PENDING', note: 'Dropped off at pickup point' },
      { requestId: req._id, actorId: owner._id, status: 'RETURNED', note: 'Received in great condition' },
    ]);

    if (raterToOwner) {
      await Rating.create({
        requestId: req._id,
        raterId: borrower._id,
        rateeId: owner._id,
        score: raterToOwner.score,
        comment: raterToOwner.comment,
      });
    }
    if (raterToBorrower) {
      await Rating.create({
        requestId: req._id,
        raterId: owner._id,
        rateeId: borrower._id,
        score: raterToBorrower.score,
        comment: raterToBorrower.comment,
      });
    }
  }

  // ~10 RETURNED loans with ratings across recent months
  await createReturnedLoan({
    resource: dslr,
    borrower: aisha,
    owner: rahul,
    startOffset: -45,
    dueOffset: -42,
    returnedOffset: -42,
    raterToOwner: { score: 5, comment: 'Camera was spotless and battery fully charged!' },
    raterToBorrower: { score: 5, comment: 'Aisha took great care of the DSLR and returned on time.' },
    message: 'Need it for our design department showcase.',
  });

  await createReturnedLoan({
    resource: wacom,
    borrower: rahul,
    owner: aisha,
    startOffset: -38,
    dueOffset: -34,
    returnedOffset: -34,
    raterToOwner: { score: 5, comment: 'Super smooth pickup and helpful tips.' },
    raterToBorrower: { score: 5, comment: 'Returned clean with all spare nibs.' },
    message: 'Editing a photo series this week.',
  });

  await createReturnedLoan({
    resource: airFryer,
    borrower: aisha,
    owner: meera,
    startOffset: -28,
    dueOffset: -25,
    returnedOffset: -25,
    raterToOwner: { score: 5, comment: 'Meera was so welcoming and the air fryer worked great.' },
    raterToBorrower: { score: 5, comment: 'Sparkling clean on return!' },
    message: 'Hosting a small hostel dinner.',
  });

  await createReturnedLoan({
    resource: speaker,
    borrower: kabir,
    owner: neha,
    startOffset: -22,
    dueOffset: -20,
    returnedOffset: -19, // 1 day late
    raterToOwner: { score: 5, comment: 'Awesome sound quality for our farewell!' },
    raterToBorrower: { score: 4, comment: 'Returned in great shape, just a day after due date.' },
    message: 'Need music for our hostel wing social.',
  });

  await createReturnedLoan({
    resource: clrsBooks,
    borrower: aisha,
    owner: rohan,
    startOffset: -20,
    dueOffset: -12,
    returnedOffset: -12,
    raterToOwner: { score: 5, comment: 'Saved me before midterms!' },
    raterToBorrower: { score: 5, comment: 'Prompt and respectful.' },
    message: 'Preparing for technical interviews.',
  });

  await createReturnedLoan({
    resource: drill,
    borrower: rahul,
    owner: arjun,
    startOffset: -18,
    dueOffset: -16,
    returnedOffset: -16,
    raterToOwner: { score: 5, comment: 'Bits were sharp and battery lasted all afternoon.' },
    raterToBorrower: { score: 5, comment: 'Great neighbour, returned promptly.' },
    message: 'Putting up bookshelves in my flat.',
  });

  await createReturnedLoan({
    resource: tent,
    borrower: rohan,
    owner: priya,
    startOffset: -15,
    dueOffset: -12,
    returnedOffset: -12,
    raterToOwner: { score: 5, comment: 'Super easy to pitch and pack.' },
    raterToBorrower: { score: 5, comment: 'Dried and packed neatly.' },
    message: 'Weekend trek to Nandi Hills.',
  });

  await createReturnedLoan({
    resource: boardGames,
    borrower: meera,
    owner: kabir,
    startOffset: -10,
    dueOffset: -8,
    returnedOffset: -8,
    raterToOwner: { score: 5, comment: 'All pieces accounted for, super fun!' },
    raterToBorrower: { score: 5, comment: 'Easy coordination.' },
    message: 'Family game night at Maplewood.',
  });

  await createReturnedLoan({
    resource: blazer,
    borrower: arjun,
    owner: neha,
    startOffset: -8,
    dueOffset: -6,
    returnedOffset: -6,
    raterToOwner: { score: 5, comment: 'Fit perfectly and saved me buying one!' },
    raterToBorrower: { score: 5, comment: 'Returned steamed and on hanger.' },
    message: 'Final placement interview on Thursday.',
  });

  // 10th returned loan: leave unrated by Aisha so dashboard shows a rating action
  await createReturnedLoan({
    resource: badminton,
    borrower: aisha,
    owner: kabir,
    startOffset: -5,
    dueOffset: -3,
    returnedOffset: -3,
    raterToOwner: null,
    raterToBorrower: { score: 5, comment: 'Great match, thanks Aisha!' },
    message: 'Evening badminton session at the court.',
  });

  // 1. PENDING request from Aisha for Rahul's DSLR (spec requirement)
  const pendingDslr = await BorrowRequest.create({
    resourceId: dslr._id,
    ownerId: dslr.ownerId,
    borrowerId: aisha._id,
    startDate: addDaysLocal(today, 2),
    dueDate: addDaysLocal(today, 4),
    message: 'Hi Rahul! Could I borrow your DSLR for the weekend campus photography walk?',
    status: 'PENDING',
  });
  await RequestEvent.create({
    requestId: pendingDslr._id,
    actorId: aisha._id,
    status: 'PENDING',
    note: pendingDslr.message,
  });

  // 2. RETURN_PENDING awaiting Rahul's confirmation (spec requirement)
  const returnPendingProj = await BorrowRequest.create({
    resourceId: projector._id,
    ownerId: projector.ownerId,
    borrowerId: meera._id,
    startDate: addDaysLocal(today, -3),
    dueDate: today,
    message: 'Movie night with Maplewood neighbours.',
    status: 'RETURN_PENDING',
    decisionNote: 'Enjoy the movie!',
    decidedAt: new Date(now.getTime() - 3 * 86400000),
    returnMarkedAt: now,
  });
  await RequestEvent.insertMany([
    { requestId: returnPendingProj._id, actorId: meera._id, status: 'PENDING', note: returnPendingProj.message },
    { requestId: returnPendingProj._id, actorId: rahul._id, status: 'APPROVED', note: 'Enjoy the movie!' },
    { requestId: returnPendingProj._id, actorId: meera._id, status: 'RETURN_PENDING', note: 'Left with Tower 3 security as discussed.' },
  ]);

  // 3. OVERDUE loan (spec requirement)
  const overdueDrill = await BorrowRequest.create({
    resourceId: drill._id,
    ownerId: drill.ownerId,
    borrowerId: kabir._id,
    startDate: addDaysLocal(today, -6),
    dueDate: addDaysLocal(today, -2),
    message: 'Mounting a whiteboard in hostel room.',
    status: 'APPROVED',
    decisionNote: 'Sure, pick up after 5pm.',
    decidedAt: new Date(now.getTime() - 6 * 86400000),
  });
  await RequestEvent.insertMany([
    { requestId: overdueDrill._id, actorId: kabir._id, status: 'PENDING', note: overdueDrill.message },
    { requestId: overdueDrill._id, actorId: arjun._id, status: 'APPROVED', note: 'Sure, pick up after 5pm.' },
  ]);

  // 4. Active APPROVED loan for Aisha (on time, currently borrowed)
  const activeLamp = await BorrowRequest.create({
    resourceId: fairyLights._id,
    ownerId: fairyLights.ownerId,
    borrowerId: aisha._id,
    startDate: addDaysLocal(today, -1),
    dueDate: addDaysLocal(today, 2),
    message: 'Decorating the common room for a farewell.',
    status: 'APPROVED',
    decisionNote: 'All yours until Thursday!',
    decidedAt: new Date(now.getTime() - 2 * 86400000),
  });
  await RequestEvent.insertMany([
    { requestId: activeLamp._id, actorId: aisha._id, status: 'PENDING', note: activeLamp.message },
    { requestId: activeLamp._id, actorId: neha._id, status: 'APPROVED', note: 'All yours until Thursday!' },
  ]);

  // 5. Future APPROVED booking (BOOKED availability)
  const futureTent = await BorrowRequest.create({
    resourceId: tent._id,
    ownerId: tent.ownerId,
    borrowerId: rahul._id,
    startDate: addDaysLocal(today, 4),
    dueDate: addDaysLocal(today, 6),
    message: 'Camping trip with friends next weekend.',
    status: 'APPROVED',
    decisionNote: 'Reserved for you!',
    decidedAt: now,
  });
  await RequestEvent.insertMany([
    { requestId: futureTent._id, actorId: rahul._id, status: 'PENDING', note: futureTent.message },
    { requestId: futureTent._id, actorId: priya._id, status: 'APPROVED', note: 'Reserved for you!' },
  ]);

  // 6. REJECTED request
  const rejectedReq = await BorrowRequest.create({
    resourceId: dslr._id,
    ownerId: dslr.ownerId,
    borrowerId: rohan._id,
    startDate: addDaysLocal(today, 10),
    dueDate: addDaysLocal(today, 12),
    message: 'Need camera for family function.',
    status: 'REJECTED',
    decisionNote: 'Sorry, travelling out of town those dates.',
    decidedAt: now,
  });
  await RequestEvent.insertMany([
    { requestId: rejectedReq._id, actorId: rohan._id, status: 'PENDING', note: rejectedReq.message },
    { requestId: rejectedReq._id, actorId: rahul._id, status: 'REJECTED', note: 'Sorry, travelling out of town those dates.' },
  ]);

  // 7. CANCELLED request
  const cancelledReq = await BorrowRequest.create({
    resourceId: airFryer._id,
    ownerId: airFryer.ownerId,
    borrowerId: arjun._id,
    startDate: addDaysLocal(today, 5),
    dueDate: addDaysLocal(today, 7),
    message: 'Trying out air-fried recipes.',
    status: 'CANCELLED',
  });
  await RequestEvent.insertMany([
    { requestId: cancelledReq._id, actorId: arjun._id, status: 'PENDING', note: cancelledReq.message },
    { requestId: cancelledReq._id, actorId: arjun._id, status: 'CANCELLED', note: 'Plans changed, thanks!' },
  ]);

  return { usersCount: users.length, itemsCount: items.length };
}

// Run when invoked directly via `node src/seed/seed.js`
if (process.argv[1] && process.argv[1].endsWith('seed.js')) {
  seedDatabase('sharesphere')
    .then((res) => {
      console.log(`Seeded ShareSphere database: ${res.usersCount} members, ${res.itemsCount} items.`);
      return disconnectDB();
    })
    .catch((err) => {
      console.error('Seed failed:', err.message);
      process.exit(1);
    });
}
