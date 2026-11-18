import React, { useState } from 'react'
import { useDashboardStore } from '../../hooks/useDashboard'
import { useDomainPick } from '../../lib/domain-pick'
import { CARD_TYPES } from '../../../../shared/card-types'
import type { ProjectCardType } from '../../../../shared/dashboard-contract'

interface CreateCardModalProps {
  isOpen: boolean
  profileId: string
  onClose: () => void
  onCardCreated?: () => void
  /** Card type chosen when the window opens (default: freelance). */
  initialType?: ProjectCardType
}

export const CreateCardModal: React.FC<CreateCardModalProps> = ({
  isOpen,
  profileId,
  onClose,
  onCardCreated,
  initialType
}) => {
  const [cardName, setCardName] = useState('')
  const isReady = (t: ProjectCardType): boolean => CARD_TYPES.some((o) => o.id === t && o.ready)
  const [cardType, setCardType] = useState<ProjectCardType>(initialType && isReady(initialType) ? initialType : 'freelance')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!isOpen) return null

  const handleSubmit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    const name = cardName.trim()
    if (!name || !isReady(cardType)) return

    setIsSubmitting(true)
    setError(null)

    try {
      const projectPayload: any = {
        name,
        cardType,
        clientName: name,
        profileId,
        teamId: `workspace_${Date.now()}`,
        appId: 'slack',
        tokenSource: 'manual',
        monitors: []
      }

      if (cardType === 'content_creation') {
        projectPayload.contentCreationConfig = {
          channels: [],
          drafts: []
        }
      } else if (cardType === 'knowledge_scraper') {
        projectPayload.knowledgeScraperConfig = {
          crawlTargets: [],
          documents: [],
          topicDeltas: []
        }
      }

      const before = new Set((useDashboardStore.getState().snapshot?.projects ?? []).map((x) => x.project.id))
      const after = await window.api.dashboard.upsertProject({ project: projectPayload })
      const created = after?.projects?.find((x) => !before.has(x.project.id))
      const dom = useDomainPick.getState().filter
      if (created && dom !== null) useDomainPick.getState().pick(created.project.id, dom)
      setCardName('')
      setCardType('freelance')
      onCardCreated?.()
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create card')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="cosmic-modal-overlay" role="dialog" aria-modal="true" aria-labelledby="create-card-title">
      <div className="cosmic-modal-card" data-testid="create-card-window" style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden', height: 'min(94vh, 960px)', width: 'min(1360px, 96vw)', maxWidth: 'none', padding: '24px 28px 20px' }}>
        <h3 id="create-card-title" style={{ fontSize: '18px', fontWeight: 700, color: '#FFFFFF', marginBottom: '6px' }}>
          Create Project Card
        </h3>
        <p style={{ fontSize: '12px', color: '#8C94A6', marginBottom: '20px' }}>
          Choose a card type. Each card receives its own isolated session partition and data store.
        </p>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
          {/* Card Name */}
          <div style={{ marginBottom: '16px' }}>
            <label
              htmlFor="card-name-input"
              style={{ display: 'block', fontSize: '11px', fontWeight: 600, color: '#A0A8BA', marginBottom: '6px' }}
            >
              CARD NAME
            </label>
            <input
              id="card-name-input"
              type="text"
              autoFocus
              required
              placeholder="e.g. Acme Redesign, Tech Insights, AI Scraper"
              value={cardName}
              onChange={(e) => setCardName(e.target.value)}
              className="cosmic-input"
            />
          </div>
          {/* The types scroll on their own; the name above and the buttons below never move. */}
          <div data-testid="create-card-body" style={{ flex: 1, minHeight: 0, overflowY: 'auto', paddingRight: '10px', scrollbarWidth: 'thin' }}>
          {/* Card Type Selection (3 Options) */}
          <div style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, color: '#A0A8BA', marginBottom: '8px' }}>
              CARD TYPE (ISOLATED WORKFLOW)
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '8px' }}>
              {CARD_TYPES.map((opt) => (
                <label
                  key={opt.id}
                  data-testid={`card-type-${opt.id}`}
                  aria-disabled={!opt.ready}
                  title={opt.ready ? undefined : 'Coming soon'}
                  style={{
                    display: 'flex', alignItems: 'flex-start', gap: '10px', padding: '9px 12px', borderRadius: '10px', cursor: opt.ready ? 'pointer' : 'not-allowed', opacity: opt.ready ? 1 : 0.5,
                    border: cardType === opt.id ? `1px solid rgb(${opt.accent})` : '1px solid #2B3040',
                    background: cardType === opt.id ? `rgba(${opt.accent}, 0.12)` : '#0E1017'
                  }}
                >
                  <input type="radio" name="cardType" value={opt.id} checked={cardType === opt.id} disabled={!opt.ready} onChange={() => setCardType(opt.id)} style={{ marginTop: '3px' }} />
                  <div>
                    <div style={{ fontSize: '13px', fontWeight: 600, color: '#FFFFFF', display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '6px' }}>{opt.label}{opt.ready ? null : <span style={{ whiteSpace: 'nowrap', fontSize: '10px', fontWeight: 700, padding: '2px 7px', borderRadius: '999px', background: 'rgba(148,163,184,0.2)', color: '#CBD5E1' }}>Coming soon</span>}</div>
                    <div title={opt.description} style={{ fontSize: '11.5px', lineHeight: 1.4, color: '#8C94A6', marginTop: '3px', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{opt.description}</div>
                  </div>
                </label>
              ))}
            </div>
          </div>

          {error && (
            <div role="alert" style={{ color: '#EF4444', fontSize: '12px', marginBottom: '14px' }}>
              {error}
            </div>
          )}
          </div>

          {/* Form Action Buttons */}
          <div data-testid="create-card-actions" style={{ display: 'flex', flex: 'none', alignItems: 'center', gap: '8px', justifyContent: 'flex-end', paddingTop: '14px', marginTop: '10px', borderTop: '1px solid #2B3040' }}>
            {!cardName.trim() ? <span data-testid="create-card-hint" style={{ marginRight: 'auto', fontSize: '12px', color: '#F59E0B' }}>Type a card name above to enable Create Card.</span> : null}
            <button
              type="button"
              onClick={onClose}
              className="cosmic-btn-secondary"
              style={{ width: 'auto', padding: '8px 16px' }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !cardName.trim()}
              className="cosmic-btn-primary"
              style={{ width: 'auto', padding: '8px 20px', opacity: isSubmitting || !cardName.trim() ? 0.6 : 1 }}
            >
              {isSubmitting ? 'Creating Card...' : 'Create Card'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
