// State and derived values of OmniboxBar. The blocks only draw.
import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { useDashboardStore } from '../../../hooks/useDashboard'
import { useReportTopbarMenuOpen } from '../../../lib/topbar-menu-store'
import { OmniboxBarProps } from './parts'

export function useOmniboxBar(props: OmniboxBarProps) {
  const {
  currentUrl,
  activeCompany,
  companies,
  activeProfile,
  profiles,
  tabs = [{ id: 'tab_home', title: 'New Tab', url: '' }],
  activeTabId = 'tab_home',
  activeProjectName,
  activeProjectId,
  allProjects = [],
  onSelectProject,
  cardTabs,
  cardSettingsTab,
  showAddWebsiteToCard = false,
  activeMode = 'card',
  sidebarCollapsed = false,
  onToggleSidebar,
  onAddWebsiteToCard,
  onSelectTab,
  onCloseTab,
  onNewTab,
  onNavigate,
  onGoBack,
  onGoForward,
  onReload,
  onSelectCompany,
  onCreateCompany,
  onSelectProfile,
  onToggleRightSidebar,
  rightSidebarOpen = false,
  onToggleFullScreen: _onToggleFullScreen,
  onOpenObservability,
  onOpenAddProfile,
  onOpenSettings,
  sidebarLook = 'basic',
  showLookSwitcher = false,
  onSelectLook,
  pinnedProjects = [],
  onSelectPinnedProject,
  sidebarButtons,
  onAddPlatform,
  onNewProject,
  onObserver,
  onOpenProfilesHub,
  showProjectCards = true,
  onRenameProject,
  splitMode: propSplitMode,
  onCycleSplitMode,
  splitAvailable,
  isSocialChat
} = props
  const storeSplitMode = useDashboardStore((s) => s.splitMode)
  const storeCycleSplitMode = useDashboardStore((s) => s.cycleSplitMode)
  const effectiveSplitMode = propSplitMode ?? storeSplitMode
  const effectiveCycleSplit = onCycleSplitMode ?? storeCycleSplitMode
  const effectiveSplitAvailable =
    activeMode === 'card'
      ? (splitAvailable ?? Boolean(activeProjectId))
      : Boolean(splitAvailable)

  const [inputValue, setInputValue] = useState(currentUrl || '')
  const [lookDropdownOpen, setLookDropdownOpen] = useState(false)
  const lookDropdownRef = useRef<HTMLDivElement>(null)
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false)
  const profileDropdownRef = useRef<HTMLDivElement>(null)
  const [cardDropdownOpen, setCardDropdownOpen] = useState(false)
  const cardDropdownRef = useRef<HTMLDivElement>(null)
  useReportTopbarMenuOpen(lookDropdownOpen || profileDropdownOpen || cardDropdownOpen) // hides the native view under menus

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent): void => {
      if (lookDropdownRef.current && !lookDropdownRef.current.contains(e.target as Node)) {
        setLookDropdownOpen(false)
      }
      if (profileDropdownRef.current && !profileDropdownRef.current.contains(e.target as Node)) {
        setProfileDropdownOpen(false)
      }
      if (cardDropdownRef.current && !cardDropdownRef.current.contains(e.target as Node)) {
        setCardDropdownOpen(false)
      }
    }
    const handleKeyDown = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') {
        setLookDropdownOpen(false)
        setProfileDropdownOpen(false)
        setCardDropdownOpen(false)
      }
    }
    if (lookDropdownOpen || profileDropdownOpen || cardDropdownOpen) {
      document.addEventListener('mousedown', handleOutsideClick)
      document.addEventListener('keydown', handleKeyDown)
    }
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [lookDropdownOpen, profileDropdownOpen, cardDropdownOpen])

  // Filter projects by activeProfile if activeProfile is selected
  const availableProjects = useMemo(() => {
    if (!allProjects || allProjects.length === 0) return []
    if (!activeProfile) return allProjects
    return allProjects.filter((p) => !p.profileId || p.profileId === activeProfile.id)
  }, [allProjects, activeProfile])

  useEffect(() => {
    setInputValue(currentUrl || '')
  }, [currentUrl])

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>): void => {
    if (e.key === 'Enter') {
      const trimmed = inputValue.trim()
      if (!trimmed) return

      let targetUrl = trimmed
      const lower = trimmed.toLowerCase()
      const internalKeywords = [
        'dashboard',
        'xomni',
        'agent',
        'ai',
        'slack',
        'teams',
        'whatsapp',
        'settings',
        'newtab',
        'profiles',
        'observability'
      ]

      if (trimmed.startsWith('cosmic://')) {
        targetUrl = trimmed
      } else if (internalKeywords.includes(lower)) {
        targetUrl = `cosmic://${lower}`
      } else {
        const isUrl =
          /^https?:\/\//i.test(trimmed) ||
          /^localhost(:[0-9]+)?/i.test(trimmed) ||
          /^[a-zA-Z0-9-]+(\.[a-zA-Z0-9-]+)+/i.test(trimmed)

        if (isUrl) {
          if (!/^https?:\/\//i.test(trimmed)) {
            targetUrl = `https://${trimmed}`
          }
        } else {
          targetUrl = `https://www.google.com/search?q=${encodeURIComponent(trimmed)}`
        }
      }

      onNavigate(targetUrl)
    }
  }

  const handleTabsWheel = useCallback((e: React.WheelEvent<HTMLDivElement>) => {
    if (e.deltaY !== 0) {
      e.currentTarget.scrollLeft += e.deltaY
    }
  }, [])

  const tabsScrollRef = useRef<HTMLDivElement>(null)
  const prevTabsCount = useRef(tabs.length)

  // Auto-scroll when new tabs are added so the new tab and the '+' button remain in view
  useEffect(() => {
    if (tabs.length > prevTabsCount.current) {
      if (tabsScrollRef.current && typeof tabsScrollRef.current.scrollTo === 'function') {
        tabsScrollRef.current.scrollTo({
          left: tabsScrollRef.current.scrollWidth,
          behavior: 'smooth'
        })
      }
    }
    prevTabsCount.current = tabs.length
  }, [tabs.length])

  // Scroll active tab into view if it was scrolled off
  useEffect(() => {
    if (!tabsScrollRef.current || !activeTabId) return
    const activeEl = tabsScrollRef.current.querySelector<HTMLElement>('.cosmic-tab.is-active')
    if (activeEl && typeof activeEl.scrollIntoView === 'function') {
      activeEl.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' })
    }
  }, [activeTabId])

  return { currentUrl, activeCompany, companies, activeProfile, profiles, tabs, activeTabId, activeProjectName, activeProjectId, allProjects, onSelectProject, cardTabs, cardSettingsTab, showAddWebsiteToCard, activeMode, sidebarCollapsed, onToggleSidebar, onAddWebsiteToCard, onSelectTab, onCloseTab, onNewTab, onNavigate, onGoBack, onGoForward, onReload, onSelectCompany, onCreateCompany, onSelectProfile, onToggleRightSidebar, rightSidebarOpen, _onToggleFullScreen, onOpenObservability, onOpenAddProfile, onOpenSettings, sidebarLook, showLookSwitcher, onSelectLook, pinnedProjects, onSelectPinnedProject, sidebarButtons, onAddPlatform, onNewProject, onObserver, onOpenProfilesHub, showProjectCards, onRenameProject, propSplitMode, onCycleSplitMode, splitAvailable, isSocialChat, inputValue, setInputValue, lookDropdownOpen, setLookDropdownOpen, profileDropdownOpen, setProfileDropdownOpen, cardDropdownOpen, setCardDropdownOpen, storeSplitMode, storeCycleSplitMode, effectiveSplitMode, effectiveCycleSplit, effectiveSplitAvailable, lookDropdownRef, profileDropdownRef, cardDropdownRef, availableProjects, handleKeyDown, handleTabsWheel, tabsScrollRef, prevTabsCount }
}

export type OmniboxBarCtx = ReturnType<typeof useOmniboxBar>
