import { brand } from '../config'

export function BrandLogo() {
  return (
    <div className="brand" aria-label={`${brand.name} ${brand.descriptor}`}>
      <div className="brand-type" aria-hidden="true">
        <span>Inte<b>x</b>a</span>
        <small>{brand.descriptor}</small>
      </div>
    </div>
  )
}
