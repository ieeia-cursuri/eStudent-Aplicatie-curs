// Salveaza in calculatorul utilizatorului un fisier aflat in memorie (un Blob), ca o descarcare.
// URL.createObjectURL da o adresa temporara "blob:..." pentru continut; o legatura <a download>
// spre ea, "apasata" din cod, porneste descarcarea cu numele dorit. Apoi eliberam adresa.
export function saveFile(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  link.click()
  URL.revokeObjectURL(url)
}
