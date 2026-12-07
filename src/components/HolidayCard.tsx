import { useEffect, useState } from 'react'
import { brand } from '../config'
import { wishes, type Wish } from '../greeting'

export function HolidayCard({ name }: { name: string }) {
  const [wish, setWish] = useState<Wish>()
  const [image, setImage] = useState<{ file: File; wish?: Wish; download: (file: File) => void }>()
  const [feedback, setFeedback] = useState('')
  const [sharing, setSharing] = useState(false)
  const [previewUrl, setPreviewUrl] = useState<string>()

  useEffect(() => {
    let current = true
    setFeedback('')
    void import('../card').then(async ({ cardFile, downloadCard }) => {
      const file = await cardFile(name, wish)
      if (current) setImage({ file, wish, download: downloadCard })
    }).catch(() => {
      if (current) setFeedback('No pudimos preparar tu tarjeta en este navegador.')
    })
    return () => { current = false }
  }, [name, wish])

  useEffect(() => {
    if (!image) return
    const url = URL.createObjectURL(image.file)
    setPreviewUrl(url)
    return () => URL.revokeObjectURL(url)
  }, [image])

  const card = image?.wish === wish ? image : undefined

  async function share() {
    if (!card || sharing) return
    const data = { title: `Navidad ${brand.name} 2026`, files: [card.file] }
    if (navigator.canShare?.(data) && navigator.share) {
      setSharing(true)
      try {
        await navigator.share(data)
        return
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return
      } finally {
        setSharing(false)
      }
    }
    card.download(card.file)
    setFeedback('Descargamos tu tarjeta para que puedas adjuntarla donde quieras compartirla.')
  }

  function download() {
    if (!card) return
    card.download(card.file)
    setFeedback('Tu tarjeta está lista en la carpeta de descargas.')
  }

  return (
    <div className="holiday-card">
      <div className="card-preview">
        {previewUrl && <img src={previewUrl} alt={`Vista previa de la tarjeta navideña de ${name}`} width={1080} height={1080} />}
      </div>
      <div className="card-options">
        <fieldset className="wish-list">
          <legend>Tu deseo para 2027 <small>Opcional</small></legend>
          <div>
            {(Object.keys(wishes) as Wish[]).map((name) => (
              <button className="wish-option" type="button" key={name} aria-pressed={wish === name}
                onClick={() => setWish(wish === name ? undefined : name)}>{name}</button>
            ))}
          </div>
        </fieldset>
        <p className="wish-message" role="status">{wish ? wishes[wish] : ''}</p>
        <div className="card-actions">
          <button className="primary-button" type="button" disabled={!card} onClick={download}>
            Descargar mi tarjeta
          </button>
          <button className="secondary-button" type="button" disabled={!card || sharing} onClick={() => void share()}>
            Compartir mi tarjeta
          </button>
        </div>
        {feedback && <p role="status">{feedback}</p>}
      </div>
    </div>
  )
}
