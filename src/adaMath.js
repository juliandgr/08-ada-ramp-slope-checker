/**
 * Conceptual PROWAG / ADA Curb Ramp Reference Checks (educational visualization only).
 * Typical reference thresholds:
 * - Running slope: max 8.33% (1:12)
 * - Cross slope:   max 2.0%
 * - Flare slope:   max 10.0%
 * - Landing width: min 4.0 ft (48 in)
 * - Gutter slope:  max 5.0%
 */
export function evaluateAdaRamp(state) {
  const runOk = state.runSlopePct <= 8.3;
  const runTight = !runOk && state.runSlopePct <= 9.2;

  const crossOk = state.crossSlopePct <= 2.0;
  const crossTight = !crossOk && state.crossSlopePct <= 2.5;

  const flareOk = state.flareSlopePct <= 10.0;
  const flareTight = !flareOk && state.flareSlopePct <= 11.5;

  const landOk = state.landingWidthFt >= 4.0;
  const landTight = !landOk && state.landingWidthFt >= 3.5;

  const gutterOk = state.gutterSlopePct <= 5.0;
  const gutterTight = !gutterOk && state.gutterSlopePct <= 6.0;

  const failList = [];
  if (!runOk) failList.push(`Run ${state.runSlopePct.toFixed(1)}%`);
  if (!crossOk) failList.push(`Cross ${state.crossSlopePct.toFixed(1)}%`);
  if (!flareOk) failList.push(`Flare ${state.flareSlopePct.toFixed(1)}%`);
  if (!landOk) failList.push(`Landing ${state.landingWidthFt.toFixed(1)} ft`);
  if (!gutterOk) failList.push(`Gutter ${state.gutterSlopePct.toFixed(1)}%`);

  const hasFail = failList.length > 0;
  const hasPonding = state.gutterSlopePct >= 4.8 || state.crossSlopePct >= 3.2;

  return {
    runStatus: runOk ? 'ok' : runTight ? 'warn' : 'fail',
    crossStatus: crossOk ? 'ok' : crossTight ? 'warn' : 'fail',
    flareStatus: flareOk ? 'ok' : flareTight ? 'warn' : 'fail',
    landStatus: landOk ? 'ok' : landTight ? 'warn' : 'fail',
    gutterStatus: gutterOk ? 'ok' : gutterTight ? 'warn' : 'fail',
    hasFail,
    hasPonding,
    failList,
    ratioRun: state.runSlopePct > 0 ? `1:${Math.round(100 / state.runSlopePct)}` : '--',
  };
}
