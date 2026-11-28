import { EquipmentPartDef } from './types';

export const EQUIPMENT_PARTS_DATABASE: EquipmentPartDef[] = [
  // ==========================================
  // POWER COMPLEX (pod-pwr) INTERNAL EQUIPMENT
  // ==========================================
  {
    id: 'part-gen2-bearing',
    name: 'Drive-End Roller Bearing #B-42',
    category: 'Mechanical Rotary Element',
    parentPodId: 'pod-pwr',
    localPos: [-1.2, 0.4, 0.6],
    size: [0.35, 0.35, 0.25],
    shape: 'torus',
    nominalMetric: 'Vibration RMS',
    nominalValue: '1.80',
    unit: 'mm/s',
    metricKey: 'gen2Vib',
    description: 'High-speed spherical roller bearing supporting the main drive shaft coupling between diesel engine #2 and the synchronous alternator.',
    safetyCheck: 'Verify acoustic emission and localized surface temperature with infrared pyrometer before touching.',
    maintenanceStep: 'Apply SKF grease purge or execute mechanical bearing replacement using spare kit #B-42.',
  },
  {
    id: 'part-gen2-engine',
    name: 'Diesel Engine Block #2 (Volvo Penta 180kW)',
    category: 'Combustion Prime Mover',
    parentPodId: 'pod-pwr',
    localPos: [-0.6, 0.6, 0],
    size: [1.6, 1.1, 0.9],
    shape: 'box',
    nominalMetric: 'Engine Load',
    nominalValue: '115.0',
    unit: 'kW',
    metricKey: 'gen2Load',
    description: 'Turbocharged inline 6-cylinder diesel generator engine adapted for polar cold-weather fuel injection.',
    safetyCheck: 'Ensure exhaust extraction duct damper is open to prevent CO backpressure into generator module.',
    maintenanceStep: 'Check lube oil viscosity and injector nozzle carbon buildup every 250 operating hours.',
  },
  {
    id: 'part-gen2-alternator',
    name: '180 kW Synchronous Alternator #2',
    category: 'Electrical Generation',
    parentPodId: 'pod-pwr',
    localPos: [0.8, 0.6, 0],
    size: [1.1, 0.9, 0.9],
    shape: 'cylinder',
    nominalMetric: 'Generator Output',
    nominalValue: '115.0',
    unit: 'kW',
    metricKey: 'gen2Load',
    description: 'Brushless 415V 3-phase alternator converting mechanical crankshaft torque into microgrid electrical power.',
    safetyCheck: 'Confirm automatic voltage regulator (AVR) ground bonding before electrical connection.',
    maintenanceStep: 'Clean stator air vents and inspect insulation resistance with 1000V megohmmeter.',
  },
  {
    id: 'part-gen2-cooling',
    name: 'Jacket Water Cogeneration Heat Exchanger',
    category: 'Thermal Recapture',
    parentPodId: 'pod-pwr',
    localPos: [-0.6, 1.4, -0.6],
    size: [1.2, 0.4, 0.4],
    shape: 'pipes',
    nominalMetric: 'Bearing & Jacket Temp',
    nominalValue: '58.0',
    unit: '°C',
    metricKey: 'gen2Temp',
    description: 'Recaptures engine jacket thermal energy into the central habitat heating loop, cutting electric boiler demand.',
    safetyCheck: 'Check glycol expansion vessel pressure before opening circulation valves.',
    maintenanceStep: 'Flush descaling acid loop and inspect braze joints for thermal stress cracking.',
  },
  {
    id: 'part-gen1-engine',
    name: 'Primary Diesel Cogeneration Unit #1',
    category: 'Combustion Prime Mover',
    parentPodId: 'pod-pwr',
    localPos: [-0.6, 0.6, 1.6],
    size: [1.8, 1.1, 0.9],
    shape: 'box',
    nominalMetric: 'Primary Cogen Load',
    nominalValue: '130.0',
    unit: 'kW',
    metricKey: 'gen1Load',
    description: 'Base-load diesel generation set operating in parallel with Unit #2.',
    safetyCheck: 'Inspect fuel line quick-disconnect fittings for micro-vibration leaks.',
    maintenanceStep: 'Perform routine fuel filter replacement and valve lash inspection.',
  },

  // ==========================================
  // HABITATION CORE (pod-hab) INTERNAL EQUIPMENT
  // ==========================================
  {
    id: 'part-hab-hvac',
    name: 'Central HVAC Air Handler & Electric Boiler',
    category: 'Thermal Conditioning',
    parentPodId: 'pod-hab',
    localPos: [-1.4, 0.5, 0],
    size: [1.5, 1.2, 1.0],
    shape: 'box',
    nominalMetric: 'Heating Demand',
    nominalValue: '85.0',
    unit: 'kW',
    metricKey: 'hvacDemand',
    description: 'Electric boiler and variable airflow blower maintaining living module temperatures at 21.2°C.',
    safetyCheck: 'Verify air intake snow-baffle is clear of polar drift accumulation.',
    maintenanceStep: 'Inspect intake HEPA filters and clean electric heater element scale.',
  },
  {
    id: 'part-hab-thermal',
    name: 'Habitat Living Quarters Thermal Enclosure',
    category: 'Environmental Enclosure',
    parentPodId: 'pod-hab',
    localPos: [0.6, 0.6, 0],
    size: [2.2, 1.3, 1.4],
    shape: 'box',
    nominalMetric: 'Living Quarters Temp',
    nominalValue: '21.2',
    unit: '°C',
    metricKey: 'habitatTemp',
    description: 'Insulated double-wall aerodynamic living core with multi-pane arctic vacuum glazing.',
    safetyCheck: 'Check airlock pneumatic seal pressure to prevent thermal draft intrusion.',
    maintenanceStep: 'Verify thermal camera envelope scan for insulation voiding.',
  },
  {
    id: 'part-hab-switchboard',
    name: 'SCADA 415V Microgrid Main Switchboard',
    category: 'Power Distribution',
    parentPodId: 'pod-hab',
    localPos: [1.6, 0.7, -0.8],
    size: [0.6, 1.4, 0.5],
    shape: 'box',
    nominalMetric: 'Total Demand',
    nominalValue: '245.0',
    unit: 'kW',
    metricKey: 'totalDemand',
    description: 'Central microgrid electrical bus with automated tie-breakers and load shedding circuits.',
    safetyCheck: 'Arc-flash rated PPE required before opening breaker cabinet access door.',
    maintenanceStep: 'Infrared thermography scan on busbar bolt connections every 30 days.',
  },

  // ==========================================
  // LIFE SUPPORT POD (pod-lif) INTERNAL EQUIPMENT
  // ==========================================
  {
    id: 'part-lif-o2',
    name: 'Molecular Sieve Oxygen Enrichment Skid',
    category: 'Atmospheric Life Support',
    parentPodId: 'pod-lif',
    localPos: [-0.8, 0.6, 0],
    size: [1.0, 1.3, 0.7],
    shape: 'cylinder',
    nominalMetric: 'Cabin O2 Concentration',
    nominalValue: '20.9',
    unit: '%',
    metricKey: 'o2Level',
    description: 'Pressure swing adsorption (PSA) oxygen generator maintaining breathable air composition.',
    safetyCheck: 'Zero open flame or grease lubricants near oxygen enrichment manifold.',
    maintenanceStep: 'Replace desiccant pre-filters and verify oxygen sensor calibration gas.',
  },
  {
    id: 'part-lif-water',
    name: 'Potable Snow-Melting Tank & Recirculation Loop',
    category: 'Hydrological Life Support',
    parentPodId: 'pod-lif',
    localPos: [0.7, 0.5, 0],
    size: [1.3, 1.0, 1.1],
    shape: 'cylinder',
    nominalMetric: 'Water Storage Reserves',
    nominalValue: '38400',
    unit: 'L',
    metricKey: 'waterLiters',
    description: 'Submerged electric snow melting basin providing potable water to the 12-person winter crew.',
    safetyCheck: 'Verify trace-heating circuit breaker is energized to prevent intake pipe freeze.',
    maintenanceStep: 'Test water mineral balance and UV sterilizer bulb intensity.',
  },

  // ==========================================
  // FUEL TANKS (pod-fuel / fuel-tank)
  // ==========================================
  {
    id: 'part-fuel-bladder1',
    name: 'Primary Polar Fuel Storage Bladder #1',
    category: 'Chemical Energy Reserves',
    parentPodId: 'fuel-tank',
    localPos: [-1.0, 0.6, 0],
    size: [1.8, 1.0, 1.0],
    shape: 'cylinder',
    nominalMetric: 'Fuel Volume',
    nominalValue: '24000',
    unit: 'L',
    metricKey: 'fuelLiters',
    description: 'Cold-resistant elastomeric bladder storage filled with arctic grade low-pour-point diesel.',
    safetyCheck: 'Inspect secondary containment bund for snow melt and fuel sheen.',
    maintenanceStep: 'Test fuel sample for microbial growth and water bottom separation.',
  },
  {
    id: 'part-fuel-transfer',
    name: 'Heated Fuel Transfer & Metering Pump',
    category: 'Fluid Logistics',
    parentPodId: 'fuel-tank',
    localPos: [0.8, 0.4, 0],
    size: [0.6, 0.6, 0.6],
    shape: 'box',
    nominalMetric: 'Aggregate Burn Rate',
    nominalValue: '46.0',
    unit: 'L/h',
    metricKey: 'fuelBurn',
    description: 'Positive displacement fuel pump transferring fuel from main storage to daily generator day-tanks.',
    safetyCheck: 'Confirm static grounding reel connection before fuel pumping.',
    maintenanceStep: 'Clean strainer basket and inspect mechanical shaft seal.',
  },

  // ==========================================
  // SATCOM RADOME (pod-com)
  // ==========================================
  {
    id: 'part-com-dish',
    name: '3.8m Tracking Parabolic Antenna & Pedestal',
    category: 'Satellite Telemetry',
    parentPodId: 'pod-com',
    localPos: [0, 0.7, 0],
    size: [1.4, 1.4, 0.8],
    shape: 'sphere',
    nominalMetric: 'RF Uplink SNR',
    nominalValue: '18.2',
    unit: 'dB',
    metricKey: 'uplinkSnr',
    description: 'Azimuth/elevation tracking reflector linked to ISRO GSAT-7A and GSAT-14 satellites.',
    safetyCheck: 'Lock out RF high-power amplifier before entering radome chamber.',
    maintenanceStep: 'Grease tracking azimuth drive gears and verify radome hydrophobic seal.',
  },
];

export function getPartsForPod(podId: string): EquipmentPartDef[] {
  const isPowerPod = podId === 'pod-pwr' || podId === 'pod-m-pwr' || podId === 'pod-h-pwr' || podId === 'pod-s-pwr';
  const isHabPod = podId === 'pod-hab' || podId === 'pod-m-main' || podId === 'pod-h-crew' || podId === 'pod-s-hab';
  const isLifePod = podId === 'pod-lif' || podId === 'pod-m-water';
  const isFuelPod = podId === 'fuel-tank';
  const isComPod = podId === 'pod-com' || podId === 'pod-h-dome' || podId === 'pod-s-deck' || podId === 'pod-lab';

  return EQUIPMENT_PARTS_DATABASE.filter((p) => {
    if (p.parentPodId === podId) return true;
    if (isPowerPod && p.parentPodId === 'pod-pwr') return true;
    if (isHabPod && p.parentPodId === 'pod-hab') return true;
    if (isLifePod && p.parentPodId === 'pod-lif') return true;
    if (isFuelPod && p.parentPodId === 'fuel-tank') return true;
    if (isComPod && (p.parentPodId === 'pod-com' || p.parentPodId === 'pod-lab')) return true;
    return false;
  });
}

export function getPartById(partId: string): EquipmentPartDef | undefined {
  return EQUIPMENT_PARTS_DATABASE.find((p) => p.id === partId);
}
