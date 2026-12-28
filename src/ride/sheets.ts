/** Calque d'un instrument : x, y, largeur, hauteur dans la planche, point de l'horizon sur l'axe, puis pixels par unité. */
export type Layer = readonly [number, number, number, number, number, number, number]

/** Repères des planches, écrits par tools/ride/pack.py : ne pas les modifier à la main. */
export const SHEETS = {
  batterie: { pont: [880, 746, 864, 471, 432.0, -297.0, 1.6], pads: [0, 0, 1728, 742, 864.0, -582.0, 3.2], hihat: [321, 1384, 354, 318, 771.0, -757.0, 3.2], crash: [1469, 1384, 266, 220, 496.0, -657.0, 3.2], ride: [679, 1384, 334, 265, -242.0, -666.0, 3.2], snare: [457, 746, 419, 498, 509.0, -813.0, 3.2], floor: [0, 746, 453, 634, -95.0, -813.0, 3.2], tom1: [1247, 1384, 218, 252, 218.0, -662.0, 3.2], tom2: [1017, 1384, 226, 259, 4.0, -659.0, 3.2], kick: [0, 1384, 317, 395, 146.0, -749.0, 3.2] },
  piano: { pont: [0, 1666, 864, 471, 432.0, -297.0, 1.6], pads: [0, 977, 1728, 685, 864.0, -639.0, 3.2], body: [0, 0, 1582, 973, 791.0, -563.0, 3.2] },
  guitare: { pont: [0, 1608, 864, 471, 432.0, -297.0, 1.6], pads: [0, 876, 1728, 728, 864.0, -596.0, 3.2], body: [0, 0, 1728, 872, 864.0, -664.0, 3.2] },
  violon: { pont: [0, 1749, 864, 471, 432.0, -297.0, 1.6], pads: [0, 1017, 1728, 728, 864.0, -596.0, 3.2], body: [0, 0, 826, 1013, 413.0, -523.0, 3.2], bow: [0, 2224, 1594, 150, 730.0, -846.0, 3.2] },
} satisfies Record<string, Record<string, Layer>>
