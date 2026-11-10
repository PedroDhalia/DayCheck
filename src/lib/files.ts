/**
 * Saves a JSON file. On touch devices with Web Share (iPhone), opens the
 * share sheet ("Salvar em Arquivos", AirDrop…); elsewhere downloads it.
 * Must be called from a click/tap handler.
 */
export async function saveJsonFile(
  fileName: string,
  content: unknown,
): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const file = new File([JSON.stringify(content, null, 2)], fileName, { type: 'application/json' })

  const coarsePointer = window.matchMedia('(pointer: coarse)').matches
  if (coarsePointer && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: fileName })
      return 'shared'
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return 'cancelled'
      // Any other failure: fall back to a regular download.
    }
  }

  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  return 'downloaded'
}
