import { useState } from 'react'
import type {
  Theme, ThemeBackground, ThemeFont, ThemePosition, ThemeAlignment,
  BackgroundType, GradientDirection, HorizontalAlign, VerticalAlign, TransitionType
} from '../../../shared/types'
import { DEFAULT_THEME_BACKGROUND, DEFAULT_THEME_FONT, DEFAULT_THEME_FONT_FOOTER } from '../../../shared/types'

interface ThemeEditorProps {
  theme: Theme | null
  onSave: (data: Omit<Theme, 'id' | 'createdAt' | 'updatedAt'>) => void
  onCancel: () => void
}

const STEPS = ['Background', 'Main Font', 'Footer Font', 'Alignment', 'Preview']

export default function ThemeEditor({ theme, onSave, onCancel }: ThemeEditorProps): JSX.Element {
  const [step, setStep] = useState(0)
  const [name, setName] = useState(theme?.name ?? '')
  const [background, setBackground] = useState<ThemeBackground>(theme?.background ?? { ...DEFAULT_THEME_BACKGROUND })
  const [fontMain, setFontMain] = useState<ThemeFont>(theme?.fontMain ?? { ...DEFAULT_THEME_FONT })
  const [fontFooter, setFontFooter] = useState<ThemeFont>(theme?.fontFooter ?? { ...DEFAULT_THEME_FONT_FOOTER })
  const [positionMain] = useState<ThemePosition>(
    theme?.positionMain ?? { x: 0, y: 0, width: 100, height: 80, useDefault: true }
  )
  const [positionFooter] = useState<ThemePosition>(
    theme?.positionFooter ?? { x: 0, y: 85, width: 100, height: 10, useDefault: true }
  )
  const [alignMain, setAlignMain] = useState<ThemeAlignment>(
    theme?.alignMain ?? { horizontal: 'center', vertical: 'middle' }
  )
  const [alignFooter, setAlignFooter] = useState<ThemeAlignment>(
    theme?.alignFooter ?? { horizontal: 'center', vertical: 'bottom' }
  )
  const [transition, setTransition] = useState<TransitionType>(theme?.transition ?? 'fade')
  const [transitionDuration, setTransitionDuration] = useState(theme?.transitionDuration ?? 500)

  const handleSave = (): void => {
    onSave({
      name: name || 'Untitled Theme',
      background,
      fontMain,
      fontFooter,
      positionMain,
      positionFooter,
      alignMain,
      alignFooter,
      transition,
      transitionDuration
    })
  }

  const selectImage = async (): Promise<void> => {
    const path = await window.api.showThemeImageDialog()
    if (path) setBackground({ ...background, imagePath: path })
  }

  const backgroundCSS = getBackgroundCSS(background)
  const fontMainCSS = getFontCSS(fontMain)
  const fontFooterCSS = getFontCSS(fontFooter)

  return (
    <div className="theme-editor">
      <div className="editor-header">
        <h2>{theme ? 'Edit Theme' : 'New Theme'}</h2>
        <div className="editor-actions">
          <button className="btn btn-secondary" onClick={onCancel}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSave}>Save</button>
        </div>
      </div>

      <div className="theme-wizard-steps">
        {STEPS.map((s, i) => (
          <button
            key={s}
            className={`theme-step-btn ${step === i ? 'active' : ''} ${i < step ? 'completed' : ''}`}
            onClick={() => setStep(i)}
          >
            <span className="step-number">{i + 1}</span>
            {s}
          </button>
        ))}
      </div>

      <div className="theme-wizard-content">
        {step === 0 && (
          <div className="theme-step-panel">
            <h3>Background</h3>
            <div className="field-row">
              <label>Type</label>
              <select
                value={background.type}
                onChange={(e) => setBackground({ ...background, type: e.target.value as BackgroundType })}
              >
                <option value="solid">Solid Color</option>
                <option value="gradient">Gradient</option>
                <option value="image">Image</option>
                <option value="transparent">Transparent</option>
              </select>
            </div>

            {background.type === 'solid' && (
              <div className="field-row">
                <label>Color</label>
                <input type="color" value={background.color} onChange={(e) => setBackground({ ...background, color: e.target.value })} />
              </div>
            )}

            {background.type === 'gradient' && (
              <>
                <div className="field-row">
                  <label>Start Color</label>
                  <input type="color" value={background.gradientStart} onChange={(e) => setBackground({ ...background, gradientStart: e.target.value })} />
                </div>
                <div className="field-row">
                  <label>End Color</label>
                  <input type="color" value={background.gradientEnd} onChange={(e) => setBackground({ ...background, gradientEnd: e.target.value })} />
                </div>
                <div className="field-row">
                  <label>Direction</label>
                  <select
                    value={background.gradientDirection}
                    onChange={(e) => setBackground({ ...background, gradientDirection: e.target.value as GradientDirection })}
                  >
                    <option value="vertical">Vertical</option>
                    <option value="horizontal">Horizontal</option>
                    <option value="circular">Circular</option>
                    <option value="diagonal-left">Diagonal Left</option>
                    <option value="diagonal-right">Diagonal Right</option>
                  </select>
                </div>
              </>
            )}

            {background.type === 'image' && (
              <div className="field-row">
                <label>Image</label>
                <button className="btn btn-secondary" onClick={selectImage}>Select Image</button>
                {background.imagePath && <span className="file-path-display">{background.imagePath.split(/[\\/]/).pop()}</span>}
              </div>
            )}
          </div>
        )}

        {step === 1 && renderFontStep('Main Font', fontMain, setFontMain)}
        {step === 2 && renderFontStep('Footer Font', fontFooter, setFontFooter)}

        {step === 3 && (
          <div className="theme-step-panel">
            <h3>Alignment & Position</h3>
            <div className="theme-align-section">
              <h4>Main Text</h4>
              <div className="field-row">
                <label>Horizontal</label>
                <select value={alignMain.horizontal} onChange={(e) => setAlignMain({ ...alignMain, horizontal: e.target.value as HorizontalAlign })}>
                  <option value="left">Left</option>
                  <option value="center">Center</option>
                  <option value="right">Right</option>
                  <option value="justify">Justify</option>
                </select>
              </div>
              <div className="field-row">
                <label>Vertical</label>
                <select value={alignMain.vertical} onChange={(e) => setAlignMain({ ...alignMain, vertical: e.target.value as VerticalAlign })}>
                  <option value="top">Top</option>
                  <option value="middle">Middle</option>
                  <option value="bottom">Bottom</option>
                </select>
              </div>
            </div>

            <div className="theme-align-section">
              <h4>Footer Text</h4>
              <div className="field-row">
                <label>Horizontal</label>
                <select value={alignFooter.horizontal} onChange={(e) => setAlignFooter({ ...alignFooter, horizontal: e.target.value as HorizontalAlign })}>
                  <option value="left">Left</option>
                  <option value="center">Center</option>
                  <option value="right">Right</option>
                </select>
              </div>
              <div className="field-row">
                <label>Vertical</label>
                <select value={alignFooter.vertical} onChange={(e) => setAlignFooter({ ...alignFooter, vertical: e.target.value as VerticalAlign })}>
                  <option value="top">Top</option>
                  <option value="middle">Middle</option>
                  <option value="bottom">Bottom</option>
                </select>
              </div>
            </div>

            <div className="theme-align-section">
              <h4>Transition</h4>
              <div className="field-row">
                <label>Type</label>
                <select value={transition} onChange={(e) => setTransition(e.target.value as TransitionType)}>
                  <option value="fade">Fade</option>
                  <option value="slide-left">Slide Left</option>
                  <option value="slide-right">Slide Right</option>
                  <option value="slide-up">Slide Up</option>
                  <option value="none">None</option>
                </select>
              </div>
              <div className="field-row">
                <label>Duration (ms)</label>
                <input type="number" value={transitionDuration} onChange={(e) => setTransitionDuration(Number(e.target.value))} min={0} max={3000} step={100} />
              </div>
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="theme-step-panel">
            <h3>Preview & Save</h3>
            <div className="field-row">
              <label>Theme Name</label>
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Enter theme name..." />
            </div>

            <div className="theme-preview-container" style={{ background: backgroundCSS, ...getAlignCSS(alignMain) }}>
              <div className="theme-preview-main" style={{ ...fontMainCSS }}>
                Amazing grace how sweet the sound{'\n'}That saved a wretch like me
              </div>
              <div className="theme-preview-footer" style={{ ...fontFooterCSS, ...getAlignCSS(alignFooter) }}>
                Amazing Grace - John Newton
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="theme-wizard-nav">
        <button className="btn btn-secondary" onClick={() => setStep(Math.max(0, step - 1))} disabled={step === 0}>
          Back
        </button>
        {step < STEPS.length - 1 ? (
          <button className="btn btn-primary" onClick={() => setStep(step + 1)}>Next</button>
        ) : (
          <button className="btn btn-primary" onClick={handleSave}>Save Theme</button>
        )}
      </div>
    </div>
  )
}

function renderFontStep(
  title: string,
  font: ThemeFont,
  setFont: (f: ThemeFont) => void
): JSX.Element {
  return (
    <div className="theme-step-panel">
      <h3>{title}</h3>
      <div className="field-row">
        <label>Font Family</label>
        <input value={font.name} onChange={(e) => setFont({ ...font, name: e.target.value })} />
      </div>
      <div className="field-row">
        <label>Size</label>
        <input type="number" value={font.size} onChange={(e) => setFont({ ...font, size: Number(e.target.value) })} min={8} max={200} />
      </div>
      <div className="field-row">
        <label>Color</label>
        <input type="color" value={font.color} onChange={(e) => setFont({ ...font, color: e.target.value })} />
      </div>
      <div className="field-row">
        <label>Style</label>
        <div className="theme-font-toggles">
          <button className={`btn ${font.bold ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setFont({ ...font, bold: !font.bold })}>B</button>
          <button className={`btn ${font.italic ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setFont({ ...font, italic: !font.italic })}>I</button>
        </div>
      </div>
      <div className="field-row">
        <label>Outline</label>
        <div className="theme-font-toggles">
          <button className={`btn ${font.outline ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setFont({ ...font, outline: !font.outline })}>
            {font.outline ? 'ON' : 'OFF'}
          </button>
          {font.outline && (
            <>
              <input type="color" value={font.outlineColor} onChange={(e) => setFont({ ...font, outlineColor: e.target.value })} />
              <input type="number" value={font.outlineSize} onChange={(e) => setFont({ ...font, outlineSize: Number(e.target.value) })} min={0} max={10} style={{ width: 60 }} />
            </>
          )}
        </div>
      </div>
      <div className="field-row">
        <label>Shadow</label>
        <div className="theme-font-toggles">
          <button className={`btn ${font.shadow ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setFont({ ...font, shadow: !font.shadow })}>
            {font.shadow ? 'ON' : 'OFF'}
          </button>
          {font.shadow && (
            <>
              <input type="color" value={font.shadowColor} onChange={(e) => setFont({ ...font, shadowColor: e.target.value })} />
              <input type="number" value={font.shadowSize} onChange={(e) => setFont({ ...font, shadowSize: Number(e.target.value) })} min={0} max={20} style={{ width: 60 }} />
            </>
          )}
        </div>
      </div>
      <div className="field-row">
        <label>Line Spacing</label>
        <input type="range" min={-10} max={10} value={font.lineSpacing} onChange={(e) => setFont({ ...font, lineSpacing: Number(e.target.value) })} />
        <span>{font.lineSpacing}</span>
      </div>
      <div className="field-row">
        <label>Letter Spacing</label>
        <input type="range" min={-10} max={10} value={font.letterSpacing} onChange={(e) => setFont({ ...font, letterSpacing: Number(e.target.value) })} />
        <span>{font.letterSpacing}</span>
      </div>
    </div>
  )
}

function getBackgroundCSS(bg: ThemeBackground): string {
  switch (bg.type) {
    case 'solid':
      return bg.color
    case 'gradient': {
      const dir = {
        horizontal: 'to right',
        vertical: 'to bottom',
        circular: 'circle',
        'diagonal-left': 'to bottom left',
        'diagonal-right': 'to bottom right'
      }[bg.gradientDirection]
      if (bg.gradientDirection === 'circular') {
        return `radial-gradient(${dir}, ${bg.gradientStart}, ${bg.gradientEnd})`
      }
      return `linear-gradient(${dir}, ${bg.gradientStart}, ${bg.gradientEnd})`
    }
    case 'image':
      return bg.imagePath ? `url(file://${bg.imagePath.replace(/\\/g, '/')}) center/cover no-repeat` : '#1a1a2e'
    case 'transparent':
      return 'transparent'
    default:
      return '#1a1a2e'
  }
}

function getFontCSS(font: ThemeFont): React.CSSProperties {
  const style: React.CSSProperties = {
    fontFamily: font.name,
    fontSize: font.size,
    color: font.color,
    fontWeight: font.bold ? 700 : 400,
    fontStyle: font.italic ? 'italic' : 'normal',
    lineHeight: 1.4 + font.lineSpacing * 0.05,
    letterSpacing: font.letterSpacing
  }
  if (font.outline) {
    style.WebkitTextStroke = `${font.outlineSize}px ${font.outlineColor}`
  }
  if (font.shadow) {
    style.textShadow = `${font.shadowSize}px ${font.shadowSize}px ${font.shadowSize * 2}px ${font.shadowColor}`
  }
  return style
}

function getAlignCSS(align: ThemeAlignment): React.CSSProperties {
  const hMap = { left: 'flex-start', center: 'center', right: 'flex-end', justify: 'center' }
  const vMap = { top: 'flex-start', middle: 'center', bottom: 'flex-end' }
  return {
    display: 'flex',
    flexDirection: 'column' as const,
    justifyContent: vMap[align.vertical],
    alignItems: hMap[align.horizontal],
    textAlign: align.horizontal === 'justify' ? 'justify' : align.horizontal
  }
}

export { getBackgroundCSS, getFontCSS, getAlignCSS }
