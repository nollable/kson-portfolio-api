import { act, type ReactNode } from 'react'
import { vi } from 'vitest'

/**
 * Så lite av en webbläsare som React behöver för att rita, köra effekter och ta emot klick. Projektet har ingen jsdom.
 * Layout, stilar och inmatning finns inte: sådant provas i en riktig webbläsare.
 */
export class FakeElement extends EventTarget {
  readonly nodeType: number = 1
  readonly namespaceURI = 'http://www.w3.org/1999/xhtml'
  readonly style = { setProperty: () => {} }
  readonly attributes = new Map<string, string>()
  readonly nodeName: string
  parentNode: FakeElement | null = null
  childNodes: FakeElement[] = []
  nodeValue = ''
  type = 'text'
  isContentEditable = false
  /** Rörelserna som animate har spelat, i ordning. Hur de ser ut syns bara i en riktig webbläsare. */
  readonly played: Keyframe[][] = []

  constructor(name: string) {
    super()
    this.nodeName = name.toUpperCase()
  }

  get tagName() { return this.nodeName }
  get ownerDocument() { return globalThis.document }
  get firstChild() { return this.childNodes[0] ?? null }
  get lastChild() { return this.childNodes.at(-1) ?? null }
  get nextSibling(): FakeElement | null {
    const siblings = this.parentNode?.childNodes ?? []
    return siblings[siblings.indexOf(this) + 1] ?? null
  }

  get textContent(): string { return this.nodeValue + this.childNodes.map((child) => child.textContent).join('') }
  set textContent(text: string) {
    this.childNodes = []
    if (text) this.appendChild(textNode(text))
  }

  setAttribute(name: string, value: unknown) { this.attributes.set(name, String(value)) }
  getAttribute(name: string) { return this.attributes.get(name) ?? null }
  hasAttribute(name: string) { return this.attributes.has(name) }
  removeAttribute(name: string) { this.attributes.delete(name) }

  /** React anropar den för autoFocus. */
  focus() {}
  select() {}

  /** För <dialog>. */
  open = false
  showModal() { this.open = true }
  close() { this.open = false }

  animate(frames: Keyframe[]) { this.played.push(frames) }
  getAnimations() { return [] }

  appendChild(child: FakeElement) { return this.insertBefore(child, null) }
  insertBefore(child: FakeElement, before: FakeElement | null) {
    child.parentNode?.removeChild(child)
    const at = before ? this.childNodes.indexOf(before) : this.childNodes.length
    this.childNodes.splice(at, 0, child)
    child.parentNode = this
    return child
  }
  removeChild(child: FakeElement) {
    this.childNodes = this.childNodes.filter((other) => other !== child)
    child.parentNode = null
    return child
  }

  /** Klarar det testerna behöver: "input, textarea" och "[data-x]". */
  matches(selector: string): boolean {
    return selector.split(',').map((part) => part.trim())
      .some((part) => (part.startsWith('[') ? this.hasAttribute(part.slice(1, -1)) : part.toUpperCase() === this.nodeName))
  }
  closest(selector: string): FakeElement | null {
    return this.matches(selector) ? this : this.parentNode?.closest(selector) ?? null
  }

  /** React letar efter de andra alternativknapparna i gruppen. */
  querySelectorAll() { return [] }

  /** Alternativen i en select. */
  get options() { return this.all().filter((element) => element.tagName === 'OPTION') }

  /** Alla element härunder, i ordning. */
  all(): FakeElement[] { return this.childNodes.filter((node) => node.nodeType === 1).flatMap((node) => [node, ...node.all()]) }
  find(test: (element: FakeElement) => boolean): FakeElement {
    const found = this.all().find(test)
    if (!found) throw new Error('Not found in: ' + this.textContent)
    return found
  }
}

class FakeText extends FakeElement {
  override readonly nodeType = 3
}

function textNode(text: string): FakeText {
  const node = new FakeText('#text')
  node.nodeValue = text
  return node
}

const location = { pathname: '/', search: '', assign: vi.fn<(url: string) => void>() }

/** Ny tom sida. Anropas före varje test, och vi.unstubAllGlobals() efter. */
export function installFakeDom() {
  const document = Object.assign(new FakeElement('#document'), {
    nodeType: 9,
    documentElement: new FakeElement('html'),
    activeElement: null,
    // Finns den inte tror React att input-händelsen saknas.
    oninput: null,
    createElement: (name: string) => new FakeElement(name),
    createElementNS: (_: string, name: string) => new FakeElement(name),
    createTextNode: textNode,
    querySelector: () => null,
  })
  location.assign.mockClear()
  const window = Object.assign(new EventTarget(), {
    document, location, setTimeout, clearTimeout, setInterval, clearInterval,
    matchMedia: () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }),
    HTMLIFrameElement: class {},
  })
  vi.stubGlobal('document', document)
  vi.stubGlobal('window', window)
  vi.stubGlobal('getComputedStyle', () => ({ getPropertyValue: () => '' }))
  vi.stubGlobal('Element', FakeElement)
  vi.stubGlobal('HTMLElement', FakeElement)
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  return { document, window, location }
}

/** Skickar en händelse som bubblar från elementet upp till dokumentet och fönstret. */
export async function send(type: string, target: FakeElement, props: object = {}): Promise<void> {
  const path: EventTarget[] = []
  for (let node: FakeElement | null = target; node; node = node.parentNode) path.push(node)
  path.push(globalThis.document, globalThis.window)
  let prevented = false
  await act(async () => {
    for (const listener of path) {
      const event = new Event(type, { cancelable: true })
      const own = { target, button: 0, ...props }
      for (const [name, value] of Object.entries(own)) Object.defineProperty(event, name, { value })
      if (prevented) event.preventDefault()
      listener.dispatchEvent(event)
      prevented = event.defaultPrevented
    }
  })
}

export const click = (target: FakeElement) => send('click', target)

/** Frågan i sidans ruta (AskDialog), eller null när den är stängd. */
export function askedIn(page: FakeElement): string | null {
  const dialog = page.find((element) => element.getAttribute('role') === 'alertdialog')
  return dialog.open ? dialog.find((element) => element.tagName === 'P').textContent : null
}

/** Trycker på en knapp i rutan. Den måste vara öppen. */
export async function answerIn(page: FakeElement, button: string): Promise<void> {
  if (askedIn(page) === null) throw new Error('No question is open')
  const dialog = page.find((element) => element.getAttribute('role') === 'alertdialog')
  await click(dialog.find((element) => element.tagName === 'BUTTON' && element.textContent === button))
}

/** Ritar med riktiga React, med effekter. */
export async function render(node: ReactNode): Promise<{ page: FakeElement; unmount: () => Promise<void> }> {
  const { createRoot } = await import('react-dom/client')
  const page = new FakeElement('div')
  const root = createRoot(page as unknown as HTMLElement)
  await act(async () => root.render(node))
  return { page, unmount: () => act(async () => root.unmount()) }
}
