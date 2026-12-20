// Stable numbers link each demo listing to its MongoDB id and optional local photos.
// Coordinates are approximate demo pins, not addresses of actual accommodation.
const places = {
  Munnar: ["Kerala", "685612", 77.059, 10.089],
  Ooty: ["Tamil Nadu", "643001", 76.695, 11.411],
  Kochi: ["Kerala", "682001", 76.245, 9.966],
  Bengaluru: ["Karnataka", "560001", 77.598, 12.976],
  Varkala: ["Kerala", "695141", 76.706, 8.737],
  Wayanad: ["Kerala", "673121", 76.083, 11.611],
  Panaji: ["Goa", "403001", 73.829, 15.493],
  Alappuzha: ["Kerala", "688001", 76.339, 9.499],
  Mysuru: ["Karnataka", "570001", 76.655, 12.308],
} as const;

type Stay = [
  number, string, keyof typeof places, string, number, number, number, number,
  string, string, string, string, string,
];

const stays: Stay[] = [
  [1, "Tea Trail Cottage", "Munnar", "COTTAGE", 2, 1, 2400, 200,
    "NATURE_RETREAT", "COUPLES", "MOUNTAIN_VIEW QUIET_AREA", "Wi-Fi,hot water,parking",
    "A quiet cottage for two overlooking tea terraces. Watch the sunrise from a sheltered veranda or walk the hillside paths."],
  [2, "Pepper Grove Villa", "Munnar", "VILLA", 8, 4, 7800, 650,
    "LUXURY", "GROUPS FAMILIES", "GARDEN MOUNTAIN_VIEW", "Wi-Fi,swimming pool,kitchen,parking,barbecue",
    "Four bedrooms open onto a garden with a private pool. A broad dining terrace faces the hills, with a grill for family dinners."],
  [3, "Fern Hollow Cabin", "Munnar", "CABIN", 3, 1, 3200, 250,
    "NATURE_RETREAT", "PET_OWNERS COUPLES", "FOREST QUIET_AREA", "pet friendly,fireplace,hot water,parking",
    "An off-grid timber cabin beneath tall trees, with a fenced dog run and a reading nook beside the fireplace. No Wi-Fi."],
  [4, "Blue Gum House", "Ooty", "HOUSE", 6, 3, 4200, 350,
    "FAMILY_FRIENDLY", "FAMILIES PET_OWNERS", "GARDEN QUIET_AREA", "Wi-Fi,pet friendly,kitchen,washing machine,parking",
    "A family house with an enclosed lawn, board games and a kitchen for long stays. Dogs are welcome in the garden."],
  [5, "Lakebend Guesthouse", "Ooty", "GUESTHOUSE", 2, 1, 1100, 100,
    "BUDGET", "SOLO_TRAVELERS COUPLES", "LAKE", "Wi-Fi,breakfast,hot water",
    "A simple private twin room near the lake path. Breakfast is served at a shared table before the morning walking tours."],
  [6, "Cedar Rise Resort", "Ooty", "RESORT", 4, 2, 6200, 450,
    "LUXURY", "FAMILIES", "FOREST MOUNTAIN_VIEW", "Wi-Fi,swimming pool,spa,breakfast,parking",
    "A two-bedroom suite on wooded slopes with access to a heated pool, a spa and a breakfast buffet overlooking the valley."],
  [7, "Spice Lane Homestay", "Kochi", "HOMESTAY", 2, 1, 1500, 0,
    "TRADITIONAL", "SOLO_TRAVELERS", "CITY_CENTER GARDEN", "Wi-Fi,breakfast,bicycles",
    "A private room in a courtyard home. Join the hosts for a Kerala breakfast and borrow bicycles to explore the old streets."],
  [8, "Harbour Desk Studio", "Kochi", "APARTMENT", 2, 0, 2700, 200,
    "MODERN", "REMOTE_WORK", "CITY_CENTER", "Wi-Fi,workspace,air conditioning,kitchen,lift,power backup",
    "A bright studio for remote work near the ferry. The desk has an external monitor, a task chair and backup power."],
  [9, "Rain Tree Hotel", "Kochi", "HOTEL", 3, 1, 3600, 0,
    "MODERN", "FAMILIES REMOTE_WORK", "CITY_CENTER", "Wi-Fi,workspace,breakfast,lift,wheelchair accessible,air conditioning",
    "A step-free hotel room with a roll-in shower, accessible lift and a desk. Breakfast and late check-in are included."],
  [10, "Cubbon Corner Flat", "Bengaluru", "APARTMENT", 4, 2, 3900, 300,
    "MODERN", "REMOTE_WORK FAMILIES", "CITY_CENTER", "Wi-Fi,workspace,kitchen,washing machine,lift,gym",
    "Two separate work areas suit colleagues on longer assignments. The building has a gym and the flat has a full kitchen."],
  [11, "Jacaranda Courtyard", "Bengaluru", "VILLA", 10, 5, 11500, 900,
    "LUXURY", "GROUPS PET_OWNERS", "GARDEN", "Wi-Fi,swimming pool,pet friendly,kitchen,parking,air conditioning",
    "A spacious five-bedroom villa for reunions, with a shaded pool deck, a walled garden for pets and a long dining table."],
  [12, "Cliffside Palm Resort", "Varkala", "RESORT", 2, 1, 8500, 500,
    "LUXURY", "COUPLES", "BEACH QUIET_AREA", "Wi-Fi,swimming pool,spa,air conditioning,breakfast",
    "A sea-facing suite for couples with a sunset balcony, a shared infinity pool and a footpath to the beach."],
  [13, "Salt Wind Guesthouse", "Varkala", "GUESTHOUSE", 1, 1, 850, 0,
    "BUDGET", "SOLO_TRAVELERS", "BEACH", "Wi-Fi,bicycles,laundry",
    "A compact single room for solo travellers. Walk to the surf school, rinse your board outside and dry gear on the terrace."],
  [14, "Coffee Canopy Cabin", "Wayanad", "CABIN", 4, 2, 3800, 300,
    "FARM_STAY", "FAMILIES", "FOREST RIVER", "Wi-Fi,parking,breakfast,hot water",
    "A two-bedroom cabin on a coffee farm beside a river. Birdwatch from the deck or join a guided plantation walk."],
  [15, "Bamboo Brook Cottage", "Wayanad", "COTTAGE", 5, 2, 4600, 350,
    "NATURE_RETREAT", "FAMILIES PET_OWNERS", "RIVER GARDEN", "pet friendly,kitchen,parking,barbecue",
    "A riverside cottage with a screened porch, hammocks and a fenced play area. Bring your dog for a quiet weekend offline."],
  [16, "Mandovi Quay Hotel", "Panaji", "HOTEL", 2, 1, 2950, 0,
    "MODERN", "REMOTE_WORK", "CITY_CENTER RIVER", "Wi-Fi,workspace,lift,gym,air conditioning",
    "A river-view business room with a dedicated desk and access to a gym. The promenade and cafes are within walking distance."],
  [17, "Lotus Canal House", "Alappuzha", "HOUSE", 6, 3, 5400, 400,
    "TRADITIONAL", "FAMILIES GROUPS", "LAKE QUIET_AREA", "Wi-Fi,kitchen,parking,wheelchair accessible,air conditioning",
    "A single-level waterside house with a ramp, accessible bathroom and covered veranda. Watch boats pass on the backwaters."],
  [18, "Sandalwood Veranda", "Mysuru", "HOMESTAY", 3, 1, 1800, 150,
    "TRADITIONAL", "FAMILIES", "GARDEN", "Wi-Fi,breakfast,parking,hot water",
    "A family room in a tiled heritage home with a jasmine courtyard. The hosts offer a vegetarian breakfast and local walking tips."],
];

export const demoStays = stays.map(([number, title, city, propertyType, guestCapacity, bedrooms,
  pricePerNight, cleaningFee, style, audience, landscape, facilities, description]) => {
  const [state, postalCode, longitude, latitude] = places[city];
  const amenities = facilities.split(",");
  const room = ["GUESTHOUSE", "HOMESTAY", "HOTEL", "RESORT"].includes(propertyType);
  const accessible = amenities.includes("wheelchair accessible");
  return {
    key: String(number).padStart(2, "0"),
    details: {
      basicDetails: {
        title, description, propertyType, guestCapacity, bedrooms,
        rentalModel: room ? "PRIVATE_ROOM" : "ENTIRE_PLACE",
        beds: Math.ceil(guestCapacity / 2), bathrooms: Math.max(1, bedrooms),
        highlights: amenities.filter(item => item !== "Wi-Fi").slice(0, 2),
      },
      location: {
        city, state, postalCode, addressLine: `${number} Demo Lane, ${city}`,
        geo: { type: "Point", coordinates: [longitude + number / 10000, latitude] },
      },
      amenities,
      features: { propertyStyles: [style], suitableFor: audience.split(" "), surroundings: landscape.split(" ") },
      connectivity: { wifiAvailable: amenities.includes("Wi-Fi"), workspaceAvailable: amenities.includes("workspace") },
      accessibility: { liftAvailable: amenities.includes("lift"), wheelchairAccessible: accessible, stepFreeAccess: accessible },
      pricing: { pricePerNight, cleaningFee, currency: "INR", baseGuestCount: guestCapacity, extraGuestFee: 0 },
      houseRules: {
        checkInFrom: room ? "14:00" : "15:00", checkOutBy: room ? "11:00" : "10:00",
        petsAllowed: amenities.includes("pet friendly"), smokingAllowed: false, partiesAllowed: false,
        additionalRules: room ? ["Please observe quiet hours after 10 pm."] : ["Leave keys in the lockbox at checkout."],
      },
    },
  };
});
