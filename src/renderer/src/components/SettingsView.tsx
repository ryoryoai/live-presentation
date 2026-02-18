import { useState, useEffect } from 'react'
import type { AppSettings } from '../../../shared/types'
import { DEFAULT_SETTINGS } from '../../../shared/types'
import { useAppStore } from '../stores/appStore'
import AuthView from './AuthView'
import ThemeList from './ThemeList'

export default function SettingsView(): JSX.Element {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS)
  const [saved, setSaved] = useState(false)
  const {
    slideLimits, setSlideLimits,
    autoUnblank, setAutoUnblank,
    clickLiveSlideToUnblank, setClickLiveSlideToUnblank,
    autoPreviewNextEnabled, setAutoPreviewNextEnabled,
    autoAdvanceEnabled, setAutoAdvanceEnabled
  } = useAppStore()

  useEffect(() => {
    window.api.getSettings().then(setSettings)
  }, [])

  const issueReporterUrl =
    import.meta.env.VITE_NYAON_ISSUE_URL ||
    (import.meta.env.DEV
      ? 'http://localhost:3000/issues/new?source=presentation'
      : 'https://nyaon.vercel.app/issues/new?source=presentation')

  const handleSave = async (): Promise<void> => {
    await window.api.updateSettings(settings)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  const handleReportIssue = async (): Promise<void> => {
    try {
      await window.api.openExternal(issueReporterUrl)
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to open browser')
    }
  }

  return (
    <div className="song-list-view">
      <div className="list-header">
        <h2>Settings</h2>
        <button className="btn btn-primary" onClick={handleSave}>
          {saved ? 'Saved!' : 'Save'}
        </button>
      </div>
      <div className="settings-form">
        <div className="settings-section">
          <h3>Display Defaults</h3>
          <div className="field-row">
            <label>Font Size</label>
            <input
              type="number"
              value={settings.defaultFontSize}
              onChange={(e) => setSettings({ ...settings, defaultFontSize: Number(e.target.value) })}
              min={16}
              max={200}
            />
          </div>
          <div className="field-row">
            <label>Font Family</label>
            <input
              value={settings.defaultFontFamily}
              onChange={(e) => setSettings({ ...settings, defaultFontFamily: e.target.value })}
            />
          </div>
          <div className="field-row">
            <label>Text Color</label>
            <input
              type="color"
              value={settings.defaultTextColor}
              onChange={(e) => setSettings({ ...settings, defaultTextColor: e.target.value })}
            />
          </div>
          <div className="field-row">
            <label>Background Color</label>
            <input
              type="color"
              value={settings.defaultBackground}
              onChange={(e) => setSettings({ ...settings, defaultBackground: e.target.value })}
            />
          </div>
        </div>

        <div className="settings-section">
          <h3>Transitions</h3>
          <div className="field-row">
            <label>Default Transition</label>
            <select
              value={settings.defaultTransition}
              onChange={(e) => setSettings({ ...settings, defaultTransition: e.target.value as AppSettings['defaultTransition'] })}
            >
              <option value="fade">Fade</option>
              <option value="slide-left">Slide Left</option>
              <option value="slide-right">Slide Right</option>
              <option value="slide-up">Slide Up</option>
              <option value="none">None</option>
            </select>
          </div>
          <div className="field-row">
            <label>Duration (ms)</label>
            <input
              type="number"
              value={settings.defaultTransitionDuration}
              onChange={(e) => setSettings({ ...settings, defaultTransitionDuration: Number(e.target.value) })}
              min={0}
              max={3000}
              step={100}
            />
          </div>
        </div>
        <div className="settings-section">
          <h3>Display Control</h3>
          <div className="field-row">
            <label>Slide Limits</label>
            <select
              value={slideLimits}
              onChange={(e) => setSlideLimits(e.target.value as 'end' | 'wrap' | 'next')}
            >
              <option value="end">Remain on Slide</option>
              <option value="wrap">Wrap Around</option>
              <option value="next">Move to Next Service Item</option>
            </select>
          </div>
          <div className="field-row">
            <label>
              <input
                type="checkbox"
                checked={autoUnblank}
                onChange={(e) => setAutoUnblank(e.target.checked)}
              />
              {' '}Auto-unblank on Go Live
            </label>
          </div>
          <div className="field-row">
            <label>
              <input
                type="checkbox"
                checked={clickLiveSlideToUnblank}
                onChange={(e) => setClickLiveSlideToUnblank(e.target.checked)}
              />
              {' '}Click live slide to unblank
            </label>
          </div>
          <div className="field-row">
            <label>
              <input
                type="checkbox"
                checked={autoPreviewNextEnabled}
                onChange={(e) => setAutoPreviewNextEnabled(e.target.checked)}
              />
              {' '}Auto-preview next service item
            </label>
          </div>
          <div className="field-row">
            <label>
              <input
                type="checkbox"
                checked={autoAdvanceEnabled}
                onChange={(e) => setAutoAdvanceEnabled(e.target.checked)}
              />
              {' '}Auto-advance slides with audio timing
            </label>
          </div>
        </div>

        <div className="settings-section">
          <h3>Account</h3>
          <AuthView />
        </div>

        <div className="settings-section">
          <h3>Support</h3>
          <p className="auth-description">
            Report a bug or suggest an improvement via the nyaon hub (Google sign-in required).
          </p>
          <button className="btn btn-secondary" onClick={handleReportIssue}>
            Report Bug / Suggest Improvement
          </button>
        </div>
      </div>
      <div className="settings-form" style={{ maxWidth: 800 }}>
        <div className="settings-section">
          <ThemeList />
        </div>
      </div>
    </div>
  )
}
