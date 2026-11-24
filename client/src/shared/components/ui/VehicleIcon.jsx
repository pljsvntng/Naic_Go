import { Bike, Bus, CarFront } from 'lucide-react';

export function VehicleIcon({ type, className = 'h-5 w-5' }) {
  if (type === 'bus') return <Bus className={className} aria-hidden />;
  if (type === 'tricycle') return <Bike className={className} aria-hidden />;
  return <CarFront className={className} aria-hidden />;
}
