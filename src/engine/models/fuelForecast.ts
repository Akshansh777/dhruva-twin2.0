/**
 * Model C: Physics-Informed Microgrid & Fuel Logistics Forecaster
 * 
 * Plain-English Explanation:
 * Remote outposts in polar and marine environments depend entirely on stored fuel until scheduled resupply vessels arrive.
 * Heating demand constitutes up to 60% of total electrical load and varies directly with meteorological conditions.
 * 
 * This model takes the 7-day hourly weather forecast (ambient temperature and wind velocity) and computes:
 * 1. Hourly thermal convective heat loss: Q = k_envelope * (T_target - T_ambient) * (1 + alpha * V_wind)
 * 2. Total electrical microgrid demand: HVAC heating + base living + scientific labs + life support.
 * 3. Diesel combustion fuel burn: F_rate (L/h) = F_idle + specific_consumption * P_total.
 * 4. 7-day projected fuel consumption and remaining autonomy in days with an uncertainty range.
 * 5. Compares projected autonomy against the mission days-to-resupply schedule to flag logistics deficits and risk.
 */

export interface DailyFuelForecast {
  dayIndex: number;
  dateLabel: string;
  avgTempC: number;
  avgWindKmh: number;
  totalKWh: number;
  fuelBurnLiters: number;
}

export interface FuelForecastAssessment {
  currentFuelLiters: number;
  daysToResupply: number;
  safetyMarginDays: number;
  requiredAutonomyDays: number; // daysToResupply + safetyMarginDays
  autonomyDaysEstimate: number;
  autonomyDaysRange: {
    minDays: number; // Worst-case (storm surge / high chill)
    maxDays: number; // Best-case (calm conditions)
  };
  hasLogisticsRisk: boolean;
  autonomyMarginDeficitDays: number; // positive = surplus, negative = deficit
  riskLevel: 'SAFE' | 'WATCH' | 'CRITICAL';
  riskMessage: string;
  projected7DayBurnLiters: number;
  dailyForecasts: DailyFuelForecast[];
}

/**
 * Generates fuel forecast assessment based on 7-day meteorological forecast and current fuel reserves
 */
export function calculateFuelForecast(
  currentFuelLiters: number,
  hourlyWeather: { time: string; temp: number; windSpeed: number }[],
  isPolar: boolean = true,
  daysToResupply: number = 21,
  safetyMarginDays: number = 7
): FuelForecastAssessment {
  const targetTemp = 21.5;
  const envelopeK = isPolar ? 1.65 : 1.2;
  const windFactorAlpha = 0.0075;

  // Base constant electrical loads (kW)
  const baseElectricalKW = 110.0;
  const labsKW = 38.0;
  const lifeSupportKW = 16.0;

  const totalHours = Math.max(24, Math.min(168, hourlyWeather.length || 168));
  const hourlyBurns: number[] = [];

  for (let h = 0; h < totalHours; h++) {
    const weatherPoint = hourlyWeather[h] || {
      time: `${h}:00`,
      temp: isPolar ? -22.4 : 25.0,
      windSpeed: isPolar ? 35.0 : 20.0,
    };

    // Heating demand formula
    const deltaT = Math.max(0, targetTemp - weatherPoint.temp);
    const windMultiplier = 1.0 + weatherPoint.windSpeed * windFactorAlpha;
    const hvacKW = Math.max(20.0, 34.0 + deltaT * envelopeK * windMultiplier * 0.8);

    const totalLoadKW = baseElectricalKW + labsKW + lifeSupportKW + hvacKW;

    // Fuel consumption rate: idle (12 L/h dual genset) + 0.21 L per generated kWh
    const fuelRateLh = 12.0 + totalLoadKW * 0.21;
    hourlyBurns.push(fuelRateLh);
  }

  // Aggregate into 7 days
  const dailyForecasts: DailyFuelForecast[] = [];
  const daysCount = Math.ceil(totalHours / 24);
  let total7DayBurnLiters = 0;

  for (let d = 0; d < daysCount; d++) {
    const startHour = d * 24;
    const endHour = Math.min(totalHours, (d + 1) * 24);
    const dayHours = hourlyWeather.slice(startHour, endHour);

    let dayTempSum = 0;
    let dayWindSum = 0;
    let dayBurnSum = 0;
    let dayKWhSum = 0;

    for (let h = startHour; h < endHour; h++) {
      const w = hourlyWeather[h] || { temp: -22, windSpeed: 35 };
      dayTempSum += w.temp;
      dayWindSum += w.windSpeed;
      dayBurnSum += hourlyBurns[h] || 48;
      dayKWhSum += (hourlyBurns[h] || 48) / 0.21; // Approximate kWh
    }

    const count = Math.max(1, endHour - startHour);
    const avgT = parseFloat((dayTempSum / count).toFixed(1));
    const avgW = parseFloat((dayWindSum / count).toFixed(1));
    const burn = parseFloat(dayBurnSum.toFixed(0));

    total7DayBurnLiters += burn;

    dailyForecasts.push({
      dayIndex: d + 1,
      dateLabel: `Day +${d + 1}`,
      avgTempC: avgT,
      avgWindKmh: avgW,
      totalKWh: Math.round(dayKWhSum),
      fuelBurnLiters: burn,
    });
  }

  // Average daily fuel burn rate
  const avgDailyBurnLiters = total7DayBurnLiters / Math.max(1, daysCount);

  // Autonomy estimates
  const baselineAutonomyDays = parseFloat((currentFuelLiters / Math.max(1, avgDailyBurnLiters)).toFixed(1));
  // Range: Worst-case (+18% higher burn in blizzards), Best-case (-12% in calm warmer weather)
  const minAutonomyDays = parseFloat((currentFuelLiters / (avgDailyBurnLiters * 1.18)).toFixed(1));
  const maxAutonomyDays = parseFloat((currentFuelLiters / (avgDailyBurnLiters * 0.88)).toFixed(1));

  const requiredAutonomy = daysToResupply + safetyMarginDays;
  const marginDelta = parseFloat((baselineAutonomyDays - requiredAutonomy).toFixed(1));

  let riskLevel: 'SAFE' | 'WATCH' | 'CRITICAL' = 'SAFE';
  let riskMessage = 'Fuel reserves exceed scheduled resupply rendezvous with positive safety buffer.';

  if (baselineAutonomyDays < daysToResupply) {
    riskLevel = 'CRITICAL';
    riskMessage = `CRITICAL DEFICIT: Fuel autonomy (${baselineAutonomyDays}d) expires before next resupply vessel (${daysToResupply}d)!`;
  } else if (baselineAutonomyDays < requiredAutonomy) {
    riskLevel = 'WATCH';
    riskMessage = `LOGISTICS RISK: Fuel autonomy (${baselineAutonomyDays}d) breaches safety buffer (${requiredAutonomy}d required).`;
  }

  return {
    currentFuelLiters: Math.round(currentFuelLiters),
    daysToResupply,
    safetyMarginDays,
    requiredAutonomyDays: requiredAutonomy,
    autonomyDaysEstimate: baselineAutonomyDays,
    autonomyDaysRange: {
      minDays: minAutonomyDays,
      maxDays: maxAutonomyDays,
    },
    hasLogisticsRisk: riskLevel !== 'SAFE',
    autonomyMarginDeficitDays: marginDelta,
    riskLevel,
    riskMessage,
    projected7DayBurnLiters: Math.round(total7DayBurnLiters),
    dailyForecasts,
  };
}
