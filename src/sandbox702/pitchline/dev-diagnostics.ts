// P3b · hard DEV-only gate for sandbox diagnostics.
// Product URL parameters must never enable a second analyzer, diagnostic layer,
// filter or detector-evidence path. `import.meta.env.DEV` is compile-time false
// in production bundles.

export const DEV_DIAGNOSTICS = import.meta.env.DEV === true

export function diagnosticHas(
  dev: boolean,
  params: URLSearchParams | null,
  name: string,
): boolean {
  return dev && params !== null && params.has(name)
}

export function diagnosticParam(
  dev: boolean,
  params: URLSearchParams | null,
  name: string,
  value = '1',
): boolean {
  return dev && params !== null && params.get(name) === value
}

export function diagnosticValue(
  dev: boolean,
  params: URLSearchParams | null,
  name: string,
): string | undefined {
  return dev && params !== null ? params.get(name) ?? undefined : undefined
}

export function s702DiagnosticMode(dev: boolean, params: URLSearchParams | null): boolean {
  return diagnosticParam(dev, params, 's702') || diagnosticParam(dev, params, 's702Test')
}

export function canShowLineV2(dev: boolean, params: URLSearchParams | null): boolean {
  return diagnosticParam(dev, params, 'linev2') && s702DiagnosticMode(dev, params)
}

export function canShowA8Layer(dev: boolean, params: URLSearchParams | null): boolean {
  return diagnosticParam(dev, params, 'a8')
}

export function canShowR3Panel(dev: boolean, params: URLSearchParams | null): boolean {
  return diagnosticParam(dev, params, 'r3')
}

export function octaveEvidenceEnabled(dev: boolean, params: URLSearchParams | null): boolean {
  return diagnosticParam(dev, params, 'a8octev')
    || (s702DiagnosticMode(dev, params) && diagnosticParam(dev, params, 'oct'))
}

export function canShowOctaveRenderFilter(dev: boolean, params: URLSearchParams | null): boolean {
  return diagnosticParam(dev, params, 'pvizoct')
    || (s702DiagnosticMode(dev, params) && diagnosticParam(dev, params, 'oct'))
}

export function variantParam(dev: boolean, params: URLSearchParams | null): string | undefined {
  return diagnosticValue(dev, params, 'variant')
}
