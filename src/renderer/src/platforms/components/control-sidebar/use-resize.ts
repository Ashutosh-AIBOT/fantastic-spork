// Drag-to-resize logic for the sidebar's left edge handle (width clamped to 260-650px).
import { useCallback, useRef, useState } from 'react'

export function useResize(initialWidth: number) {
  const [width, setWidth] = useState(initialWidth)
  const isDraggingRef = useRef(false)
  const startXRef = useRef(0)
  const startWidthRef = useRef(width)

  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault()
      isDraggingRef.current = true
      startXRef.current = e.clientX
      startWidthRef.current = width
      document.body.classList.add('is-resizing-sidebar')

      const handleMouseMove = (moveEvent: MouseEvent): void => {
        if (!isDraggingRef.current) return
        const delta = startXRef.current - moveEvent.clientX
        const newWidth = Math.min(Math.max(startWidthRef.current + delta, 260), 650)
        setWidth(newWidth)
      }

      const handleMouseUp = (): void => {
        isDraggingRef.current = false
        document.body.classList.remove('is-resizing-sidebar')
        window.removeEventListener('mousemove', handleMouseMove)
        window.removeEventListener('mouseup', handleMouseUp)
      }

      window.addEventListener('mousemove', handleMouseMove)
      window.addEventListener('mouseup', handleMouseUp)
    },
    [width]
  )

  return { width, handleMouseDown }
}
