export function Leyenda({ items }: { items: { nombre: string; color: string }[] }) {
  return (
    <ul className="leyenda">
      {items.map((it) => (
        <li key={it.nombre}>
          <span className="punto" style={{ background: it.color }} aria-hidden />
          {it.nombre}
        </li>
      ))}
    </ul>
  )
}
