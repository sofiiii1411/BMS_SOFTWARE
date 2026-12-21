export interface BuildingRoomInfo {
  roomNumber: number;
  floorNumber: number;
  name: string;
  aspectRatio: number | null; // null = always fill area (e.g. 110 3D scene)
}

export interface BuildingFloorInfo {
  floorNumber: number;
  label: string;
  rangeLabel: string;
  rooms: BuildingRoomInfo[];
}

export const ROOM_NAMES: Record<number, string> = {
  // Floor 1 (101-110)
  101: 'Main Reception',
  102: 'BMS Office',
  103: 'Supermarket',
  104: 'Pharmacy',
  105: 'Reception Lobby',
  106: 'Elevators & Escalators',
  107: 'Cafeteria',
  108: 'Building Management Office',
  109: 'Electrical Room',
  110: 'Backside Parking',

  // Floor 2 (201-210)
  201: '2 BHK Apartment',
  202: '2 BHK Apartment',
  203: '1 BHK Apartment',
  204: 'Wellness Care',
  205: 'Dental Clinic',
  206: 'Medical Laboratory',
  207: '2 BHK Residence',
  208: '1 BHK Green Apartment',
  209: 'Laundry Room',
  210: 'Housekeeping',

  // Floor 3 (301-310)
  301: 'Executive Office',
  302: 'Coworking Space',
  303: 'Conference Room',
  304: 'Meeting Room',
  305: 'Computer Lab',
  306: 'Server Room',
  307: 'Network Operations',
  308: 'Accounts Office',
  309: 'HR Office',
  310: 'Pantry',

  // Floor 4 (401-410)
  401: '3 BHK Apartment',
  402: '2 BHK Apartment',
  403: '2 BHK Apartment',
  404: 'Gym',
  405: 'Yoga Room',
  406: 'Indoor Games',
  407: "Children's Play Area",
  408: 'Community Hall',
  409: 'Library',
  410: 'Common Lounge',

  // Floor 5 (501-510)
  501: 'Luxury Living Room',
  502: 'Guest Suite',
  503: 'Executive Office',
  504: 'Boardroom',
  505: 'Grand Ballroom',
  506: 'Skyline Lounge',
  507: 'Games Lounge',
  508: 'HVAC Plant Room',
  509: 'Water Pump Room',
  510: 'Solar & Energy',
};

const CUSTOM_ASPECT_RATIOS: Record<number, number | null> = {
  106: 1.5,
  110: null,
  303: 1.775,
  304: 2.4096,
  305: 2.4094,
  306: 2.4164,
  401: 1.866,
  402: 1.98,
  403: 1.953,
  502: 2.4164,
};

export const DEFAULT_TOUR_ASPECT_RATIO = 1.7778;

export function getRoomAspectRatio(roomNumber: number): number | null {
  if (roomNumber in CUSTOM_ASPECT_RATIOS) {
    return CUSTOM_ASPECT_RATIOS[roomNumber];
  }
  return DEFAULT_TOUR_ASPECT_RATIO;
}

export function getRoomName(roomNumber: number): string {
  return ROOM_NAMES[roomNumber] ?? `Room ${roomNumber}`;
}

export function getRoomTourUrl(roomNumber: number): string {
  return `/virtual-tour-site/tours/${roomNumber}.html`;
}

export const BUILDING_FLOORS: BuildingFloorInfo[] = [1, 2, 3, 4, 5].map((floorNumber) => {
  const start = floorNumber * 100 + 1;
  const end = floorNumber * 100 + 10;
  const rooms: BuildingRoomInfo[] = Array.from({ length: 10 }, (_, idx) => {
    const roomNumber = start + idx;
    return {
      roomNumber,
      floorNumber,
      name: getRoomName(roomNumber),
      aspectRatio: getRoomAspectRatio(roomNumber),
    };
  });

  return {
    floorNumber,
    label: `Floor ${floorNumber}`,
    rangeLabel: `${start}-${end}`,
    rooms,
  };
});

export const ALL_BUILDING_ROOMS: BuildingRoomInfo[] = BUILDING_FLOORS.flatMap((f) => f.rooms);
