import type { Weather } from '../api/types'
import type { ThemeName } from './theme'

/** Platserna på figuren, i den ordning de ritas: kroppen underst och tillbehöret överst. */
export const SLOTS = ['body', 'neck', 'eyes', 'head', 'extra'] as const

export type Slot = (typeof SLOTS)[number]

/** Plaggen på varje plats. Samma namn som i SiteSettingsRules i backend och som bilderna i assets/clothes. */
export const CLOTHES = {
  body: ['hoodie', 'raincoat', 'winter-jacket', 'leather-jacket', 'flannel-shirt', 'hawaiian-shirt', 'christmas-sweater', 'blazer',
    'tuxedo', 'motorcycle-jacket', 'lucia-gown', 'easter-sweater', 'viking-tunic', 'skeleton-suit', 'vampire-cape',
    'pirate-shirt', 'glitter-tuxedo', 'disco-suit'],
  neck: ['scarf', 'bandana', 'tie', 'bow-tie', 'gold-bow-tie'],
  eyes: ['sunglasses', 'round-glasses', 'ski-goggles', 'eye-patch', 'new-year-glasses'],
  head: ['beanie', 'santa', 'cap', 'straw-hat', 'southwester', 'witch-hat', 'midsummer-wreath', 'headphones',
    'party-hat', 'motorcycle-helmet', 'lucia-crown', 'bunny-ears', 'viking-helmet', 'pumpkin', 'pirate-hat'],
  extra: ['parrot', 'raspberry-pi', 'champagne', 'laptop', 'chick', 'axe', 'disco-ball'],
} as const satisfies Record<Slot, readonly string[]>

export type Garment<S extends Slot = Slot> = (typeof CLOTHES)[S][number]

/** Det figuren har på sig. En plats som saknas är tom, och utan kroppsplagg syns t-shirten. */
export type Outfit = { [S in Slot]?: Garment<S> }

/** Det som är valt i admin för varje plats. */
export type FigureClothes = { [S in Slot]: 'AUTO' | 'NONE' | Garment<S> }

export const STANDARD_CLOTHES: FigureClothes = { body: 'AUTO', neck: 'AUTO', eyes: 'AUTO', head: 'AUTO', extra: 'NONE' }

/** Högtiderna som har egna kläder. Övriga teman lämnar kläderna åt vädret. */
export const THEME_CLOTHES: Partial<Record<ThemeName, Outfit>> = {
  halloween: { head: 'witch-hat', body: 'skeleton-suit' },
  lucia: { head: 'lucia-crown', body: 'lucia-gown' },
  christmas: { head: 'santa', body: 'christmas-sweater' },
  // Tillbehören syns bara när platsen står på Auto. Standard är inget tillbehör.
  // Glasögonen har årtalet 2027 ritat i bilden, så de behöver ritas om till varje nyår.
  'new-year': { head: 'party-hat', eyes: 'new-year-glasses', neck: 'gold-bow-tie', body: 'glitter-tuxedo', extra: 'champagne' },
  easter: { head: 'bunny-ears', body: 'easter-sweater', extra: 'chick' },
  midsummer: { head: 'midsummer-wreath' },
}

/** Kläderna efter vädret. Graderna avrundas som i repliken, så att siffran och kläderna alltid hör ihop. */
export function clothesForWeather({ temperature, type }: Pick<Weather, 'temperature' | 'type'>, sunUp: boolean): Outfit {
  const degrees = Math.round(temperature)
  const outfit: Outfit = {}
  if (degrees < 15) outfit.body = 'hoodie'
  if (degrees < 8) Object.assign(outfit, { body: 'winter-jacket', head: 'beanie' } satisfies Outfit)
  if (degrees < 0) outfit.neck = 'scarf'
  // Snöblandat regn är blött, så då gäller också regnjackan.
  if (type === 'RAIN' || type === 'THUNDER' || type === 'SLEET') outfit.body = 'raincoat'
  if (type === 'SNOW') return { body: 'winter-jacket', head: 'beanie', neck: 'scarf' }
  if (type === 'CLEAR' && sunUp) outfit.eyes = 'sunglasses'
  return outfit
}

/** Ett eget val går före temat, temat före vädret och vädret före standard. Varje plats väljs för sig. */
export function chooseOutfit(chosen: FigureClothes, theme: ThemeName | null, weather: Outfit): Outfit {
  const automatic: Outfit = { ...weather, ...(theme === null ? {} : THEME_CLOTHES[theme]) }
  return Object.fromEntries(
    SLOTS.map((slot) => [slot, chosen[slot] === 'AUTO' ? automatic[slot] : chosen[slot]])
      .filter(([, garment]) => garment !== undefined && garment !== 'NONE'),
  ) as Outfit
}
