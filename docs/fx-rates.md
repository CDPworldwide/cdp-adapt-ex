# FX rates and currency conversion

The dashboard converts disclosed local-currency amounts to USD by multiplying
the disclosed amount by one rate per country. This page explains how those
rates are put together, so external analysis can line up with the app's
numbers.

## Methodology

- One fixed rate per country per disclosure cycle (not per organization,
  and not per transaction date).
- The rate is **USD for one unit of the local currency**: local amount x rate = USD.
- A discloser that reports in USD gets rate 1.
- A country with no rate gives no USD value: the amount stays empty and is
  never shown as a local amount treated as USD.
- Rates are a spot snapshot taken once per cycle, not a yearly average.

## Where the rates come from, per cycle

**2025 (CDP-supplied).** The rate for each country came from CDP's Countries
Metadata master list, one FX column carried the whole cycle. The values are
a spot snapshot taken when CDP assembled the export (mid-December 2025).
They were cross-checked against CDP's separate exchange-rate sheet for the
same year, and every currency matched within 2%.

**2026 (self-built).** CDP had not supplied a rate table for 2026 at the
time of the build, so the team sourced the rates from public, documented
references: ECB reference rates as the primary source, with a market-rate
endpoint as fallback for the currencies the ECB does not publish. One
snapshot date was used for all currencies, recorded alongside the rates.
When CDP supplies their own 2026 rates, they replace these and the app
rebuilds, so the app's USD figures stay aligned with CDP's own financial
reporting.

## What changes between cycles

Because each cycle uses one spot date, USD-converted values for unchanged
local amounts move with the currency market between cycles. The snapshot
date is recorded with each cycle's rates so the choice is auditable.
