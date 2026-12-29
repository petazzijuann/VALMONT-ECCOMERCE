const ITEMS = ["Envíos a todo el país", "Retiro gratis en Rosario", "Pocas unidades por talle"];

/** Franja superior: en compu se lee completa; en el celular se desliza. */
export default function AnnouncementBar() {
  return (
    <div className="h-8 overflow-hidden bg-green-dark text-xs text-brand-cream">
      <ul className="mx-auto hidden h-full max-w-7xl items-center justify-center gap-10 md:flex">
        {ITEMS.map((text) => <li key={text}>{text}</li>)}
      </ul>
      <div className="vm-announcement flex h-full w-max items-center md:hidden">
        {[0, 1].map((copy) => (
          <ul key={copy} aria-hidden={copy === 1} className="flex shrink-0">
            {ITEMS.map((text) => <li key={text} className="whitespace-nowrap px-6">{text}</li>)}
          </ul>
        ))}
      </div>
    </div>
  );
}
