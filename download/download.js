// All navigation and downloads use ordinary links, even when JavaScript is off.
(() => {
  if (location.protocol === 'file:') {
    for (const link of document.querySelectorAll('header a')) link.href = '../index.html'
  }
  const copy = document.getElementById('copy')
  const status = document.getElementById('copied')
  const hash = document.getElementById('sha')
  if (!navigator.clipboard?.writeText) return
  copy.hidden = false
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(hash.textContent.trim())
      status.textContent = '已複製 SHA-256 校驗碼。'
    } catch {
      const range = document.createRange()
      range.selectNodeContents(hash)
      const selection = window.getSelection()
      selection.removeAllRanges()
      selection.addRange(range)
      status.textContent = '已選取校驗碼，請按 Ctrl+C 複製。'
    }
  })
})()
