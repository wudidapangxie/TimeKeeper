let floatTextId = 0
let miniHintId = 0

export interface AttributeChange {
  name: string
  value: number
  color: string
}

export function injectVisualEffectsCSS(): void {
  if (document.getElementById('visual-effects-style')) return
  
  const style = document.createElement('style')
  style.id = 'visual-effects-style'
  style.textContent = `
    @keyframes screen-shake {
      0%, 100% { transform: translateX(0); }
      10% { transform: translateX(-3px); }
      20% { transform: translateX(3px); }
      30% { transform: translateX(-2px); }
      40% { transform: translateX(2px); }
      50% { transform: translateX(-1px); }
      60% { transform: translateX(1px); }
    }
    
    @keyframes screen-shake-strong {
      0%, 100% { transform: translateX(0); }
      10% { transform: translateX(-5px); }
      20% { transform: translateX(5px); }
      30% { transform: translateX(-4px); }
      40% { transform: translateX(4px); }
      50% { transform: translateX(-3px); }
      60% { transform: translateX(3px); }
      70% { transform: translateX(-2px); }
      80% { transform: translateX(2px); }
      90% { transform: translateX(-1px); }
    }
    
    @keyframes float-text-animation {
      0% {
        transform: translateY(0) translateX(-50%);
        opacity: 1;
      }
      100% {
        transform: translateY(-80px) translateX(-50%);
        opacity: 0;
      }
    }
    
    @keyframes float-text-levelup {
      0% {
        transform: translateY(0) translateX(-50%);
        opacity: 1;
      }
      100% {
        transform: translateY(-100px) translateX(-50%);
        opacity: 0;
      }
    }
    
    @keyframes levelup-overlay {
      0% {
        opacity: 0;
      }
      30% {
        opacity: 0.3;
      }
      100% {
        opacity: 0;
      }
    }
    
    @keyframes attr-mini-hint {
      0% {
        opacity: 0;
        transform: translateY(10px);
      }
      10% {
        opacity: 1;
        transform: translateY(0);
      }
      80% {
        opacity: 1;
        transform: translateY(0);
      }
      100% {
        opacity: 0;
        transform: translateY(-10px);
      }
    }
    
    .screen-shake {
      animation: screen-shake 0.3s ease-in-out;
    }
    
    .screen-shake-strong {
      animation: screen-shake-strong 0.5s ease-in-out;
    }
    
    .float-text-global {
      position: fixed;
      z-index: 9999;
      font-size: 18px;
      font-weight: bold;
      pointer-events: none;
      text-shadow: 0 2px 4px rgba(0,0,0,0.3);
      white-space: nowrap;
    }
    
    .attr-mini-hint {
      position: fixed;
      z-index: 9998;
      font-size: 14px;
      font-weight: bold;
      padding: 6px 12px;
      border-radius: 4px;
      background: rgba(0, 0, 0, 0.7);
      color: #ffffff;
      pointer-events: none;
      animation: attr-mini-hint 2000ms ease-out forwards;
    }
  `
  document.head.appendChild(style)
}

export function showFloatText(
  text: string,
  color: string,
  x: number,
  y: number,
  options?: {
    fontSize?: number
    duration?: number
    isLevelUp?: boolean
  }
): void {
  const id = floatTextId++
  const fontSize = options?.fontSize || 18
  const duration = options?.duration || 1500
  const isLevelUp = options?.isLevelUp || false
  
  const floatEl = document.createElement('div')
  floatEl.id = `float-text-${id}`
  floatEl.className = 'float-text-global'
  floatEl.textContent = text
  floatEl.style.color = color
  floatEl.style.fontSize = `${fontSize}px`
  floatEl.style.left = `${x}px`
  floatEl.style.top = `${y}px`
  floatEl.style.transform = 'translateX(-50%)'
  floatEl.style.animation = isLevelUp 
    ? `float-text-levelup ${duration}ms ease-out forwards`
    : `float-text-animation ${duration}ms ease-out forwards`
  
  document.body.appendChild(floatEl)
  
  setTimeout(() => {
    const el = document.getElementById(`float-text-${id}`)
    if (el) el.remove()
  }, duration)
}

export function showAttributeFloatText(
  attributeChanges: AttributeChange[],
  gold: number,
  x: number,
  y: number
): void {
  const id = floatTextId++
  
  const floatEl = document.createElement('div')
  floatEl.id = `float-text-${id}`
  floatEl.className = 'float-text-global'
  floatEl.style.left = `${x}px`
  floatEl.style.top = `${y}px`
  floatEl.style.transform = 'translateX(-50%)'
  floatEl.style.animation = `float-text-animation 1500ms ease-out forwards`
  
  const darkMode = document.documentElement.getAttribute('data-theme') === 'dark'
  const numberColor = darkMode ? '#ffffff' : '#333333'
  
  const attrParts: string[] = []
  attributeChanges.forEach(attr => {
    attrParts.push(`<span style="color:${attr.color}">${attr.name}</span><span style="color:${numberColor}">+${attr.value}</span>`)
  })
  
  let htmlContent = attrParts.join(' ')
  
  if (gold > 0) {
    htmlContent += ` <span style="color:#FFD700">金币</span><span style="color:${numberColor}">+${gold}</span>`
  }
  
  floatEl.innerHTML = htmlContent
  
  document.body.appendChild(floatEl)
  
  window.dispatchEvent(new CustomEvent('attribute-changed', {
    detail: { attributeChanges }
  }))
  
  setTimeout(() => {
    const el = document.getElementById(`float-text-${id}`)
    if (el) el.remove()
  }, 1500)
  
  showMiniHint(attributeChanges)
}

export function showMiniHint(attributeChanges: AttributeChange[]): void {
  const panelOpen = document.querySelector('.character-panel')?.classList.contains('open')
  if (panelOpen) return
  
  const id = miniHintId++
  const hintEl = document.createElement('div')
  hintEl.id = `mini-hint-${id}`
  hintEl.className = 'attr-mini-hint'
  
  const mainAttr = attributeChanges[0]
  if (mainAttr) {
    hintEl.innerHTML = `<span style="color:${mainAttr.color}">${mainAttr.name}</span>+${mainAttr.value}`
  }
  
  hintEl.style.right = '20px'
  hintEl.style.bottom = '100px'
  
  document.body.appendChild(hintEl)
  
  setTimeout(() => {
    const el = document.getElementById(`mini-hint-${id}`)
    if (el) el.remove()
  }, 2000)
}

export function triggerScreenShake(intensity: 'light' | 'strong' = 'light'): void {
  const app = document.getElementById('app') || document.body
  const className = intensity === 'strong' ? 'screen-shake-strong' : 'screen-shake'
  
  app.classList.add(className)
  setTimeout(() => {
    app.classList.remove(className)
  }, intensity === 'strong' ? 500 : 300)
}

export function showLevelUpOverlay(targetEl: HTMLElement, duration: number = 2000): void {
  const overlay = document.createElement('div')
  overlay.style.position = 'absolute'
  overlay.style.top = '0'
  overlay.style.left = '0'
  overlay.style.width = '100%'
  overlay.style.height = '100%'
  overlay.style.backgroundColor = 'rgba(255, 255, 255, 0.5)'
  overlay.style.zIndex = '100'
  overlay.style.pointerEvents = 'none'
  overlay.style.borderRadius = 'inherit'
  overlay.style.animation = `levelup-overlay ${duration}ms ease-out forwards`
  
  targetEl.appendChild(overlay)
  
  setTimeout(() => {
    if (overlay.parentNode) overlay.parentNode.removeChild(overlay)
  }, duration)
}