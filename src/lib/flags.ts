/** Feature flags: one place to switch optional parts of the prototype on or off. */
export const flags = {
  /** Survey kiosk mode at the exit. */
  kioskMode: true,
  /** Mock SMS copies of "Ready for pickup" notices (nothing is really sent). */
  mockSms: false,
  /** Optional "Served" tap per office for multi-office visits. */
  visitTrail: true,
  /** Partners list and "Propose a collaboration" form. */
  partners: true,
  /** Accessible-route toggle in the directory. */
  accessibleRoutes: true,
  /** Mock PDF / Excel export buttons on the admin dashboard. */
  mockExports: false,
} as const;
