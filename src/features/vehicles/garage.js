/** Vehicles saved on this device, and the one products are currently checked against. */
import { createPersistentStore } from '@lumen/shared-utils/persistentStore';
import { reportEvent } from '../../services/events.js';

const GARAGE_LIMIT = 20;
const RECENT_LIMIT = 5;

export const garageStore = createPersistentStore('garage', []);
export const activeVehicleStore = createPersistentStore('vehicle', null);
export const recentVehiclesStore = createPersistentStore('recent-vehicles', []);
/** Account the garage was last synchronised with. */
export const garageOwnerStore = createPersistentStore('garage-owner', null);

const VEHICLE_FIELDS = ['generation', 'engine', 'year', 'transmission', 'drivetrain'];
export const sameVehicle = (a, b) =>
  Boolean(a && b) && VEHICLE_FIELDS.every((field) => (a[field] ?? null) === (b[field] ?? null));

/** Request parameters describing a vehicle. */
export const vehicleParams = (vehicle) =>
  vehicle
    ? Object.fromEntries(
        VEHICLE_FIELDS.filter((field) => vehicle[field]).map((field) => [field, vehicle[field]]),
      )
    : undefined;

/** Makes a vehicle active (null: none). Another generation than before is reported to the statistics. */
export function selectVehicle(vehicle) {
  if (vehicle && vehicle.generation !== activeVehicleStore.get()?.generation)
    reportEvent('vehicle_selected', vehicle.generation);
  activeVehicleStore.set(vehicle);
  if (vehicle)
    recentVehiclesStore.set((list) =>
      [vehicle, ...list.filter((item) => !sameVehicle(item, vehicle))].slice(0, RECENT_LIMIT),
    );
}

export function saveVehicle(vehicle) {
  garageStore.set((list) =>
    list.some((item) => sameVehicle(item, vehicle))
      ? list
      : [{ ...vehicle, clientId: crypto.randomUUID() }, ...list].slice(0, GARAGE_LIMIT),
  );
}
/** Removes a saved vehicle and returns a function that puts it back where it was. */
export function removeVehicle(clientId) {
  const position = garageStore.get().findIndex((item) => item.clientId === clientId);
  const vehicle = garageStore.get()[position];
  const active = activeVehicleStore.get();
  garageStore.set((list) => list.filter((item) => item.clientId !== clientId));
  if (sameVehicle(vehicle, active)) activeVehicleStore.set(null);
  return () => {
    if (vehicle)
      garageStore.set((list) =>
        list.some((item) => item.clientId === clientId) ? list : list.toSpliced(position, 0, vehicle),
      );
    if (sameVehicle(vehicle, active) && !activeVehicleStore.get()) activeVehicleStore.set(active);
  };
}
/** Adds a missing detail to the active vehicle and to its saved copy. */
export function refineVehicle(vehicle, changes) {
  garageStore.set((list) =>
    list.map((item) => (sameVehicle(item, vehicle) ? { ...item, ...changes } : item)),
  );
  recentVehiclesStore.set((list) => list.filter((item) => !sameVehicle(item, vehicle)));
  selectVehicle({ ...vehicle, ...changes });
}
export const renameVehicle = (clientId, nickname) =>
  garageStore.set((list) => list.map((item) => (item.clientId === clientId ? { ...item, nickname } : item)));

export const mergeGarages = (primary, extra) =>
  [...primary, ...extra.filter((item) => !primary.some((other) => sameVehicle(item, other)))].slice(
    0,
    GARAGE_LIMIT,
  );

const isOne = (list) => (list?.length === 1 ? list[0] : undefined);
export function describeVehicle({ make, model, generation, engine, year }) {
  return [make, model, generation?.name ?? generation?.code, engine?.name, year]
    .filter(Boolean)
    .map((part) => part.name ?? part)
    .join(' · ');
}

/** Builds the stored form of a vehicle from catalogue records. */
export function toVehicle({ make, model, generation, engine, year, transmission, drivetrain }) {
  const vehicle = {
    generation: generation._id,
    engine: engine?._id,
    year: year ? Number(year) : undefined,
    transmission: transmission ?? isOne(engine?.transmissions),
    drivetrain: drivetrain ?? isOne(engine?.drivetrains),
    label: describeVehicle({ make, model, generation, engine, year }).slice(0, 160),
  };
  return JSON.parse(JSON.stringify(vehicle));
}
