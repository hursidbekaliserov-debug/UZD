import { VehicleSpec } from '../types/game';

export type BrandId =
  | 'chevrolet'
  | 'byd'
  | 'toyota'
  | 'mercedes'
  | 'bmw'
  | 'kia'
  | 'hyundai';

export interface BrandConfig {
  brandId: BrandId;
  brandName: string;
  accentColor: string;
  infotainmentTitle: string;
  clusterAccent: string;
  steeringWheelAccent: string;
  wheelCapColor: string;
}

const BRAND_MAP: Record<VehicleSpec['brand'], BrandConfig> = {
  Chevrolet: {
    brandId: 'chevrolet',
    brandName: 'CHEVROLET',
    accentColor: '#eab308',
    infotainmentTitle: 'Chevrolet MyLink',
    clusterAccent: '#38bdf8',
    steeringWheelAccent: '#eab308',
    wheelCapColor: '#eab308',
  },
  BYD: {
    brandId: 'byd',
    brandName: 'BYD',
    accentColor: '#38bdf8',
    infotainmentTitle: 'BYD DiLink',
    clusterAccent: '#22d3ee',
    steeringWheelAccent: '#38bdf8',
    wheelCapColor: '#0284c7',
  },
  Toyota: {
    brandId: 'toyota',
    brandName: 'TOYOTA',
    accentColor: '#ef4444',
    infotainmentTitle: 'Toyota Entune',
    clusterAccent: '#60a5fa',
    steeringWheelAccent: '#e4e4e7',
    wheelCapColor: '#d4d4d8',
  },
  'Mercedes-Benz': {
    brandId: 'mercedes',
    brandName: 'MERCEDES-BENZ',
    accentColor: '#cbd5e1',
    infotainmentTitle: 'MBUX Cockpit',
    clusterAccent: '#a855f7',
    steeringWheelAccent: '#e4e4e7',
    wheelCapColor: '#18181b',
  },
  BMW: {
    brandId: 'bmw',
    brandName: 'BMW',
    accentColor: '#2563eb',
    infotainmentTitle: 'BMW iDrive 8',
    clusterAccent: '#fb923c',
    steeringWheelAccent: '#2563eb',
    wheelCapColor: '#1d4ed8',
  },
  Kia: {
    brandId: 'kia',
    brandName: 'KIA',
    accentColor: '#dc2626',
    infotainmentTitle: 'Kia Connect',
    clusterAccent: '#f87171',
    steeringWheelAccent: '#e4e4e7',
    wheelCapColor: '#18181b',
  },
  Hyundai: {
    brandId: 'hyundai',
    brandName: 'HYUNDAI',
    accentColor: '#0ea5e9',
    infotainmentTitle: 'Hyundai Bluelink',
    clusterAccent: '#38bdf8',
    steeringWheelAccent: '#cbd5e1',
    wheelCapColor: '#94a3b8',
  },
};

export function getBrandConfig(brand: VehicleSpec['brand']): BrandConfig {
  return BRAND_MAP[brand] || BRAND_MAP.Chevrolet;
}

