/** `git status --porcelain` çıktısından dosya yolları. İlk iki karakter durum kodu, üçüncüsü boşluk; baştaki boşluk kırpılmaz. */
export function changedFiles(porcelain: string): string[] {
  return porcelain
    .split('\n')
    .filter((l) => l.trim().length > 0)
    .map((l) => l.slice(3).trim())
    .map((f) => (f.includes(' -> ') ? f.split(' -> ')[1]! : f));
}
