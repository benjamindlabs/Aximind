import { useEffect } from 'react'

type ShortcutAction = 'search' | 'create' | 'escape' | 'submit' | 'nav_dashboard' | 'nav_contacts' | 'nav_leads' | 'nav_deals' | 'nav_tasks' | 'help'

export function useKeyboardShortcuts(onShortcut: (action: ShortcutAction) => void) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't trigger if user is typing in an input/textarea
      const target = e.target as HTMLElement;
      const isInput = target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable;
      
      // Escape works even in inputs
      if (e.key === 'Escape') {
        onShortcut('escape')
        return
      }

      // Cmd+Enter / Ctrl+Enter works in inputs
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
        onShortcut('submit')
        return
      }

      if (isInput) return;

      const isCmdOrCtrl = e.metaKey || e.ctrlKey;
      const isShift = e.shiftKey;

      if (isCmdOrCtrl) {
        if (isShift) {
          switch (e.key.toLowerCase()) {
            case 'd':
              e.preventDefault(); onShortcut('nav_dashboard'); break;
            case 'c':
              e.preventDefault(); onShortcut('nav_contacts'); break;
            case 'l':
              e.preventDefault(); onShortcut('nav_leads'); break;
            case 'e':
              e.preventDefault(); onShortcut('nav_deals'); break;
            case 't':
              e.preventDefault(); onShortcut('nav_tasks'); break;
          }
        } else {
          if (e.key.toLowerCase() === 'k') {
            e.preventDefault(); onShortcut('search');
          } else if (e.key === '/' || e.key === '?') {
            e.preventDefault(); onShortcut('help');
          }
        }
      } else if (!isCmdOrCtrl && !isShift && !e.altKey) {
        if (e.key.toLowerCase() === 'n') {
          e.preventDefault(); onShortcut('create');
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onShortcut])
}
