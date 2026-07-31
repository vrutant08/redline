export type VehicleStatus = 'Available' | 'On Trip' | 'In Shop' | 'Retired'
export type DriverStatus = 'On Duty' | 'On Trip' | 'Off Duty' | 'Suspended'
export type TripStatus = 'Draft' | 'Dispatched' | 'Completed' | 'Cancelled'
export type Role = 'Fleet Manager' | 'Driver' | 'Safety Officer' | 'Financial Analyst'

export const ROLES: Role[] = ['Fleet Manager', 'Driver', 'Safety Officer', 'Financial Analyst']

export interface Vehicle {
  id: string
  reg: string
  name: string
  type: 'Truck' | 'Van' | 'Trailer' | 'Bus'
  capacityKg: number
  odometerKm: number
  acquisitionCost: number
  status: VehicleStatus
  region: string
}

export interface Driver {
  id: string
  name: string
  licenseNo: string
  licenseExpiry: string
  safetyScore: number
  status: DriverStatus
  tripsCompleted: number
  region: string
}

export interface Trip {
  id: string
  ref: string
  vehicleId: string
  driverId: string
  origin: string
  destination: string
  cargoKg: number
  distanceKm: number
  status: TripStatus
  date: string
  revenue: number
}

export interface MaintenanceLog {
  id: string
  vehicleId: string
  type: string
  description: string
  cost: number
  openedAt: string
  closedAt: string | null
  status: 'Open' | 'Closed'
}

export interface FuelLog {
  id: string
  vehicleId: string
  liters: number
  cost: number
  date: string
  odometerKm: number
}

export interface Expense {
  id: string
  vehicleId: string
  category: 'Fuel' | 'Toll' | 'Insurance' | 'Repair' | 'Permit'
  amount: number
  date: string
  note: string
}

export const vehicles: Vehicle[] = [
  { id: 'v1', reg: 'RL-2201', name: 'Volvo FH16', type: 'Truck', capacityKg: 24000, odometerKm: 182400, acquisitionCost: 148000, status: 'On Trip', region: 'North' },
  { id: 'v2', reg: 'RL-1187', name: 'Scania R500', type: 'Truck', capacityKg: 22000, odometerKm: 96100, acquisitionCost: 132000, status: 'Available', region: 'North' },
  { id: 'v3', reg: 'RL-0954', name: 'Mercedes Sprinter', type: 'Van', capacityKg: 3500, odometerKm: 61200, acquisitionCost: 54000, status: 'Available', region: 'South' },
  { id: 'v4', reg: 'RL-3320', name: 'MAN TGX', type: 'Truck', capacityKg: 26000, odometerKm: 240800, acquisitionCost: 141000, status: 'In Shop', region: 'East' },
  { id: 'v5', reg: 'RL-0771', name: 'Ford Transit', type: 'Van', capacityKg: 2800, odometerKm: 44900, acquisitionCost: 41000, status: 'Available', region: 'South' },
  { id: 'v6', reg: 'RL-1490', name: 'Iveco S-Way', type: 'Truck', capacityKg: 25000, odometerKm: 121500, acquisitionCost: 128000, status: 'On Trip', region: 'West' },
  { id: 'v7', reg: 'RL-0412', name: 'DAF XF', type: 'Truck', capacityKg: 23000, odometerKm: 312700, acquisitionCost: 118000, status: 'Retired', region: 'East' },
  { id: 'v8', reg: 'RL-2856', name: 'Renault Master', type: 'Van', capacityKg: 3200, odometerKm: 28300, acquisitionCost: 39000, status: 'Available', region: 'North' },
]

export const drivers: Driver[] = [
  { id: 'd1', name: 'Marcus Vale', licenseNo: 'LX-88412', licenseExpiry: '2027-03-14', safetyScore: 94, status: 'On Trip', tripsCompleted: 218, region: 'North' },
  { id: 'd2', name: 'Elena Torres', licenseNo: 'LX-55290', licenseExpiry: '2026-11-02', safetyScore: 98, status: 'On Duty', tripsCompleted: 341, region: 'South' },
  { id: 'd3', name: 'Dmitri Kovac', licenseNo: 'LX-77103', licenseExpiry: '2026-08-01', safetyScore: 71, status: 'On Duty', tripsCompleted: 152, region: 'East' },
  { id: 'd4', name: 'Aisha Okafor', licenseNo: 'LX-33871', licenseExpiry: '2028-01-19', safetyScore: 91, status: 'On Trip', tripsCompleted: 187, region: 'West' },
  { id: 'd5', name: 'Johan Lindqvist', licenseNo: 'LX-90238', licenseExpiry: '2026-07-28', safetyScore: 86, status: 'Off Duty', tripsCompleted: 264, region: 'North' },
  { id: 'd6', name: 'Rafael Mendes', licenseNo: 'LX-12045', licenseExpiry: '2026-05-30', safetyScore: 58, status: 'Suspended', tripsCompleted: 96, region: 'South' },
]

export const trips: Trip[] = [
  { id: 't1', ref: 'TRP-0091', vehicleId: 'v1', driverId: 'd1', origin: 'Hamburg', destination: 'Munich', cargoKg: 18200, distanceKm: 780, status: 'Dispatched', date: '2026-07-12', revenue: 4200 },
  { id: 't2', ref: 'TRP-0090', vehicleId: 'v6', driverId: 'd4', origin: 'Rotterdam', destination: 'Berlin', cargoKg: 21400, distanceKm: 650, status: 'Dispatched', date: '2026-07-12', revenue: 3800 },
  { id: 't3', ref: 'TRP-0089', vehicleId: 'v2', driverId: 'd2', origin: 'Antwerp', destination: 'Frankfurt', cargoKg: 15600, distanceKm: 400, status: 'Draft', date: '2026-07-13', revenue: 2600 },
  { id: 't4', ref: 'TRP-0088', vehicleId: 'v3', driverId: 'd2', origin: 'Lyon', destination: 'Milan', cargoKg: 2900, distanceKm: 450, status: 'Completed', date: '2026-07-10', revenue: 1450 },
  { id: 't5', ref: 'TRP-0087', vehicleId: 'v1', driverId: 'd5', origin: 'Munich', destination: 'Vienna', cargoKg: 19800, distanceKm: 430, status: 'Completed', date: '2026-07-09', revenue: 2900 },
  { id: 't6', ref: 'TRP-0086', vehicleId: 'v6', driverId: 'd1', origin: 'Berlin', destination: 'Warsaw', cargoKg: 22600, distanceKm: 570, status: 'Completed', date: '2026-07-08', revenue: 3350 },
  { id: 't7', ref: 'TRP-0085', vehicleId: 'v5', driverId: 'd3', origin: 'Paris', destination: 'Brussels', cargoKg: 2100, distanceKm: 310, status: 'Completed', date: '2026-07-06', revenue: 980 },
  { id: 't8', ref: 'TRP-0084', vehicleId: 'v2', driverId: 'd4', origin: 'Prague', destination: 'Dresden', cargoKg: 17300, distanceKm: 150, status: 'Cancelled', date: '2026-07-05', revenue: 0 },
  { id: 't9', ref: 'TRP-0083', vehicleId: 'v8', driverId: 'd2', origin: 'Madrid', destination: 'Barcelona', cargoKg: 2700, distanceKm: 620, status: 'Completed', date: '2026-07-03', revenue: 1720 },
  { id: 't10', ref: 'TRP-0082', vehicleId: 'v1', driverId: 'd1', origin: 'Hamburg', destination: 'Copenhagen', cargoKg: 20100, distanceKm: 340, status: 'Completed', date: '2026-07-01', revenue: 2450 },
]

export const maintenanceLogs: MaintenanceLog[] = [
  { id: 'm1', vehicleId: 'v4', type: 'Engine Overhaul', description: 'Turbo replacement and full engine service', cost: 6800, openedAt: '2026-07-09', closedAt: null, status: 'Open' },
  { id: 'm2', vehicleId: 'v1', type: 'Brake Service', description: 'Front and rear pad replacement', cost: 1240, openedAt: '2026-06-28', closedAt: '2026-06-30', status: 'Closed' },
  { id: 'm3', vehicleId: 'v6', type: 'Tire Rotation', description: 'Full set rotation + alignment', cost: 620, openedAt: '2026-06-22', closedAt: '2026-06-23', status: 'Closed' },
  { id: 'm4', vehicleId: 'v2', type: 'Oil Change', description: 'Scheduled 15k service interval', cost: 380, openedAt: '2026-06-15', closedAt: '2026-06-15', status: 'Closed' },
  { id: 'm5', vehicleId: 'v7', type: 'Transmission', description: 'Gearbox failure — deemed uneconomical, vehicle retired', cost: 0, openedAt: '2026-05-30', closedAt: '2026-06-02', status: 'Closed' },
]

export const fuelLogs: FuelLog[] = [
  { id: 'f1', vehicleId: 'v1', liters: 420, cost: 714, date: '2026-07-11', odometerKm: 182100 },
  { id: 'f2', vehicleId: 'v6', liters: 380, cost: 646, date: '2026-07-11', odometerKm: 121200 },
  { id: 'f3', vehicleId: 'v2', liters: 350, cost: 595, date: '2026-07-09', odometerKm: 95800 },
  { id: 'f4', vehicleId: 'v3', liters: 65, cost: 111, date: '2026-07-08', odometerKm: 61050 },
  { id: 'f5', vehicleId: 'v5', liters: 58, cost: 99, date: '2026-07-06', odometerKm: 44780 },
  { id: 'f6', vehicleId: 'v8', liters: 61, cost: 104, date: '2026-07-03', odometerKm: 28100 },
  { id: 'f7', vehicleId: 'v1', liters: 405, cost: 689, date: '2026-07-02', odometerKm: 181300 },
]

export const expenses: Expense[] = [
  { id: 'e1', vehicleId: 'v1', category: 'Fuel', amount: 714, date: '2026-07-11', note: 'Diesel — Hamburg depot' },
  { id: 'e2', vehicleId: 'v6', category: 'Toll', amount: 86, date: '2026-07-11', note: 'A2 corridor tolls' },
  { id: 'e3', vehicleId: 'v4', category: 'Repair', amount: 6800, date: '2026-07-09', note: 'Engine overhaul (open)' },
  { id: 'e4', vehicleId: 'v2', category: 'Insurance', amount: 1150, date: '2026-07-07', note: 'Q3 fleet premium share' },
  { id: 'e5', vehicleId: 'v3', category: 'Fuel', amount: 111, date: '2026-07-08', note: 'Diesel — Lyon' },
  { id: 'e6', vehicleId: 'v5', category: 'Permit', amount: 240, date: '2026-07-05', note: 'Cross-border cargo permit' },
  { id: 'e7', vehicleId: 'v1', category: 'Fuel', amount: 689, date: '2026-07-02', note: 'Diesel — Munich' },
  { id: 'e8', vehicleId: 'v8', category: 'Toll', amount: 52, date: '2026-07-03', note: 'AP-7 tolls' },
]

// ---- Derived helpers ----

export const getVehicle = (id: string, list: any[] = vehicles) => list.find((v) => v.id === id)
export const getDriver = (id: string, list: any[] = drivers) => list.find((d) => d.id === id)

export function fleetKpis() {
  const active = vehicles.filter((v) => v.status === 'On Trip').length
  const available = vehicles.filter((v) => v.status === 'Available').length
  const inShop = vehicles.filter((v) => v.status === 'In Shop').length
  const retired = vehicles.filter((v) => v.status === 'Retired').length
  const operational = vehicles.length - retired
  const utilization = Math.round((active / operational) * 100)
  const activeTrips = trips.filter((t) => t.status === 'Dispatched').length
  const draftTrips = trips.filter((t) => t.status === 'Draft').length
  const onDuty = drivers.filter((d) => d.status === 'On Duty' || d.status === 'On Trip').length
  const licenseAlerts = drivers.filter((d) => new Date(d.licenseExpiry) < new Date('2026-09-01')).length
  return { active, available, inShop, retired, utilization, activeTrips, draftTrips, onDuty, licenseAlerts, operational }
}

export const tripsPerDay = [
  { day: '07-01', trips: 1 }, { day: '07-02', trips: 0 }, { day: '07-03', trips: 1 },
  { day: '07-04', trips: 0 }, { day: '07-05', trips: 1 }, { day: '07-06', trips: 1 },
  { day: '07-07', trips: 0 }, { day: '07-08', trips: 1 }, { day: '07-09', trips: 1 },
  { day: '07-10', trips: 1 }, { day: '07-11', trips: 0 }, { day: '07-12', trips: 2 },
  { day: '07-13', trips: 1 },
]

export const costPerWeek = [
  { week: 'W23', fuel: 1420, maintenance: 380, other: 610 },
  { week: 'W24', fuel: 1180, maintenance: 620, other: 480 },
  { week: 'W25', fuel: 1530, maintenance: 1240, other: 720 },
  { week: 'W26', fuel: 1290, maintenance: 0, other: 540 },
  { week: 'W27', fuel: 1608, maintenance: 6800, other: 1528 },
]

export function csvDownload(filename: string, rows: (string | number)[][]) {
  const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n')
  const blob = new Blob([csv], { type: 'text/csv' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}
