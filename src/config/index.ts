import { StationProfile } from './types';
import { BHARATI_PROFILE } from './bharati';
import { MAITRI_PROFILE } from './maitri';
import { HANLE_PROFILE } from './hanle';
import { SAGAR_DEEP_PROFILE } from './sagardeep';

export * from './types';
export * from './bharati';
export * from './maitri';
export * from './hanle';
export * from './sagardeep';

export const ALL_STATION_PROFILES: Record<string, StationProfile> = {
  bharati: BHARATI_PROFILE,
  maitri: MAITRI_PROFILE,
  hanle_observatory: HANLE_PROFILE,
  offshore_rig: SAGAR_DEEP_PROFILE,
};

export const STATION_PROFILE_LIST: StationProfile[] = [
  BHARATI_PROFILE,
  MAITRI_PROFILE,
  HANLE_PROFILE,
  SAGAR_DEEP_PROFILE,
];

export function getStationProfile(id: string): StationProfile {
  return ALL_STATION_PROFILES[id] || BHARATI_PROFILE;
}
