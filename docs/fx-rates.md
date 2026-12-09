# FX rates and currency conversion

The dashboard converts disclosed local-currency amounts to USD by multiplying
the disclosed amount by one rate per country. This page records the exact
methodology and the source used for each disclosure cycle, so external
analysis can line up with the app's numbers.

## Methodology

- One fixed rate per country per disclosure cycle (not per organization).
- The rate is **USD for one unit of the local currency**: local amount x rate = USD.
- A discloser that reports in USD gets rate 1.
- A country with no rate gives no USD value: the amount stays empty and is
  never shown as a local amount treated as USD.
- Rates are a spot snapshot taken once per cycle, not a yearly average.

## Cycle 2025 (CDP-supplied)

- Source: CDP's Countries Metadata master list (FX column), processed into
  `CSTAR_2025_v2.cdp_sourced_fx_country_metadata`.
- Snapshot: mid-December 2025 (assembled with the 2025 export on 2025-12-17).
- Cross-checked against CDP's separate rate sheet `cdp_exchange_rates_2025`:
  every currency matched within 2%.

## Cycle 2026 (self-built)

- CDP has not yet supplied a 2026 rate table, so the team built the rates
  from documented public sources.
- Snapshot: **2026-12-08**, ECB reference rates (the ECB daily XML is the
  documentation) for 74 countries, with the exchangerate-api open endpoint
  as fallback for the remaining 140.
- The rate snapshot date is recorded per file in the data repository
  (`config/country_metadata/2026.json`, `fx_as_of`). When CDP supplies their
  own 2026 rates, they will replace these and the app will rebuild.

## 2025 vs 2026 comparison

Across the 213 currencies present in both cycles the median rate change is
-1.52%. Largest movement: +10579.8% (Iranian rial devaluation) and
-97.7%. Euro-area, UK and yen disclosers see roughly 8-18% higher USD
values for unchanged local costs.

| Code | Country | Currency | 2025 rate | 2026 rate | Change | 2026 source |
|------|---------|----------|-----------|-----------|--------|-------------|
| ASM | American Samoa | USD | 1 | 1 | +0.0% | ECB |
| BRN | Brunei Darussalam | BND | 0.776153 | 0.773313 | -0.4% | ER-API |
| AUS | Commonwealth of Australia | AUD | 0.661314 | 0.657812 | -0.5% | ECB |
| MNP | Commonwealth of the Northern Mariana Islands | USD | 1 | 1 | +0.0% | ECB |
| PRK | Democratic People's Republic of Korea | KPW | 0.00111114 |  |  | none |
| TLS | Democratic Republic of Timor-Leste | USD | 1 | 1 | +0.0% | ECB |
| FSM | Federated States of Micronesia | USD | 1 | 1 | +0.0% | ECB |
| PYF | French Polynesia | XPF | 0.00984399 | 0.00910161 | -7.5% | ER-API |
| GUM | Guam | USD | 1 | 1 | +0.0% | ECB |
| HKG | Hong Kong Special Administrative Region of the People's Republic of China | HKD | 0.128521 | 0.127692 | -0.6% | ECB |
| WSM | Independent State of Samoa | WST | 0.359305 | 0.355211 | -1.1% | ER-API |
| JPN | Japan | JPY | 0.00678722 | 0.00622439 | -8.3% | ECB |
| KHM | Kingdom of Cambodia | KHR | 0.000249414 | 0.000245615 | -1.5% | ER-API |
| THA | Kingdom of Thailand | THB | 0.0309466 | 0.029533 | -4.6% | ECB |
| TON | Kingdom of Tonga | TOP | 0.419329 | 0.413122 | -1.5% | ER-API |
| LAO | Lao People's Democratic Republic | LAK | 4.61352e-05 | 4.45705e-05 | -3.4% | ER-API |
| MAC | Macao Special Administrative Region of the People's Republic of China | MOP | 0.124778 | 0.12397 | -0.6% | ER-API |
| MYS | Malaysia | MYR | 0.237617 | 0.241398 | +1.6% | ECB |
| MNG | Mongolia | MNT | 0.000277992 | 0.00027358 | -1.6% | ER-API |
| NCL | New Caledonia | XPF | 0.00984399 | 0.00910161 | -7.5% | ER-API |
| NZL | New Zealand | NZD | 0.583681 | 0.540355 | -7.4% | ECB |
| CHN | People's Republic of China | CNY | 0.140459 | 0.149846 | +6.7% | ECB |
| FJI | Republic of Fiji | FJD | 0.444283 | 0.432674 | -2.6% | ER-API |
| IDN | Republic of Indonesia | IDR | 6.02651e-05 | 5.43523e-05 | -9.8% | ECB |
| KIR | Republic of Kiribati | AUD | 0.661314 | 0.657812 | -0.5% | ECB |
| KOR | Republic of Korea | KRW | 0.000710886 | 0.000758175 | +6.7% | ECB |
| NRU | Republic of Nauru | AUD | 0.661314 | 0.657812 | -0.5% | ECB |
| PLW | Republic of Palau | USD | 1 | 1 | +0.0% | ECB |
| SGP | Republic of Singapore | SGD | 0.776153 | 0.773168 | -0.4% | ECB |
| VUT | Republic of Vanuatu | VUV | 0.00827523 | 0.00815939 | -1.4% | ER-API |
| MHL | Republic of the Marshall Islands | USD | 1 | 1 | +0.0% | ECB |
| PHL | Republic of the Philippines | PHP | 0.0172623 | 0.0155789 | -9.8% | ECB |
| MMR | Republic of the Union of Myanmar | MMK | 0.000476356 | 0.00047569 | -0.1% | ER-API |
| VNM | Socialist Republic of Viet Nam | VND | 3.79043e-05 | 3.8453e-05 | +1.4% | ER-API |
| SLB | Solomon Islands | SBD | 0.118173 | 0.123791 | +4.8% | ER-API |
| PNG | The Independent State of Papua New Guinea | PGK | 0.236354 | 0.221268 | -6.4% | ER-API |
| TUV | Tuvalu | AUD | 0.661314 | 0.657812 | -0.5% | ECB |
| BIH | Bosnia and Herzegovina | BAM | 0.600615 | 0.555321 | -7.5% | ER-API |
| CZE | Czech Republic | CZK | 0.048443 | 0.0442965 | -8.6% | ECB |
| FRO | Faroe Islands | DKK | 0.157306 | 0.145118 | -7.7% | ECB |
| DEU | Federal Republic of Germany | EUR | 1.1747 | 1.0846 | -7.7% | ECB |
| FRA | French Republic | EUR | 1.1747 | 1.0846 | -7.7% | ECB |
| GEO | Georgia | GEL | 0.367183 | 0.38619 | +5.2% | ER-API |
| GIB | Gibraltar | GIP | 1.34803 | 1.30054 | -3.5% | ER-API |
| LUX | Grand Duchy of Luxembourg | EUR | 1.1747 | 1.0846 | -7.7% | ECB |
| GRL | Greenland | DKK | 0.157306 | 0.145118 | -7.7% | ECB |
| GRC | Hellenic Republic | EUR | 1.1747 | 1.0846 | -7.7% | ECB |
| HUN | Hungary | HUF | 0.00302696 | 0.00294089 | -2.8% | ECB |
| IRL | Ireland | EUR | 1.1747 | 1.0846 | -7.7% | ECB |
| ITA | Italian Republic | EUR | 1.1747 | 1.0846 | -7.7% | ECB |
| BEL | Kingdom of Belgium | EUR | 1.1747 | 1.0846 | -7.7% | ECB |
| DNK | Kingdom of Denmark | DKK | 0.157306 | 0.145118 | -7.7% | ECB |
| NOR | Kingdom of Norway | NOK | 0.100695 | 0.101407 | +0.7% | ECB |
| ESP | Kingdom of Spain | EUR | 1.1747 | 1.0846 | -7.7% | ECB |
| SWE | Kingdom of Sweden | SEK | 0.106929 | 0.0965677 | -9.7% | ECB |
| NLD | Kingdom of the Netherlands | EUR | 1.1747 | 1.0846 | -7.7% | ECB |
| KGZ | Kyrgyz Republic | KGS | 0.0114338 | 0.0114335 | -0.0% | ER-API |
| MNE | Montenegro | EUR | 1.1747 | 1.0846 | -7.7% | ECB |
| PRT | Portuguese Republic | EUR | 1.1747 | 1.0846 | -7.7% | ECB |
| AND | Principality of Andorra | EUR | 1.1747 | 1.0846 | -7.7% | ECB |
| LIE | Principality of Liechtenstein | CHF | 1.25805 | 1.169 | -7.1% | ECB |
| MCO | Principality of Monaco | EUR | 1.1747 | 1.0846 | -7.7% | ECB |
| ALB | Republic of Albania | ALL | 0.012128 | 0.0121049 | -0.2% | ER-API |
| ARM | Republic of Armenia | AMD | 0.00261368 | 0.00278003 | +6.4% | ER-API |
| AUT | Republic of Austria | EUR | 1.1747 | 1.0846 | -7.7% | ECB |
| AZE | Republic of Azerbaijan | AZN | 0.588216 | 0.587948 | -0.0% | ER-API |
| BLR | Republic of Belarus | BYN | 0.294566 | 0.327776 | +11.3% | ER-API |
| BGR | Republic of Bulgaria | BGN | 0.600615 | 0.555321 | -7.5% | ER-API |
| HRV | Republic of Croatia | EUR | 1.1747 | 1.0846 | -7.7% | ECB |
| CYP | Republic of Cyprus | EUR | 1.1747 | 1.0846 | -7.7% | ECB |
| EST | Republic of Estonia | EUR | 1.1747 | 1.0846 | -7.7% | ECB |
| FIN | Republic of Finland | EUR | 1.1747 | 1.0846 | -7.7% | ECB |
| ISL | Republic of Iceland | ISK | 0.00827237 | 0.00791679 | -4.3% | ECB |
| KAZ | Republic of Kazakhstan | KZT | 0.00182888 | 0.00214859 | +17.5% | ER-API |
| LVA | Republic of Latvia | EUR | 1.1747 | 1.0846 | -7.7% | ECB |
| LTU | Republic of Lithuania | EUR | 1.1747 | 1.0846 | -7.7% | ECB |
| MDA | Republic of Moldova | MDL | 0.0598787 | 0.0538952 | -10.0% | ER-API |
| MKD | Republic of North Macedonia | MKD | 0.0190596 | 0.0176547 | -7.4% | ER-API |
| POL | Republic of Poland | PLN | 0.276183 | 0.243823 | -11.7% | ECB |
| SMR | Republic of San Marino | EUR | 1.1747 | 1.0846 | -7.7% | ECB |
| SRB | Republic of Serbia | RSD | 0.0100268 | 0.00923616 | -7.9% | ER-API |
| SVN | Republic of Slovenia | EUR | 1.1747 | 1.0846 | -7.7% | ECB |
| TJK | Republic of Tajikistan | TJS | 0.107317 | 0.107455 | +0.1% | ER-API |
| TUR | Republic of Türkiye | TRY | 0.023989 | 0.0195939 | -18.3% | ECB |
| UZB | Republic of Uzbekistan | UZS | 8.28132e-05 | 8.29995e-05 | +0.2% | ER-API |
| ROU | Romania | RON | 0.230704 | 0.202721 | -12.1% | ECB |
| RUS | Russian Federation | RUB | 0.0121535 | 0.0119697 | -1.5% | ER-API |
| SVK | Slovak Republic | EUR | 1.1747 | 1.0846 | -7.7% | ECB |
| CHE | Switzerland | CHF | 1.25805 | 1.169 | -7.1% | ECB |
| TKM | Turkmenistan | TMT | 0.285922 | 0.285714 | -0.1% | ER-API |
| UKR | Ukraine | UAH | 0.024179 | 0.0222098 | -8.1% | ER-API |
| GBR | United Kingdom of Great Britain and Northern Ireland | GBP | 1.34803 | 1.29908 | -3.6% | ECB |
| ATG | Antigua and Barbuda | XCD | 0.369596 | 0.37037 | +0.2% | ER-API |
| ARG | Argentine Republic | ARS | 0.000701931 | 0.000617633 | -12.0% | ER-API |
| ABW | Aruba | AWG | 0.558659 | 0.558659 | +0.0% | ER-API |
| BRB | Barbados | BBD | 0.5 | 0.5 | +0.0% | ER-API |
| BLZ | Belize | BZD | 0.49642 | 0.5 | +0.7% | ER-API |
| VGB | British Virgin Islands | USD | 1 | 1 | +0.0% | ECB |
| CYM | Cayman Islands | KYD | 1.20569 | 1.2 | -0.5% | ER-API |
| GUY | Co-operative Republic of Guyana | GYD | 0.00478156 | 0.00478029 | -0.0% | ER-API |
| DMA | Commonwealth of Dominica | XCD | 0.369596 | 0.37037 | +0.2% | ER-API |
| BHS | Commonwealth of The Bahamas | BSD | 1 | 1 | +0.0% | ER-API |
| CUW | Curaçao | XCG | 0.555414 | 0.558659 | +0.6% | ER-API |
| DOM | Dominican Republic | DOP | 0.0159679 | 0.0162734 | +1.9% | ER-API |
| BRA | Federative Republic of Brazil | BRL | 0.186945 | 0.1735 | -7.2% | ECB |
| GRD | Grenada | XCD | 0.369596 | 0.37037 | +0.2% | ER-API |
| JAM | Jamaica | JMD | 0.00624052 | 0.00631787 | +1.2% | ER-API |
| URY | Oriental Republic of Uruguay | UYU | 0.0250442 | 0.0242685 | -3.1% | ER-API |
| BOL | Plurinational State of Bolivia | BOB | 0.144492 | 0.0827713 | -42.7% | ER-API |
| PRI | Puerto Rico (US) | USD | 1 | 1 | +0.0% | ECB |
| CHL | Republic of Chile | CLP | 0.00103779 | 0.000971985 | -6.3% | ER-API |
| COL | Republic of Colombia | COP | 0.000258464 | 0.000284956 | +10.2% | ER-API |
| CRI | Republic of Costa Rica | CRC | 0.00198669 | 0.00225831 | +13.7% | ER-API |
| CUB | Republic of Cuba | CUP | 0.0417147 | 0.0416667 | -0.1% | ER-API |
| ECU | Republic of Ecuador | USD | 1 | 1 | +0.0% | ECB |
| SLV | Republic of El Salvador | USD | 1 | 1 | +0.0% | ECB |
| GTM | Republic of Guatemala | GTQ | 0.130494 | 0.130619 | +0.1% | ER-API |
| HTI | Republic of Haiti | HTG | 0.00760215 | 0.00762227 | +0.3% | ER-API |
| HND | Republic of Honduras | HNL | 0.03812 | 0.0371813 | -2.5% | ER-API |
| NIC | Republic of Nicaragua | NIO | 0.0272232 | 0.0271784 | -0.2% | ER-API |
| PAN | Republic of Panama | PAB | 1 | 1 | +0.0% | ER-API |
| PRY | Republic of Paraguay | PYG | 0.000141316 | 0.00015839 | +12.1% | ER-API |
| PER | Republic of Peru | PEN | 0.288693 | 0.288058 | -0.2% | ER-API |
| SUR | Republic of Suriname | SRD | 0.026363 | 0.0267729 | +1.6% | ER-API |
| TTO | Republic of Trinidad and Tobago | TTD | 0.147804 | 0.148045 | +0.2% | ER-API |
| VEN | República Bolivariana de Venezuela | VES | 0.00547902 | 0.00106683 | -80.5% | ER-API |
| SXM | Sint Maarten (Dutch part) | XCG | 0.555414 | 0.558659 | +0.6% | ER-API |
| KNA | St. Kitts and Nevis | XCD | 0.369596 | 0.37037 | +0.2% | ER-API |
| LCA | St. Lucia | XCD | 0.369596 | 0.37037 | +0.2% | ER-API |
| VCT | St. Vincent and the Grenadines | XCD | 0.369596 | 0.37037 | +0.2% | ER-API |
| TCA | Turks and Caicos Islands | USD | 1 | 1 | +0.0% | ECB |
| MEX | United Mexican States | MXN | 0.0544123 | 0.0502616 | -7.6% | ECB |
| VIR | Virgin Islands of the United States | USD | 1 | 1 | +0.0% | ECB |
| EGY | Arab Republic of Egypt | EGP | 0.0209416 | 0.0185268 | -11.5% | ER-API |
| JOR | Hashemite Kingdom of Jordan | JOD | 1.41044 | 1.41044 | +0.0% | ER-API |
| IRN | Islamic Republic of Iran | IRR | 2.37873e-05 | 5.35737e-07 | -97.7% | ER-API |
| PAK | Islamic Republic of Pakistan | PKR | 0.00353934 | 0.00361591 | +2.2% | ER-API |
| AFG | Islamic State of Afghanistan | AFN | 0.0148955 | 0.0150182 | +0.8% | ER-API |
| BHR | Kingdom of Bahrain | BHD | 2.65957 | 2.65957 | +0.0% | ER-API |
| MAR | Kingdom of Morocco | MAD | 0.109711 | 0.0984265 | -10.3% | ER-API |
| SAU | Kingdom of Saudi Arabia | SAR | 0.266667 | 0.266667 | +0.0% | ER-API |
| LBN | Lebanese Republic | LBP | 1.11333e-05 | 1.11732e-05 | +0.4% | ER-API |
| DZA | People's Democratic Republic of Algeria | DZD | 0.00771783 | 0.00721418 | -6.5% | ER-API |
| DJI | Republic of Djibouti | DJF | 0.00561916 | 0.0056268 | +0.1% | ER-API |
| IRQ | Republic of Iraq | IQD | 0.000763368 | 0.000659354 | -13.6% | ER-API |
| MLT | Republic of Malta | EUR | 1.1747 | 1.0846 | -7.7% | ECB |
| TUN | Republic of Tunisia | TND | 0.344456 | 0.325144 | -5.6% | ER-API |
| YEM | Republic of Yemen | YER | 0.00418107 | 0.00422593 | +1.1% | ER-API |
| LBY | Socialist People's Libyan Arab Jamahiriya | LYD | 0.185024 | 0.153731 | -16.9% | ER-API |
| ISR | State of Israel | ILS | 0.302486 | 0.305892 | +1.1% | ECB |
| KWT | State of Kuwait | KWD | 3.26984 | 3.2392 | -0.9% | ER-API |
| QAT | State of Qatar | QAR | 0.274725 | 0.274725 | +0.0% | ER-API |
| OMN | Sultanate of Oman | OMR | 2.59875 | 2.6008 | +0.1% | ER-API |
| SYR | Syrian Arab Republic | SYP | 7.6913e-05 | 0.00821416 | +10579.8% | ER-API |
| ARE | United Arab Emirates | AED | 0.272294 | 0.272294 | +0.0% | ER-API |
| PSE | West Bank and Gaza | ILS | 0.302486 | 0.305892 | +1.1% | ECB |
| CAN | Canada | CAD | 0.716984 | 0.701144 | -2.2% | ECB |
| BMU | The Bermudas | BMD | 1 | 1 | +0.0% | ER-API |
| USA | United States of America | USD | 1 | 1 | +0.0% | ECB |
| LKA | Democratic Socialist Republic of Sri Lanka | LKR | 0.00330517 | 0.00300358 | -9.1% | ER-API |
| BTN | Kingdom of Bhutan | BTN | 0.0112705 | 0.0107904 | -4.3% | ER-API |
| NPL | Nepal | NPR | 0.00704076 | 0.00674397 | -4.2% | ER-API |
| BGD | People's Republic of Bangladesh | BDT | 0.00821422 | 0.00801793 | -2.4% | ER-API |
| IND | Republic of India | INR | 0.0112705 | 0.0108061 | -4.1% | ECB |
| MDV | Republic of Maldives | MVR | 0.0648636 | 0.0647438 | -0.2% | ER-API |
| BFA | Burkina Faso | XOF | 0.00179082 | 0.00165577 | -7.5% | ER-API |
| CAF | Central African Republic | XAF | 0.00179082 | 0.00165577 | -7.5% | ER-API |
| STP | Democratic Republic of São Tomé and Principe | STN | 0.0475948 | 0.0443312 | -6.9% | ER-API |
| COD | Democratic Republic of the Congo | CDF | 0.00039778 | 0.000435235 | +9.4% | ER-API |
| ETH | Federal Democratic Republic of Ethiopia | ETB | 0.0069032 | 0.00618749 | -10.4% | ER-API |
| NGA | Federal Republic of Nigeria | NGN | 0.000682776 | 0.000732982 | +7.4% | ER-API |
| SOM | Federal Republic of Somalia | SOS | 0.00174985 | 0.00174859 | -0.1% | ER-API |
| GAB | Gabonese Republic | XAF | 0.00179082 | 0.00165577 | -7.5% | ER-API |
| MRT | Islamic Republic of Mauritania | MRU | 0.0250064 | 0.0247181 | -1.2% | ER-API |
| SWZ | Kingdom of Eswatini | SZL | 0.0581081 | 0.0573724 | -1.3% | ER-API |
| LSO | Kingdom of Lesotho | LSL | 0.0581081 | 0.0573724 | -1.3% | ER-API |
| AGO | People's Republic of Angola | AOA | 0.00109176 | 0.00107424 | -1.6% | ER-API |
| BEN | Republic of Benin | XOF | 0.00179082 | 0.00165577 | -7.5% | ER-API |
| BWA | Republic of Botswana | BWP | 0.070806 | 0.0684946 | -3.3% | ER-API |
| BDI | Republic of Burundi | BIF | 0.000339311 | 0.000332088 | -2.1% | ER-API |
| CPV | Republic of Cabo Verde | CVE | 0.0106529 | 0.00985003 | -7.5% | ER-API |
| CMR | Republic of Cameroon | XAF | 0.00179082 | 0.00165577 | -7.5% | ER-API |
| TCD | Republic of Chad | XAF | 0.00179082 | 0.00165577 | -7.5% | ER-API |
| COG | Republic of Congo | XAF | 0.00179082 | 0.00165577 | -7.5% | ER-API |
| CIV | Republic of Côte d'Ivoire | XOF | 0.00179082 | 0.00165577 | -7.5% | ER-API |
| GNQ | Republic of Equatorial Guinea | XAF | 0.00179082 | 0.00165577 | -7.5% | ER-API |
| GHA | Republic of Ghana | GHS | 0.0794423 | 0.0832727 | +4.8% | ER-API |
| GIN | Republic of Guinea | GNF | 0.000115173 | 0.000112844 | -2.0% | ER-API |
| GNB | Republic of Guinea-Bissau | XOF | 0.00179082 | 0.00165577 | -7.5% | ER-API |
| KEN | Republic of Kenya | KES | 0.00773697 | 0.00768141 | -0.7% | ER-API |
| LBR | Republic of Liberia | LRD | 0.00550314 | 0.00611176 | +11.1% | ER-API |
| MDG | Republic of Madagascar | MGA | 0.000223844 | 0.000216492 | -3.3% | ER-API |
| MWI | Republic of Malawi | MWK | 0.00057656 | 0.000572947 | -0.6% | ER-API |
| MLI | Republic of Mali | XOF | 0.00179082 | 0.00165577 | -7.5% | ER-API |
| MUS | Republic of Mauritius | MUR | 0.0220843 | 0.0214415 | -2.9% | ER-API |
| MOZ | Republic of Mozambique | MZN | 0.0156592 | 0.0156894 | +0.2% | ER-API |
| NAM | Republic of Namibia | NAD | 0.0581081 | 0.0573724 | -1.3% | ER-API |
| NER | Republic of Niger | XOF | 0.00179082 | 0.00165577 | -7.5% | ER-API |
| RWA | Republic of Rwanda | RWF | 0.000689449 | 0.00067488 | -2.1% | ER-API |
| SEN | Republic of Senegal | XOF | 0.00179082 | 0.00165577 | -7.5% | ER-API |
| SYC | Republic of Seychelles | SCR | 0.0678165 | 0.070893 | +4.5% | ER-API |
| SLE | Republic of Sierra Leone | SLE | 0.0437991 | 0.0435058 | -0.7% | ER-API |
| ZAF | Republic of South Africa | ZAR | 0.0581081 | 0.0573957 | -1.2% | ECB |
| SSD | Republic of South Sudan | SSP | 0.0007 | 0.000165258 | -76.4% | ER-API |
| GMB | Republic of The Gambia | GMD | 0.013622 | 0.0133673 | -1.9% | ER-API |
| TGO | Republic of Togo | XOF | 0.00179082 | 0.00165577 | -7.5% | ER-API |
| UGA | Republic of Uganda | UGX | 0.000289567 | 0.000244363 | -15.6% | ER-API |
| ZMB | Republic of Zambia | ZMW | 0.0420629 | 0.0470612 | +11.9% | ER-API |
| ZWE | Republic of Zimbabwe | ZWG | 0.0374473 | 0.0376515 | +0.5% | ER-API |
| SDN | Republic of the Sudan | SDG | 0.0016647 | 0.00222464 | +33.6% | ER-API |
| ERI | State of Eritrea | ERN | 0.0666667 | 0.0666667 | +0.0% | ER-API |
| COM | Union of the Comoros | KMF | 0.00238776 | 0.00220769 | -7.5% | ER-API |
| TZA | United Republic of Tanzania | TZS | 0.000408558 | 0.000372317 | -8.9% | ER-API |
| TWN | TWN | TWD | 0.0328965 | 0.0303338 | -7.8% | ER-API |
